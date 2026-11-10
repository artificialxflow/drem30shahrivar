'use client';

import { Document, Page, pdfjs } from 'react-pdf';
import { useEffect, useState } from 'react';
import { parseApiErrorMessage } from '@/lib/http/parseApiErrorMessage';

if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
}

interface ExamPdfViewerProps {
  /** Protected API URL — fetched with cookies */
  fileUrl?: string | null;
  /** Instant preview from local file (object URL) */
  localBlobUrl?: string | null;
}

export default function ExamPdfViewer({ fileUrl, localBlobUrl }: ExamPdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [documentSrc, setDocumentSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  if (error) {
    return <p className="text-xs text-rose-600 p-3">{error}</p>;
  }

  if (!documentSrc) {
    return <p className="text-xs text-slate-500 p-3">در حال آماده‌سازی پیش‌نمایش...</p>;
  }

  return (
    <div className="h-full w-full overflow-auto">
      <Document
        file={documentSrc}
        onLoadSuccess={({ numPages: n }) => setNumPages(n)}
        onLoadError={(e) => setError(e?.message || 'نمایش PDF ممکن نیست')}
        loading={<p className="text-xs text-slate-500 p-3">در حال پردازش PDF...</p>}
      >
        <Page pageNumber={1} width={400} />
      </Document>
      {numPages != null && (
        <p className="text-[11px] text-slate-500 mt-1 px-2">صفحات: {numPages}</p>
      )}
    </div>
  );
}
