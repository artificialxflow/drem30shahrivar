'use client';

import { Document, Page, pdfjs } from 'react-pdf';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';
import { parseApiErrorMessage } from '@/lib/http/parseApiErrorMessage';
import { Button } from '@/components/UIComponents';

if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
}

interface ExamPdfViewerProps {
  /** Protected API URL — fetched with cookies */
  fileUrl?: string | null;
  /** Instant preview from local file (object URL) */
  localBlobUrl?: string | null;
  /** Defaults to fileUrl + ?download=1 when omitted */
  downloadUrl?: string | null;
  className?: string;
}

export default function ExamPdfViewer({
  fileUrl,
  localBlobUrl,
  downloadUrl,
  className = '',
}: ExamPdfViewerProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [documentSrc, setDocumentSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  const resolvedDownloadUrl =
    downloadUrl ??
    (fileUrl
      ? `${fileUrl}${fileUrl.includes('?') ? '&' : '?'}download=1`
      : null);

  useEffect(() => {
    setError(null);
    setNumPages(null);

    if (localBlobUrl) {
      setDocumentSrc(localBlobUrl);
      return () => {};
    }

    if (!fileUrl) {
      setDocumentSrc(null);
      return () => {};
    }

    let revoked: string | null = null;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(fileUrl, { credentials: 'include' });
        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          throw new Error(parseApiErrorMessage(errText, res.status));
        }
        const blob = await res.blob();
        if (blob.type && !blob.type.includes('pdf') && blob.size < 500) {
          throw new Error('پاسخ سرور PDF نیست — احتمالاً خطای دسترسی یا فایل روی دیسک نیست');
        }
        const url = URL.createObjectURL(blob);
        revoked = url;
        if (!cancelled) setDocumentSrc(url);
      } catch (e) {
        if (!cancelled) {
          setDocumentSrc(null);
          setError(e instanceof Error ? e.message : 'بارگذاری PDF ناموفق بود');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [fileUrl, localBlobUrl]);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = shellRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    } else {
      await el.requestFullscreen().catch(() => undefined);
    }
  }, []);

  const handleDownload = useCallback(() => {
    if (resolvedDownloadUrl) {
      window.open(resolvedDownloadUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (documentSrc) {
      const a = document.createElement('a');
      a.href = documentSrc;
      a.download = 'exam.pdf';
      a.click();
    }
  }, [documentSrc, resolvedDownloadUrl]);

  if (error) {
    return <p className="text-xs text-rose-600 p-3">{error}</p>;
  }

  if (!documentSrc) {
    return <p className="text-xs text-slate-500 p-3">در حال آماده‌سازی پیش‌نمایش...</p>;
  }

  const baseWidth = Math.min(typeof window !== 'undefined' ? window.innerWidth - 48 : 640, 720);

  return (
    <div
      ref={shellRef}
      className={`flex flex-col h-full w-full bg-slate-50 ${fullscreen ? 'p-2' : ''} ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2 p-2 border-b border-slate-200 bg-white shrink-0">
        <Button type="button" variant="outline" size="sm" onClick={() => setScale((s) => Math.max(0.5, s - 0.15))}>
          <ZoomOut size={14} />
        </Button>
        <span className="text-[11px] text-slate-600 w-12 text-center">{Math.round(scale * 100)}%</span>
        <Button type="button" variant="outline" size="sm" onClick={() => setScale((s) => Math.min(2.5, s + 0.15))}>
          <ZoomIn size={14} />
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={handleDownload}>
          <Download size={14} className="ml-1" />
          دانلود
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={toggleFullscreen}>
          {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          {fullscreen ? 'خروج' : 'تمام‌صفحه'}
        </Button>
        {numPages != null ? (
          <span className="text-[11px] text-slate-500 mr-auto">{numPages} صفحه</span>
        ) : null}
      </div>
      <div className="flex-1 overflow-auto p-2 space-y-3 min-h-0">
        <Document
          file={documentSrc}
          onLoadSuccess={({ numPages: n }) => setNumPages(n)}
          onLoadError={(e) => setError(e?.message || 'نمایش PDF ممکن نیست')}
          loading={<p className="text-xs text-slate-500 p-3">در حال پردازش PDF...</p>}
        >
          {numPages != null
            ? Array.from({ length: numPages }, (_, i) => (
                <Page
                  key={`page_${i + 1}`}
                  pageNumber={i + 1}
                  width={baseWidth * scale}
                  className="shadow-sm mb-2 mx-auto"
                />
              ))
            : (
                <Page pageNumber={1} width={baseWidth * scale} className="shadow-sm mx-auto" />
              )}
        </Document>
      </div>
    </div>
  );
}