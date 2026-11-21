'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  Award,
  Layers,
  Target,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  PackageCheck,
  Sparkles,
  ShieldCheck,
  BarChart3,
  ShoppingBag,
  Radio,
  Flame,
} from 'lucide-react';
import type {
  ReportData,
  StrategyInput,
  ExecutiveNotesInput,
  MonthlyChannelMetrics,
  QuarterlyMilestone,
  SalesBreakdownItem,
  ReportEventCard,
} from '@/types/reports';

export interface ReportPreviewProps {
  title: string;
  data: ReportData;
  strategies: Record<
    'event_strategy' | 'tiktok_strategy' | 'shopee_strategy',
    StrategyInput
  >;
  executiveNotes: ExecutiveNotesInput;
  streamBasis?: 'total' | 'department';
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

function formatRM(value: number, decimals = 0): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  return `RM ${safeVal.toLocaleString('en-MY', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatCompactRM(value: number): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  if (Math.abs(safeVal) >= 1_000_000) {
    return `RM ${(safeVal / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(safeVal) >= 1_000) {
    return `RM ${(safeVal / 1_000).toFixed(1)}K`;
  }
  return formatRM(safeVal, 0);
}

function formatRoas(value: number): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  return `${safeVal.toFixed(2)}x`;
}

function formatPct(value: number, decimals = 1): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  return `${safeVal.toFixed(decimals)}%`;
}

function parseBulletLines(text: string): string[] {
  if (!text || !text.trim()) {
    return ['No strategic notes entered for this section yet.'];
  }
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : [text.trim()];
}

interface SlideShellProps {
  pageNumber: number;
  totalPages?: number;
  sectionBadge: string;
  title: string;
  subtitle?: string;
  brandTheme?: 'consortium' | 'him' | 'weroca' | 'strategy';
  children: React.ReactNode;
}

function SlideShell({
  pageNumber,
  totalPages = 10,
  sectionBadge,
  title,
  subtitle,
  brandTheme = 'consortium',
  children,
}: SlideShellProps): React.JSX.Element {
  const themeStyles: Record<
    NonNullable<SlideShellProps['brandTheme']>,
    { accentBg: string; accentText: string; badgeBg: string; topBar: string }
  > = {
    consortium: {
      accentBg: 'bg-[#004aad]',
      accentText: 'text-[#004aad]',
      badgeBg: 'bg-blue-50 text-[#004aad] border-blue-200',
      topBar: 'from-[#004aad] via-blue-600 to-indigo-700',
    },
    him: {
      accentBg: 'bg-[#004aad]',
      accentText: 'text-[#004aad]',
      badgeBg: 'bg-blue-50 text-[#004aad] border-blue-200',
      topBar: 'from-[#004aad] via-blue-700 to-sky-600',
    },
    weroca: {
      accentBg: 'bg-[#7c3aed]',
      accentText: 'text-[#7c3aed]',
      badgeBg: 'bg-purple-50 text-[#7c3aed] border-purple-200',
      topBar: 'from-[#7c3aed] via-purple-600 to-fuchsia-600',
    },
    strategy: {
      accentBg: 'bg-slate-900',
      accentText: 'text-slate-900',
      badgeBg: 'bg-slate-100 text-slate-800 border-slate-300',
      topBar: 'from-slate-900 via-[#004aad] to-indigo-700',
    },
  };

  const currentTheme = themeStyles[brandTheme];

  return (
    <section
      data-slide-page={String(pageNumber)}
      className="report-slide-page relative w-[1280px] h-[720px] bg-[#f8fafc] text-slate-900 rounded-xl shadow-lg border border-slate-200/90 overflow-hidden flex flex-col justify-between select-text shrink-0"
    >
      {/* Top Brand Accent Bar */}
      <div className={`h-2 w-full bg-gradient-to-r ${currentTheme.topBar}`} />

      {/* Header */}
      <header className="px-8 pt-4 pb-2.5 bg-white border-b border-slate-200/80 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${currentTheme.badgeBg}`}
            >
              {sectionBadge}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              HIMWELLNESS &amp; CONSORTIUM EXECUTIVE INTELLIGENCE
            </span>
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 mt-0.5 truncate">
            {title}
          </h2>
        </div>
        {subtitle && (
          <div className="text-right shrink-0">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              Analysis Window
            </div>
            <div className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-md border border-slate-200">
              {subtitle}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <div className="flex-1 px-8 py-3.5 overflow-hidden flex flex-col justify-between">
        {children}
      </div>

      {/* Footer */}
      <footer className="px-8 py-2 bg-white border-t border-slate-200/80 flex items-center justify-between text-[10px] text-slate-500 font-medium">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700">Himwellness Sdn Bhd</span>
          <span>•</span>
          <span>STRICTLY CONFIDENTIAL — BOARD &amp; EXECUTIVE MANAGEMENT</span>
        </div>
        <div className="flex items-center gap-3">
          <span>Automated Management Report Generator</span>
          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
            Slide {pageNumber} / {totalPages}
          </span>
        </div>
      </footer>
    </section>
  );
}

interface StrategySlideOverlayProps {
  pageNumber: number;
  sectionBadge: string;
  title: string;
  subtitle: string;
  brandTheme: 'consortium' | 'him' | 'weroca' | 'strategy';
  kpiSummary: Array<{
    label: string;
    value: string;
    subtext: string;
    tone?: 'blue' | 'emerald' | 'purple' | 'amber';
  }>;
  strategy: StrategyInput;
  channelCallout: string;
}

function StrategyOverlaySlide({
  pageNumber,
  sectionBadge,
  title,
  subtitle,
  brandTheme,
  kpiSummary,
  strategy,
  channelCallout,
}: StrategySlideOverlayProps): React.JSX.Element {
  const rightBullets = parseBulletLines(strategy.rightStrategy);
  const challengeBullets = parseBulletLines(strategy.challenge);
  const nextBullets = parseBulletLines(strategy.nextStrategy);

  return (
    <SlideShell
      pageNumber={pageNumber}
      sectionBadge={sectionBadge}
      title={title}
      subtitle={subtitle}
      brandTheme={brandTheme}
    >
      <div className="flex flex-col h-full justify-between gap-3.5">
        {/* Top KPI Telemetry Context Bar */}
        <div className="grid grid-cols-4 gap-3">
          {kpiSummary.map((kpi, idx) => {
            const toneClasses = {
              blue: 'border-l-4 border-l-[#004aad] bg-white',
              emerald: 'border-l-4 border-l-emerald-600 bg-white',
              purple: 'border-l-4 border-l-[#7c3aed] bg-white',
              amber: 'border-l-4 border-l-amber-500 bg-white',
            }[kpi.tone ?? 'blue'];

            return (
              <div
                key={idx}
                className={`rounded-lg border border-slate-200 p-3 shadow-xs ${toneClasses}`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {kpi.label}
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                  {kpi.value}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {kpi.subtext}
                </div>
              </div>
            );
          })}
        </div>

        {/* 3 Qualitative Strategy Columns */}
        <div className="grid grid-cols-3 gap-4 flex-1 min-h-0">
          {/* Pillar 1: Right Strategy */}
          <div className="rounded-xl bg-white border border-emerald-200 shadow-xs flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 bg-emerald-50/90 border-b border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                  1. Right Strategy (What Worked)
                </span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                WINNING PLAYS
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                {rightBullets.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-slate-100 text-[10px] text-emerald-700 font-semibold">
                Validated against actual period GMV &amp; ROAS telemetry
              </div>
            </div>
          </div>

          {/* Pillar 2: Challenges */}
          <div className="rounded-xl bg-white border border-rose-200 shadow-xs flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 bg-rose-50/90 border-b border-rose-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-rose-900">
                  2. Key Challenges &amp; Friction
                </span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                RISK &amp; CONSTRAINTS
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                {challengeBullets.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-600 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-slate-100 text-[10px] text-rose-700 font-semibold">
                Requires cost discipline &amp; operational mitigation
              </div>
            </div>
          </div>

          {/* Pillar 3: Next Strategy */}
          <div className="rounded-xl bg-white border border-blue-200 shadow-xs flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 bg-blue-50/90 border-b border-blue-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#004aad]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#004aad]">
                  3. Next Strategy (Action Plan)
                </span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#004aad]">
                FORWARD ROADMAP
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                {nextBullets.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#004aad] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-slate-100 text-[10px] text-[#004aad] font-semibold">
                Immediate execution priorities for upcoming cycle
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Executive Alignment Callout */}
        <div className="rounded-lg bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-sky-400 shrink-0" />
            <span className="text-xs font-semibold">{channelCallout}</span>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-slate-300 font-bold">
            Management Strategy Overlay
          </span>
        </div>
      </div>
    </SlideShell>
  );
}

export function ReportPreview({
  title,
  data,
  strategies,
  executiveNotes,
  streamBasis = 'total',
  containerRef,
}: ReportPreviewProps): React.JSX.Element {
  const { consortium, him, weroca, salesBreakdown, targetPacing, events } = data;

  // Apply optional Lazada monthly overrides on Slide 3 if provided by user
  const himRowsWithOverrides: MonthlyChannelMetrics[] = him.monthlyRows.map(
    (row) => {
      const overrideVal = executiveNotes.lazadaMonthlyGmv?.[row.monthKey];
      const lazadaSales =
        typeof overrideVal === 'number' && Number.isFinite(overrideVal)
          ? overrideVal
          : row.lazadaSales;
      const totalSales = row.tiktokSales + row.shopeeSales + lazadaSales;
      const totalRoas = row.totalCost > 0 ? totalSales / row.totalCost : 0;
      return {
        ...row,
        lazadaSales,
        totalSales,
        totalRoas,
      };
    }
  );

  const himTotalLazada = himRowsWithOverrides.reduce(
    (sum, r) => sum + r.lazadaSales,
    0
  );
  const himTotalTikTok = himRowsWithOverrides.reduce(
    (sum, r) => sum + r.tiktokSales,
    0
  );
  const himTotalShopee = himRowsWithOverrides.reduce(
    (sum, r) => sum + r.shopeeSales,
    0
  );
  const himTotalSalesAdjusted =
    himTotalTikTok + himTotalShopee + himTotalLazada;
  const himBlendedRoasAdjusted =
    him.totalCost > 0 ? himTotalSalesAdjusted / him.totalCost : him.blendedRoas;

  const werocaTotalTikTok = weroca.monthlyRows.reduce(
    (sum, r) => sum + r.tiktokSales,
    0
  );
  const werocaTotalShopee = weroca.monthlyRows.reduce(
    (sum, r) => sum + r.shopeeSales,
    0
  );
  const werocaTotalTikTokCost = weroca.monthlyRows.reduce(
    (sum, r) => sum + r.tiktokCost,
    0
  );
  const werocaTotalShopeeCost = weroca.monthlyRows.reduce(
    (sum, r) => sum + r.shopeeCost,
    0
  );

  const chartData = consortium.monthlyRows.map((row) => ({
    name: row.shortLabel || row.monthLabel.slice(0, 3).toUpperCase(),
    sales: Math.round(row.totalSales),
    cost: Math.round(row.totalCost),
    roas: Number(row.totalRoas.toFixed(2)),
    isPeak: Boolean(row.isPeakSales),
  }));

  const findStream = (
    key: SalesBreakdownItem['stream']
  ): SalesBreakdownItem => {
    const found = salesBreakdown.streams.find((s) => s.stream === key);
    return (
      found ?? {
        stream: key,
        label: key,
        gmv: 0,
        target: 0,
        shareOfTotalPct: 0,
        shareOfDepartmentPct: 0,
      }
    );
  };

  const liveStream = findStream('Live');
  const affiliateStream = findStream('Affiliate');
  const creativeStream = findStream('Creative');
  const othersStream = findStream('Others');

  // Ensure 4 campaign slots for Slide 7
  const campaignCards: ReportEventCard[] =
    events.items.length > 0
      ? events.items.slice(0, 4)
      : [
          {
            id: 'placeholder-1',
            name: 'No Campaign Events Selected',
            startDate: data.rangeStart,
            endDate: data.rangeEnd,
            dateBadge: `${data.rangeStart} – ${data.rangeEnd}`,
            gmvRevenue: 0,
            netProfit: 0,
            profitMarginPct: 0,
            targetAmount: 0,
            achievementPct: 0,
            adSpend: 0,
            roas: 0,
            orders: 0,
            aov: 0,
            topSku: null,
          },
        ];

  return (
    <div
      ref={containerRef}
      className="w-full overflow-x-auto pb-6 scrollbar-thin"
    >
      <div className="flex flex-col items-center gap-6 min-w-[1280px] mx-auto">
        {/* ================================================================
            SLIDE 1: EXECUTIVE COVER SLIDE
        ================================================================ */}
        <section
          data-slide-page="1"
          className="report-slide-page relative w-[1280px] h-[720px] bg-gradient-to-br from-slate-950 via-[#041e42] to-[#004aad] text-white rounded-xl shadow-lg overflow-hidden flex flex-col justify-between p-12 select-text shrink-0"
        >
          {/* Decorative Grid & Glow */}
          <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-purple-500/15 blur-3xl" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between border-b border-white/15 pb-6">
            <div className="flex items-center gap-3">
              <span className="px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-extrabold tracking-widest uppercase text-sky-300">
                HIMWELLNESS &amp; CONSORTIUM
              </span>
              <span className="text-xs font-bold tracking-widest uppercase text-slate-300">
                EXECUTIVE INTELLIGENCE REPORT
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 bg-amber-400/10 border border-amber-400/30 px-3 py-1 rounded-md">
              <ShieldCheck className="h-4 w-4" />
              <span>STRICTLY CONFIDENTIAL</span>
            </div>
          </div>

          {/* Center Hero Title & Narrative */}
          <div className="relative z-10 my-auto max-w-4xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-sky-500/20 border border-sky-400/30 text-sky-200 text-xs font-bold uppercase tracking-wider">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>
                Overview Window: {data.rangeStart} to {data.rangeEnd} • Stream
                Month: {data.streamMonth}
              </span>
            </div>

            <h1 className="text-5xl font-black tracking-tight leading-[1.1] text-white">
              {title || 'Executive Report: Sales & Marketing'}
            </h1>

            <p className="text-xl font-semibold text-sky-200">
              {executiveNotes.coverSubtitle ||
                'Multi-Brand Marketplace Matrix, Department Stream Attribution & Strategic Execution'}
            </p>

            <p className="text-sm text-slate-200/90 leading-relaxed max-w-3xl">
              {executiveNotes.coverDescription ||
                'Consolidated performance review across HIM Wellness and WEROCA covering TikTok Shop, Shopee, and Lazada, complete with Department Stream Reconciliation (Live, Creative, Affiliate, Others = 100%), Post-Tax ROAS Pacing, Campaign Peaks, and Management Strategy Overlays.'}
            </p>

            {/* Executive Snapshot Strip on Cover */}
            <div className="grid grid-cols-4 gap-4 pt-4">
              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <div className="text-[11px] uppercase tracking-wider text-sky-200 font-bold">
                  Consortium Total GMV
                </div>
                <div className="text-2xl font-black text-white mt-1">
                  {formatRM(consortium.totalSales)}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  Blended ROAS: {formatRoas(consortium.blendedRoas)}
                </div>
              </div>

              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <div className="text-[11px] uppercase tracking-wider text-sky-200 font-bold">
                  HIM Wellness Share
                </div>
                <div className="text-2xl font-black text-white mt-1">
                  {formatRM(himTotalSalesAdjusted)}
                </div>
                <div className="text-xs text-sky-300 font-semibold mt-0.5">
                  {formatPct(him.consortiumSharePct)} of Consortium
                </div>
              </div>

              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <div className="text-[11px] uppercase tracking-wider text-purple-200 font-bold">
                  WEROCA Share
                </div>
                <div className="text-2xl font-black text-white mt-1">
                  {formatRM(weroca.totalSales)}
                </div>
                <div className="text-xs text-purple-300 font-semibold mt-0.5">
                  {formatPct(weroca.consortiumSharePct)} of Consortium
                </div>
              </div>

              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <div className="text-[11px] uppercase tracking-wider text-emerald-200 font-bold">
                  Pacing Window GMV
                </div>
                <div className="text-2xl font-black text-white mt-1">
                  {formatRM(targetPacing.actualMtdSales)}
                </div>
                <div className="text-xs text-emerald-300 font-semibold mt-0.5">
                  {targetPacing.rangeLabel} ({formatPct(targetPacing.attainmentPct)}{' '}
                  of Target)
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Metadata Footer */}
          <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5 text-xs text-slate-300">
            <div className="flex items-center gap-6">
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px] block">
                  Prepared Entity
                </span>
                <span className="font-bold text-white">Himwellness Sdn Bhd</span>
              </div>
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px] block">
                  Presentation Date
                </span>
                <span className="font-bold text-white">
                  {executiveNotes.presentationDate || data.rangeEnd}
                </span>
              </div>
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px] block">
                  Pacing &amp; Tax Basis
                </span>
                <span className="font-bold text-white">
                  {data.pacingStart} – {data.pacingEnd} (1.16x Post-Tax SST+WHT)
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="px-3 py-1 rounded bg-white/10 text-white font-bold">
                Slide 1 / 10
              </span>
            </div>
          </div>
        </section>

        {/* ================================================================
            SLIDE 2: MARKETPLACE TOTAL — MONTHLY SALES, COST & ROAS
        ================================================================ */}
        <SlideShell
          pageNumber={2}
          sectionBadge="Section 01 • Consortium Overview"
          title="Marketplace Total — Monthly Sales, Cost & ROAS"
          subtitle={`${data.rangeStart} to ${data.rangeEnd}`}
          brandTheme="consortium"
        >
          <div className="flex flex-col h-full justify-between gap-3">
            {/* 4 Top KPI Cards */}
            <div className="grid grid-cols-4 gap-3">
              <div className="rounded-lg bg-white border border-slate-200 p-3 shadow-xs border-l-4 border-l-[#004aad]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Total Consortium Sales
                  </span>
                  <TrendingUp className="h-3.5 w-3.5 text-[#004aad]" />
                </div>
                <div className="text-xl font-black text-slate-900 mt-0.5">
                  {formatRM(consortium.totalSales)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  100.0% Combined HIM + Weroca ({consortium.monthlyRows.length}{' '}
                  months)
                </div>
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-3 shadow-xs border-l-4 border-l-indigo-600">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Total Marketing Cost
                  </span>
                  <Layers className="h-3.5 w-3.5 text-indigo-600" />
                </div>
                <div className="text-xl font-black text-slate-900 mt-0.5">
                  {formatRM(consortium.totalCost)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Before-tax ad spend across TikTok &amp; Shopee
                </div>
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-3 shadow-xs border-l-4 border-l-emerald-600">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Peak Monthly Sales
                  </span>
                  <Award className="h-3.5 w-3.5 text-emerald-600" />
                </div>
                <div className="text-xl font-black text-emerald-700 mt-0.5">
                  {formatRM(consortium.peakMonth.sales)}
                </div>
                <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                  {consortium.peakMonth.monthLabel} (
                  {formatRoas(consortium.peakMonth.roas)} ROAS)
                </div>
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-3 shadow-xs border-l-4 border-l-amber-500">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Blended Overall ROAS
                  </span>
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div className="text-xl font-black text-slate-900 mt-0.5">
                  {formatRoas(consortium.blendedRoas)}
                </div>
                <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                  Peak ROI: {consortium.peakRoasMonth.monthLabel} (
                  {formatRoas(consortium.peakRoasMonth.roas)})
                </div>
              </div>
            </div>

            {/* Middle Split: Left Consolidated Table, Right Chart + Trajectory */}
            <div className="grid grid-cols-12 gap-4 flex-1 min-h-0">
              {/* Left 6 Cols: Monthly Breakdown Table */}
              <div className="col-span-6 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-900 text-white flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Consolidated Monthly Breakdown
                  </span>
                  <span className="text-[10px] text-sky-300 font-semibold">
                    All Marketplaces (RM)
                  </span>
                </div>
                <div className="flex-1 overflow-hidden">
                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 font-bold uppercase text-[10px]">
                        <th className="py-1.5 px-3 text-left">Month</th>
                        <th className="py-1.5 px-3 text-right">Sales (RM)</th>
                        <th className="py-1.5 px-3 text-right">Cost (RM)</th>
                        <th className="py-1.5 px-3 text-right">ROAS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {consortium.monthlyRows.slice(0, 12).map((row) => (
                        <tr
                          key={row.monthKey}
                          className={
                            row.isPeakSales
                              ? 'bg-emerald-50/90 font-bold text-slate-900'
                              : 'hover:bg-slate-50/80 text-slate-700'
                          }
                        >
                          <td className="py-1 px-3 flex items-center gap-1.5">
                            <span>{row.monthLabel}</span>
                            {row.isPeakSales && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-white text-[9px] font-extrabold uppercase">
                                PEAK
                              </span>
                            )}
                            {row.isPeakRoas && !row.isPeakSales && (
                              <span className="px-1.5 py-0.2 rounded bg-blue-600 text-white text-[9px] font-extrabold uppercase">
                                TOP ROI
                              </span>
                            )}
                          </td>
                          <td className="py-1 px-3 text-right tabular-nums">
                            {formatRM(row.totalSales)}
                          </td>
                          <td className="py-1 px-3 text-right tabular-nums text-slate-600">
                            {formatRM(row.totalCost)}
                          </td>
                          <td className="py-1 px-3 text-right tabular-nums font-bold text-[#004aad]">
                            {formatRoas(row.totalRoas)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-900 text-white font-extrabold text-xs">
                        <td className="py-2 px-3">TOTAL / BLENDED</td>
                        <td className="py-2 px-3 text-right tabular-nums">
                          {formatRM(consortium.totalSales)}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums">
                          {formatRM(consortium.totalCost)}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums text-emerald-400">
                          {formatRoas(consortium.blendedRoas)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Right 6 Cols: BarChart + Trajectory & Efficiency Summary */}
              <div className="col-span-6 flex flex-col justify-between gap-3 min-h-0">
                {/* Recharts Monthly Sales Trend */}
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 shadow-xs flex-1 flex flex-col min-h-0">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                        Monthly Sales Trajectory (RM)
                      </h3>
                      <p className="text-[10px] text-slate-500">
                        Emerald bar highlights peak revenue month (
                        {consortium.peakMonth.monthLabel})
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                      Peak: {formatCompactRM(consortium.peakMonth.sales)}
                    </span>
                  </div>
                  <div className="flex-1 w-full min-h-[175px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e2e8f0"
                        />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 10, fill: '#475569', fontWeight: 600 }}
                          axisLine={{ stroke: '#cbd5e1' }}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={(val: number) =>
                            val >= 1_000_000
                              ? `${(val / 1_000_000).toFixed(1)}M`
                              : `${Math.round(val / 1_000)}k`
                          }
                          tick={{ fontSize: 10, fill: '#475569' }}
                          axisLine={false}
                          tickLine={false}
                          width={46}
                        />
                        <Tooltip
                          formatter={(
                            value:
                              | number
                              | string
                              | readonly (number | string)[]
                              | undefined
                          ) => [
                            formatRM(
                              Number(
                                Array.isArray(value) ? value[0] : (value ?? 0)
                              )
                            ),
                            'Sales',
                          ]}
                          contentStyle={{
                            fontSize: '11px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                          }}
                        />
                        <Bar
                          dataKey="sales"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={false}
                        >
                          {chartData.map((entry, idx) => (
                            <Cell
                              key={`cell-${idx}`}
                              fill={entry.isPeak ? '#059669' : '#004aad'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Trajectory & Efficiency Summary Card */}
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#004aad]">
                      Trajectory &amp; Efficiency Summary
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      Latest ({consortium.latestMonth.monthLabel}):{' '}
                      {formatRM(consortium.latestMonth.sales)} @{' '}
                      {formatRoas(consortium.latestMonth.roas)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                      <div className="font-bold text-slate-800 text-[10px] uppercase tracking-wider mb-0.5">
                        H1 Baseline &amp; Momentum
                      </div>
                      <p className="text-slate-600 leading-snug line-clamp-3">
                        {executiveNotes.consortiumTrajectoryH1 ||
                          'Consistent multi-channel baseline established across TikTok Shop and Shopee with disciplined customer acquisition cost.'}
                      </p>
                    </div>
                    <div className="p-2 rounded-lg bg-blue-50/60 border border-blue-200/80">
                      <div className="font-bold text-[#004aad] text-[10px] uppercase tracking-wider mb-0.5">
                        H2 Scale &amp; Peak Efficiency
                      </div>
                      <p className="text-slate-700 leading-snug line-clamp-3">
                        {executiveNotes.consortiumTrajectoryH2 ||
                          'Accelerated revenue velocity through synchronized double-digit campaign peaks and high-converting Live + Affiliate streams.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SlideShell>

        {/* ================================================================
            SLIDE 3: CONSORTIUM MARKETPLACE — HIM WELLNESS
        ================================================================ */}
        <SlideShell
          pageNumber={3}
          sectionBadge="Section 02 • Brand Matrix: HIM Wellness"
          title="Consortium Marketplace — Him Wellness"
          subtitle={`Consortium Share: ${formatPct(him.consortiumSharePct)}`}
          brandTheme="him"
        >
          <div className="flex flex-col h-full justify-between gap-2.5">
            {/* 4 Top KPI Cards */}
            <div className="grid grid-cols-4 gap-3">
              <div className="rounded-lg bg-white border border-slate-200 p-2.5 shadow-xs border-l-4 border-l-[#004aad]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Total HIM Wellness Sales
                </div>
                <div className="text-lg font-black text-slate-900 mt-0.5">
                  {formatRM(himTotalSalesAdjusted)}
                </div>
                <div className="text-[11px] font-semibold text-[#004aad]">
                  {formatPct(him.consortiumSharePct)} of Consortium Total
                </div>
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-2.5 shadow-xs border-l-4 border-l-emerald-600">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Peak Monthly Sales
                </div>
                <div className="text-lg font-black text-emerald-700 mt-0.5">
                  {formatRM(him.peakMonth.sales)}
                </div>
                <div className="text-[11px] text-slate-600 font-medium">
                  Achieved in {him.peakMonth.monthLabel} (
                  {formatRoas(him.peakMonth.roas)})
                </div>
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-2.5 shadow-xs border-l-4 border-l-indigo-600">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Blended Peak ROI
                </div>
                <div className="text-lg font-black text-slate-900 mt-0.5">
                  {formatRoas(him.peakRoasMonth.roas)}
                </div>
                <div className="text-[11px] text-slate-600 font-medium">
                  {him.peakRoasMonth.monthLabel} • Overall:{' '}
                  {formatRoas(himBlendedRoasAdjusted)}
                </div>
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-2.5 shadow-xs border-l-4 border-l-sky-500">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Latest Month ({him.latestMonth.monthLabel})
                </div>
                <div className="text-lg font-black text-slate-900 mt-0.5">
                  {formatRM(him.latestMonth.sales)}
                </div>
                <div className="text-[11px] text-slate-600 font-medium">
                  Spend: {formatRM(him.latestMonth.cost)} • ROAS:{' '}
                  {formatRoas(him.latestMonth.roas)}
                </div>
              </div>
            </div>

            {/* Channel Table for TikTok, Shopee, Lazada */}
            <div className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden flex-1 flex flex-col min-h-0">
              <div className="px-4 py-1.5 bg-[#004aad] text-white flex items-center justify-between text-xs font-bold">
                <span>
                  HIM Wellness Multi-Channel Revenue &amp; Efficiency Matrix (TikTok
                  • Shopee • Lazada)
                </span>
                <span className="text-[10px] text-sky-200">
                  Shops: Him.DrSamhan, HIM CLINIC &amp; Official Shopee Mall/Stores
                </span>
              </div>
              <div className="flex-1 overflow-hidden">
                <table className="w-full text-[10.5px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold uppercase text-[9.5px]">
                      <th className="py-1 px-2.5 text-left">Month</th>
                      <th className="py-1 px-2.5 text-right">TikTok Sales</th>
                      <th className="py-1 px-2.5 text-right">Shopee Sales</th>
                      <th className="py-1 px-2.5 text-right">Lazada Sales</th>
                      <th className="py-1 px-2.5 text-right bg-blue-50/70 text-[#004aad]">
                        Total HIM Sales
                      </th>
                      <th className="py-1 px-2.5 text-right">Total Ad Cost</th>
                      <th className="py-1 px-2.5 text-right">Blended ROAS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {himRowsWithOverrides.slice(0, 11).map((row) => (
                      <tr
                        key={row.monthKey}
                        className={
                          row.isPeakSales
                            ? 'bg-emerald-50/90 font-bold text-slate-900'
                            : 'text-slate-700'
                        }
                      >
                        <td className="py-1 px-2.5 flex items-center gap-1.5">
                          <span>{row.monthLabel}</span>
                          {row.isPeakSales && (
                            <span className="px-1 py-0.2 rounded bg-emerald-600 text-white text-[8px] font-bold uppercase">
                              PEAK
                            </span>
                          )}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums">
                          {formatRM(row.tiktokSales)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums">
                          {formatRM(row.shopeeSales)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums text-slate-500">
                          {formatRM(row.lazadaSales)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums font-bold bg-blue-50/40 text-slate-900">
                          {formatRM(row.totalSales)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums text-slate-600">
                          {formatRM(row.totalCost)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums font-bold text-[#004aad]">
                          {formatRoas(row.totalRoas)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900 text-white font-extrabold text-[11px]">
                      <td className="py-1.5 px-2.5">TOTAL / BLENDED</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">
                        {formatRM(himTotalTikTok)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">
                        {formatRM(himTotalShopee)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">
                        {formatRM(himTotalLazada)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums text-sky-300">
                        {formatRM(himTotalSalesAdjusted)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">
                        {formatRM(him.totalCost)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums text-emerald-400">
                        {formatRoas(himBlendedRoasAdjusted)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Key Multi-Channel Observation Banner */}
            <div className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-1.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-[#004aad] text-white text-[10px] font-bold uppercase shrink-0">
                  Key Multi-Channel Observation
                </span>
                <span className="text-slate-700 font-medium truncate">
                  {executiveNotes.himObservation ||
                    'TikTok Shop drives primary top-line velocity while Shopee sustains high-margin repeat buyer conversion.'}
                </span>
              </div>
              <span className="text-[10px] font-bold text-[#004aad] shrink-0 ml-2">
                TikTok:{' '}
                {formatPct(
                  himTotalSalesAdjusted > 0
                    ? (himTotalTikTok / himTotalSalesAdjusted) * 100
                    : 0
                )}{' '}
                • Shopee:{' '}
                {formatPct(
                  himTotalSalesAdjusted > 0
                    ? (himTotalShopee / himTotalSalesAdjusted) * 100
                    : 0
                )}
              </span>
            </div>

            {/* Quarterly Milestones Row (Q1, Q2, Q3, Latest/Q4, YTD) */}
            <div className="grid grid-cols-5 gap-2.5">
              {him.quarterlyMilestones.slice(0, 5).map((qm: QuarterlyMilestone) => (
                <div
                  key={qm.quarter}
                  className={`rounded-lg px-3 py-2 border ${
                    qm.quarter === 'YTD'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : qm.isPeak
                        ? 'bg-emerald-50 border-emerald-300 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider ${
                        qm.quarter === 'YTD' ? 'text-sky-300' : 'text-slate-500'
                      }`}
                    >
                      {qm.label}
                    </span>
                    <span
                      className={`text-[10px] font-bold ${
                        qm.quarter === 'YTD'
                          ? 'text-emerald-300'
                          : 'text-[#004aad]'
                      }`}
                    >
                      {formatPct(qm.shareOfYtdPct)}
                    </span>
                  </div>
                  <div className="text-sm font-black mt-0.5">
                    {formatRM(qm.sales)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SlideShell>

        {/* ================================================================
            SLIDE 4: CONSORTIUM MARKETPLACE — WEROCA
        ================================================================ */}
        <SlideShell
          pageNumber={4}
          sectionBadge="Section 03 • Brand Matrix: WEROCA"
          title="Consortium Marketplace — Weroca"
          subtitle={`Consortium Share: ${formatPct(weroca.consortiumSharePct)}`}
          brandTheme="weroca"
        >
          <div className="flex flex-col h-full justify-between gap-2.5">
            {/* 4 Top KPI Cards */}
            <div className="grid grid-cols-4 gap-3">
              <div className="rounded-lg bg-white border border-slate-200 p-2.5 shadow-xs border-l-4 border-l-[#7c3aed]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Total Weroca Sales
                </div>
                <div className="text-lg font-black text-slate-900 mt-0.5">
                  {formatRM(weroca.totalSales)}
                </div>
                <div className="text-[11px] font-semibold text-[#7c3aed]">
                  {formatPct(weroca.consortiumSharePct)} of Consortium Total
                </div>
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-2.5 shadow-xs border-l-4 border-l-emerald-600">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Peak Monthly Sales
                </div>
                <div className="text-lg font-black text-emerald-700 mt-0.5">
                  {formatRM(weroca.peakMonth.sales)}
                </div>
                <div className="text-[11px] text-slate-600 font-medium">
                  Achieved in {weroca.peakMonth.monthLabel} (
                  {formatRoas(weroca.peakMonth.roas)})
                </div>
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-2.5 shadow-xs border-l-4 border-l-fuchsia-600">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Peak Blended ROI
                </div>
                <div className="text-lg font-black text-slate-900 mt-0.5">
                  {formatRoas(weroca.peakRoasMonth.roas)}
                </div>
                <div className="text-[11px] text-slate-600 font-medium">
                  {weroca.peakRoasMonth.monthLabel} • Overall:{' '}
                  {formatRoas(weroca.blendedRoas)}
                </div>
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-2.5 shadow-xs border-l-4 border-l-amber-500">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Latest Month ({weroca.latestMonth.monthLabel})
                </div>
                <div className="text-lg font-black text-slate-900 mt-0.5">
                  {formatRM(weroca.latestMonth.sales)}
                </div>
                <div className="text-[11px] text-slate-600 font-medium">
                  Spend: {formatRM(weroca.latestMonth.cost)} • ROAS:{' '}
                  {formatRoas(weroca.latestMonth.roas)}
                </div>
              </div>
            </div>

            {/* Channel Table for TikTok & Shopee */}
            <div className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden flex-1 flex flex-col min-h-0">
              <div className="px-4 py-1.5 bg-[#7c3aed] text-white flex items-center justify-between text-xs font-bold">
                <span>
                  WEROCA Multi-Channel Revenue, Spend &amp; ROAS Matrix (TikTok
                  Shop &amp; Shopee)
                </span>
                <span className="text-[10px] text-purple-200">
                  Shops: Vigomax HQ, VigomaxPlus HQ &amp; Weroca Shopee Stores
                </span>
              </div>
              <div className="flex-1 overflow-hidden">
                <table className="w-full text-[10.5px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold uppercase text-[9.5px]">
                      <th className="py-1 px-2.5 text-left">Month</th>
                      <th className="py-1 px-2.5 text-right">TikTok Sales</th>
                      <th className="py-1 px-2.5 text-right">TikTok Cost</th>
                      <th className="py-1 px-2.5 text-right">TT ROAS</th>
                      <th className="py-1 px-2.5 text-right">Shopee Sales</th>
                      <th className="py-1 px-2.5 text-right">Shopee Cost</th>
                      <th className="py-1 px-2.5 text-right bg-purple-50/70 text-[#7c3aed]">
                        Total Weroca Sales
                      </th>
                      <th className="py-1 px-2.5 text-right">Blended ROAS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {weroca.monthlyRows.slice(0, 12).map((row) => (
                      <tr
                        key={row.monthKey}
                        className={
                          row.isPeakSales
                            ? 'bg-purple-50/90 font-bold text-slate-900'
                            : 'text-slate-700'
                        }
                      >
                        <td className="py-1 px-2.5 flex items-center gap-1.5">
                          <span>{row.monthLabel}</span>
                          {row.isPeakSales && (
                            <span className="px-1 py-0.2 rounded bg-[#7c3aed] text-white text-[8px] font-bold uppercase">
                              PEAK
                            </span>
                          )}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums">
                          {formatRM(row.tiktokSales)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums text-slate-500">
                          {formatRM(row.tiktokCost)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums font-semibold">
                          {formatRoas(row.tiktokRoas)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums">
                          {formatRM(row.shopeeSales)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums text-slate-500">
                          {formatRM(row.shopeeCost)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums font-bold bg-purple-50/40 text-slate-900">
                          {formatRM(row.totalSales)}
                        </td>
                        <td className="py-1 px-2.5 text-right tabular-nums font-bold text-[#7c3aed]">
                          {formatRoas(row.totalRoas)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900 text-white font-extrabold text-[11px]">
                      <td className="py-1.5 px-2.5">TOTAL / BLENDED</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">
                        {formatRM(werocaTotalTikTok)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">
                        {formatRM(werocaTotalTikTokCost)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">
                        {formatRoas(
                          werocaTotalTikTokCost > 0
                            ? werocaTotalTikTok / werocaTotalTikTokCost
                            : 0
                        )}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">
                        {formatRM(werocaTotalShopee)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">
                        {formatRM(werocaTotalShopeeCost)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums text-purple-300">
                        {formatRM(weroca.totalSales)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums text-emerald-400">
                        {formatRoas(weroca.blendedRoas)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Quarterly Milestones Row (Q1, Q2, Q3, Latest/Q4, YTD) */}
            <div className="grid grid-cols-5 gap-2.5">
              {weroca.quarterlyMilestones
                .slice(0, 5)
                .map((qm: QuarterlyMilestone) => (
                  <div
                    key={qm.quarter}
                    className={`rounded-lg px-3 py-2 border ${
                      qm.quarter === 'YTD'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : qm.isPeak
                          ? 'bg-purple-50 border-purple-300 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider ${
                          qm.quarter === 'YTD'
                            ? 'text-purple-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {qm.label}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          qm.quarter === 'YTD'
                            ? 'text-emerald-300'
                            : 'text-[#7c3aed]'
                        }`}
                      >
                        {formatPct(qm.shareOfYtdPct)}
                      </span>
                    </div>
                    <div className="text-sm font-black mt-0.5">
                      {formatRM(qm.sales)}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </SlideShell>

        {/* ================================================================
            SLIDE 5: CONTRIBUTION SALES BY STREAM & PLATFORM BREAKDOWN
        ================================================================ */}
        <SlideShell
          pageNumber={5}
          sectionBadge="Section 04 • Sales Stream Attribution"
          title="Contribution Sales by Stream — Department & Platform Breakdown"
          subtitle={`Stream Month: ${salesBreakdown.month} (${salesBreakdown.brand})`}
          brandTheme="him"
        >
          <div className="flex flex-col h-full justify-between gap-3">
            {/* Header Summary Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-slate-900 text-white p-3 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    HIM Total Brand Sales ({salesBreakdown.month})
                  </div>
                  <div className="text-xl font-black mt-0.5">
                    {formatRM(salesBreakdown.totalBrandSales)}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {salesBreakdown.totalOrders.toLocaleString()} Total Orders •
                    100.0% Reconciled
                  </div>
                </div>
                <Radio className="h-8 w-8 text-sky-400/80" />
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-3 flex items-center justify-between shadow-xs">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Marketplace Channel Split
                  </div>
                  <div className="text-base font-black text-slate-900 mt-0.5">
                    TikTok {formatPct(salesBreakdown.tiktokSharePct)} vs Shopee{' '}
                    {formatPct(salesBreakdown.shopeeSharePct)}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    TT: {formatRM(salesBreakdown.tiktokSales)} • Shopee:{' '}
                    {formatRM(salesBreakdown.shopeeSales)}
                  </div>
                </div>
                <ShoppingBag className="h-7 w-7 text-[#004aad]" />
              </div>

              <div className="rounded-lg bg-white border border-slate-200 p-3 flex items-center justify-between shadow-xs">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    3-Department Attributed Sum
                  </div>
                  <div className="text-xl font-black text-[#004aad] mt-0.5">
                    {formatRM(salesBreakdown.departmentTotalSales)}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Active Basis:{' '}
                    <span className="font-bold text-slate-900">
                      {streamBasis === 'department'
                        ? '3-Dept Sum (100%)'
                        : 'Total Brand Sales (100%)'}
                    </span>
                  </div>
                </div>
                <Layers className="h-7 w-7 text-emerald-600" />
              </div>
            </div>

            {/* Main Split: Left Department Streams + Stock, Right Platform Breakdown 1-4 */}
            <div className="grid grid-cols-12 gap-4 flex-1 min-h-0">
              {/* Left 7 Cols: Department Streams (Live, Affiliate, Creative, Others = 100%) + Stock Card */}
              <div className="col-span-7 flex flex-col justify-between gap-2.5">
                <div className="grid grid-cols-2 gap-2.5 flex-1">
                  {[
                    {
                      item: liveStream,
                      title: '1. Live Host Stream',
                      accent: 'border-l-rose-500',
                      badge: 'bg-rose-50 text-rose-700 border-rose-200',
                    },
                    {
                      item: affiliateStream,
                      title: '2. Affiliate Network Stream',
                      accent: 'border-l-purple-600',
                      badge: 'bg-purple-50 text-purple-700 border-purple-200',
                    },
                    {
                      item: creativeStream,
                      title: '3. Marketing / Creative Stream',
                      accent: 'border-l-[#004aad]',
                      badge: 'bg-blue-50 text-[#004aad] border-blue-200',
                    },
                    {
                      item: othersStream,
                      title: '4. Others (Direct / Search / Organic)',
                      accent: 'border-l-slate-500',
                      badge: 'bg-slate-100 text-slate-700 border-slate-300',
                    },
                  ].map(({ item, title: cardTitle, accent, badge }) => {
                    const primaryPct =
                      streamBasis === 'department' && item.stream !== 'Others'
                        ? item.shareOfDepartmentPct
                        : item.shareOfTotalPct;
                    const targetPct =
                      item.target > 0 ? (item.gmv / item.target) * 100 : null;

                    return (
                      <div
                        key={item.stream}
                        className={`rounded-xl bg-white border border-slate-200 border-l-4 ${accent} p-3 shadow-xs flex flex-col justify-between`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-slate-800">
                              {cardTitle}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${badge}`}
                            >
                              {formatPct(primaryPct)}
                            </span>
                          </div>
                          <div className="text-lg font-black text-slate-900 mt-1">
                            {formatRM(item.gmv)}
                          </div>
                        </div>

                        <div className="space-y-1 pt-2 border-t border-slate-100 text-[10px] text-slate-600">
                          <div className="flex items-center justify-between">
                            <span>% of Total Brand Sales:</span>
                            <span className="font-bold text-slate-900">
                              {formatPct(item.shareOfTotalPct)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>% of 3-Dept Stream Sum:</span>
                            <span className="font-bold text-[#004aad]">
                              {item.stream === 'Others'
                                ? 'Reconciling Balance'
                                : formatPct(item.shareOfDepartmentPct)}
                            </span>
                          </div>
                          {targetPct !== null && (
                            <div className="flex items-center justify-between text-emerald-700 font-semibold">
                              <span>Target ({formatCompactRM(item.target)}):</span>
                              <span>{formatPct(targetPct)} achieved</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Stock & Inventory Health Card */}
                <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <PackageCheck className="h-6 w-6 text-emerald-700 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-950">
                        Stock &amp; Inventory Fulfillment Telemetry
                      </div>
                      <div className="text-[11px] text-emerald-800">
                        Fulfilled Orders:{' '}
                        <span className="font-bold">
                          {salesBreakdown.stockHealth.fulfilledOrders.toLocaleString()}
                        </span>{' '}
                        • SLA Fulfillment Level:{' '}
                        <span className="font-bold">
                          {formatPct(
                            salesBreakdown.stockHealth.fulfillmentLevelPct
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold uppercase">
                    100.0% Total Stream Sum Verified
                  </span>
                </div>
              </div>

              {/* Right 5 Cols: Platform Breakdown 1–4 + Reconciliation Note */}
              <div className="col-span-5 flex flex-col justify-between gap-2.5">
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 shadow-xs flex-1 flex flex-col justify-between">
                  <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      Platform Breakdown (1 – 4)
                    </span>
                    <span className="text-[10px] font-bold text-[#004aad]">
                      Before &amp; After Tax View
                    </span>
                  </div>

                  <div className="space-y-2 my-auto">
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          1. TikTok Shop Revenue
                        </div>
                        <div className="text-sm font-black text-slate-900">
                          {formatRM(salesBreakdown.tiktokSales)} (
                          {formatPct(salesBreakdown.tiktokSharePct)})
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500">
                          ROAS (Pre-Tax)
                        </div>
                        <div className="text-xs font-extrabold text-[#004aad]">
                          {formatRoas(salesBreakdown.tiktokRoasBeforeTax)}
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          2. Shopee Marketplace Revenue
                        </div>
                        <div className="text-sm font-black text-slate-900">
                          {formatRM(salesBreakdown.shopeeSales)} (
                          {formatPct(salesBreakdown.shopeeSharePct)})
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500">
                          ROAS (Pre-Tax)
                        </div>
                        <div className="text-xs font-extrabold text-orange-600">
                          {formatRoas(salesBreakdown.shopeeRoasBeforeTax)}
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          3. Blended Ad Spend &amp; Tax Impact
                        </div>
                        <div className="text-xs font-bold text-slate-800">
                          Pre-Tax: {formatRM(salesBreakdown.adSpendBeforeTax)} →
                          Post-Tax: {formatRM(salesBreakdown.adSpendAfterTax)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500">
                          Pre / Post ROAS
                        </div>
                        <div className="text-xs font-extrabold text-slate-900">
                          {formatRoas(salesBreakdown.blendedRoasBeforeTax)} /{' '}
                          {formatRoas(salesBreakdown.blendedRoasAfterTax)}
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-emerald-800">
                          4. Estimated Nett Profit &amp; Margin
                        </div>
                        <div className="text-base font-black text-emerald-700">
                          {formatRM(salesBreakdown.nettProfit)}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-extrabold">
                        {formatPct(salesBreakdown.nettProfitMarginPct)} Margin
                      </span>
                    </div>
                  </div>
                </div>

                {/* Executive Reconciliation Note */}
                <div className="rounded-xl bg-slate-900 text-white p-3 text-[11px] leading-snug">
                  <div className="font-extrabold text-sky-300 uppercase tracking-wider text-[10px] mb-0.5">
                    Executive Reconciliation Note
                  </div>
                  <p className="text-slate-200">
                    {executiveNotes.reconciliationNote ||
                      'Live + Creative + Affiliate + Others sums to 100.0% of Total Brand Sales. Left stream badges also show the 3-Department contribution basis matching the board reference deck.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </SlideShell>

        {/* ================================================================
            SLIDE 6: TARGET PACING & CHANNEL PERFORMANCE DASHBOARD
        ================================================================ */}
        <SlideShell
          pageNumber={6}
          sectionBadge="Sections 07 & 09 • Target Pacing & Tax Telemetry"
          title="Target Pacing & Channel Performance Dashboard"
          subtitle={`${targetPacing.rangeLabel} (${targetPacing.startDate} – ${targetPacing.endDate})`}
          brandTheme="consortium"
        >
          <div className="flex flex-col h-full justify-between gap-3.5">
            {/* Top 4 Pacing KPI Cards */}
            <div className="grid grid-cols-4 gap-3">
              <div className="rounded-xl bg-white border border-slate-200 p-3 shadow-xs border-t-4 border-t-[#004aad]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Actual MTD Sales
                  </span>
                  <Target className="h-4 w-4 text-[#004aad]" />
                </div>
                <div className="text-xl font-black text-slate-900 mt-1">
                  {formatRM(targetPacing.actualMtdSales)}
                </div>
                <div className="mt-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 mb-1">
                    <span>Target: {formatCompactRM(targetPacing.monthlyTarget)}</span>
                    <span className="text-[#004aad]">
                      {formatPct(targetPacing.attainmentPct)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#004aad] rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(4, targetPacing.attainmentPct))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-3 shadow-xs border-t-4 border-t-indigo-600">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Transaction Volume
                </div>
                <div className="text-xl font-black text-slate-900 mt-1">
                  {targetPacing.transactionVolume.toLocaleString()} Orders
                </div>
                <div className="text-[11px] text-slate-500 mt-1.5">
                  Blended AOV:{' '}
                  <span className="font-bold text-slate-800">
                    {formatRM(
                      targetPacing.transactionVolume > 0
                        ? targetPacing.actualMtdSales /
                            targetPacing.transactionVolume
                        : 0,
                      2
                    )}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-3 shadow-xs border-t-4 border-t-emerald-600">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Nett Profit &amp; Margin
                </div>
                <div className="text-xl font-black text-emerald-700 mt-1">
                  {formatRM(targetPacing.nettProfit)}
                </div>
                <div className="text-[11px] font-semibold text-emerald-700 mt-1.5">
                  Nett Profit Margin: {formatPct(targetPacing.profitMarginPct)}
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-3 shadow-xs border-t-4 border-t-amber-500">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Blended ROAS (Pre vs Post Tax)
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-xl font-black text-slate-900">
                    {formatRoas(targetPacing.blendedRoasBeforeTax)}
                  </span>
                  <span className="text-xs font-bold text-amber-700">
                    → {formatRoas(targetPacing.blendedRoasAfterTax)} After Tax
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1.5">
                  Includes 8% SST + 8% WHT (1.16x Spend)
                </div>
              </div>
            </div>

            {/* Side-by-Side Channel Cards: TikTok Shop (Section 7) vs Shopee Shop (Section 9) */}
            <div className="grid grid-cols-2 gap-5 flex-1 min-h-0">
              {/* Left: TikTok Shop */}
              <div className="rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between overflow-hidden">
                <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-pink-400 block">
                      Section 07 • Social Commerce Engine
                    </span>
                    <h3 className="text-base font-extrabold">
                      TikTok Shop &amp; Ads Performance
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-pink-500/20 border border-pink-400/30 text-pink-300 text-xs font-bold">
                    {formatPct(
                      targetPacing.actualMtdSales > 0
                        ? (targetPacing.tiktok.gmv /
                            targetPacing.actualMtdSales) *
                            100
                        : 0
                    )}{' '}
                    of Pacing GMV
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold uppercase text-slate-500">
                        TikTok Shop Gross Merchandise Value (GMV)
                      </div>
                      <div className="text-2xl font-black text-slate-900 mt-0.5">
                        {formatRM(targetPacing.tiktok.gmv)}
                      </div>
                    </div>
                    <ArrowUpRight className="h-7 w-7 text-pink-600" />
                  </div>

                  <div className="grid grid-cols-2 gap-3 my-auto">
                    <div className="p-3 rounded-lg border border-slate-200 bg-white">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        Ad Spend (Before Tax)
                      </div>
                      <div className="text-base font-extrabold text-slate-900 mt-0.5">
                        {formatRM(targetPacing.tiktok.spendBeforeTax)}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Base platform ad billing
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/40">
                      <div className="text-[10px] font-bold uppercase text-rose-700">
                        Ad Spend (After Tax • 1.16x)
                      </div>
                      <div className="text-base font-extrabold text-rose-700 mt-0.5">
                        {formatRM(targetPacing.tiktok.spendAfterTax)}
                      </div>
                      <div className="text-[10px] text-rose-600 mt-0.5">
                        +8% SST &amp; +8% WHT applied
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-blue-200 bg-blue-50/40">
                      <div className="text-[10px] font-bold uppercase text-[#004aad]">
                        ROAS Before Tax
                      </div>
                      <div className="text-lg font-black text-[#004aad] mt-0.5">
                        {formatRoas(targetPacing.tiktok.roasBeforeTax)}
                      </div>
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        Gross return on ad spend
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/50">
                      <div className="text-[10px] font-bold uppercase text-emerald-800">
                        ROAS After Tax (Net Effective)
                      </div>
                      <div className="text-lg font-black text-emerald-700 mt-0.5">
                        {formatRoas(targetPacing.tiktok.roasAfterTax)}
                      </div>
                      <div className="text-[10px] text-emerald-700 mt-0.5">
                        True post-tax efficiency
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Shopee Shop */}
              <div className="rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between overflow-hidden">
                <div className="px-5 py-3 bg-orange-600 text-white flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-orange-100 block">
                      Section 09 • Marketplace Search &amp; Mall Engine
                    </span>
                    <h3 className="text-base font-extrabold">
                      Shopee Store &amp; Ads Performance
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-white/20 text-white text-xs font-bold">
                    {formatPct(
                      targetPacing.actualMtdSales > 0
                        ? (targetPacing.shopee.gmv /
                            targetPacing.actualMtdSales) *
                            100
                        : 0
                    )}{' '}
                    of Pacing GMV
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold uppercase text-orange-800">
                        Shopee Gross Merchandise Value (GMV)
                      </div>
                      <div className="text-2xl font-black text-slate-900 mt-0.5">
                        {formatRM(targetPacing.shopee.gmv)}
                      </div>
                    </div>
                    <ShoppingBag className="h-7 w-7 text-orange-600" />
                  </div>

                  <div className="grid grid-cols-2 gap-3 my-auto">
                    <div className="p-3 rounded-lg border border-slate-200 bg-white">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        Ad Spend (Before Tax)
                      </div>
                      <div className="text-base font-extrabold text-slate-900 mt-0.5">
                        {formatRM(targetPacing.shopee.spendBeforeTax)}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Shopee CPC + CPAS spend
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/40">
                      <div className="text-[10px] font-bold uppercase text-rose-700">
                        Ad Spend (After Tax • 1.16x)
                      </div>
                      <div className="text-base font-extrabold text-rose-700 mt-0.5">
                        {formatRM(targetPacing.shopee.spendAfterTax)}
                      </div>
                      <div className="text-[10px] text-rose-600 mt-0.5">
                        +8% SST &amp; +8% WHT applied
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-orange-200 bg-orange-50/40">
                      <div className="text-[10px] font-bold uppercase text-orange-800">
                        ROAS Before Tax
                      </div>
                      <div className="text-lg font-black text-orange-700 mt-0.5">
                        {formatRoas(targetPacing.shopee.roasBeforeTax)}
                      </div>
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        Gross return on ad spend
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/50">
                      <div className="text-[10px] font-bold uppercase text-emerald-800">
                        ROAS After Tax (Net Effective)
                      </div>
                      <div className="text-lg font-black text-emerald-700 mt-0.5">
                        {formatRoas(targetPacing.shopee.roasAfterTax)}
                      </div>
                      <div className="text-[10px] text-emerald-700 mt-0.5">
                        True post-tax efficiency
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Pacing Callout */}
            <div className="rounded-lg bg-slate-100 border border-slate-200 px-4 py-2 flex items-center justify-between text-xs text-slate-700">
              <span className="font-semibold">
                {executiveNotes.pacingNote ||
                  'All post-tax spend figures incorporate the mandatory 16% tax adjustment (8% SST + 8% WHT).'}
              </span>
              <span className="font-bold text-[#004aad]">
                Pacing Window: {targetPacing.startDate} to {targetPacing.endDate}
              </span>
            </div>
          </div>
        </SlideShell>

        {/* ================================================================
            SLIDE 7: EVENT ANALYSIS CAMPAIGN PEAKS
        ================================================================ */}
        <SlideShell
          pageNumber={7}
          sectionBadge="Section 05 • Mega-Campaign Telemetry"
          title="Event Analysis — Major Campaign Peaks"
          subtitle={`${events.items.length} Peak Campaigns Analysed`}
          brandTheme="consortium"
        >
          <div className="flex flex-col h-full justify-between gap-3.5">
            {/* 4 Campaign Cards Grid */}
            <div className="grid grid-cols-4 gap-3.5 flex-1 min-h-0">
              {campaignCards.map((ev, index) => {
                const isTargetMet = ev.achievementPct >= 100;
                return (
                  <div
                    key={ev.id || index}
                    className="rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between overflow-hidden"
                  >
                    {/* Card Header */}
                    <div className="p-3.5 bg-slate-900 text-white">
                      <div className="flex items-center justify-between gap-1">
                        <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[9.5px] font-bold uppercase">
                          Campaign #{index + 1}
                        </span>
                        <span className="text-[10px] text-slate-300 font-medium">
                          {ev.dateBadge}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-white mt-1.5 truncate">
                        {ev.name}
                      </h3>
                    </div>

                    {/* Card Body */}
                    <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2 text-xs">
                      {/* GMV & Net Profit Highlight */}
                      <div className="p-2.5 rounded-lg bg-blue-50/60 border border-blue-200/80">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          GMV Revenue
                        </div>
                        <div className="text-lg font-black text-[#004aad]">
                          {formatRM(ev.gmvRevenue)}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase text-emerald-800">
                            Net Profit
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9.5px] font-extrabold">
                            {formatPct(ev.profitMarginPct)} Margin
                          </span>
                        </div>
                        <div className="text-base font-black text-emerald-700 mt-0.5">
                          {formatRM(ev.netProfit)}
                        </div>
                      </div>

                      {/* Target & Achievement */}
                      <div className="space-y-1 pt-1 border-t border-slate-100 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Target Amount:</span>
                          <span className="font-bold text-slate-800">
                            {formatRM(ev.targetAmount)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Achievement:</span>
                          <span
                            className={`font-extrabold ${
                              isTargetMet ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {formatPct(ev.achievementPct)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Ad Spend:</span>
                          <span className="font-semibold text-slate-700">
                            {formatRM(ev.adSpend)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Campaign ROAS:</span>
                          <span className="font-extrabold text-[#004aad]">
                            {formatRoas(ev.roas)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Orders &amp; AOV:</span>
                          <span className="font-semibold text-slate-800">
                            {ev.orders.toLocaleString()} • {formatRM(ev.aov, 0)}
                          </span>
                        </div>
                      </div>

                      {/* Winning SKU Footer */}
                      <div className="p-2 rounded-md bg-slate-100 border border-slate-200/80 text-[10px]">
                        <div className="font-bold uppercase text-slate-500">
                          Top Winning SKU
                        </div>
                        <div className="font-extrabold text-slate-900 truncate mt-0.5">
                          {ev.topSku
                            ? `${ev.topSku.code} (${ev.topSku.units.toLocaleString()} units)`
                            : 'Multi-SKU Campaign Bundle'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Verification Banner */}
            <div className="rounded-xl bg-emerald-900 text-white px-5 py-3 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-3">
                <Flame className="h-5 w-5 text-emerald-300 shrink-0" />
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-200">
                    Campaign Peaks Profitability Verification Notice
                  </div>
                  <div className="text-xs text-emerald-50">
                    Combined Campaign Peak GMV:{' '}
                    <span className="font-black text-white">
                      {formatRM(events.totalGmv)}
                    </span>{' '}
                    across {events.items.length} major campaign windows.
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold">
                  Verified Total Net Profit
                </div>
                <div className="text-xl font-black text-emerald-300">
                  {formatRM(events.totalNetProfit)}
                </div>
              </div>
            </div>
          </div>
        </SlideShell>

        {/* ================================================================
            SLIDE 8: STRATEGY OVERLAY — EVENT & CAMPAIGN ANALYSIS (SECTION 6)
        ================================================================ */}
        <StrategyOverlaySlide
          pageNumber={8}
          sectionBadge="Section 06 • Event Strategy Overlay"
          title="Executive Strategy Overlay — Event & Campaign Execution"
          subtitle={`${events.items.length} Major Campaigns`}
          brandTheme="strategy"
          kpiSummary={[
            {
              label: 'Combined Event GMV',
              value: formatRM(events.totalGmv),
              subtext: `Across ${events.items.length} campaign windows`,
              tone: 'blue',
            },
            {
              label: 'Verified Event Net Profit',
              value: formatRM(events.totalNetProfit),
              subtext:
                events.totalGmv > 0
                  ? `${formatPct((events.totalNetProfit / events.totalGmv) * 100)} blended event margin`
                  : 'Net after COGS, fees & ad spend',
              tone: 'emerald',
            },
            {
              label: 'Lead Campaign Peak',
              value: campaignCards[0]?.name || 'Mega Campaign',
              subtext: `${formatRM(campaignCards[0]?.gmvRevenue ?? 0)} GMV (${formatRoas(campaignCards[0]?.roas ?? 0)})`,
              tone: 'purple',
            },
            {
              label: 'Total Event Orders',
              value: events.items
                .reduce((sum, item) => sum + item.orders, 0)
                .toLocaleString(),
              subtext: 'High-velocity payday & double-digit peaks',
              tone: 'amber',
            },
          ]}
          strategy={strategies.event_strategy}
          channelCallout="Event Strategy Overlay synthesizes quantitative campaign telemetry (Section 5) with management execution playbooks."
        />

        {/* ================================================================
            SLIDE 9: STRATEGY OVERLAY — TIKTOK SHOP & ADS (SECTION 8)
        ================================================================ */}
        <StrategyOverlaySlide
          pageNumber={9}
          sectionBadge="Section 08 • TikTok Strategy Overlay"
          title="Executive Strategy Overlay — TikTok Shop & Ads Performance"
          subtitle={`Pacing Window: ${targetPacing.startDate} – ${targetPacing.endDate}`}
          brandTheme="him"
          kpiSummary={[
            {
              label: 'TikTok Pacing GMV',
              value: formatRM(targetPacing.tiktok.gmv),
              subtext: `HIM + Weroca Period Total: ${formatRM(himTotalTikTok + werocaTotalTikTok)}`,
              tone: 'blue',
            },
            {
              label: 'Ad Spend (Before / After Tax)',
              value: formatRM(targetPacing.tiktok.spendBeforeTax),
              subtext: `After 16% Tax: ${formatRM(targetPacing.tiktok.spendAfterTax)}`,
              tone: 'amber',
            },
            {
              label: 'TikTok ROAS (Pre-Tax)',
              value: formatRoas(targetPacing.tiktok.roasBeforeTax),
              subtext: 'Gross ad return before SST + WHT',
              tone: 'purple',
            },
            {
              label: 'TikTok ROAS (After Tax)',
              value: formatRoas(targetPacing.tiktok.roasAfterTax),
              subtext: 'Net effective return at 1.16x tax factor',
              tone: 'emerald',
            },
          ]}
          strategy={strategies.tiktok_strategy}
          channelCallout="TikTok Shop Strategy Overlay aligns Live Host, Affiliate Network, and GMV Max creative scaling against post-tax ROAS guardrails."
        />

        {/* ================================================================
            SLIDE 10: STRATEGY OVERLAY — SHOPEE MARKETPLACE (SECTION 10)
        ================================================================ */}
        <StrategyOverlaySlide
          pageNumber={10}
          sectionBadge="Section 10 • Shopee Strategy Overlay"
          title="Executive Strategy Overlay — Shopee Marketplace Performance"
          subtitle={`Pacing Window: ${targetPacing.startDate} – ${targetPacing.endDate}`}
          brandTheme="weroca"
          kpiSummary={[
            {
              label: 'Shopee Pacing GMV',
              value: formatRM(targetPacing.shopee.gmv),
              subtext: `HIM + Weroca Period Total: ${formatRM(himTotalShopee + werocaTotalShopee)}`,
              tone: 'amber',
            },
            {
              label: 'Ad Spend (Before / After Tax)',
              value: formatRM(targetPacing.shopee.spendBeforeTax),
              subtext: `After 16% Tax: ${formatRM(targetPacing.shopee.spendAfterTax)}`,
              tone: 'purple',
            },
            {
              label: 'Shopee ROAS (Pre-Tax)',
              value: formatRoas(targetPacing.shopee.roasBeforeTax),
              subtext: 'Search CPC & CPAS gross efficiency',
              tone: 'blue',
            },
            {
              label: 'Shopee ROAS (After Tax)',
              value: formatRoas(targetPacing.shopee.roasAfterTax),
              subtext: 'Net effective return at 1.16x tax factor',
              tone: 'emerald',
            },
          ]}
          strategy={strategies.shopee_strategy}
          channelCallout="Shopee Strategy Overlay focuses on high-intent search capture, voucher laddering, and repeat customer retention across HIM & Weroca stores."
        />
      </div>
    </div>
  );
}

export default ReportPreview;
