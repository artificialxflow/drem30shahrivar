import { Document, Page, pdfjs } from 'react-pdf';
import { useState } from 'react';

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

interface ExamPdfViewerProps {
  fileUrl: string;
}

export default function ExamPdfViewer({ fileUrl }: ExamPdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);

  return (
    <div className="h-full w-full overflow-auto">
      <Document file={fileUrl} onLoadSuccess={({ numPages }) => setNumPages(numPages)}>
        <Page pageNumber={1} width={400} />
      </Document>
      {numPages && (
        <p className="text-[11px] text-slate-500 mt-1 px-2">
          صفحات: {numPages}
        </p>
      )}
    </div>
  );
}

