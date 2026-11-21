'use client';

import React, { useState } from 'react';
import { Download, Loader2, Printer, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface ExportButtonProps {
  reportTitle: string;
  rangeStart: string;
  rangeEnd: string;
  previewContainerRef?: React.RefObject<HTMLDivElement | null>;
  onBeforeExport?: () => Promise<void> | void;
  className?: string;
}

function sanitizeFilenameSegment(input: string): string {
  const cleaned = input
    .trim()
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'Executive-Report';
}

export function ExportButton({
  reportTitle,
  rangeStart,
  rangeEnd,
  previewContainerRef,
  onBeforeExport,
  className,
}: ExportButtonProps): React.JSX.Element {
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleExportPdf = async (): Promise<void> => {
    if (isExporting) return;
    setIsExporting(true);
    setStatusMessage(null);
    setProgressText('Preparing slides...');

    try {
      if (onBeforeExport) {
        await onBeforeExport();
      }

      // Wait for fonts and next animation frame so slides & charts are fully painted
      if (typeof document !== 'undefined' && 'fonts' in document) {
        await document.fonts.ready;
      }
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      const rootElement: ParentNode = previewContainerRef?.current ?? document;
      const slideNodes = Array.from(
        rootElement.querySelectorAll<HTMLElement>('[data-slide-page]')
      );

      if (slideNodes.length === 0) {
        throw new Error(
          'No report slides found to export. Switch to Preview or Split mode and try again.'
        );
      }

      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas-pro'),
        import('jspdf'),
      ]);

      const slideWidth = 1280;
      const slideHeight = 720;

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [slideWidth, slideHeight],
        compress: true,
      });

      for (let i = 0; i < slideNodes.length; i += 1) {
        const slideEl = slideNodes[i];
        setProgressText(`Rendering slide ${i + 1} of ${slideNodes.length}...`);

        const canvas = await html2canvas(slideEl, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: slideEl.offsetWidth || slideWidth,
          height: slideEl.offsetHeight || slideHeight,
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        if (i > 0) {
          pdf.addPage([slideWidth, slideHeight], 'landscape');
        }
        pdf.addImage(imgData, 'JPEG', 0, 0, slideWidth, slideHeight, undefined, 'FAST');
      }

      const safeTitle = sanitizeFilenameSegment(reportTitle);
      const safeStart = sanitizeFilenameSegment(rangeStart || 'start');
      const safeEnd = sanitizeFilenameSegment(rangeEnd || 'end');
      const fileName = `Executive-Report-${safeTitle}-${safeStart}-to-${safeEnd}.pdf`;

      pdf.save(fileName);
      setStatusMessage({
        type: 'success',
        text: `Exported ${slideNodes.length}-slide PDF`,
      });
      setTimeout(() => {
        setStatusMessage(null);
      }, 4000);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to generate PDF report.';
      setStatusMessage({
        type: 'error',
        text: message,
      });
    } finally {
      setIsExporting(false);
      setProgressText('');
    }
  };

  const handlePrint = async (): Promise<void> => {
    if (onBeforeExport) {
      await onBeforeExport();
    }
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className={cn('no-print inline-flex items-center gap-2 flex-wrap', className)}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          void handlePrint();
        }}
        disabled={isExporting}
        className="gap-1.5 border-slate-300 dark:border-slate-700"
        title="Print or Save as PDF via Browser Print Dialog"
      >
        <Printer className="h-4 w-4" />
        <span className="hidden sm:inline">Print Deck</span>
      </Button>

      <Button
        type="button"
        size="sm"
        onClick={() => {
          void handleExportPdf();
        }}
        disabled={isExporting}
        className="gap-2 bg-[#004aad] hover:bg-[#003a8c] text-white shadow-sm font-medium"
      >
        {isExporting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{progressText || 'Generating PDF...'}</span>
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            <span>Generate &amp; Download PDF</span>
          </>
        )}
      </Button>

      {statusMessage && (
        <span
          className={cn(
            'inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-md',
            statusMessage.type === 'success'
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
          )}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </span>
      )}
    </div>
  );
}

export default ExportButton;
