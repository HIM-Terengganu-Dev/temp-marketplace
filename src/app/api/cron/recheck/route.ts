import { NextResponse } from 'next/server';
import { fetchShopGMV, fetchShopROAS, SHOPS } from '@/lib/metrics-fetcher';
import { fetchShopeeShopPerformance, getConnectedShopeeShops, getValidShopeeToken, fetchShopeeGMVAndOrders } from '@/lib/shopee-client';
import { query } from '@/lib/db';

export const maxDuration = 300;

/**
 * Manual Data Recheck & Backfill Endpoint
 *
 * GET /api/cron/recheck?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 *
 * Scans the database for TikTok and Shopee shops with missing or zero-data rows
 * in the specified date range (defaults: last 3 days including today).
 * Syncs any missing dates/shops and returns a detailed log.
 *
 * Security: Requires Authorization: Bearer <CRON_SECRET> — same as
 * the nightly-sync cron, so the same dashboard call pattern works.
 */

function getKLToday(): string {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
}

function dateDiffDays(dateStr: string, todayStr: string): number {
    const [dy, dm, dd] = dateStr.split('-').map(Number);
    const [ty, tm, td] = todayStr.split('-').map(Number);
    const d1 = Date.UTC(dy, dm - 1, dd);
    const d2 = Date.UTC(ty, tm - 1, td);
    return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
}

function subDaysKL(dateStr: string, n: number): string {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d - n));
    return dt.toISOString().split('T')[0];
}

function generateDateRange(startStr: string, endStr: string): string[] {
    const dates: string[] = [];
    const [sy, sm, sd] = startStr.split('-').map(Number);
    const [ey, em, ed] = endStr.split('-').map(Number);
    const curr = new Date(Date.UTC(sy, sm - 1, sd));
    const end = new Date(Date.UTC(ey, em - 1, ed));
    while (curr <= end) {
        dates.push(curr.toISOString().split('T')[0]);
        curr.setUTCDate(curr.getUTCDate() + 1);
    }
    return dates;
}

interface ShopRecheckResult {
    shopNumber: number;
    shopName: string;
    date: string;
    status: 'skipped' | 'synced' | 'failed';
    wasPresent: boolean;
    gmv?: number;
    orders?: number;
    spend?: number;
    cancelledOrderCount?: number;
    cancelledGMV?: number;
    error?: string;
}

async function recheckAndSyncShop(
    shopNumber: number,
    date: string,
    forceResync: boolean
): Promise<ShopRecheckResult> {
    const shopConfig = SHOPS[shopNumber.toString()];
    const shopName = shopConfig?.name || `Shop ${shopNumber}`;

    try {
        // Check if data already exists for this shop+date
        const existing = await query(
            `SELECT gmv, order_count, spend_before_tax, updated_at
             FROM credentials.daily_shop_metrics
             WHERE shop_number = $1 AND date = $2::date`,
            [shopNumber, date]
        );

        const row = existing.rows[0];
        const wasPresent = !!row;

        // Skip if data already exists and forceResync is false
        if (wasPresent && !forceResync) {
            return {
                shopNumber,
                shopName,
                date,
                status: 'skipped',
                wasPresent: true,
                gmv: parseFloat(row.gmv || '0'),
                orders: parseInt(row.order_count || '0', 10),
                spend: parseFloat(row.spend_before_tax || '0'),
            };
        }

        // Sync this shop for this date
        const [gmvData, roasData] = await Promise.all([
            fetchShopGMV(shopNumber, date, date),
            fetchShopROAS(shopNumber, date, date),
        ]);

        const gmv               = gmvData.gmv || 0;
        const orderCount        = gmvData.orderCount || 0;
        const spendBeforeTax    = roasData.totalAdsSpend || 0;
        const spendAfterTax     = roasData.totalCostWithTaxes || 0;
        const liveGMVMaxCost    = roasData.liveGMVMaxCost || 0;
        const productGMVMaxCost = roasData.productGMVMaxCost || 0;
        const manualCampaignSpend = roasData.manualCampaignSpend || 0;
        const roasBeforeTax     = spendBeforeTax > 0 ? gmv / spendBeforeTax : 0;
        const roasAfterTax      = spendAfterTax  > 0 ? gmv / spendAfterTax  : 0;

        const cancelledOrders = gmvData.orders.filter((o: any) => o.status === 'CANCELLED');
        const cancelledOrderCount = cancelledOrders.length;
        const cancelledGMV = cancelledOrders.reduce((sum: number, o: any) => sum + o.gmv, 0);

        const impressions = roasData.impressions || 0;
        const thruplay = roasData.thruplay || 0;
        const visitors = roasData.clicks || 0;

        await query(`
            INSERT INTO credentials.daily_shop_metrics (
                shop_number, shop_name, date, gmv, spend_before_tax, spend_after_tax,
                roas_before_tax, roas_after_tax, order_count,
                live_gmv_max_cost, product_gmv_max_cost, manual_campaign_spend,
                cancelled_order_count, cancelled_gmv,
                impressions, thruplay, visitors, updated_at
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17, CURRENT_TIMESTAMP)
            ON CONFLICT (shop_number, date) DO UPDATE SET
                shop_name             = EXCLUDED.shop_name,
                gmv                   = EXCLUDED.gmv,
                spend_before_tax      = EXCLUDED.spend_before_tax,
                spend_after_tax       = EXCLUDED.spend_after_tax,
                roas_before_tax       = EXCLUDED.roas_before_tax,
                roas_after_tax        = EXCLUDED.roas_after_tax,
                order_count           = EXCLUDED.order_count,
                live_gmv_max_cost     = EXCLUDED.live_gmv_max_cost,
                product_gmv_max_cost  = EXCLUDED.product_gmv_max_cost,
                manual_campaign_spend = EXCLUDED.manual_campaign_spend,
                cancelled_order_count = EXCLUDED.cancelled_order_count,
                cancelled_gmv         = EXCLUDED.cancelled_gmv,
                impressions           = EXCLUDED.impressions,
                thruplay              = EXCLUDED.thruplay,
                visitors              = EXCLUDED.visitors,
                updated_at            = CURRENT_TIMESTAMP
        `, [shopNumber, gmvData.shopName || shopName, date,
            gmv, spendBeforeTax, spendAfterTax, roasBeforeTax, roasAfterTax,
            orderCount, liveGMVMaxCost, productGMVMaxCost, manualCampaignSpend,
            cancelledOrderCount, cancelledGMV,
            impressions, thruplay, visitors]);

        return {
            shopNumber,
            shopName: gmvData.shopName || shopName,
            date,
            status: 'synced',
            wasPresent,
            gmv,
            orders: orderCount,
            spend: spendBeforeTax,
            cancelledOrderCount,
            cancelledGMV
        };
    } catch (e: any) {
        console.error(`[cron/recheck] Shop ${shopNumber} on ${date} failed:`, e.message);
        return {
            shopNumber,
            shopName,
            date,
            status: 'failed',
            wasPresent: false,
            error: e.message,
        };
    }
}

async function recheckAndSyncShopeeShop(
    shopId: number,
    date: string,
    forceResync: boolean
): Promise<ShopRecheckResult> {
    let shopName = `Shopee Shop ${shopId}`;
    try {
        // Check if data already exists for this shop+date
        const existing = await query(
            `SELECT gmv, order_count, spend_before_tax, updated_at, shop_name, spend_after_tax, cpas_spend, shopee_cpc_spend
             FROM credentials.daily_shopee_metrics
             WHERE shop_id = $1 AND date = $2::date`,
            [shopId, date]
        );

        const row = existing.rows[0];
        const wasPresent = !!row;
        if (row && row.shop_name) {
            shopName = row.shop_name;
        }

        // Skip if data already exists and forceResync is false
        if (wasPresent && !forceResync) {
            return {
                shopNumber: shopId,
                shopName,
                date,
                status: 'skipped',
                wasPresent: true,
                gmv: parseFloat(row.gmv || '0'),
                orders: parseInt(row.order_count || '0', 10),
                spend: parseFloat(row.spend_before_tax || '0'),
            };
        }

        // Sync this Shopee shop for this date
        const isToday = date === getKLToday();
        let spendBeforeTax = 0;
        let spendAfterTax = 0;
        let cpasSpend = 0;
        let shopeeCpcSpend = 0;
        let hasCachedSpend = false;

        // Optimize: Reuse cached daily spend for past days to avoid hitting Shopee Ads API rate limits
        if (!isToday && wasPresent) {
            const sBefore = parseFloat(row.spend_before_tax || '0');
            const sCpc = parseFloat(row.shopee_cpc_spend || '0');
            const sCpas = parseFloat(row.cpas_spend || '0');
            
            // Only use cached spend if it is non-zero, or if it is older than 3 days
            // (to prevent endlessly re-fetching zero-spend days from the deep past).
            const isRecent = dateDiffDays(date, getKLToday()) <= 3;
            if (sBefore > 0 || !isRecent) {
                spendBeforeTax = sBefore;
                spendAfterTax = parseFloat(row.spend_after_tax || '0');
                cpasSpend = sCpas;
                shopeeCpcSpend = sCpc;
                hasCachedSpend = true;
            }
        }

        let gmv = 0;
        let orderCount = 0;
        let ordersList: any[] = [];

        let adImpressions = 0;
        let adClicks = 0;
        let adOrders = 0;
        let adSales = 0;

        if (hasCachedSpend) {
            // Spend is cached; only query Shopee Order API to get latest GMV / cancellations
            const accessToken = await getValidShopeeToken(shopId);
            const orderData = await fetchShopeeGMVAndOrders(shopId, accessToken, date, date);
            gmv = orderData.gmv || 0;
            orderCount = orderData.orderCount || 0;
            shopName = orderData.shopName || shopName;
            ordersList = orderData.orders || [];
            adImpressions = parseFloat(row.ad_impressions || '0');
            adClicks = parseFloat(row.ad_clicks || '0');
            adOrders = parseInt(row.ad_orders || '0', 10);
            adSales = parseFloat(row.ad_sales || '0');
        } else {
            // Fetch everything dynamically
            const data = await fetchShopeeShopPerformance(shopId, date, date);
            gmv = data.gmv || 0;
            orderCount = data.orderCount || 0;
            spendBeforeTax = data.spendBeforeTax || 0;
            spendAfterTax = data.spendAfterTax || 0;
            cpasSpend = data.cpasSpend || 0;
            shopeeCpcSpend = data.shopeeCpcSpend || 0;
            shopName = data.shopName || shopName;
            ordersList = data.orders || [];
            adImpressions = data.adImpressions || 0;
            adClicks = data.adClicks || 0;
            adOrders = data.adOrders || 0;
            adSales = data.adSales || 0;
        }

        const cancelledOrders = ordersList.filter((o: any) => o.status === 'CANCELLED');
        const cancelledOrderCount = cancelledOrders.length;
        const cancelledGMV = cancelledOrders.reduce((sum: number, o: any) => sum + o.gmv, 0);

        const roasBeforeTax = spendBeforeTax > 0 ? gmv / spendBeforeTax : 0;
        const roasAfterTax = spendAfterTax > 0 ? gmv / spendAfterTax : 0;

        await query(`
            INSERT INTO credentials.daily_shopee_metrics (
                shop_id, shop_name, date, gmv, spend_before_tax, spend_after_tax, roas_before_tax, roas_after_tax, order_count, cpas_spend, shopee_cpc_spend, cancelled_order_count, cancelled_gmv, ad_impressions, ad_clicks, ad_orders, ad_sales, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, CURRENT_TIMESTAMP)
            ON CONFLICT (shop_id, date) DO UPDATE SET
                shop_name = EXCLUDED.shop_name,
                gmv = EXCLUDED.gmv,
                spend_before_tax = EXCLUDED.spend_before_tax,
                spend_after_tax = EXCLUDED.spend_after_tax,
                roas_before_tax = EXCLUDED.roas_before_tax,
                roas_after_tax = EXCLUDED.roas_after_tax,
                order_count = EXCLUDED.order_count,
                cpas_spend = EXCLUDED.cpas_spend,
                shopee_cpc_spend = EXCLUDED.shopee_cpc_spend,
                cancelled_order_count = EXCLUDED.cancelled_order_count,
                cancelled_gmv = EXCLUDED.cancelled_gmv,
                ad_impressions = EXCLUDED.ad_impressions,
                ad_clicks = EXCLUDED.ad_clicks,
                ad_orders = EXCLUDED.ad_orders,
                ad_sales = EXCLUDED.ad_sales,
                updated_at = CURRENT_TIMESTAMP
        `, [shopId, shopName, date, gmv, spendBeforeTax, spendAfterTax, roasBeforeTax, roasAfterTax, orderCount, cpasSpend, shopeeCpcSpend, cancelledOrderCount, cancelledGMV, adImpressions, adClicks, adOrders, adSales]);

        return {
            shopNumber: shopId,
            shopName,
            date,
            status: 'synced',
            wasPresent,
            gmv,
            orders: orderCount,
            spend: spendBeforeTax,
            cancelledOrderCount,
            cancelledGMV
        };
    } catch (e: any) {
        console.error(`[cron/recheck] Shopee Shop ${shopId} on ${date} failed:`, e.message);
        return {
            shopNumber: shopId,
            shopName,
            date,
            status: 'failed',
            wasPresent: false,
            error: e.message,
        };
    }
}

export async function performRecheckSync({
    startDate: customStartDate,
    endDate: customEndDate,
    forceResync = false
}: {
    startDate?: string;
    endDate?: string;
    forceResync?: boolean;
}) {
    const today = getKLToday();
    const startDate = customStartDate || subDaysKL(today, 2);
    const endDate   = customEndDate   || today;

    const dates = generateDateRange(startDate, endDate);
    const shopNumbers = [1, 2, 3, 4];
    
    // Fetch connected Shopee shops
    let shopeeShops: any[] = [];
    try {
        shopeeShops = await getConnectedShopeeShops();
    } catch (err: any) {
        console.error('[cron/recheck] Failed to retrieve Shopee shops:', err.message);
    }

    const startedAt = new Date().toISOString();
    console.log(`[cron/recheck] Starting recheck for ${startDate} → ${endDate} (${dates.length} days, force=${forceResync})`);

    const results: ShopRecheckResult[] = [];
    let synced = 0, skipped = 0, failed = 0;

    // Process dates oldest-first; serialize within each date to avoid API hammering
    for (const date of dates) {
        console.log(`[cron/recheck] Checking date: ${date}`);
        
        // 1. Recheck TikTok Shops
        for (const shopNumber of shopNumbers) {
            const r = await recheckAndSyncShop(shopNumber, date, forceResync);
            results.push(r);
            if (r.status === 'synced')  synced++;
            if (r.status === 'skipped') skipped++;
            if (r.status === 'failed')  failed++;
            // Rate-limit buffer between API calls
            if (r.status === 'synced' || r.status === 'failed') {
                await new Promise(resolve => setTimeout(resolve, 300));
            }
        }

        // 2. Recheck Shopee Shops
        for (const shShop of shopeeShops) {
            const r = await recheckAndSyncShopeeShop(shShop.shop_id, date, forceResync);
            results.push(r);
            if (r.status === 'synced')  synced++;
            if (r.status === 'skipped') skipped++;
            if (r.status === 'failed')  failed++;
            // Rate-limit buffer between API calls
            if (r.status === 'synced' || r.status === 'failed') {
                await new Promise(resolve => setTimeout(resolve, 300));
            }
        }
    }

    const finishedAt = new Date().toISOString();
    const shopsCountPerDay = shopNumbers.length + shopeeShops.length;

    const summary = {
        startDate,
        endDate,
        daysChecked: dates.length,
        shopsPerDay: shopsCountPerDay,
        totalChecked: dates.length * shopsCountPerDay,
        synced,
        skipped,
        failed,
        forceResync,
        startedAt,
        finishedAt,
        results,
    };

    console.log(`[cron/recheck] Done — synced: ${synced}  skipped: ${skipped}  failed: ${failed}`);
    return summary;
}

export async function GET(request: Request) {
    // ── Security ──────────────────────────────────────────────────────────────
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
        return NextResponse.json({ error: 'Server misconfiguration: CRON_SECRET not set' }, { status: 500 });
    }
    if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ── Parameters ───────────────────────────────────────────────────────────
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate') || undefined;
    const endDate   = searchParams.get('endDate')   || undefined;
    const forceResync = searchParams.get('force') === 'true';

    try {
        const summary = await performRecheckSync({ startDate, endDate, forceResync });
        const hasFailures = summary.failed > 0;
        return NextResponse.json(summary, { status: hasFailures ? 207 : 200 });
    } catch (e: any) {
        console.error('[cron/recheck] Execution failed:', e.message);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
