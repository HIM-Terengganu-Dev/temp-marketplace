"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Search,
  Calendar,
  Clock,
  User,
  Trash2,
  Edit3,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  FileEdit,
  AlertTriangle,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SavedReport } from "@/types/reports";

export default function ManagementReportsDashboardPage(): React.JSX.Element {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "published">("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/reports");
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? `Failed to load saved reports (HTTP ${res.status})`);
      }
      const json = (await res.json()) as { reports?: SavedReport[] } | SavedReport[];
      const list: SavedReport[] = Array.isArray(json)
        ? json
        : Array.isArray(json.reports)
        ? json.reports
        : [];
      setReports(list);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to fetch saved reports";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleDelete = async (id: string, reportTitle: string) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete executive report "${reportTitle}"? This action cannot be undone.`)
    ) {
      return;
    }

    setDeletingId(id);
    try {
      const res = await fetch(`/api/reports/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? `Failed to delete report (${res.status})`);
      }
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete report";
      setError(message);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredReports = reports.filter((r) => {
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.title.toLowerCase().includes(q) ||
      (r.subtitle ?? "").toLowerCase().includes(q) ||
      r.createdBy.toLowerCase().includes(q) ||
      r.rangeStart.includes(q) ||
      r.rangeEnd.includes(q);
    return matchesStatus && matchesSearch;
  });

  const draftCount = reports.filter((r) => r.status === "draft").length;
  const publishedCount = reports.filter((r) => r.status === "published").length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full min-w-0">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/analytics"
              className="hover:text-foreground inline-flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Marketing Analytics
            </Link>
            <span>•</span>
            <span className="font-semibold text-primary">Executive Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary via-purple-400 to-indigo-500 bg-clip-text text-transparent flex items-center gap-2.5">
            <FileText className="h-7 w-7 text-primary flex-shrink-0" />
            <span>Automated Management Reports</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Generate, save, and export 10-slide Executive Intelligence Reports with live Consortium, HIM Wellness, and WEROCA telemetry plus qualitative Strategy Overlays.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadReports()}
            disabled={isLoading}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold border border-border/60 bg-muted/40 hover:bg-muted text-foreground flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
            Refresh
          </button>

          <Link
            href="/analytics/reports/new"
            className="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20 flex items-center gap-1.5 transition-all whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            New Executive Report
          </Link>
        </div>
      </div>

      {/* Summary Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-md p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Total Saved Reports
            </p>
            <p className="text-2xl font-extrabold text-foreground mt-1">{reports.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-md p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Published Board Decks
            </p>
            <p className="text-2xl font-extrabold text-emerald-400 mt-1">{publishedCount}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-md p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Working Drafts
            </p>
            <p className="text-2xl font-extrabold text-amber-400 mt-1">{draftCount}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <FileEdit className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Search & Status Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-md p-3.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reports by title, creator, or date range..."
            className="w-full rounded-xl border border-border/60 bg-background/70 pl-9 pr-3.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        <div className="inline-flex items-center rounded-xl border border-border/60 bg-muted/30 p-1 self-start sm:self-auto">
          {(["all", "published", "draft"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer",
                statusFilter === st
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300 flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Reports List */}
      {isLoading ? (
        <div className="rounded-2xl border border-border/40 bg-card/40 p-12 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <RefreshCw className="h-7 w-7 text-primary animate-spin" />
          <p className="text-xs font-bold uppercase tracking-wider">
            Loading Saved Management Reports...
          </p>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-2xl border border-border/50 bg-card/40 p-12 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
            <FileText className="h-6 w-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-extrabold text-foreground">
              {reports.length === 0
                ? "No Executive Reports Saved Yet"
                : "No Reports Match Your Filter"}
            </h3>
            <p className="text-xs text-muted-foreground">
              Create a new automated management report to aggregate Consortium, HIM Wellness, and WEROCA metrics with custom Strategy Overlays and 16:9 PDF export.
            </p>
          </div>
          <div>
            <Link
              href="/analytics/reports/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20 transition-all"
            >
              <Plus className="h-4 w-4" />
              Create First Executive Report
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              className="group rounded-2xl border border-border/60 bg-card/70 hover:border-primary/40 backdrop-blur-md p-5 transition-all flex flex-col justify-between gap-4 shadow-sm hover:shadow-md"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border",
                        report.status === "published"
                          ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                          : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                      )}
                    >
                      {report.status}
                    </span>
                    {report.streamMonth && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                        Stream Month: {report.streamMonth}
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] font-mono text-muted-foreground">
                    #{report.id.slice(0, 8)}
                  </span>
                </div>

                <div>
                  <Link
                    href={`/analytics/reports/${report.id}`}
                    className="text-base font-extrabold text-foreground group-hover:text-primary transition-colors line-clamp-1"
                  >
                    {report.title}
                  </Link>
                  {report.subtitle && (
                    <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                      {report.subtitle}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                    <span className="truncate">
                      {report.rangeStart} → {report.rangeEnd}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-purple-400 flex-shrink-0" />
                    <span className="truncate">{report.createdBy}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border/40">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    Updated{" "}
                    {new Date(report.updatedAt).toLocaleDateString("en-MY", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/analytics/reports/${report.id}`}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/15 hover:bg-primary/25 text-primary border border-primary/30 flex items-center gap-1.5 transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Open &amp; Export PDF
                  </Link>

                  <button
                    type="button"
                    onClick={() => void handleDelete(report.id, report.title)}
                    disabled={deletingId === report.id}
                    className="p-1.5 rounded-xl text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-colors cursor-pointer disabled:opacity-50"
                    title="Delete Report"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
