"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as Tabs from "@radix-ui/react-tabs";
import {
  ArrowLeft,
  RefreshCw,
  Save,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Building2,
  Sparkles,
  PieChart,
  Calendar,
  FileText,
  Store,
  ShoppingBag,
  Columns,
  Eye,
  Sliders,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  ReportData,
  StrategyInput,
  StrategyMap,
  ExecutiveNotesInput,
  SavedReport,
  SaveReportPayload,
  BrandMatrixSummary,
} from "@/types/reports";
import {
  DEFAULT_STRATEGIES,
  DEFAULT_EXECUTIVE_NOTES,
} from "@/types/reports";
import { ReportPreview } from "@/components/analytics/report-preview";
import { ExportButton } from "@/components/analytics/export-button";

export interface ReportBuilderProps {
  initialReport?: SavedReport;
  reportId?: string;
}

type ViewMode = "split" | "builder" | "preview";

interface CampaignEventOption {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  targetAmount: number;
}

interface SectionDefinition {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  category: "Data-Driven" | "Analysis" | "Strategy Input";
  slideLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}

const SECTIONS: SectionDefinition[] = [
  {
    id: "section-1",
    number: 1,
    title: "Consortium Overview (All Channels)",
    shortTitle: "Consortium Total",
    category: "Data-Driven",
    slideLabel: "Slide 2",
    icon: Layers,
    accentClass: "text-indigo-400 border-indigo-500/30 bg-indigo-500/10",
  },
  {
    id: "section-2",
    number: 2,
    title: "HIM Wellness Marketplace Matrix",
    shortTitle: "HIM Wellness",
    category: "Data-Driven",
    slideLabel: "Slide 3",
    icon: Building2,
    accentClass: "text-blue-400 border-blue-500/30 bg-blue-500/10",
  },
  {
    id: "section-3",
    number: 3,
    title: "WEROCA Marketplace Matrix",
    shortTitle: "WEROCA",
    category: "Data-Driven",
    slideLabel: "Slide 4",
    icon: Sparkles,
    accentClass: "text-purple-400 border-purple-500/30 bg-purple-500/10",
  },
  {
    id: "section-4",
    number: 4,
    title: "Sales Stream & Department Attribution",
    shortTitle: "Sales Streams",
    category: "Analysis",
    slideLabel: "Slide 5",
    icon: PieChart,
    accentClass: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  },
  {
    id: "section-5",
    number: 5,
    title: "Event Analysis Campaign Peaks",
    shortTitle: "Event Analysis",
    category: "Analysis",
    slideLabel: "Slide 7",
    icon: Calendar,
    accentClass: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  },
  {
    id: "section-6",
    number: 6,
    title: "Event Strategy Overlay",
    shortTitle: "Event Strategy",
    category: "Strategy Input",
    slideLabel: "Slide 8",
    icon: FileText,
    accentClass: "text-amber-300 border-amber-400/30 bg-amber-500/10",
  },
  {
    id: "section-7",
    number: 7,
    title: "TikTok Ads & Shop Performance",
    shortTitle: "TikTok Metrics",
    category: "Data-Driven",
    slideLabel: "Slide 6A",
    icon: Store,
    accentClass: "text-pink-400 border-pink-500/30 bg-pink-500/10",
  },
  {
    id: "section-8",
    number: 8,
    title: "TikTok Strategy Overlay",
    shortTitle: "TikTok Strategy",
    category: "Strategy Input",
    slideLabel: "Slide 9",
    icon: FileText,
    accentClass: "text-pink-300 border-pink-400/30 bg-pink-500/10",
  },
  {
    id: "section-9",
    number: 9,
    title: "Shopee Store & Ads Performance",
    shortTitle: "Shopee Metrics",
    category: "Data-Driven",
    slideLabel: "Slide 6B",
    icon: ShoppingBag,
    accentClass: "text-orange-400 border-orange-500/30 bg-orange-500/10",
  },
  {
    id: "section-10",
    number: 10,
    title: "Shopee Strategy & Cover Notes",
    shortTitle: "Shopee Strategy",
    category: "Strategy Input",
    slideLabel: "Slide 10 & 1",
    icon: FileText,
    accentClass: "text-orange-300 border-orange-400/30 bg-orange-500/10",
  },
];

interface DatePresetOption {
  label: string;
  rangeStart: string;
  rangeEnd: string;
  streamMonth: string;
  pacingStart: string;
  pacingEnd: string;
}

const DATE_PRESETS: DatePresetOption[] = [
  {
    label: "Jan–Oct 2026",
    rangeStart: "2026-01-01",
    rangeEnd: "2026-10-31",
    streamMonth: "2026-10",
    pacingStart: "2026-11-01",
    pacingEnd: "2026-11-12",
  },
  {
    label: "YTD 2026",
    rangeStart: "2026-01-01",
    rangeEnd: "2026-11-14",
    streamMonth: "2026-11",
    pacingStart: "2026-11-01",
    pacingEnd: "2026-11-14",
  },
  {
    label: "H2 2025",
    rangeStart: "2025-07-01",
    rangeEnd: "2025-12-31",
    streamMonth: "2025-12",
    pacingStart: "2025-12-01",
    pacingEnd: "2025-12-31",
  },
  {
    label: "Jan–Dec 2024",
    rangeStart: "2024-01-01",
    rangeEnd: "2024-12-31",
    streamMonth: "2024-12",
    pacingStart: "2024-12-01",
    pacingEnd: "2024-12-31",
  },
];

function formatRM(value: number): string {
  return `RM ${(Number(value) || 0).toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompactRM(value: number): string {
  const num = Number(value) || 0;
  if (Math.abs(num) >= 1_000_000) {
    return `RM ${(num / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(num) >= 1_000) {
    return `RM ${(num / 1_000).toFixed(1)}K`;
  }
  return formatRM(num);
}

function createEmptyMatrix(brand: "ALL" | "HIMWELLNESS" | "WEROCA"): BrandMatrixSummary {
  return {
    brand,
    totalSales: 0,
    totalCost: 0,
    blendedRoas: 0,
    consortiumSharePct: 0,
    peakMonth: { monthLabel: "-", sales: 0, roas: 0 },
    peakRoasMonth: { monthLabel: "-", roas: 0 },
    latestMonth: { monthLabel: "-", sales: 0, cost: 0, roas: 0 },
    monthlyRows: [],
    quarterlyMilestones: [],
  };
}

function createEmptyReportData(
  rangeStart: string,
  rangeEnd: string,
  streamMonth: string,
  pacingStart: string,
  pacingEnd: string
): ReportData {
  return {
    rangeStart,
    rangeEnd,
    streamMonth,
    pacingStart,
    pacingEnd,
    consortium: createEmptyMatrix("ALL"),
    him: createEmptyMatrix("HIMWELLNESS"),
    weroca: createEmptyMatrix("WEROCA"),
    salesBreakdown: {
      month: streamMonth,
      brand: "HIMWELLNESS",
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
        { stream: "Live", label: "Live Host Stream", gmv: 0, target: 0, shareOfTotalPct: 0, shareOfDepartmentPct: 0 },
        { stream: "Affiliate", label: "Affiliate Network", gmv: 0, target: 0, shareOfTotalPct: 0, shareOfDepartmentPct: 0 },
        { stream: "Creative", label: "Marketing / Creative", gmv: 0, target: 0, shareOfTotalPct: 0, shareOfDepartmentPct: 0 },
        { stream: "Others", label: "Others (Organic / Direct)", gmv: 0, target: 0, shareOfTotalPct: 0, shareOfDepartmentPct: 0 },
      ],
      stockHealth: {
        fulfilledOrders: 0,
        fulfillmentLevelPct: 100,
      },
    },
    targetPacing: {
      rangeLabel: `${pacingStart} to ${pacingEnd}`,
      startDate: pacingStart,
      endDate: pacingEnd,
      actualMtdSales: 0,
      monthlyTarget: 0,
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
    },
    events: {
      items: [],
      totalNetProfit: 0,
      totalGmv: 0,
    },
    warnings: [],
  };
}

export function ReportBuilder({ initialReport, reportId }: ReportBuilderProps): React.JSX.Element {
  const router = useRouter();
  const previewContainerRef = useRef<HTMLDivElement | null>(null);

  // Saved report metadata state
  const [currentReportId, setCurrentReportId] = useState<string | undefined>(
    initialReport?.id ?? reportId
  );
  const [title, setTitle] = useState<string>(
    initialReport?.title ?? "Executive Report: Sales & Marketing"
  );
  const [subtitle, setSubtitle] = useState<string>(
    initialReport?.subtitle ?? DEFAULT_EXECUTIVE_NOTES.coverSubtitle ?? ""
  );
  const [status, setStatus] = useState<"draft" | "published">(
    initialReport?.status ?? "draft"
  );

  // Date & Period configuration state
  const [rangeStart, setRangeStart] = useState<string>(
    initialReport?.rangeStart ?? "2026-01-01"
  );
  const [rangeEnd, setRangeEnd] = useState<string>(
    initialReport?.rangeEnd ?? "2026-10-31"
  );
  const [streamMonth, setStreamMonth] = useState<string>(
    initialReport?.streamMonth ?? "2026-10"
  );
  const [pacingStart, setPacingStart] = useState<string>(
    initialReport?.pacingStart ?? "2026-11-01"
  );
  const [pacingEnd, setPacingEnd] = useState<string>(
    initialReport?.pacingEnd ?? "2026-11-12"
  );
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>(
    initialReport?.eventIds ?? []
  );

  // Manual Strategy & Executive Notes state
  const [strategies, setStrategies] = useState<StrategyMap>(() => ({
    event_strategy: initialReport?.strategies?.event_strategy ?? {
      ...DEFAULT_STRATEGIES.event_strategy,
    },
    tiktok_strategy: initialReport?.strategies?.tiktok_strategy ?? {
      ...DEFAULT_STRATEGIES.tiktok_strategy,
    },
    shopee_strategy: initialReport?.strategies?.shopee_strategy ?? {
      ...DEFAULT_STRATEGIES.shopee_strategy,
    },
  }));

  const [executiveNotes, setExecutiveNotes] = useState<ExecutiveNotesInput>(() => ({
    ...DEFAULT_EXECUTIVE_NOTES,
    ...(initialReport?.executiveNotes ?? {}),
    lazadaMonthlyGmv: {
      ...(DEFAULT_EXECUTIVE_NOTES.lazadaMonthlyGmv ?? {}),
      ...(initialReport?.executiveNotes?.lazadaMonthlyGmv ?? {}),
    },
  }));

  // UI Workspace state
  const [activeTab, setActiveTab] = useState<string>("section-1");
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [streamBasis, setStreamBasis] = useState<"total" | "department">("total");

  // Data loading & persistence state
  const [reportData, setReportData] = useState<ReportData>(() =>
    createEmptyReportData(rangeStart, rangeEnd, streamMonth, pacingStart, pacingEnd)
  );
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(
    Boolean(reportId && !initialReport)
  );
  const [dataError, setDataError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [availableEvents, setAvailableEvents] = useState<CampaignEventOption[]>([]);

  // Apply initialReport if passed asynchronously
  useEffect(() => {
    if (!initialReport) return;
    setCurrentReportId(initialReport.id);
    setTitle(initialReport.title);
    setSubtitle(initialReport.subtitle ?? DEFAULT_EXECUTIVE_NOTES.coverSubtitle ?? "");
    setStatus(initialReport.status);
    setRangeStart(initialReport.rangeStart);
    setRangeEnd(initialReport.rangeEnd);
    setStreamMonth(initialReport.streamMonth ?? initialReport.rangeEnd.slice(0, 7));
    setPacingStart(initialReport.pacingStart ?? "2026-11-01");
    setPacingEnd(initialReport.pacingEnd ?? "2026-11-12");
    setSelectedEventIds(initialReport.eventIds ?? []);
    setStrategies({
      event_strategy: initialReport.strategies?.event_strategy ?? {
        ...DEFAULT_STRATEGIES.event_strategy,
      },
      tiktok_strategy: initialReport.strategies?.tiktok_strategy ?? {
        ...DEFAULT_STRATEGIES.tiktok_strategy,
      },
      shopee_strategy: initialReport.strategies?.shopee_strategy ?? {
        ...DEFAULT_STRATEGIES.shopee_strategy,
      },
    });
    setExecutiveNotes({
      ...DEFAULT_EXECUTIVE_NOTES,
      ...(initialReport.executiveNotes ?? {}),
      lazadaMonthlyGmv: {
        ...(DEFAULT_EXECUTIVE_NOTES.lazadaMonthlyGmv ?? {}),
        ...(initialReport.executiveNotes?.lazadaMonthlyGmv ?? {}),
      },
    });
  }, [initialReport]);

  // Load saved report from API if reportId prop was provided without initialReport
  useEffect(() => {
    if (!reportId || initialReport) return;
    let isMounted = true;
    const loadSavedReport = async () => {
      setIsLoadingReport(true);
      try {
        const res = await fetch(`/api/reports/${reportId}`);
        if (!res.ok) {
          throw new Error(`Failed to load report (${res.status})`);
        }
        const json = (await res.json()) as { report?: SavedReport } & Partial<SavedReport>;
        const loaded: SavedReport | undefined = json.report ?? (json.id ? (json as SavedReport) : undefined);
        if (isMounted && loaded) {
          setCurrentReportId(loaded.id);
          setTitle(loaded.title);
          setSubtitle(loaded.subtitle ?? DEFAULT_EXECUTIVE_NOTES.coverSubtitle ?? "");
          setStatus(loaded.status);
          setRangeStart(loaded.rangeStart);
          setRangeEnd(loaded.rangeEnd);
          setStreamMonth(loaded.streamMonth ?? loaded.rangeEnd.slice(0, 7));
          setPacingStart(loaded.pacingStart ?? "2026-11-01");
          setPacingEnd(loaded.pacingEnd ?? "2026-11-12");
          setSelectedEventIds(loaded.eventIds ?? []);
          setStrategies({
            event_strategy: loaded.strategies?.event_strategy ?? {
              ...DEFAULT_STRATEGIES.event_strategy,
            },
            tiktok_strategy: loaded.strategies?.tiktok_strategy ?? {
              ...DEFAULT_STRATEGIES.tiktok_strategy,
            },
            shopee_strategy: loaded.strategies?.shopee_strategy ?? {
              ...DEFAULT_STRATEGIES.shopee_strategy,
            },
          });
          setExecutiveNotes({
            ...DEFAULT_EXECUTIVE_NOTES,
            ...(loaded.executiveNotes ?? {}),
            lazadaMonthlyGmv: {
              ...(DEFAULT_EXECUTIVE_NOTES.lazadaMonthlyGmv ?? {}),
              ...(loaded.executiveNotes?.lazadaMonthlyGmv ?? {}),
            },
          });
        }
      } catch (err: unknown) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : "Failed to load saved report";
          setDataError(message);
        }
      } finally {
        if (isMounted) {
          setIsLoadingReport(false);
        }
      }
    };
    void loadSavedReport();
    return () => {
      isMounted = false;
    };
  }, [reportId, initialReport]);

  // Fetch available campaign events for Section 5 event picker
  useEffect(() => {
    let isMounted = true;
    const loadEventsList = async () => {
      try {
        const res = await fetch("/api/centralised-data/events");
        if (!res.ok) return;
        const json = (await res.json()) as { events?: CampaignEventOption[] };
        if (isMounted && Array.isArray(json.events)) {
          setAvailableEvents(json.events);
        }
      } catch {
        // Non-blocking
      }
    };
    void loadEventsList();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch aggregated report data whenever date ranges or overrides change
  const fetchAggregatedData = useCallback(async () => {
    setIsLoadingData(true);
    setDataError(null);
    try {
      const params = new URLSearchParams({
        startDate: rangeStart,
        endDate: rangeEnd,
        streamMonth,
        pacingStart,
        pacingEnd,
      });
      if (selectedEventIds.length > 0) {
        params.set("eventIds", selectedEventIds.join(","));
      }
      const lazadaMap = executiveNotes.lazadaMonthlyGmv ?? {};
      if (Object.keys(lazadaMap).length > 0) {
        params.set("lazadaOverrides", JSON.stringify(lazadaMap));
      }

      const res = await fetch(`/api/analytics/report-data?${params.toString()}`);
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? `Failed to load report metrics (HTTP ${res.status})`);
      }

      const json = (await res.json()) as { data?: ReportData } & Partial<ReportData>;
      const resolvedData: ReportData =
        json.data ?? (json.consortium ? (json as ReportData) : createEmptyReportData(rangeStart, rangeEnd, streamMonth, pacingStart, pacingEnd));

      setReportData(resolvedData);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to fetch live report data";
      setDataError(message);
    } finally {
      setIsLoadingData(false);
    }
  }, [
    rangeStart,
    rangeEnd,
    streamMonth,
    pacingStart,
    pacingEnd,
    selectedEventIds,
    executiveNotes.lazadaMonthlyGmv,
  ]);

  useEffect(() => {
    if (isLoadingReport) return;
    void fetchAggregatedData();
  }, [fetchAggregatedData, isLoadingReport]);

  // Handlers for strategy & notes updates
  const updateStrategyField = (
    sectionKey: "event_strategy" | "tiktok_strategy" | "shopee_strategy",
    field: keyof Omit<StrategyInput, "sectionKey">,
    value: string
  ) => {
    setStrategies((prev) => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        sectionKey,
        [field]: value,
      },
    }));
  };

  const resetStrategySection = (
    sectionKey: "event_strategy" | "tiktok_strategy" | "shopee_strategy"
  ) => {
    setStrategies((prev) => ({
      ...prev,
      [sectionKey]: { ...DEFAULT_STRATEGIES[sectionKey] },
    }));
  };

  const updateExecutiveNote = <K extends keyof ExecutiveNotesInput>(
    key: K,
    value: ExecutiveNotesInput[K]
  ) => {
    setExecutiveNotes((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const updateLazadaMonthOverride = (monthKey: string, rawVal: string) => {
    const parsed = parseFloat(rawVal);
    setExecutiveNotes((prev) => {
      const nextMap = { ...(prev.lazadaMonthlyGmv ?? {}) };
      if (!rawVal.trim() || Number.isNaN(parsed) || parsed <= 0) {
        delete nextMap[monthKey];
      } else {
        nextMap[monthKey] = parsed;
      }
      return {
        ...prev,
        lazadaMonthlyGmv: nextMap,
      };
    });
  };

  const toggleEventSelection = (eventId: string) => {
    setSelectedEventIds((prev) => {
      if (prev.includes(eventId)) {
        return prev.filter((id) => id !== eventId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), eventId];
      }
      return [...prev, eventId];
    });
  };

  const applyDatePreset = (preset: DatePresetOption) => {
    setRangeStart(preset.rangeStart);
    setRangeEnd(preset.rangeEnd);
    setStreamMonth(preset.streamMonth);
    setPacingStart(preset.pacingStart);
    setPacingEnd(preset.pacingEnd);
  };

  // Save Draft or Publish handler
  const handleSaveReport = async (targetStatus: "draft" | "published") => {
    setIsSaving(true);
    setSaveFeedback(null);
    try {
      const payload: SaveReportPayload = {
        title: title.trim() || "Executive Report: Sales & Marketing",
        subtitle: subtitle.trim() || executiveNotes.coverSubtitle || undefined,
        rangeStart,
        rangeEnd,
        streamMonth,
        pacingStart,
        pacingEnd,
        eventIds: selectedEventIds,
        status: targetStatus,
        strategies,
        executiveNotes: {
          ...executiveNotes,
          coverSubtitle: subtitle.trim() || executiveNotes.coverSubtitle,
        },
      };

      const isUpdating = Boolean(currentReportId);
      const endpoint = isUpdating ? `/api/reports/${currentReportId}` : "/api/reports";
      const method = isUpdating ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? `Failed to save report (HTTP ${res.status})`);
      }

      const json = (await res.json()) as { report?: SavedReport } & Partial<SavedReport>;
      const saved: SavedReport | undefined = json.report ?? (json.id ? (json as SavedReport) : undefined);

      setStatus(targetStatus);
      if (saved?.id && !currentReportId) {
        setCurrentReportId(saved.id);
        router.replace(`/analytics/reports/${saved.id}`);
      }

      setSaveFeedback({
        type: "success",
        message:
          targetStatus === "published"
            ? "Report published and saved to database."
            : "Draft saved successfully.",
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save report";
      setSaveFeedback({
        type: "error",
        message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Stepper navigation helpers
  const activeSectionIndex = SECTIONS.findIndex((s) => s.id === activeTab);
  const goPrevSection = () => {
    if (activeSectionIndex > 0) {
      setActiveTab(SECTIONS[activeSectionIndex - 1].id);
    }
  };
  const goNextSection = () => {
    if (activeSectionIndex < SECTIONS.length - 1) {
      setActiveTab(SECTIONS[activeSectionIndex + 1].id);
    }
  };

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto w-full min-w-0">
      {/* Top Executive Builder Control Bar */}
      <div className="rounded-2xl border border-border/60 bg-card/80 backdrop-blur-xl p-4 sm:p-5 shadow-lg space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/40 pb-4">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <Link
              href="/analytics/reports"
              className="mt-1 sm:mt-0 inline-flex items-center justify-center h-9 w-9 rounded-xl border border-border/60 bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
              title="Back to Reports Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-md bg-primary/15 text-primary border border-primary/30">
                  HIMWELLNESS &amp; CONSORTIUM
                </span>
                <span
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border",
                    status === "published"
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                  )}
                >
                  {status === "published" ? "Published" : "Draft"}
                </span>
                {currentReportId && (
                  <span className="text-[10px] text-muted-foreground font-mono truncate">
                    ID: {currentReportId.slice(0, 8)}
                  </span>
                )}
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter Executive Report Title..."
                className="w-full bg-transparent text-lg sm:text-2xl font-extrabold tracking-tight text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 rounded-lg px-1.5 py-0.5 -ml-1.5"
              />
            </div>
          </div>

          {/* Action Buttons: View Mode Switcher, Save Draft, Publish, Export PDF */}
          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle */}
            <div className="inline-flex items-center rounded-xl border border-border/60 bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setViewMode("split")}
                className={cn(
                  "px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer",
                  viewMode === "split"
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Columns className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Split View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("builder")}
                className={cn(
                  "px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer",
                  viewMode === "builder"
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Sliders className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Builder Only</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("preview")}
                className={cn(
                  "px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer",
                  viewMode === "preview"
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Eye className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Slide Deck</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleSaveReport("draft")}
              disabled={isSaving}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-border/70 bg-muted/50 hover:bg-muted text-foreground transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5 text-primary" />
              {isSaving ? "Saving..." : "Save Draft"}
            </button>

            <button
              type="button"
              onClick={() => void handleSaveReport("published")}
              disabled={isSaving}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Publish
            </button>

            <ExportButton
              reportTitle={title}
              rangeStart={rangeStart}
              rangeEnd={rangeEnd}
              previewContainerRef={previewContainerRef}
            />
          </div>
        </div>

        {/* Date Range & Period Controls Bar */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 flex-1">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                Matrix Start Date
              </label>
              <input
                type="date"
                value={rangeStart}
                onChange={(e) => setRangeStart(e.target.value)}
                className="w-full rounded-lg border border-border/60 bg-background/80 px-2.5 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                Matrix End Date
              </label>
              <input
                type="date"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
                className="w-full rounded-lg border border-border/60 bg-background/80 px-2.5 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                Stream Focus Month
              </label>
              <input
                type="month"
                value={streamMonth}
                onChange={(e) => setStreamMonth(e.target.value)}
                className="w-full rounded-lg border border-border/60 bg-background/80 px-2.5 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                Pacing Start
              </label>
              <input
                type="date"
                value={pacingStart}
                onChange={(e) => setPacingStart(e.target.value)}
                className="w-full rounded-lg border border-border/60 bg-background/80 px-2.5 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                Pacing End
              </label>
              <input
                type="date"
                value={pacingEnd}
                onChange={(e) => setPacingEnd(e.target.value)}
                className="w-full rounded-lg border border-border/60 bg-background/80 px-2.5 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          {/* Presets & Refresh Button */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
              Presets:
            </span>
            {DATE_PRESETS.map((preset) => {
              const isSelected =
                rangeStart === preset.rangeStart && rangeEnd === preset.rangeEnd;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyDatePreset(preset)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer",
                    isSelected
                      ? "bg-primary/20 text-primary border-primary/40"
                      : "bg-muted/30 text-muted-foreground border-border/50 hover:text-foreground hover:bg-muted/60"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => void fetchAggregatedData()}
              disabled={isLoadingData}
              className="ml-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/15 hover:bg-primary/25 text-primary border border-primary/30 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoadingData && "animate-spin")} />
              Refresh Data
            </button>
          </div>
        </div>

        {/* Status / Warning Banners */}
        {saveFeedback && (
          <div
            className={cn(
              "rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center justify-between border",
              saveFeedback.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            )}
          >
            <div className="flex items-center gap-2">
              {saveFeedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0" />
              )}
              <span>{saveFeedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveFeedback(null)}
              className="text-[11px] underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {dataError && (
          <div className="rounded-xl px-3.5 py-2.5 text-xs font-medium bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0" />
            <span>{dataError}</span>
          </div>
        )}

        {reportData.warnings && reportData.warnings.length > 0 && (
          <div className="rounded-xl px-3.5 py-2 text-[11px] bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Partial Source Degradation (Graceful Fallback): </span>
              <span>{reportData.warnings.join(" | ")}</span>
            </div>
          </div>
        )}
      </div>

      {/* Main Builder + Live Slide Deck Workspace */}
      <div
        className={cn(
          "grid gap-6 items-start",
          viewMode === "split" ? "grid-cols-1 2xl:grid-cols-12" : "grid-cols-1"
        )}
      >
        {/* Builder Stepper & Radix Tabs Column */}
        {viewMode !== "preview" && (
          <div
            className={cn(
              "rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-lg overflow-hidden no-print",
              viewMode === "split" ? "2xl:col-span-6" : "w-full"
            )}
          >
            <Tabs.Root
              value={activeTab}
              onValueChange={setActiveTab}
              orientation="vertical"
              className="flex flex-col md:flex-row min-h-[680px]"
            >
              {/* Left Vertical Stepper Navigation */}
              <Tabs.List
                aria-label="Report Sections"
                className="w-full md:w-64 border-b md:border-b-0 md:border-r border-border/50 bg-muted/20 p-2.5 flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto flex-shrink-0"
              >
                <div className="hidden md:block px-2.5 py-2 border-b border-border/40 mb-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                    10-Point Executive Flow
                  </p>
                  <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                    Auto-metrics + Strategy Overlays
                  </p>
                </div>

                {SECTIONS.map((sec) => {
                  const Icon = sec.icon;
                  const isActive = activeTab === sec.id;
                  return (
                    <Tabs.Trigger
                      key={sec.id}
                      value={sec.id}
                      className={cn(
                        "group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer flex-shrink-0 md:w-full border",
                        isActive
                          ? "bg-primary/15 border-primary/40 text-foreground shadow-sm"
                          : "border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "h-6 w-6 rounded-lg text-[11px] font-extrabold flex items-center justify-center border flex-shrink-0",
                            isActive ? sec.accentClass : "border-border/60 bg-muted/40 text-muted-foreground"
                          )}
                        >
                          {sec.number}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{sec.shortTitle}</p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {sec.category} • {sec.slideLabel}
                          </p>
                        </div>
                      </div>
                      <Icon
                        className={cn(
                          "h-3.5 w-3.5 flex-shrink-0 hidden md:block",
                          isActive ? "text-primary" : "text-muted-foreground/50"
                        )}
                      />
                    </Tabs.Trigger>
                  );
                })}
              </Tabs.List>

              {/* Right Active Tab Content Area */}
              <div className="flex-1 p-4 sm:p-6 flex flex-col justify-between min-w-0 overflow-x-hidden">
                {/* Section 1: Consortium Overview */}
                <Tabs.Content value="section-1" className="space-y-5 focus:outline-none">
                  <SectionHeader
                    section={SECTIONS[0]}
                    subtitle="Consolidated Marketplace Total across HIM Wellness + WEROCA (TikTok Shop, Shopee, and Lazada)."
                  />

                  <MatrixKpiGrid matrix={reportData.consortium} accent="indigo" />

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Monthly Consolidated Performance Table
                    </h4>
                    <MonthlyMatrixTable matrix={reportData.consortium} showLazada />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/40">
                    <div>
                      <label className="block text-xs font-bold text-foreground mb-1">
                        H1 Trajectory &amp; Baseline Summary (Slide 2)
                      </label>
                      <textarea
                        rows={3}
                        value={executiveNotes.consortiumTrajectoryH1 ?? ""}
                        onChange={(e) =>
                          updateExecutiveNote("consortiumTrajectoryH1", e.target.value)
                        }
                        placeholder="Describe H1 sales trajectory and customer acquisition efficiency..."
                        className="w-full rounded-xl border border-border/60 bg-background/70 p-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-foreground mb-1">
                        H2 Acceleration &amp; Efficiency Summary (Slide 2)
                      </label>
                      <textarea
                        rows={3}
                        value={executiveNotes.consortiumTrajectoryH2 ?? ""}
                        onChange={(e) =>
                          updateExecutiveNote("consortiumTrajectoryH2", e.target.value)
                        }
                        placeholder="Describe H2 scaling, peak campaign ROAS, and channel synergy..."
                        className="w-full rounded-xl border border-border/60 bg-background/70 p-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>
                  </div>
                </Tabs.Content>

                {/* Section 2: HIM Wellness Breakdown */}
                <Tabs.Content value="section-2" className="space-y-5 focus:outline-none">
                  <SectionHeader
                    section={SECTIONS[1]}
                    subtitle="HIM Wellness brand performance across TikTok Shop (Shops 1 & 2), Shopee (5 Stores), and Lazada."
                  />

                  <MatrixKpiGrid matrix={reportData.him} accent="blue" showShare />

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      HIM Wellness Monthly Channel Matrix
                    </h4>
                    <MonthlyMatrixTable matrix={reportData.him} showLazada />
                  </div>

                  {/* Optional Monthly Lazada GMV Overrides */}
                  <div className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-blue-300">
                          Optional Lazada Monthly GMV Overrides (RM)
                        </h4>
                        <p className="text-[11px] text-muted-foreground">
                          Since Lazada is not connected via live DB table, enter optional monthly Lazada GMV figures to include in HIM &amp; Consortium totals.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void fetchAggregatedData()}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer self-start sm:self-auto"
                      >
                        Apply Lazada Overrides
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {reportData.him.monthlyRows.map((row) => (
                        <div key={row.monthKey}>
                          <label className="block text-[10px] font-bold text-muted-foreground mb-0.5">
                            {row.shortLabel} ({row.monthKey})
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={executiveNotes.lazadaMonthlyGmv?.[row.monthKey] ?? ""}
                            onChange={(e) =>
                              updateLazadaMonthOverride(row.monthKey, e.target.value)
                            }
                            placeholder="0.00"
                            className="w-full rounded-lg border border-border/60 bg-background/80 px-2 py-1 text-xs text-foreground"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-foreground mb-1">
                      Key Multi-Channel Observation Banner (Slide 3)
                    </label>
                    <textarea
                      rows={2}
                      value={executiveNotes.himObservation ?? ""}
                      onChange={(e) => updateExecutiveNote("himObservation", e.target.value)}
                      placeholder="Key strategic observation across HIM Wellness TikTok, Shopee, and Lazada channels..."
                      className="w-full rounded-xl border border-border/60 bg-background/70 p-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </div>
                </Tabs.Content>

                {/* Section 3: WEROCA Breakdown */}
                <Tabs.Content value="section-3" className="space-y-5 focus:outline-none">
                  <SectionHeader
                    section={SECTIONS[2]}
                    subtitle="WEROCA brand performance across TikTok Shop (Vigomax HQ & VigomaxPlus HQ) and Shopee (3 Stores)."
                  />

                  <MatrixKpiGrid matrix={reportData.weroca} accent="purple" showShare />

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      WEROCA Monthly Channel Matrix (TikTok &amp; Shopee)
                    </h4>
                    <MonthlyMatrixTable matrix={reportData.weroca} showLazada={false} />
                  </div>

                  {/* Quarterly Milestones */}
                  {reportData.weroca.quarterlyMilestones.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-border/40">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Quarterly &amp; YTD Milestones
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {reportData.weroca.quarterlyMilestones.map((qm) => (
                          <div
                            key={qm.quarter}
                            className="rounded-xl border border-purple-500/25 bg-purple-500/5 p-3"
                          >
                            <p className="text-[10px] font-bold uppercase text-purple-300">
                              {qm.label}
                            </p>
                            <p className="text-sm font-extrabold text-foreground mt-1">
                              {formatCompactRM(qm.sales)}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {qm.shareOfYtdPct.toFixed(1)}% of YTD
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Tabs.Content>

                {/* Section 4: Sales Stream Breakdown */}
                <Tabs.Content value="section-4" className="space-y-5 focus:outline-none">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <SectionHeader
                      section={SECTIONS[3]}
                      subtitle={`Sales stream attribution for ${reportData.salesBreakdown.month} reconciling Live, Creative, Affiliate, and Others to 100% of total sales.`}
                    />

                    {/* Basis Switcher */}
                    <div className="inline-flex items-center rounded-xl border border-border/60 bg-muted/30 p-1 self-start">
                      <button
                        type="button"
                        onClick={() => setStreamBasis("total")}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
                          streamBasis === "total"
                            ? "bg-emerald-600 text-white"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        100% Total Sales Basis
                      </button>
                      <button
                        type="button"
                        onClick={() => setStreamBasis("department")}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
                          streamBasis === "department"
                            ? "bg-emerald-600 text-white"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        3-Stream Dept Basis
                      </button>
                    </div>
                  </div>

                  {/* Top Brand & Channel Split Summary */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">
                        HIM Total Brand Sales
                      </p>
                      <p className="text-base font-extrabold text-foreground mt-1">
                        {formatRM(reportData.salesBreakdown.totalBrandSales)}
                      </p>
                      <p className="text-[10px] text-emerald-400 mt-0.5">
                        {reportData.salesBreakdown.totalOrders.toLocaleString()} orders
                      </p>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">
                        TikTok Shop Split
                      </p>
                      <p className="text-base font-extrabold text-pink-400 mt-1">
                        {formatCompactRM(reportData.salesBreakdown.tiktokSales)}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {reportData.salesBreakdown.tiktokSharePct.toFixed(1)}% share •{" "}
                        {reportData.salesBreakdown.tiktokRoasBeforeTax.toFixed(2)}x ROAS
                      </p>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">
                        Shopee Split
                      </p>
                      <p className="text-base font-extrabold text-orange-400 mt-1">
                        {formatCompactRM(reportData.salesBreakdown.shopeeSales)}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {reportData.salesBreakdown.shopeeSharePct.toFixed(1)}% share •{" "}
                        {reportData.salesBreakdown.shopeeRoasBeforeTax.toFixed(2)}x ROAS
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                      <p className="text-[10px] font-bold uppercase text-emerald-300">
                        Estimated Nett Profit
                      </p>
                      <p className="text-base font-extrabold text-emerald-400 mt-1">
                        {formatCompactRM(reportData.salesBreakdown.nettProfit)}
                      </p>
                      <p className="text-[10px] text-emerald-300/80 mt-0.5">
                        {reportData.salesBreakdown.nettProfitMarginPct.toFixed(1)}% Net Margin
                      </p>
                    </div>
                  </div>

                  {/* 4 Sales Streams Breakdown Cards (Live, Creative, Affiliate, Others = 100%) */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Sales Stream Attribution (Live + Creative + Affiliate + Others = 100%)
                      </h4>
                      <span className="text-[11px] font-bold text-emerald-400">
                        Total Sum:{" "}
                        {reportData.salesBreakdown.streams
                          .reduce((acc, s) => acc + s.shareOfTotalPct, 0)
                          .toFixed(1)}
                        %
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {reportData.salesBreakdown.streams.map((item) => {
                        const displayPct =
                          streamBasis === "total"
                            ? item.shareOfTotalPct
                            : item.shareOfDepartmentPct;
                        return (
                          <div
                            key={item.stream}
                            className="rounded-xl border border-border/60 bg-background/60 p-3.5 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-xs font-extrabold text-foreground">
                                  {item.label}
                                </span>
                                <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                                  {item.stream}
                                </span>
                              </div>
                              <span className="text-xs font-extrabold text-emerald-400">
                                {displayPct.toFixed(1)}%
                              </span>
                            </div>
                            <div className="text-base font-extrabold text-foreground">
                              {formatRM(item.gmv)}
                            </div>
                            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full transition-all"
                                style={{
                                  width: `${Math.min(100, Math.max(0, displayPct))}%`,
                                }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                              <span>
                                Share of Total: {item.shareOfTotalPct.toFixed(1)}%
                              </span>
                              <span>
                                3-Dept Share:{" "}
                                {item.stream === "Others"
                                  ? "N/A (Reconciled)"
                                  : `${item.shareOfDepartmentPct.toFixed(1)}%`}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Stock Health & Reconciliation Note */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/40">
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">
                        Stock &amp; Inventory Fulfillment
                      </p>
                      <p className="text-lg font-extrabold text-foreground mt-1">
                        {reportData.salesBreakdown.stockHealth.fulfilledOrders.toLocaleString()}{" "}
                        Orders
                      </p>
                      <p className="text-xs font-semibold text-emerald-400 mt-0.5">
                        {reportData.salesBreakdown.stockHealth.fulfillmentLevelPct.toFixed(1)}%
                        Stock Health
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-foreground mb-1">
                        Executive Stream Reconciliation Note (Slide 5)
                      </label>
                      <textarea
                        rows={2}
                        value={executiveNotes.reconciliationNote ?? ""}
                        onChange={(e) =>
                          updateExecutiveNote("reconciliationNote", e.target.value)
                        }
                        className="w-full rounded-xl border border-border/60 bg-background/70 p-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>
                  </div>
                </Tabs.Content>

                {/* Section 5: Event Analysis Campaign Peaks */}
                <Tabs.Content value="section-5" className="space-y-5 focus:outline-none">
                  <SectionHeader
                    section={SECTIONS[4]}
                    subtitle="Major campaign peaks with GMV Revenue, Net Profit, Target Achievement %, Ad Spend, ROAS, Orders, AOV, and Top SKU."
                  />

                  {/* Event Picker */}
                  {availableEvents.length > 0 && (
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-foreground">
                          Select Up to 4 Campaign Events (Leave unselected for default top 4)
                        </p>
                        {selectedEventIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedEventIds([])}
                            className="text-[11px] text-primary hover:underline cursor-pointer"
                          >
                            Reset to Default 4
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {availableEvents.map((ev) => {
                          const isChecked = selectedEventIds.includes(ev.id);
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => toggleEventSelection(ev.id)}
                              className={cn(
                                "px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                                isChecked
                                  ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                                  : "bg-background/60 text-muted-foreground border-border/50 hover:text-foreground"
                              )}
                            >
                              {ev.name} ({ev.startDate.slice(5)}–{ev.endDate.slice(5)})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Event Cards Grid */}
                  {reportData.events.items.length === 0 ? (
                    <div className="rounded-xl border border-border/50 bg-muted/10 p-8 text-center text-xs text-muted-foreground">
                      No campaign events found. Add events in Event Analysis or adjust date filters.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {reportData.events.items.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-xl border border-amber-500/25 bg-background/70 p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2 border-b border-border/40 pb-2.5">
                            <div>
                              <h5 className="text-sm font-extrabold text-foreground">
                                {ev.name}
                              </h5>
                              <p className="text-[10px] font-semibold text-amber-400">
                                {ev.dateBadge}
                              </p>
                            </div>
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              {ev.achievementPct.toFixed(1)}% Target
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <div>
                              <p className="text-[10px] text-muted-foreground uppercase">
                                GMV Revenue
                              </p>
                              <p className="font-extrabold text-foreground">
                                {formatRM(ev.gmvRevenue)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] text-muted-foreground uppercase">
                                Net Profit ({ev.profitMarginPct.toFixed(1)}%)
                              </p>
                              <p className="font-extrabold text-emerald-400">
                                {formatRM(ev.netProfit)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] text-muted-foreground uppercase">
                                Ad Spend / ROAS
                              </p>
                              <p className="font-bold text-foreground">
                                {formatCompactRM(ev.adSpend)} ({ev.roas.toFixed(2)}x)
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] text-muted-foreground uppercase">
                                Orders / AOV
                              </p>
                              <p className="font-bold text-foreground">
                                {ev.orders.toLocaleString()} • {formatRM(ev.aov)}
                              </p>
                            </div>
                          </div>

                          {ev.topSku && (
                            <div className="text-[11px] rounded-lg bg-muted/40 px-2.5 py-1.5 flex items-center justify-between">
                              <span className="text-muted-foreground">Winning SKU:</span>
                              <span className="font-bold text-foreground">
                                {ev.topSku.code} ({ev.topSku.units.toLocaleString()} units)
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Total Event Net Profit Verification Banner */}
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-emerald-300">
                        Cumulative Campaign Peaks Summary
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Combined GMV: {formatRM(reportData.events.totalGmv)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase text-emerald-300">
                        Total Verified Net Profit
                      </p>
                      <p className="text-lg font-extrabold text-emerald-400">
                        {formatRM(reportData.events.totalNetProfit)}
                      </p>
                    </div>
                  </div>
                </Tabs.Content>

                {/* Section 6: Event Strategy Overlay */}
                <Tabs.Content value="section-6" className="space-y-5 focus:outline-none">
                  <SectionHeader
                    section={SECTIONS[5]}
                    subtitle="Manual Executive Strategy Overlay for Campaign & Event Execution (Rendered on Slide 8)."
                  />

                  <StrategyOverlayEditor
                    sectionKey="event_strategy"
                    strategy={strategies.event_strategy}
                    onChange={updateStrategyField}
                    onReset={resetStrategySection}
                    contextLabel="Event Campaign Execution"
                    kpiSummary={[
                      {
                        label: "Combined Event GMV",
                        value: formatCompactRM(reportData.events.totalGmv),
                      },
                      {
                        label: "Total Event Net Profit",
                        value: formatCompactRM(reportData.events.totalNetProfit),
                      },
                      {
                        label: "Campaigns Analyzed",
                        value: `${reportData.events.items.length} Events`,
                      },
                    ]}
                  />
                </Tabs.Content>

                {/* Section 7: TikTok Ads & Shop Performance */}
                <Tabs.Content value="section-7" className="space-y-5 focus:outline-none">
                  <SectionHeader
                    section={SECTIONS[6]}
                    subtitle={`TikTok Shop & Ads Before-Tax vs After-Tax (16% SST+WHT) telemetry for ${reportData.targetPacing.rangeLabel}.`}
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-pink-500/30 bg-pink-500/10 p-3.5">
                      <p className="text-[10px] font-bold uppercase text-pink-300">
                        TikTok Shop GMV (Pacing)
                      </p>
                      <p className="text-lg font-extrabold text-foreground mt-1">
                        {formatRM(reportData.targetPacing.tiktok.gmv)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">
                        Ad Spend (Before Tax)
                      </p>
                      <p className="text-lg font-extrabold text-foreground mt-1">
                        {formatRM(reportData.targetPacing.tiktok.spendBeforeTax)}
                      </p>
                      <p className="text-[11px] font-bold text-emerald-400 mt-0.5">
                        ROAS Before Tax: {reportData.targetPacing.tiktok.roasBeforeTax.toFixed(2)}x
                      </p>
                    </div>
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                      <p className="text-[10px] font-bold uppercase text-amber-300">
                        Ad Spend (After 16% SST+WHT)
                      </p>
                      <p className="text-lg font-extrabold text-foreground mt-1">
                        {formatRM(reportData.targetPacing.tiktok.spendAfterTax)}
                      </p>
                      <p className="text-[11px] font-bold text-amber-300 mt-0.5">
                        ROAS After Tax: {reportData.targetPacing.tiktok.roasAfterTax.toFixed(2)}x
                      </p>
                    </div>
                  </div>

                  {/* Overall MTD Target Pacing Summary */}
                  <div className="rounded-xl border border-border/60 bg-background/60 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                          MTD Target Pacing Overview ({reportData.targetPacing.rangeLabel})
                        </h4>
                        <p className="text-[11px] text-muted-foreground">
                          Actual MTD Sales: {formatRM(reportData.targetPacing.actualMtdSales)} vs
                          Target: {formatRM(reportData.targetPacing.monthlyTarget)}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-primary">
                        {reportData.targetPacing.attainmentPct.toFixed(1)}% Attained
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-emerald-500 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(0, reportData.targetPacing.attainmentPct))}%`,
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-foreground mb-1">
                        Target Pacing &amp; Tax Impact Note (Slide 6)
                      </label>
                      <textarea
                        rows={2}
                        value={executiveNotes.pacingNote ?? ""}
                        onChange={(e) => updateExecutiveNote("pacingNote", e.target.value)}
                        className="w-full rounded-xl border border-border/60 bg-background/70 p-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>
                  </div>
                </Tabs.Content>

                {/* Section 8: TikTok Strategy Overlay */}
                <Tabs.Content value="section-8" className="space-y-5 focus:outline-none">
                  <SectionHeader
                    section={SECTIONS[7]}
                    subtitle="Manual Executive Strategy Overlay for TikTok Shop & Ads Scaling (Rendered on Slide 9)."
                  />

                  <StrategyOverlayEditor
                    sectionKey="tiktok_strategy"
                    strategy={strategies.tiktok_strategy}
                    onChange={updateStrategyField}
                    onReset={resetStrategySection}
                    contextLabel="TikTok Shop & GMV Max Ads"
                    kpiSummary={[
                      {
                        label: "TikTok Pacing GMV",
                        value: formatCompactRM(reportData.targetPacing.tiktok.gmv),
                      },
                      {
                        label: "ROAS Before Tax",
                        value: `${reportData.targetPacing.tiktok.roasBeforeTax.toFixed(2)}x`,
                      },
                      {
                        label: "ROAS After 16% Tax",
                        value: `${reportData.targetPacing.tiktok.roasAfterTax.toFixed(2)}x`,
                      },
                    ]}
                  />
                </Tabs.Content>

                {/* Section 9: Shopee Store Performance */}
                <Tabs.Content value="section-9" className="space-y-5 focus:outline-none">
                  <SectionHeader
                    section={SECTIONS[8]}
                    subtitle={`Shopee Marketplace Before-Tax vs After-Tax (16% SST+WHT) telemetry for ${reportData.targetPacing.rangeLabel}.`}
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-3.5">
                      <p className="text-[10px] font-bold uppercase text-orange-300">
                        Shopee Store GMV (Pacing)
                      </p>
                      <p className="text-lg font-extrabold text-foreground mt-1">
                        {formatRM(reportData.targetPacing.shopee.gmv)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">
                        Shopee Spend (Before Tax)
                      </p>
                      <p className="text-lg font-extrabold text-foreground mt-1">
                        {formatRM(reportData.targetPacing.shopee.spendBeforeTax)}
                      </p>
                      <p className="text-[11px] font-bold text-emerald-400 mt-0.5">
                        ROAS Before Tax: {reportData.targetPacing.shopee.roasBeforeTax.toFixed(2)}x
                      </p>
                    </div>
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                      <p className="text-[10px] font-bold uppercase text-amber-300">
                        Shopee Spend (After 16% Tax)
                      </p>
                      <p className="text-lg font-extrabold text-foreground mt-1">
                        {formatRM(reportData.targetPacing.shopee.spendAfterTax)}
                      </p>
                      <p className="text-[11px] font-bold text-amber-300 mt-0.5">
                        ROAS After Tax: {reportData.targetPacing.shopee.roasAfterTax.toFixed(2)}x
                      </p>
                    </div>
                  </div>

                  {/* Side-by-Side Channel Efficiency Table */}
                  <div className="rounded-xl border border-border/60 overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-muted/40 border-b border-border/50 text-[10px] font-extrabold uppercase text-muted-foreground">
                          <th className="py-2.5 px-3">Metric ({reportData.targetPacing.rangeLabel})</th>
                          <th className="py-2.5 px-3 text-right text-pink-400">TikTok Shop</th>
                          <th className="py-2.5 px-3 text-right text-orange-400">Shopee Store</th>
                          <th className="py-2.5 px-3 text-right text-primary">Blended Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/30">
                        <tr>
                          <td className="py-2 px-3 font-semibold">Gross Merchandise Value (GMV)</td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatRM(reportData.targetPacing.tiktok.gmv)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatRM(reportData.targetPacing.shopee.gmv)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            {formatRM(reportData.targetPacing.actualMtdSales)}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-semibold">Ad Spend (Before Tax)</td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatRM(reportData.targetPacing.tiktok.spendBeforeTax)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatRM(reportData.targetPacing.shopee.spendBeforeTax)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            {formatRM(
                              reportData.targetPacing.tiktok.spendBeforeTax +
                                reportData.targetPacing.shopee.spendBeforeTax
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-semibold">Ad Spend (After 16% SST+WHT)</td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatRM(reportData.targetPacing.tiktok.spendAfterTax)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatRM(reportData.targetPacing.shopee.spendAfterTax)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            {formatRM(
                              reportData.targetPacing.tiktok.spendAfterTax +
                                reportData.targetPacing.shopee.spendAfterTax
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-semibold">ROAS (Before / After Tax)</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-pink-400">
                            {reportData.targetPacing.tiktok.roasBeforeTax.toFixed(2)}x /{" "}
                            {reportData.targetPacing.tiktok.roasAfterTax.toFixed(2)}x
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-orange-400">
                            {reportData.targetPacing.shopee.roasBeforeTax.toFixed(2)}x /{" "}
                            {reportData.targetPacing.shopee.roasAfterTax.toFixed(2)}x
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-emerald-400">
                            {reportData.targetPacing.blendedRoasBeforeTax.toFixed(2)}x /{" "}
                            {reportData.targetPacing.blendedRoasAfterTax.toFixed(2)}x
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </Tabs.Content>

                {/* Section 10: Shopee Strategy Overlay & Cover Notes */}
                <Tabs.Content value="section-10" className="space-y-5 focus:outline-none">
                  <SectionHeader
                    section={SECTIONS[9]}
                    subtitle="Manual Executive Strategy Overlay for Shopee Marketplace (Slide 10) & Cover Metadata (Slide 1)."
                  />

                  <StrategyOverlayEditor
                    sectionKey="shopee_strategy"
                    strategy={strategies.shopee_strategy}
                    onChange={updateStrategyField}
                    onReset={resetStrategySection}
                    contextLabel="Shopee Store & Ads Optimization"
                    kpiSummary={[
                      {
                        label: "Shopee Pacing GMV",
                        value: formatCompactRM(reportData.targetPacing.shopee.gmv),
                      },
                      {
                        label: "ROAS Before Tax",
                        value: `${reportData.targetPacing.shopee.roasBeforeTax.toFixed(2)}x`,
                      },
                      {
                        label: "ROAS After 16% Tax",
                        value: `${reportData.targetPacing.shopee.roasAfterTax.toFixed(2)}x`,
                      },
                    ]}
                  />

                  {/* Cover Slide Metadata Editor */}
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3 pt-4">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                      Executive Cover Slide Metadata (Slide 1)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                          Cover Subtitle
                        </label>
                        <input
                          type="text"
                          value={subtitle}
                          onChange={(e) => {
                            setSubtitle(e.target.value);
                            updateExecutiveNote("coverSubtitle", e.target.value);
                          }}
                          className="w-full rounded-lg border border-border/60 bg-background/80 px-3 py-1.5 text-xs text-foreground"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                          Presentation Date
                        </label>
                        <input
                          type="date"
                          value={executiveNotes.presentationDate ?? ""}
                          onChange={(e) =>
                            updateExecutiveNote("presentationDate", e.target.value)
                          }
                          className="w-full rounded-lg border border-border/60 bg-background/80 px-3 py-1.5 text-xs text-foreground"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                        Executive Cover Description
                      </label>
                      <textarea
                        rows={2}
                        value={executiveNotes.coverDescription ?? ""}
                        onChange={(e) =>
                          updateExecutiveNote("coverDescription", e.target.value)
                        }
                        className="w-full rounded-lg border border-border/60 bg-background/80 p-2.5 text-xs text-foreground"
                      />
                    </div>
                  </div>
                </Tabs.Content>

                {/* Bottom Stepper Navigation Bar */}
                <div className="flex items-center justify-between pt-5 mt-6 border-t border-border/40">
                  <button
                    type="button"
                    onClick={goPrevSection}
                    disabled={activeSectionIndex <= 0}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold border border-border/60 bg-muted/40 hover:bg-muted text-foreground flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous Section
                  </button>

                  <span className="text-xs font-semibold text-muted-foreground">
                    Step {activeSectionIndex + 1} of {SECTIONS.length}
                  </span>

                  <button
                    type="button"
                    onClick={goNextSection}
                    disabled={activeSectionIndex >= SECTIONS.length - 1}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-white flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                  >
                    Next Section
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Tabs.Root>
          </div>
        )}

        {/* Live 16:9 Slide Deck Preview Column (Always mounted so PDF export ref works in any mode) */}
        <div
          className={cn(
            viewMode === "split"
              ? "2xl:col-span-6"
              : viewMode === "preview"
              ? "w-full"
              : "sr-only print:not-sr-only"
          )}
        >
          <div className="rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl p-3 sm:p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between border-b border-border/40 pb-2.5 no-print">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                  Live 16:9 Executive Slide Deck Preview (10 Slides)
                </h3>
              </div>
              <span className="text-[11px] text-muted-foreground">
                1280×720 Widescreen Print-Ready
              </span>
            </div>

            <div className="overflow-x-auto">
              <ReportPreview
                title={title}
                data={reportData}
                strategies={strategies}
                executiveNotes={executiveNotes}
                streamBasis={streamBasis}
                containerRef={previewContainerRef}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Subcomponents for Builder Tabs                                             */
/* -------------------------------------------------------------------------- */

function SectionHeader({
  section,
  subtitle,
}: {
  section: SectionDefinition;
  subtitle: string;
}): React.JSX.Element {
  return (
    <div className="border-b border-border/40 pb-3">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border",
            section.accentClass
          )}
        >
          Section {section.number} • {section.category}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
          {section.slideLabel}
        </span>
      </div>
      <h3 className="text-base sm:text-lg font-extrabold text-foreground mt-1.5">
        {section.title}
      </h3>
      <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
    </div>
  );
}

function MatrixKpiGrid({
  matrix,
  accent,
  showShare = false,
}: {
  matrix: BrandMatrixSummary;
  accent: "indigo" | "blue" | "purple";
  showShare?: boolean;
}): React.JSX.Element {
  const borderMap = {
    indigo: "border-indigo-500/30 bg-indigo-500/10 text-indigo-300",
    blue: "border-blue-500/30 bg-blue-500/10 text-blue-300",
    purple: "border-purple-500/30 bg-purple-500/10 text-purple-300",
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className={cn("rounded-xl border p-3", borderMap[accent])}>
        <p className="text-[10px] font-bold uppercase opacity-80">Total Sales</p>
        <p className="text-base font-extrabold text-foreground mt-1">
          {formatCompactRM(matrix.totalSales)}
        </p>
        <p className="text-[10px] opacity-90 mt-0.5">
          {showShare
            ? `${matrix.consortiumSharePct.toFixed(1)}% of Consortium`
            : `Cost: ${formatCompactRM(matrix.totalCost)}`}
        </p>
      </div>

      <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
        <p className="text-[10px] font-bold uppercase text-muted-foreground">
          Peak Monthly Sales
        </p>
        <p className="text-base font-extrabold text-emerald-400 mt-1">
          {formatCompactRM(matrix.peakMonth.sales)}
        </p>
        <p className="text-[10px] text-muted-foreground mt-0.5">
          {matrix.peakMonth.monthLabel} ({matrix.peakMonth.roas.toFixed(2)}x ROAS)
        </p>
      </div>

      <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
        <p className="text-[10px] font-bold uppercase text-muted-foreground">
          Blended / Peak ROI
        </p>
        <p className="text-base font-extrabold text-foreground mt-1">
          {matrix.blendedRoas.toFixed(2)}x Blended
        </p>
        <p className="text-[10px] text-emerald-400 mt-0.5">
          Peak: {matrix.peakRoasMonth.roas.toFixed(2)}x ({matrix.peakRoasMonth.monthLabel})
        </p>
      </div>

      <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
        <p className="text-[10px] font-bold uppercase text-muted-foreground">
          Latest Month ({matrix.latestMonth.monthLabel})
        </p>
        <p className="text-base font-extrabold text-foreground mt-1">
          {formatCompactRM(matrix.latestMonth.sales)}
        </p>
        <p className="text-[10px] text-muted-foreground mt-0.5">
          Cost: {formatCompactRM(matrix.latestMonth.cost)} ({matrix.latestMonth.roas.toFixed(2)}x)
        </p>
      </div>
    </div>
  );
}

function MonthlyMatrixTable({
  matrix,
  showLazada,
}: {
  matrix: BrandMatrixSummary;
  showLazada: boolean;
}): React.JSX.Element {
  if (matrix.monthlyRows.length === 0) {
    return (
      <div className="rounded-xl border border-border/50 bg-muted/10 p-6 text-center text-xs text-muted-foreground">
        Loading or no monthly records in the selected date window.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/60 overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-muted/40 border-b border-border/50 text-[10px] font-extrabold uppercase text-muted-foreground">
            <th className="py-2 px-2.5">Month</th>
            <th className="py-2 px-2.5 text-right">TikTok Sales</th>
            <th className="py-2 px-2.5 text-right">Shopee Sales</th>
            {showLazada && <th className="py-2 px-2.5 text-right">Lazada</th>}
            <th className="py-2 px-2.5 text-right">Total Sales</th>
            <th className="py-2 px-2.5 text-right">Ad Spend</th>
            <th className="py-2 px-2.5 text-right">ROAS</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/30">
          {matrix.monthlyRows.map((row) => (
            <tr
              key={row.monthKey}
              className={cn(
                "hover:bg-muted/20",
                row.isPeakSales && "bg-emerald-500/5"
              )}
            >
              <td className="py-1.5 px-2.5 font-semibold flex items-center gap-1.5">
                <span>{row.shortLabel}</span>
                {row.isPeakSales && (
                  <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400">
                    PEAK
                  </span>
                )}
              </td>
              <td className="py-1.5 px-2.5 text-right font-mono">
                {formatCompactRM(row.tiktokSales)}
              </td>
              <td className="py-1.5 px-2.5 text-right font-mono">
                {formatCompactRM(row.shopeeSales)}
              </td>
              {showLazada && (
                <td className="py-1.5 px-2.5 text-right font-mono text-muted-foreground">
                  {row.lazadaSales > 0 ? formatCompactRM(row.lazadaSales) : "-"}
                </td>
              )}
              <td className="py-1.5 px-2.5 text-right font-mono font-bold text-foreground">
                {formatCompactRM(row.totalSales)}
              </td>
              <td className="py-1.5 px-2.5 text-right font-mono text-muted-foreground">
                {formatCompactRM(row.totalCost)}
              </td>
              <td className="py-1.5 px-2.5 text-right font-mono font-bold text-emerald-400">
                {row.totalRoas.toFixed(2)}x
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-muted/50 border-t border-border/60 font-extrabold text-foreground">
            <td className="py-2 px-2.5">TOTAL</td>
            <td className="py-2 px-2.5 text-right font-mono">
              {formatCompactRM(
                matrix.monthlyRows.reduce((s, r) => s + r.tiktokSales, 0)
              )}
            </td>
            <td className="py-2 px-2.5 text-right font-mono">
              {formatCompactRM(
                matrix.monthlyRows.reduce((s, r) => s + r.shopeeSales, 0)
              )}
            </td>
            {showLazada && (
              <td className="py-2 px-2.5 text-right font-mono">
                {formatCompactRM(
                  matrix.monthlyRows.reduce((s, r) => s + r.lazadaSales, 0)
                )}
              </td>
            )}
            <td className="py-2 px-2.5 text-right font-mono text-primary">
              {formatCompactRM(matrix.totalSales)}
            </td>
            <td className="py-2 px-2.5 text-right font-mono">
              {formatCompactRM(matrix.totalCost)}
            </td>
            <td className="py-2 px-2.5 text-right font-mono text-emerald-400">
              {matrix.blendedRoas.toFixed(2)}x
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function StrategyOverlayEditor({
  sectionKey,
  strategy,
  onChange,
  onReset,
  contextLabel,
  kpiSummary,
}: {
  sectionKey: "event_strategy" | "tiktok_strategy" | "shopee_strategy";
  strategy: StrategyInput;
  onChange: (
    sectionKey: "event_strategy" | "tiktok_strategy" | "shopee_strategy",
    field: keyof Omit<StrategyInput, "sectionKey">,
    value: string
  ) => void;
  onReset: (
    sectionKey: "event_strategy" | "tiktok_strategy" | "shopee_strategy"
  ) => void;
  contextLabel: string;
  kpiSummary: { label: string; value: string }[];
}): React.JSX.Element {
  return (
    <div className="space-y-4">
      {/* Reference Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/20 p-3">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs font-extrabold text-foreground">
            {contextLabel} Reference:
          </span>
          {kpiSummary.map((kpi) => (
            <div key={kpi.label} className="text-xs">
              <span className="text-muted-foreground">{kpi.label}: </span>
              <span className="font-extrabold text-foreground">{kpi.value}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onReset(sectionKey)}
          className="text-[11px] font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          Reset Template
        </button>
      </div>

      {/* 3 Structured Qualitative Strategy Inputs */}
      <div className="space-y-3.5">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              1. Right Strategy (What Worked Well &amp; Core Drivers)
            </label>
            <span className="text-[10px] text-muted-foreground">
              {strategy.rightStrategy.length} chars
            </span>
          </div>
          <textarea
            rows={3}
            value={strategy.rightStrategy}
            onChange={(e) => onChange(sectionKey, "rightStrategy", e.target.value)}
            placeholder="Document winning strategies, high-ROAS campaigns, hero SKUs, and operational wins..."
            className="w-full rounded-lg border border-border/60 bg-background/80 p-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold uppercase tracking-wider text-rose-400">
              2. Challenges &amp; Bottlenecks (Risks &amp; Constraints)
            </label>
            <span className="text-[10px] text-muted-foreground">
              {strategy.challenge.length} chars
            </span>
          </div>
          <textarea
            rows={3}
            value={strategy.challenge}
            onChange={(e) => onChange(sectionKey, "challenge", e.target.value)}
            placeholder="Document key challenges such as CPM inflation, 16% SST+WHT tax drag, stockouts, or conversion dips..."
            className="w-full rounded-lg border border-border/60 bg-background/80 p-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/40"
          />
        </div>

        <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold uppercase tracking-wider text-blue-400">
              3. Next Strategy &amp; Action Plan (Forward Execution)
            </label>
            <span className="text-[10px] text-muted-foreground">
              {strategy.nextStrategy.length} chars
            </span>
          </div>
          <textarea
            rows={3}
            value={strategy.nextStrategy}
            onChange={(e) => onChange(sectionKey, "nextStrategy", e.target.value)}
            placeholder="Outline next-month action items, budget reallocation, affiliate seeding, and target guardrails..."
            className="w-full rounded-lg border border-border/60 bg-background/80 p-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>
      </div>
    </div>
  );
}

export default ReportBuilder;
