export type ReportSectionKey =
  | 'event_strategy'
  | 'tiktok_strategy'
  | 'shopee_strategy'
  | 'executive_notes';

export interface StrategyInput {
  sectionKey: 'event_strategy' | 'tiktok_strategy' | 'shopee_strategy';
  rightStrategy: string;
  challenge: string;
  nextStrategy: string;
}

export type StrategyMap = Record<
  'event_strategy' | 'tiktok_strategy' | 'shopee_strategy',
  StrategyInput
>;

export interface ExecutiveNotesInput {
  coverSubtitle?: string;
  coverDescription?: string;
  presentationDate?: string;
  consortiumTrajectoryH1?: string;
  consortiumTrajectoryH2?: string;
  himObservation?: string;
  pacingNote?: string;
  reconciliationNote?: string;
  /** Optional monthly Lazada GMV overrides keyed by YYYY-MM since no Lazada table exists in DB */
  lazadaMonthlyGmv?: Record<string, number>;
}

export interface SalesBreakdownItem {
  stream: 'Live' | 'Creative' | 'Affiliate' | 'Others';
  label: string;
  gmv: number;
  target: number;
  /** Percentage of total brand sales (Live + Creative + Affiliate + Others === 100%) */
  shareOfTotalPct: number;
  /** Percentage of 3-department sum (Live + Creative + Affiliate === 100%, matching PDF Slide 5) */
  shareOfDepartmentPct: number;
}

export interface SalesBreakdown {
  month: string;
  brand: 'HIMWELLNESS' | 'ALL';
  totalBrandSales: number;
  totalOrders: number;
  blendedRoasBeforeTax: number;
  blendedRoasAfterTax: number;
  adSpendBeforeTax: number;
  adSpendAfterTax: number;
  tiktokSales: number;
  tiktokSharePct: number;
  tiktokRoasBeforeTax: number;
  shopeeSales: number;
  shopeeSharePct: number;
  shopeeRoasBeforeTax: number;
  nettProfit: number;
  nettProfitMarginPct: number;
  departmentTotalSales: number;
  streams: SalesBreakdownItem[]; // Live, Creative (Marketing), Affiliate, Others -> sums to 100% of totalBrandSales
  stockHealth: {
    fulfilledOrders: number;
    fulfillmentLevelPct: number;
  };
}

export interface MonthlyChannelMetrics {
  monthKey: string;      // e.g. '2026-01'
  monthLabel: string;    // e.g. 'January'
  shortLabel: string;    // e.g. 'JAN'
  tiktokSales: number;
  shopeeSales: number;
  lazadaSales: number;
  totalSales: number;
  tiktokCost: number;    // spend_before_tax
  shopeeCost: number;    // spend_before_tax
  totalCost: number;
  tiktokRoas: number;
  shopeeRoas: number;
  totalRoas: number;
  isPeakSales?: boolean;
  isPeakRoas?: boolean;
}

export interface QuarterlyMilestone {
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'LATEST_MONTH' | 'YTD';
  label: string;
  sales: number;
  shareOfYtdPct: number;
  isPeak?: boolean;
}

export interface BrandMatrixSummary {
  brand: 'ALL' | 'HIMWELLNESS' | 'WEROCA';
  totalSales: number;
  totalCost: number;
  blendedRoas: number;
  consortiumSharePct: number;
  peakMonth: {
    monthLabel: string;
    sales: number;
    roas: number;
  };
  peakRoasMonth: {
    monthLabel: string;
    roas: number;
  };
  latestMonth: {
    monthLabel: string;
    sales: number;
    cost: number;
    roas: number;
  };
  monthlyRows: MonthlyChannelMetrics[];
  quarterlyMilestones: QuarterlyMilestone[];
}

export interface TargetPacingData {
  rangeLabel: string;
  startDate: string;
  endDate: string;
  actualMtdSales: number;
  monthlyTarget: number;
  attainmentPct: number;
  transactionVolume: number;
  nettProfit: number;
  profitMarginPct: number;
  blendedRoasBeforeTax: number;
  blendedRoasAfterTax: number;
  tiktok: {
    gmv: number;
    spendBeforeTax: number;
    spendAfterTax: number;
    roasBeforeTax: number;
    roasAfterTax: number;
  };
  shopee: {
    gmv: number;
    spendBeforeTax: number;
    spendAfterTax: number;
    roasBeforeTax: number;
    roasAfterTax: number;
  };
}

export interface ReportEventCard {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  dateBadge: string;
  gmvRevenue: number;
  netProfit: number;
  profitMarginPct: number;
  targetAmount: number;
  achievementPct: number;
  adSpend: number;
  roas: number;
  orders: number;
  aov: number;
  topSku: {
    code: string;
    units: number;
  } | null;
}

export interface ReportData {
  rangeStart: string;
  rangeEnd: string;
  streamMonth: string;
  pacingStart: string;
  pacingEnd: string;
  consortium: BrandMatrixSummary;
  him: BrandMatrixSummary;
  weroca: BrandMatrixSummary;
  salesBreakdown: SalesBreakdown;
  targetPacing: TargetPacingData;
  events: {
    items: ReportEventCard[];
    totalNetProfit: number;
    totalGmv: number;
  };
  warnings: string[]; // Populated if any Promise.allSettled branch degraded gracefully
}

export interface SavedReport {
  id: string;
  title: string;
  subtitle: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  userId: number | null;
  rangeStart: string;
  rangeEnd: string;
  streamMonth: string | null;
  pacingStart: string | null;
  pacingEnd: string | null;
  eventIds: string[];
  status: 'draft' | 'published';
  strategies: StrategyMap;
  executiveNotes: ExecutiveNotesInput;
}

export interface SaveReportPayload {
  title: string;
  subtitle?: string;
  rangeStart: string;
  rangeEnd: string;
  streamMonth?: string;
  pacingStart?: string;
  pacingEnd?: string;
  eventIds?: string[];
  status?: 'draft' | 'published';
  strategies: StrategyMap;
  executiveNotes?: ExecutiveNotesInput;
}

export const DEFAULT_STRATEGIES: StrategyMap = {
  event_strategy: {
    sectionKey: 'event_strategy',
    rightStrategy:
      'Concentrated mega-campaign ad scaling 48 hours pre-event with bundled high-margin SKUs (KP30 / Cafe / Coffee combos) and synchronized Live Host marathon shifts during peak payday windows.',
    challenge:
      'Rising CPM inflation during double-digit platform mega-days and stock buffer pressure on top-velocity SKUs during final 6 hours of campaign peaks.',
    nextStrategy:
      'Lock in early-bird affiliate seeding 7 days prior to event launch, implement dynamic ROAS floor guardrails per 4-hour block, and pre-allocate safety stock for top 3 hero SKUs.',
  },
  tiktok_strategy: {
    sectionKey: 'tiktok_strategy',
    rightStrategy:
      'Dual-engine growth combining high-converting Live Host studio sessions with GMV Max Product & Live automation, maintaining strong creative refresh velocity from internal marketing handles.',
    challenge:
      '16% combined tax impact (8% SST + 8% WHT) compresses post-tax ROAS margins when ad spend scales aggressively on cold-audience video creatives.',
    nextStrategy:
      'Shift 20% of top-of-funnel spend toward high-retention hook variations, optimize GMV Max target ROI thresholds to account for 1.16x post-tax multiplier, and scale top affiliate creators on commission-only tiers.',
  },
  shopee_strategy: {
    sectionKey: 'shopee_strategy',
    rightStrategy:
      'High-intent search capture via Shopee CPC keywords and CPAS retargeting paired with store-wide voucher laddering to maximize repeat buyer AOV and conversion rate.',
    challenge:
      'Lower organic discovery traffic outside payday and double-date spike windows compared to social-first video discovery channels.',
    nextStrategy:
      'Expand Shopee Video & Shopee Live voucher incentives, tighten keyword bidding on non-converting broad terms, and cross-sell loyalty bundles to existing HIM Wellness repeat customers.',
  },
};

export const DEFAULT_EXECUTIVE_NOTES: ExecutiveNotesInput = {
  coverSubtitle: 'Consortium Performance, Channel Matrix & Strategic Execution',
  coverDescription:
    'Comprehensive multi-brand revenue intelligence covering Marketplace Total, HIM Wellness, and WEROCA across TikTok Shop, Shopee, and Lazada, alongside Department Stream Attribution, Target Pacing, Campaign Peaks, and Strategic Overlays.',
  presentationDate: new Date().toISOString().slice(0, 10),
  consortiumTrajectoryH1:
    'H1 established baseline multi-channel traction across TikTok Shop and Shopee with disciplined customer acquisition cost and steady month-over-month GMV expansion.',
  consortiumTrajectoryH2:
    'H2 accelerated consortium scale through synchronized mega-campaign execution, Live + Affiliate stream synergy, and high-margin hero SKU bundling.',
  himObservation:
    'TikTok Shop remains the primary volume driver for HIM Wellness while Shopee delivers resilient high-ROAS repeat purchase conversion.',
  pacingNote:
    'Post-tax ROAS incorporates 8% SST + 8% WHT (1.16x ad spend multiplier). Target pacing tracks live MTD GMV against monthly board target.',
  reconciliationNote:
    'Total Brand Sales reconciles 100% across Live, Creative, Affiliate, and unattributed store organic/direct traffic (Others).',
  lazadaMonthlyGmv: {},
};
