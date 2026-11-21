import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { Pool } from 'pg';
import dotenv from 'dotenv';
import { authOptions } from '@/lib/auth';
import { query } from '@/lib/db';
import { getMtdTarget } from '@/lib/mtd-target';
import {
  getDepartmentTargets,
  DepartmentKey,
  DepartmentTargetRecord,
} from '@/lib/department-targets';
import {
  ensureEventsTable,
  getAllEvents,
  calculateEventMetrics,
} from '@/lib/events';
import { fetchMarketingDepartmentFromSheets } from '@/lib/google-sheets-marketing';
import type {
  ReportData,
  BrandMatrixSummary,
  MonthlyChannelMetrics,
  QuarterlyMilestone,
  SalesBreakdown,
  SalesBreakdownItem,
  TargetPacingData,
  ReportEventCard,
} from '@/types/reports';

if (typeof window === 'undefined') {
  dotenv.config({ path: '.env.local' });
  dotenv.config();
}

export const dynamic = 'force-dynamic';

// External department database pools (read-only connections with timeouts)
function createExternalPool(connStr?: string): Pool | null {
  if (!connStr) return null;
  return new Pool({
    connectionString: connStr,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    ssl: { rejectUnauthorized: false },
  });
}

const mktPool = createExternalPool(process.env.DB_MARKETING_URL);
const livePool = createExternalPool(process.env.DB_LIVEHOST_URL);
const affPool = createExternalPool(process.env.DB_AFFILIATE_URL);
const stockPool = createExternalPool(process.env.DB_STOCK_URL);

// Shop ID mappings for HIM Wellness and WEROCA
const TIKTOK_HIM_NUMBERS = [1, 2];
const TIKTOK_WEROCA_NUMBERS = [3, 4];
const TIKTOK_ALL_NUMBERS = [...TIKTOK_HIM_NUMBERS, ...TIKTOK_WEROCA_NUMBERS];

const SHOPEE_HIM_IDS = [1077500606, 1256177782, 1285322524, 1290223366, 1298030530];
const SHOPEE_WEROCA_IDS = [562396517, 793855746, 1245549673];
const SHOPEE_ALL_IDS = [...SHOPEE_HIM_IDS, ...SHOPEE_WEROCA_IDS];

// SQL filter for external affiliate records (matching /api/reality-sales)
const AFFILIATE_EXTERNAL_FILTER_SQL = `
  channel = 'External'
  AND (LOWER(shop) LIKE '%dr%samhan%' OR LOWER(shop) LIKE '%drsamhan%' OR LOWER(shop) LIKE '%himclinic%')
  AND NOT (
    LOWER(username) ~* '^(dr\\.?samhan|himcoffee|affiliatedrsamhan)'
    OR LOWER(username) IN ('eynaaa342', 'samaffiliate4')
  )
`;

const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTH_NAMES = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

function round2(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val * 100) / 100;
}

function isValidDateParam(val: string | null): val is string {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val));
}

function isValidMonthParam(val: string | null): val is string {
  return Boolean(val && /^\d{4}-\d{2}$/.test(val));
}

function getMonthMetadata(monthKey: string, includeYear: boolean): {
  monthLabel: string;
  shortLabel: string;
  monthNum: number;
} {
  const [yStr, mStr] = monthKey.split('-');
  const monthIdx = Math.max(0, Math.min(11, (parseInt(mStr, 10) || 1) - 1));
  const fullName = FULL_MONTH_NAMES[monthIdx] || monthKey;
  const shortName = SHORT_MONTH_NAMES[monthIdx] || monthKey;
  return {
    monthLabel: includeYear ? `${fullName} ${yStr}` : fullName,
    shortLabel: includeYear ? `${shortName} '${yStr.slice(-2)}` : shortName,
    monthNum: monthIdx + 1,
  };
}

function generateMonthKeys(startDate: string, endDate: string): string[] {
  const startMonth = startDate.slice(0, 7);
  const endMonth = endDate.slice(0, 7);
  const [sy, sm] = startMonth.split('-').map(Number);
  const [ey, em] = endMonth.split('-').map(Number);

  if (!sy || !sm || !ey || !em) {
    return [startMonth];
  }

  const keys: string[] = [];
  let curY = sy;
  let curM = sm;
  let guard = 0;

  while ((curY < ey || (curY === ey && curM <= em)) && guard < 36) {
    keys.push(`${curY}-${String(curM).padStart(2, '0')}`);
    curM += 1;
    if (curM > 12) {
      curM = 1;
      curY += 1;
    }
    guard += 1;
  }

  return keys.length > 0 ? keys : [startMonth];
}

function formatDateBadge(startDate: string, endDate: string): string {
  const parseParts = (d: string) => {
    const [y, m, day] = d.split('-').map(Number);
    const shortM = SHORT_MONTH_NAMES[Math.max(0, Math.min(11, (m || 1) - 1))] || '';
    return { y, shortM, day: String(day || 1).padStart(2, '0') };
  };
  const s = parseParts(startDate);
  const e = parseParts(endDate);
  if (startDate === endDate) {
    return `${s.day} ${s.shortM} ${s.y}`;
  }
  if (s.y === e.y && s.shortM === e.shortM) {
    return `${s.day}–${e.day} ${s.shortM} ${s.y}`;
  }
  return `${s.day} ${s.shortM} – ${e.day} ${e.shortM} ${e.y}`;
}

function parseLazadaOverrides(raw: string | null): Record<string, number> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const num = typeof v === 'number' ? v : Number(v);
      if (/^\d{4}-\d{2}$/.test(k) && Number.isFinite(num) && num >= 0) {
        result[k] = round2(num);
      }
    }
    return result;
  } catch {
    return {};
  }
}

async function fetchPeriodCogs(
  startDate: string,
  endDate: string,
  totalGmv: number
): Promise<number> {
  try {
    const cogsResult = await query(
      `SELECT COALESCE(SUM(
          CASE WHEN sc.is_mapped = true AND sc.cogs_cost IS NOT NULL AND sc.cogs_cost > 0
          THEN oi.quantity * sc.cogs_cost
          ELSE 0 END
        ), 0)::float AS total_cogs
       FROM credentials.tiktok_order_items oi
       INNER JOIN credentials.tiktok_orders o ON o.order_id = oi.order_id
       LEFT JOIN credentials.sku_cogs sc ON sc.sku_id = oi.sku_id
       WHERE o.create_time::date >= $1::date
         AND o.create_time::date <= $2::date
         AND o.order_status NOT IN ('CANCELLED', 'REFUNDED')`,
      [startDate, endDate]
    );
    const row = cogsResult.rows[0] as { total_cogs?: number | string } | undefined;
    const dynamicCogs = Number(row?.total_cogs ?? 0);
    if (Number.isFinite(dynamicCogs) && dynamicCogs > 0) {
      return round2(dynamicCogs);
    }
  } catch {
    // Fall back to 28% of GMV when order line-item COGS table is unavailable
  }
  return round2(totalGmv * 0.28);
}

interface RawBrandMonthRow {
  month_key: string;
  brand: 'HIMWELLNESS' | 'WEROCA';
  gmv: number | string;
  spend_before_tax: number | string;
}

interface BrandMatrixResult {
  consortium: BrandMatrixSummary;
  him: BrandMatrixSummary;
  weroca: BrandMatrixSummary;
}

function buildBrandSummary(
  brand: 'ALL' | 'HIMWELLNESS' | 'WEROCA',
  rows: MonthlyChannelMetrics[],
  consortiumTotalSales: number
): BrandMatrixSummary {
  const totalSales = round2(rows.reduce((sum, r) => sum + r.totalSales, 0));
  const totalCost = round2(rows.reduce((sum, r) => sum + r.totalCost, 0));
  const blendedRoas = totalCost > 0 ? round2(totalSales / totalCost) : 0;
  const consortiumSharePct =
    brand === 'ALL'
      ? totalSales > 0
        ? 100
        : 0
      : consortiumTotalSales > 0
      ? round2((totalSales / consortiumTotalSales) * 100)
      : 0;

  let peakSalesIdx = -1;
  let maxSales = 0;
  let peakRoasIdx = -1;
  let maxRoas = 0;

  rows.forEach((r, idx) => {
    if (r.totalSales > maxSales) {
      maxSales = r.totalSales;
      peakSalesIdx = idx;
    }
    if (r.totalRoas > maxRoas) {
      maxRoas = r.totalRoas;
      peakRoasIdx = idx;
    }
  });

  const annotatedRows: MonthlyChannelMetrics[] = rows.map((r, idx) => ({
    ...r,
    isPeakSales: idx === peakSalesIdx && maxSales > 0,
    isPeakRoas: idx === peakRoasIdx && maxRoas > 0,
  }));

  const peakSalesRow =
    peakSalesIdx >= 0 ? annotatedRows[peakSalesIdx] : annotatedRows[0];
  const peakRoasRow =
    peakRoasIdx >= 0 ? annotatedRows[peakRoasIdx] : annotatedRows[0];

  // Latest month with activity, falling back to last month in range
  const activeRows = annotatedRows.filter((r) => r.totalSales > 0 || r.totalCost > 0);
  const latestRow =
    activeRows.length > 0
      ? activeRows[activeRows.length - 1]
      : annotatedRows[annotatedRows.length - 1];

  // Quarterly aggregations (Q1..Q4, LATEST_MONTH, YTD)
  const qTotals: Record<'Q1' | 'Q2' | 'Q3' | 'Q4', number> = {
    Q1: 0,
    Q2: 0,
    Q3: 0,
    Q4: 0,
  };

  for (const r of annotatedRows) {
    const mNum = parseInt(r.monthKey.split('-')[1] || '1', 10);
    if (mNum >= 1 && mNum <= 3) qTotals.Q1 = round2(qTotals.Q1 + r.totalSales);
    else if (mNum >= 4 && mNum <= 6) qTotals.Q2 = round2(qTotals.Q2 + r.totalSales);
    else if (mNum >= 7 && mNum <= 9) qTotals.Q3 = round2(qTotals.Q3 + r.totalSales);
    else qTotals.Q4 = round2(qTotals.Q4 + r.totalSales);
  }

  const quarterEntries: Array<{ key: 'Q1' | 'Q2' | 'Q3' | 'Q4'; label: string; sales: number }> = [
    { key: 'Q1', label: 'Q1 (Jan–Mar)', sales: qTotals.Q1 },
    { key: 'Q2', label: 'Q2 (Apr–Jun)', sales: qTotals.Q2 },
    { key: 'Q3', label: 'Q3 (Jul–Sep)', sales: qTotals.Q3 },
    { key: 'Q4', label: 'Q4 (Oct–Dec)', sales: qTotals.Q4 },
  ];

  let peakQuarterKey: 'Q1' | 'Q2' | 'Q3' | 'Q4' | null = null;
  let maxQuarterSales = 0;
  for (const q of quarterEntries) {
    if (q.sales > maxQuarterSales) {
      maxQuarterSales = q.sales;
      peakQuarterKey = q.key;
    }
  }

  const quarterlyMilestones: QuarterlyMilestone[] = [
    ...quarterEntries.map((q) => ({
      quarter: q.key,
      label: q.label,
      sales: q.sales,
      shareOfYtdPct: totalSales > 0 ? round2((q.sales / totalSales) * 100) : 0,
      isPeak: q.key === peakQuarterKey && maxQuarterSales > 0,
    })),
    {
      quarter: 'LATEST_MONTH',
      label: latestRow ? `${latestRow.monthLabel} (Latest)` : 'Latest Month',
      sales: latestRow ? latestRow.totalSales : 0,
      shareOfYtdPct:
        totalSales > 0 && latestRow
          ? round2((latestRow.totalSales / totalSales) * 100)
          : 0,
      isPeak: false,
    },
    {
      quarter: 'YTD',
      label: 'YTD Total',
      sales: totalSales,
      shareOfYtdPct: totalSales > 0 ? 100 : 0,
      isPeak: false,
    },
  ];

  return {
    brand,
    totalSales,
    totalCost,
    blendedRoas,
    consortiumSharePct,
    peakMonth: {
      monthLabel: peakSalesRow ? peakSalesRow.monthLabel : '-',
      sales: peakSalesRow ? peakSalesRow.totalSales : 0,
      roas: peakSalesRow ? peakSalesRow.totalRoas : 0,
    },
    peakRoasMonth: {
      monthLabel: peakRoasRow ? peakRoasRow.monthLabel : '-',
      roas: peakRoasRow ? peakRoasRow.totalRoas : 0,
    },
    latestMonth: {
      monthLabel: latestRow ? latestRow.monthLabel : '-',
      sales: latestRow ? latestRow.totalSales : 0,
      cost: latestRow ? latestRow.totalCost : 0,
      roas: latestRow ? latestRow.totalRoas : 0,
    },
    monthlyRows: annotatedRows,
    quarterlyMilestones,
  };
}

// ---------------------------------------------------------------------------
// Branch 1: Monthly Brand & Channel Matrix (Consortium, HIM Wellness, WEROCA)
// ---------------------------------------------------------------------------
async function fetchBrandMatrices(
  startDate: string,
  endDate: string,
  lazadaOverrides: Record<string, number>
): Promise<BrandMatrixResult> {
  const [tiktokRes, shopeeRes] = await Promise.all([
    query(
      `SELECT
         TO_CHAR(date, 'YYYY-MM') AS month_key,
         CASE
           WHEN shop_number = ANY($3::int[]) THEN 'HIMWELLNESS'
           ELSE 'WEROCA'
         END AS brand,
         COALESCE(SUM(gmv), 0)::float AS gmv,
         COALESCE(SUM(spend_before_tax), 0)::float AS spend_before_tax
       FROM credentials.daily_shop_metrics
       WHERE date >= $1::date
         AND date <= $2::date
         AND shop_number = ANY($4::int[])
       GROUP BY month_key, brand
       ORDER BY month_key ASC`,
      [startDate, endDate, TIKTOK_HIM_NUMBERS, TIKTOK_ALL_NUMBERS]
    ),
    query(
      `SELECT
         TO_CHAR(date, 'YYYY-MM') AS month_key,
         CASE
           WHEN shop_id = ANY($3::bigint[]) THEN 'HIMWELLNESS'
           ELSE 'WEROCA'
         END AS brand,
         COALESCE(SUM(gmv), 0)::float AS gmv,
         COALESCE(SUM(spend_before_tax), 0)::float AS spend_before_tax
       FROM credentials.daily_shopee_metrics
       WHERE date >= $1::date
         AND date <= $2::date
         AND shop_id = ANY($4::bigint[])
       GROUP BY month_key, brand
       ORDER BY month_key ASC`,
      [startDate, endDate, SHOPEE_HIM_IDS, SHOPEE_ALL_IDS]
    ),
  ]);

  const monthKeys = generateMonthKeys(startDate, endDate);
  const multiYear = startDate.slice(0, 4) !== endDate.slice(0, 4);

  type Bucket = {
    tiktokSales: number;
    tiktokCost: number;
    shopeeSales: number;
    shopeeCost: number;
  };

  const himMap = new Map<string, Bucket>();
  const werocaMap = new Map<string, Bucket>();

  for (const mk of monthKeys) {
    himMap.set(mk, { tiktokSales: 0, tiktokCost: 0, shopeeSales: 0, shopeeCost: 0 });
    werocaMap.set(mk, { tiktokSales: 0, tiktokCost: 0, shopeeSales: 0, shopeeCost: 0 });
  }

  for (const rawRow of tiktokRes.rows as RawBrandMonthRow[]) {
    const mk = rawRow.month_key;
    const targetMap = rawRow.brand === 'HIMWELLNESS' ? himMap : werocaMap;
    const bucket = targetMap.get(mk) ?? {
      tiktokSales: 0,
      tiktokCost: 0,
      shopeeSales: 0,
      shopeeCost: 0,
    };
    bucket.tiktokSales = round2(bucket.tiktokSales + (Number(rawRow.gmv) || 0));
    bucket.tiktokCost = round2(
      bucket.tiktokCost + (Number(rawRow.spend_before_tax) || 0)
    );
    targetMap.set(mk, bucket);
  }

  for (const rawRow of shopeeRes.rows as RawBrandMonthRow[]) {
    const mk = rawRow.month_key;
    const targetMap = rawRow.brand === 'HIMWELLNESS' ? himMap : werocaMap;
    const bucket = targetMap.get(mk) ?? {
      tiktokSales: 0,
      tiktokCost: 0,
      shopeeSales: 0,
      shopeeCost: 0,
    };
    bucket.shopeeSales = round2(bucket.shopeeSales + (Number(rawRow.gmv) || 0));
    bucket.shopeeCost = round2(
      bucket.shopeeCost + (Number(rawRow.spend_before_tax) || 0)
    );
    targetMap.set(mk, bucket);
  }

  const himRows: MonthlyChannelMetrics[] = [];
  const werocaRows: MonthlyChannelMetrics[] = [];
  const consortiumRows: MonthlyChannelMetrics[] = [];

  for (const mk of monthKeys) {
    const { monthLabel, shortLabel } = getMonthMetadata(mk, multiYear);
    const h = himMap.get(mk) ?? {
      tiktokSales: 0,
      tiktokCost: 0,
      shopeeSales: 0,
      shopeeCost: 0,
    };
    const w = werocaMap.get(mk) ?? {
      tiktokSales: 0,
      tiktokCost: 0,
      shopeeSales: 0,
      shopeeCost: 0,
    };
    const lazadaSales = round2(lazadaOverrides[mk] ?? 0);

    const hTotalSales = round2(h.tiktokSales + h.shopeeSales + lazadaSales);
    const hTotalCost = round2(h.tiktokCost + h.shopeeCost);
    himRows.push({
      monthKey: mk,
      monthLabel,
      shortLabel,
      tiktokSales: h.tiktokSales,
      shopeeSales: h.shopeeSales,
      lazadaSales,
      totalSales: hTotalSales,
      tiktokCost: h.tiktokCost,
      shopeeCost: h.shopeeCost,
      totalCost: hTotalCost,
      tiktokRoas: h.tiktokCost > 0 ? round2(h.tiktokSales / h.tiktokCost) : 0,
      shopeeRoas: h.shopeeCost > 0 ? round2(h.shopeeSales / h.shopeeCost) : 0,
      totalRoas: hTotalCost > 0 ? round2(hTotalSales / hTotalCost) : 0,
    });

    const wTotalSales = round2(w.tiktokSales + w.shopeeSales);
    const wTotalCost = round2(w.tiktokCost + w.shopeeCost);
    werocaRows.push({
      monthKey: mk,
      monthLabel,
      shortLabel,
      tiktokSales: w.tiktokSales,
      shopeeSales: w.shopeeSales,
      lazadaSales: 0,
      totalSales: wTotalSales,
      tiktokCost: w.tiktokCost,
      shopeeCost: w.shopeeCost,
      totalCost: wTotalCost,
      tiktokRoas: w.tiktokCost > 0 ? round2(w.tiktokSales / w.tiktokCost) : 0,
      shopeeRoas: w.shopeeCost > 0 ? round2(w.shopeeSales / w.shopeeCost) : 0,
      totalRoas: wTotalCost > 0 ? round2(wTotalSales / wTotalCost) : 0,
    });

    const cTiktokSales = round2(h.tiktokSales + w.tiktokSales);
    const cShopeeSales = round2(h.shopeeSales + w.shopeeSales);
    const cTotalSales = round2(cTiktokSales + cShopeeSales + lazadaSales);
    const cTiktokCost = round2(h.tiktokCost + w.tiktokCost);
    const cShopeeCost = round2(h.shopeeCost + w.shopeeCost);
    const cTotalCost = round2(cTiktokCost + cShopeeCost);

    consortiumRows.push({
      monthKey: mk,
      monthLabel,
      shortLabel,
      tiktokSales: cTiktokSales,
      shopeeSales: cShopeeSales,
      lazadaSales,
      totalSales: cTotalSales,
      tiktokCost: cTiktokCost,
      shopeeCost: cShopeeCost,
      totalCost: cTotalCost,
      tiktokRoas: cTiktokCost > 0 ? round2(cTiktokSales / cTiktokCost) : 0,
      shopeeRoas: cShopeeCost > 0 ? round2(cShopeeSales / cShopeeCost) : 0,
      totalRoas: cTotalCost > 0 ? round2(cTotalSales / cTotalCost) : 0,
    });
  }

  const consortiumTotalSales = round2(
    consortiumRows.reduce((sum, r) => sum + r.totalSales, 0)
  );

  const consortium = buildBrandSummary('ALL', consortiumRows, consortiumTotalSales);
  const him = buildBrandSummary('HIMWELLNESS', himRows, consortiumTotalSales);
  const weroca = buildBrandSummary('WEROCA', werocaRows, consortiumTotalSales);

  // Reconcile consortiumSharePct so HIM + WEROCA === 100.0% when consortiumTotalSales > 0
  if (consortiumTotalSales > 0) {
    him.consortiumSharePct = round2((him.totalSales / consortiumTotalSales) * 100);
    weroca.consortiumSharePct = round2(
      Math.max(0, 100 - him.consortiumSharePct)
    );
  }

  return { consortium, him, weroca };
}

// ---------------------------------------------------------------------------
// Branch 2: Sales Stream Breakdown (Live, Creative, Affiliate, Others + Stock)
// ---------------------------------------------------------------------------
interface StoreChannelAggRow {
  gmv: number | string;
  orders: number | string;
  spend_before_tax: number | string;
  spend_after_tax: number | string;
}

interface RawSalesStreamData {
  storeData: {
    tiktokSales: number;
    tiktokOrders: number;
    tiktokSpendBefore: number;
    tiktokSpendAfter: number;
    shopeeSales: number;
    shopeeOrders: number;
    shopeeSpendBefore: number;
    shopeeSpendAfter: number;
  };
  liveGmv: number;
  creativeGmv: number;
  affiliateGmv: number;
  stockData: {
    totalOrders: number;
    fulfilledOrders: number;
  };
  totalCogs: number;
  streamStartDate: string;
  streamEndDate: string;
}

async function fetchRawSalesStreamsForMonth(
  streamMonth: string,
  warnings: string[]
): Promise<RawSalesStreamData> {
  const [yStr, mStr] = streamMonth.split('-');
  const year = parseInt(yStr, 10) || 2026;
  const monthNum = parseInt(mStr, 10) || 10;
  const lastDay = new Date(year, monthNum, 0).getDate();
  const streamStartDate = `${streamMonth}-01`;
  const streamEndDate = `${streamMonth}-${String(lastDay).padStart(2, '0')}`;

  // Run all department and store queries concurrently via Promise.allSettled
  const [
    storeSettled,
    liveSettled,
    creativeSettled,
    affiliateSettled,
    stockSettled,
  ] = await Promise.allSettled([
    // 2a. Local HIM store sales & spend (TikTok + Shopee)
    (async () => {
      const [ttRes, shpRes] = await Promise.all([
        query(
          `SELECT
             COALESCE(SUM(gmv), 0)::float AS gmv,
             COALESCE(SUM(order_count), 0)::int AS orders,
             COALESCE(SUM(spend_before_tax), 0)::float AS spend_before_tax,
             COALESCE(SUM(CASE WHEN spend_after_tax > 0 THEN spend_after_tax ELSE spend_before_tax * 1.16 END), 0)::float AS spend_after_tax
           FROM credentials.daily_shop_metrics
           WHERE date >= $1::date
             AND date <= $2::date
             AND shop_number = ANY($3::int[])`,
          [streamStartDate, streamEndDate, TIKTOK_HIM_NUMBERS]
        ),
        query(
          `SELECT
             COALESCE(SUM(gmv), 0)::float AS gmv,
             COALESCE(SUM(order_count), 0)::int AS orders,
             COALESCE(SUM(spend_before_tax), 0)::float AS spend_before_tax,
             COALESCE(SUM(CASE WHEN spend_after_tax > 0 THEN spend_after_tax ELSE spend_before_tax * 1.16 END), 0)::float AS spend_after_tax
           FROM credentials.daily_shopee_metrics
           WHERE date >= $1::date
             AND date <= $2::date
             AND shop_id = ANY($3::bigint[])`,
          [streamStartDate, streamEndDate, SHOPEE_HIM_IDS]
        ),
      ]);
      const ttRow = (ttRes.rows[0] ?? {}) as Partial<StoreChannelAggRow>;
      const shpRow = (shpRes.rows[0] ?? {}) as Partial<StoreChannelAggRow>;

      const tiktokSales = round2(Number(ttRow.gmv ?? 0));
      const tiktokOrders = Number(ttRow.orders ?? 0) || 0;
      const tiktokSpendBefore = round2(Number(ttRow.spend_before_tax ?? 0));
      const rawTiktokAfter = Number(ttRow.spend_after_tax ?? 0);
      const tiktokSpendAfter = round2(
        rawTiktokAfter > 0 ? rawTiktokAfter : tiktokSpendBefore * 1.16
      );

      const shopeeSales = round2(Number(shpRow.gmv ?? 0));
      const shopeeOrders = Number(shpRow.orders ?? 0) || 0;
      const shopeeSpendBefore = round2(Number(shpRow.spend_before_tax ?? 0));
      const rawShopeeAfter = Number(shpRow.spend_after_tax ?? 0);
      const shopeeSpendAfter = round2(
        rawShopeeAfter > 0 ? rawShopeeAfter : shopeeSpendBefore * 1.16
      );

      return {
        tiktokSales,
        tiktokOrders,
        tiktokSpendBefore,
        tiktokSpendAfter,
        shopeeSales,
        shopeeOrders,
        shopeeSpendBefore,
        shopeeSpendAfter,
      };
    })(),

    // 2b. Live Host Department GMV (DB_LIVEHOST_URL)
    (async () => {
      if (!livePool) return 0;
      const res = await livePool.query(
        `SELECT COALESCE(SUM(sr."directGmv"), 0)::float AS direct_gmv
         FROM "SessionReport" sr
         JOIN "Shift" s ON sr."shiftId" = s.id
         JOIN "User" u ON sr."userId" = u.id
         JOIN "LiveAccount" la ON sr."accountId" = la.id
         WHERE COALESCE(s.date, sr."submittedAt") >= $1
           AND COALESCE(s.date, sr."submittedAt") <= ($2::date + interval '1 day' - interval '1 second')`,
        [streamStartDate, streamEndDate]
      );
      const row = res.rows[0] as { direct_gmv?: number | string } | undefined;
      return round2(Number(row?.direct_gmv ?? 0));
    })(),

    // 2c. Creative / Marketing Department GMV (Google Sheets primary, DB_MARKETING_URL fallback)
    (async () => {
      try {
        const sheetData = await fetchMarketingDepartmentFromSheets(
          streamMonth,
          streamStartDate,
          streamEndDate,
          200000
        );
        if (sheetData.hasData || sheetData.totalSales > 0) {
          return round2(sheetData.totalSales);
        }
      } catch {
        // Fallback to DB_MARKETING_URL
      }
      if (!mktPool) return 0;
      const res = await mktPool.query(
        `SELECT COALESCE(SUM(vr."directGmv"), 0)::float AS direct_gmv
         FROM "VideoRecord" vr
         JOIN "ImportLog" il ON vr."importLogId" = il.id
         WHERE LOWER(vr."creatorName") IN (SELECT LOWER(handle) FROM "InternalHandle")
           AND SUBSTRING(il."dataDate" FROM '\\d{4}-\\d{2}-\\d{2}') >= $1
           AND SUBSTRING(il."dataDate" FROM '\\d{4}-\\d{2}-\\d{2}') <= $2`,
        [streamStartDate, streamEndDate]
      );
      const row = res.rows[0] as { direct_gmv?: number | string } | undefined;
      return round2(Number(row?.direct_gmv ?? 0));
    })(),

    // 2d. External Affiliate Department GMV (DB_AFFILIATE_URL)
    (async () => {
      if (!affPool) return 0;
      const res = await affPool.query(
        `SELECT COALESCE(SUM(total_gmv::numeric), 0)::float AS total_gmv
         FROM affiliate_records
         WHERE ${AFFILIATE_EXTERNAL_FILTER_SQL}
           AND DATE(report_date) >= $1
           AND DATE(report_date) <= $2`,
        [streamStartDate, streamEndDate]
      );
      const row = res.rows[0] as { total_gmv?: number | string } | undefined;
      return round2(Number(row?.total_gmv ?? 0));
    })(),

    // 2e. Stock & Inventory Order Fulfillment Health (DB_STOCK_URL)
    (async () => {
      if (!stockPool) {
        return { totalOrders: 0, fulfilledOrders: 0 };
      }
      const res = await stockPool.query(
        `SELECT
           COUNT(*)::int AS total_orders,
           COUNT(*) FILTER (
             WHERE LOWER(COALESCE(order_status, '')) NOT LIKE '%cancel%'
               AND LOWER(COALESCE(order_status, '')) NOT LIKE '%refund%'
               AND LOWER(COALESCE(order_status, '')) NOT LIKE '%unpaid%'
           )::int AS fulfilled_orders
         FROM orders
         WHERE order_time >= $1
           AND order_time <= ($2::date + interval '1 day' - interval '1 second')`,
        [streamStartDate, streamEndDate]
      );
      const row = res.rows[0] as
        | { total_orders?: number | string; fulfilled_orders?: number | string }
        | undefined;
      return {
        totalOrders: Number(row?.total_orders ?? 0) || 0,
        fulfilledOrders: Number(row?.fulfilled_orders ?? 0) || 0,
      };
    })(),
  ]);

  if (storeSettled.status === 'rejected') {
    warnings.push(`Store sales metrics for ${streamMonth} degraded: ${String(storeSettled.reason)}`);
  }
  if (liveSettled.status === 'rejected') {
    warnings.push(`Live Host stream query for ${streamMonth} degraded: ${String(liveSettled.reason)}`);
  }
  if (creativeSettled.status === 'rejected') {
    warnings.push(`Creative/Marketing stream query for ${streamMonth} degraded: ${String(creativeSettled.reason)}`);
  }
  if (affiliateSettled.status === 'rejected') {
    warnings.push(`Affiliate stream query for ${streamMonth} degraded: ${String(affiliateSettled.reason)}`);
  }
  if (stockSettled.status === 'rejected') {
    warnings.push(`Stock inventory query for ${streamMonth} degraded: ${String(stockSettled.reason)}`);
  }

  const storeData =
    storeSettled.status === 'fulfilled'
      ? storeSettled.value
      : {
          tiktokSales: 0,
          tiktokOrders: 0,
          tiktokSpendBefore: 0,
          tiktokSpendAfter: 0,
          shopeeSales: 0,
          shopeeOrders: 0,
          shopeeSpendBefore: 0,
          shopeeSpendAfter: 0,
        };

  const liveGmv = liveSettled.status === 'fulfilled' ? liveSettled.value : 0;
  const creativeGmv =
    creativeSettled.status === 'fulfilled' ? creativeSettled.value : 0;
  const affiliateGmv =
    affiliateSettled.status === 'fulfilled' ? affiliateSettled.value : 0;
  const stockData =
    stockSettled.status === 'fulfilled'
      ? stockSettled.value
      : { totalOrders: 0, fulfilledOrders: 0 };

  const departmentTotalSales = round2(liveGmv + creativeGmv + affiliateGmv);
  const storeTotalSales = round2(storeData.tiktokSales + storeData.shopeeSales);
  const totalBrandSales =
    storeTotalSales >= departmentTotalSales ? storeTotalSales : departmentTotalSales;

  const totalCogs = await fetchPeriodCogs(
    streamStartDate,
    streamEndDate,
    totalBrandSales
  );

  return {
    storeData,
    liveGmv,
    creativeGmv,
    affiliateGmv,
    stockData,
    totalCogs,
    streamStartDate,
    streamEndDate,
  };
}

function buildSalesBreakdown(
  streamMonth: string,
  raw: RawSalesStreamData,
  deptTargets: Record<DepartmentKey, DepartmentTargetRecord>
): SalesBreakdown {
  const { storeData, liveGmv, creativeGmv, affiliateGmv, stockData, totalCogs } = raw;

  const departmentTotalSales = round2(liveGmv + creativeGmv + affiliateGmv);
  const storeTotalSales = round2(storeData.tiktokSales + storeData.shopeeSales);
  const totalBrandSales =
    storeTotalSales >= departmentTotalSales ? storeTotalSales : departmentTotalSales;

  const othersGmv = round2(Math.max(0, totalBrandSales - departmentTotalSales));
  const totalOrders = storeData.tiktokOrders + storeData.shopeeOrders;

  const adSpendBeforeTax = round2(
    storeData.tiktokSpendBefore + storeData.shopeeSpendBefore
  );
  const adSpendAfterTax = round2(
    storeData.tiktokSpendAfter + storeData.shopeeSpendAfter
  );

  const blendedRoasBeforeTax =
    adSpendBeforeTax > 0 ? round2(totalBrandSales / adSpendBeforeTax) : 0;
  const blendedRoasAfterTax =
    adSpendAfterTax > 0 ? round2(totalBrandSales / adSpendAfterTax) : 0;

  const tiktokSharePct =
    storeTotalSales > 0 ? round2((storeData.tiktokSales / storeTotalSales) * 100) : 0;
  const shopeeSharePct =
    storeTotalSales > 0 ? round2(Math.max(0, 100 - tiktokSharePct)) : 0;

  const tiktokRoasBeforeTax =
    storeData.tiktokSpendBefore > 0
      ? round2(storeData.tiktokSales / storeData.tiktokSpendBefore)
      : 0;
  const shopeeRoasBeforeTax =
    storeData.shopeeSpendBefore > 0
      ? round2(storeData.shopeeSales / storeData.shopeeSpendBefore)
      : 0;

  const platformFee = round2(totalBrandSales * 0.25);
  const nettProfit = round2(
    totalBrandSales - totalCogs - platformFee - adSpendAfterTax
  );
  const nettProfitMarginPct =
    totalBrandSales > 0 ? round2((nettProfit / totalBrandSales) * 100) : 0;

  // Guarantee Live + Creative + Affiliate + Others === 100.0% of totalBrandSales
  let liveShareTotal = 0;
  let creativeShareTotal = 0;
  let affiliateShareTotal = 0;
  let othersShareTotal = 0;

  if (totalBrandSales > 0) {
    liveShareTotal = round2((liveGmv / totalBrandSales) * 100);
    creativeShareTotal = round2((creativeGmv / totalBrandSales) * 100);
    affiliateShareTotal = round2((affiliateGmv / totalBrandSales) * 100);
    if (othersGmv > 0) {
      othersShareTotal = round2(
        Math.max(
          0,
          100 - (liveShareTotal + creativeShareTotal + affiliateShareTotal)
        )
      );
    } else {
      othersShareTotal = 0;
      const diff = round2(
        100 - (liveShareTotal + creativeShareTotal + affiliateShareTotal)
      );
      if (diff !== 0) {
        if (liveGmv >= creativeGmv && liveGmv >= affiliateGmv) {
          liveShareTotal = round2(liveShareTotal + diff);
        } else if (affiliateGmv >= liveGmv && affiliateGmv >= creativeGmv) {
          affiliateShareTotal = round2(affiliateShareTotal + diff);
        } else {
          creativeShareTotal = round2(creativeShareTotal + diff);
        }
      }
    }
  }

  // Guarantee Live + Creative + Affiliate === 100.0% of departmentTotalSales
  let liveShareDept = 0;
  let creativeShareDept = 0;
  let affiliateShareDept = 0;

  if (departmentTotalSales > 0) {
    liveShareDept = round2((liveGmv / departmentTotalSales) * 100);
    creativeShareDept = round2((creativeGmv / departmentTotalSales) * 100);
    affiliateShareDept = round2(
      Math.max(0, 100 - (liveShareDept + creativeShareDept))
    );
  }

  const streams: SalesBreakdownItem[] = [
    {
      stream: 'Live',
      label: 'Live Host Stream',
      gmv: liveGmv,
      target: deptTargets.livehost.targetAmount,
      shareOfTotalPct: liveShareTotal,
      shareOfDepartmentPct: liveShareDept,
    },
    {
      stream: 'Creative',
      label: 'Marketing / Creative Stream',
      gmv: creativeGmv,
      target: deptTargets.marketing.targetAmount,
      shareOfTotalPct: creativeShareTotal,
      shareOfDepartmentPct: creativeShareDept,
    },
    {
      stream: 'Affiliate',
      label: 'Affiliate Network',
      gmv: affiliateGmv,
      target: deptTargets.affiliate.targetAmount,
      shareOfTotalPct: affiliateShareTotal,
      shareOfDepartmentPct: affiliateShareDept,
    },
    {
      stream: 'Others',
      label: 'Others (Organic / Mall / Search)',
      gmv: othersGmv,
      target: 0,
      shareOfTotalPct: othersShareTotal,
      shareOfDepartmentPct: 0,
    },
  ];

  const fulfilledOrders =
    stockData.fulfilledOrders > 0 ? stockData.fulfilledOrders : totalOrders;
  const denominatorOrders =
    stockData.totalOrders > 0 ? stockData.totalOrders : totalOrders;
  const fulfillmentLevelPct =
    denominatorOrders > 0
      ? round2(Math.min(100, (fulfilledOrders / denominatorOrders) * 100))
      : totalBrandSales > 0
      ? 100
      : 0;

  return {
    month: streamMonth,
    brand: 'HIMWELLNESS',
    totalBrandSales,
    totalOrders,
    blendedRoasBeforeTax,
    blendedRoasAfterTax,
    adSpendBeforeTax,
    adSpendAfterTax,
    tiktokSales: storeData.tiktokSales,
    tiktokSharePct,
    tiktokRoasBeforeTax,
    shopeeSales: storeData.shopeeSales,
    shopeeSharePct,
    shopeeRoasBeforeTax,
    nettProfit,
    nettProfitMarginPct,
    departmentTotalSales,
    streams,
    stockHealth: {
      fulfilledOrders,
      fulfillmentLevelPct,
    },
  };
}

// ---------------------------------------------------------------------------
// Branch 3: Event-Based Campaign Performance (up to 4 cards)
// ---------------------------------------------------------------------------
async function fetchEventsSection(
  startDate: string,
  endDate: string,
  eventIdsParam: string | null,
  warnings: string[]
): Promise<{
  items: ReportEventCard[];
  totalNetProfit: number;
  totalGmv: number;
}> {
  await ensureEventsTable();
  const allEvents = await getAllEvents();

  if (allEvents.length === 0) {
    return { items: [], totalNetProfit: 0, totalGmv: 0 };
  }

  const requestedIds = eventIdsParam
    ? eventIdsParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  let selectedEvents = allEvents.slice(0, 4);

  if (requestedIds.length > 0) {
    const byId = new Map(allEvents.map((e) => [e.id, e]));
    const matched = requestedIds
      .map((id) => byId.get(id))
      .filter((e): e is NonNullable<typeof e> => Boolean(e));
    if (matched.length > 0) {
      selectedEvents = matched.slice(0, 4);
    }
  } else {
    // Prefer events overlapping the requested date range, then most recent overall
    const inRange = allEvents.filter(
      (e) => e.startDate <= endDate && e.endDate >= startDate
    );
    if (inRange.length >= 4) {
      selectedEvents = inRange.slice(0, 4);
    } else if (inRange.length > 0) {
      const usedIds = new Set(inRange.map((e) => e.id));
      const extras = allEvents.filter((e) => !usedIds.has(e.id));
      selectedEvents = [...inRange, ...extras].slice(0, 4);
    }
  }

  const metricsResults = await Promise.allSettled(
    selectedEvents.map(async (ev) => {
      const m = await calculateEventMetrics(ev);
      const topSku =
        m.winningSkus && m.winningSkus.length > 0
          ? {
              code: m.winningSkus[0].sku || m.winningSkus[0].name,
              units: m.winningSkus[0].unitsSold,
            }
          : null;

      const card: ReportEventCard = {
        id: ev.id,
        name: ev.name,
        startDate: ev.startDate,
        endDate: ev.endDate,
        dateBadge: formatDateBadge(ev.startDate, ev.endDate),
        gmvRevenue: round2(m.sales),
        netProfit: round2(m.profit),
        profitMarginPct: round2(m.profitMargin),
        targetAmount: round2(m.target),
        achievementPct: round2(m.targetAttainment),
        adSpend: round2(m.spend),
        roas: round2(m.roas),
        orders: m.totalOrders,
        aov: round2(m.aov),
        topSku,
      };
      return card;
    })
  );

  const items: ReportEventCard[] = [];
  for (const res of metricsResults) {
    if (res.status === 'fulfilled') {
      items.push(res.value);
    } else {
      warnings.push(`Event metrics calculation degraded: ${String(res.reason)}`);
    }
  }

  const totalNetProfit = round2(items.reduce((sum, i) => sum + i.netProfit, 0));
  const totalGmv = round2(items.reduce((sum, i) => sum + i.gmvRevenue, 0));

  return { items, totalNetProfit, totalGmv };
}

// ---------------------------------------------------------------------------
// Branch 4: Target Pacing & Before/After Tax Channel Summary
// ---------------------------------------------------------------------------
async function fetchTargetPacingSection(
  pacingStart: string,
  pacingEnd: string
): Promise<TargetPacingData> {
  const pacingMonth = pacingStart.slice(0, 7);

  const [ttRes, shpRes, mtdTarget] = await Promise.all([
    query(
      `SELECT
         COALESCE(SUM(gmv), 0)::float AS gmv,
         COALESCE(SUM(order_count), 0)::int AS orders,
         COALESCE(SUM(spend_before_tax), 0)::float AS spend_before_tax,
         COALESCE(SUM(CASE WHEN spend_after_tax > 0 THEN spend_after_tax ELSE spend_before_tax * 1.16 END), 0)::float AS spend_after_tax
       FROM credentials.daily_shop_metrics
       WHERE date >= $1::date
         AND date <= $2::date
         AND shop_number = ANY($3::int[])`,
      [pacingStart, pacingEnd, TIKTOK_HIM_NUMBERS]
    ),
    query(
      `SELECT
         COALESCE(SUM(gmv), 0)::float AS gmv,
         COALESCE(SUM(order_count), 0)::int AS orders,
         COALESCE(SUM(spend_before_tax), 0)::float AS spend_before_tax,
         COALESCE(SUM(CASE WHEN spend_after_tax > 0 THEN spend_after_tax ELSE spend_before_tax * 1.16 END), 0)::float AS spend_after_tax
       FROM credentials.daily_shopee_metrics
       WHERE date >= $1::date
         AND date <= $2::date
         AND shop_id = ANY($3::bigint[])`,
      [pacingStart, pacingEnd, SHOPEE_HIM_IDS]
    ),
    getMtdTarget(pacingMonth, 'HIMWELLNESS'),
  ]);

  const ttRow = (ttRes.rows[0] ?? {}) as Partial<StoreChannelAggRow>;
  const shpRow = (shpRes.rows[0] ?? {}) as Partial<StoreChannelAggRow>;

  const ttGmv = round2(Number(ttRow.gmv ?? 0));
  const ttOrders = Number(ttRow.orders ?? 0) || 0;
  const ttSpendBefore = round2(Number(ttRow.spend_before_tax ?? 0));
  const rawTtSpendAfter = Number(ttRow.spend_after_tax ?? 0);
  const ttSpendAfter = round2(
    rawTtSpendAfter > 0 ? rawTtSpendAfter : ttSpendBefore * 1.16
  );
  const ttRoasBefore = ttSpendBefore > 0 ? round2(ttGmv / ttSpendBefore) : 0;
  const ttRoasAfter = ttSpendAfter > 0 ? round2(ttGmv / ttSpendAfter) : 0;

  const shpGmv = round2(Number(shpRow.gmv ?? 0));
  const shpOrders = Number(shpRow.orders ?? 0) || 0;
  const shpSpendBefore = round2(Number(shpRow.spend_before_tax ?? 0));
  const rawShpSpendAfter = Number(shpRow.spend_after_tax ?? 0);
  const shpSpendAfter = round2(
    rawShpSpendAfter > 0 ? rawShpSpendAfter : shpSpendBefore * 1.16
  );
  const shpRoasBefore = shpSpendBefore > 0 ? round2(shpGmv / shpSpendBefore) : 0;
  const shpRoasAfter = shpSpendAfter > 0 ? round2(shpGmv / shpSpendAfter) : 0;

  const actualMtdSales = round2(ttGmv + shpGmv);
  const transactionVolume = ttOrders + shpOrders;
  const monthlyTarget = round2(mtdTarget.monthlyTarget);
  const attainmentPct =
    monthlyTarget > 0 ? round2((actualMtdSales / monthlyTarget) * 100) : 0;

  const totalSpendBefore = round2(ttSpendBefore + shpSpendBefore);
  const totalSpendAfter = round2(ttSpendAfter + shpSpendAfter);

  const blendedRoasBeforeTax =
    totalSpendBefore > 0 ? round2(actualMtdSales / totalSpendBefore) : 0;
  const blendedRoasAfterTax =
    totalSpendAfter > 0 ? round2(actualMtdSales / totalSpendAfter) : 0;

  const cogs = await fetchPeriodCogs(pacingStart, pacingEnd, actualMtdSales);
  const platformFee = round2(actualMtdSales * 0.25);
  const nettProfit = round2(
    actualMtdSales - cogs - platformFee - totalSpendAfter
  );
  const profitMarginPct =
    actualMtdSales > 0 ? round2((nettProfit / actualMtdSales) * 100) : 0;

  return {
    rangeLabel: formatDateBadge(pacingStart, pacingEnd),
    startDate: pacingStart,
    endDate: pacingEnd,
    actualMtdSales,
    monthlyTarget,
    attainmentPct,
    transactionVolume,
    nettProfit,
    profitMarginPct,
    blendedRoasBeforeTax,
    blendedRoasAfterTax,
    tiktok: {
      gmv: ttGmv,
      spendBeforeTax: ttSpendBefore,
      spendAfterTax: ttSpendAfter,
      roasBeforeTax: ttRoasBefore,
      roasAfterTax: ttRoasAfter,
    },
    shopee: {
      gmv: shpGmv,
      spendBeforeTax: shpSpendBefore,
      spendAfterTax: shpSpendAfter,
      roasBeforeTax: shpRoasBefore,
      roasAfterTax: shpRoasAfter,
    },
  };
}

function createEmptyBrandMatrix(
  brand: 'ALL' | 'HIMWELLNESS' | 'WEROCA'
): BrandMatrixSummary {
  return {
    brand,
    totalSales: 0,
    totalCost: 0,
    blendedRoas: 0,
    consortiumSharePct: 0,
    peakMonth: { monthLabel: '-', sales: 0, roas: 0 },
    peakRoasMonth: { monthLabel: '-', roas: 0 },
    latestMonth: { monthLabel: '-', sales: 0, cost: 0, roas: 0 },
    monthlyRows: [],
    quarterlyMilestones: [],
  };
}

// ---------------------------------------------------------------------------
// GET /api/analytics/report-data
// ---------------------------------------------------------------------------
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);

    const rawStart = searchParams.get('startDate');
    const rawEnd = searchParams.get('endDate');
    const startDate = isValidDateParam(rawStart) ? rawStart : '2026-01-01';
    const endDate = isValidDateParam(rawEnd) ? rawEnd : '2026-10-31';

    const rawStreamMonth = searchParams.get('streamMonth');
    const streamMonth = isValidMonthParam(rawStreamMonth)
      ? rawStreamMonth
      : endDate.slice(0, 7);

    const rawPacingStart = searchParams.get('pacingStart');
    const rawPacingEnd = searchParams.get('pacingEnd');
    const pacingEnd = isValidDateParam(rawPacingEnd) ? rawPacingEnd : endDate;
    const pacingStart = isValidDateParam(rawPacingStart)
      ? rawPacingStart
      : `${pacingEnd.slice(0, 7)}-01`;

    const eventIdsParam = searchParams.get('eventIds');
    const lazadaOverrides = parseLazadaOverrides(
      searchParams.get('lazadaOverrides')
    );

    const warnings: string[] = [];

    // Execute all 5 concurrent data branches in a single Promise.allSettled
    const [
      brandMatricesSettled,
      rawStreamsSettled,
      eventsSettled,
      pacingSettled,
      deptTargetsSettled,
    ] = await Promise.allSettled([
      fetchBrandMatrices(startDate, endDate, lazadaOverrides),
      fetchRawSalesStreamsForMonth(streamMonth, warnings),
      fetchEventsSection(startDate, endDate, eventIdsParam, warnings),
      fetchTargetPacingSection(pacingStart, pacingEnd),
      getDepartmentTargets(streamMonth),
    ]);

    const defaultDeptTargets: Record<DepartmentKey, DepartmentTargetRecord> = {
      overall: {
        targetMonth: streamMonth,
        department: 'overall',
        targetAmount: 4000000,
        isDefault: true,
      },
      marketing: {
        targetMonth: streamMonth,
        department: 'marketing',
        targetAmount: 200000,
        isDefault: true,
      },
      livehost: {
        targetMonth: streamMonth,
        department: 'livehost',
        targetAmount: 300000,
        isDefault: true,
      },
      affiliate: {
        targetMonth: streamMonth,
        department: 'affiliate',
        targetAmount: 350000,
        isDefault: true,
      },
    };

    const deptTargets =
      deptTargetsSettled.status === 'fulfilled'
        ? deptTargetsSettled.value
        : defaultDeptTargets;

    if (brandMatricesSettled.status === 'rejected') {
      warnings.push(
        `Brand & channel matrix query degraded: ${String(brandMatricesSettled.reason)}`
      );
    }
    if (rawStreamsSettled.status === 'rejected') {
      warnings.push(
        `Sales stream breakdown degraded: ${String(rawStreamsSettled.reason)}`
      );
    }
    if (eventsSettled.status === 'rejected') {
      warnings.push(
        `Campaign events section degraded: ${String(eventsSettled.reason)}`
      );
    }
    if (pacingSettled.status === 'rejected') {
      warnings.push(
        `Target pacing section degraded: ${String(pacingSettled.reason)}`
      );
    }
    if (deptTargetsSettled.status === 'rejected') {
      warnings.push(
        `Department targets degraded to defaults: ${String(deptTargetsSettled.reason)}`
      );
    }

    const brandMatrices =
      brandMatricesSettled.status === 'fulfilled'
        ? brandMatricesSettled.value
        : {
            consortium: createEmptyBrandMatrix('ALL'),
            him: createEmptyBrandMatrix('HIMWELLNESS'),
            weroca: createEmptyBrandMatrix('WEROCA'),
          };

    const salesBreakdown: SalesBreakdown =
      rawStreamsSettled.status === 'fulfilled'
        ? buildSalesBreakdown(streamMonth, rawStreamsSettled.value, deptTargets)
        : {
            month: streamMonth,
            brand: 'HIMWELLNESS',
            totalBrandSales: 0,
            totalOrders: 0,
            blendedRoasBeforeTax: 0,
            blendedRoasAfterTax: 0,
            adSpendBeforeTax: 0,
            adSpendAfterTax: 0,
            tiktokSales: 0,
            tiktokSharePct: 0,
            tiktokRoasBeforeTax: 0,
            shopeeSales: 0,
            shopeeSharePct: 0,
            shopeeRoasBeforeTax: 0,
            nettProfit: 0,
            nettProfitMarginPct: 0,
            departmentTotalSales: 0,
            streams: [
              {
                stream: 'Live',
                label: 'Live Host Stream',
                gmv: 0,
                target: deptTargets.livehost.targetAmount,
                shareOfTotalPct: 0,
                shareOfDepartmentPct: 0,
              },
              {
                stream: 'Creative',
                label: 'Marketing / Creative Stream',
                gmv: 0,
                target: deptTargets.marketing.targetAmount,
                shareOfTotalPct: 0,
                shareOfDepartmentPct: 0,
              },
              {
                stream: 'Affiliate',
                label: 'Affiliate Network',
                gmv: 0,
                target: deptTargets.affiliate.targetAmount,
                shareOfTotalPct: 0,
                shareOfDepartmentPct: 0,
              },
              {
                stream: 'Others',
                label: 'Others (Organic / Mall / Search)',
                gmv: 0,
                target: 0,
                shareOfTotalPct: 0,
                shareOfDepartmentPct: 0,
              },
            ],
            stockHealth: {
              fulfilledOrders: 0,
              fulfillmentLevelPct: 0,
            },
          };

    const events =
      eventsSettled.status === 'fulfilled'
        ? eventsSettled.value
        : { items: [], totalNetProfit: 0, totalGmv: 0 };

    const targetPacing: TargetPacingData =
      pacingSettled.status === 'fulfilled'
        ? pacingSettled.value
        : {
            rangeLabel: formatDateBadge(pacingStart, pacingEnd),
            startDate: pacingStart,
            endDate: pacingEnd,
            actualMtdSales: 0,
            monthlyTarget: deptTargets.overall.targetAmount,
            attainmentPct: 0,
            transactionVolume: 0,
            nettProfit: 0,
            profitMarginPct: 0,
            blendedRoasBeforeTax: 0,
            blendedRoasAfterTax: 0,
            tiktok: {
              gmv: 0,
              spendBeforeTax: 0,
              spendAfterTax: 0,
              roasBeforeTax: 0,
              roasAfterTax: 0,
            },
            shopee: {
              gmv: 0,
              spendBeforeTax: 0,
              spendAfterTax: 0,
              roasBeforeTax: 0,
              roasAfterTax: 0,
            },
          };

    const responsePayload: ReportData = {
      rangeStart: startDate,
      rangeEnd: endDate,
      streamMonth,
      pacingStart,
      pacingEnd,
      consortium: brandMatrices.consortium,
      him: brandMatrices.him,
      weroca: brandMatrices.weroca,
      salesBreakdown,
      targetPacing,
      events,
      warnings,
    };

    return NextResponse.json(responsePayload);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to aggregate report data';
    console.error('[api/analytics/report-data] GET error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
