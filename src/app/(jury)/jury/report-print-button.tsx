'use client';

import { useState, type ReactNode } from 'react';
import { Download, Printer, Share2 } from 'lucide-react';
import { buttonClass } from './jury-controls';
import styles from './jury.module.css';

function printReport(fileName?: string) {
  const previous = document.title;
  if (fileName) document.title = fileName;
  const restore = () => {
    document.title = previous;
    window.removeEventListener('afterprint', restore);
  };
  window.addEventListener('afterprint', restore);
  window.print();
}

/** Browser print. No file is generated on the server. */
export function ReportPrintButton({ children }: { children: ReactNode }) {
  return (
    <button type="button" className={`${buttonClass('secondary')} ${styles.reportPrint}`} onClick={() => printReport()}>
      <Printer aria-hidden size={16} />{children}
    </button>
  );
}

/** Opens the browser print dialog so the report can be saved as PDF. */
export function ReportPdfButton({ fileName, children }: { fileName: string; children: ReactNode }) {
  return (
    <button type="button" className={`${buttonClass('secondary')} ${styles.reportPdf}`} onClick={() => printReport(fileName)}>
      <Download aria-hidden size={16} />{children}
    </button>
  );
}

/** Copies the current report address. */
export function ReportShareButton({ children }: { children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`${buttonClass('secondary')} ${styles.reportPrint}`}
      onClick={() => {
        const url = window.location.href;
        void navigator.clipboard?.writeText(url).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        }).catch(() => undefined);
      }}
    >
      <Share2 aria-hidden size={16} />{copied ? '복사됨' : children}
    </button>
  );
}
