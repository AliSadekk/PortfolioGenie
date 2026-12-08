import { useState } from 'react';
import Button from '../components/Button';
import {
  Download,
  FileCode2,
  FileText,
  FolderArchive,
} from 'lucide-react';
import { renderTemplate, buildSingleHtml } from '../templates/index';
import { generateCV } from '../lib/cv';

/**
 * ExportStep — Portfolio downloads (Single HTML + ZIP) and CV export.
 */
export default function ExportStep({ data }) {
  const [zipDownloading, setZipDownloading] = useState(false);
  const [htmlDownloading, setHtmlDownloading] = useState(false);
  const [cvDownloading, setCvDownloading] = useState(false);

  const profileComplete = Boolean(
    data?.profile?.fullName?.trim() && data?.profile?.jobTitle?.trim()
  );
  const hasContent =
    profileComplete &&
    ((data?.skills?.length ?? 0) > 0 || (data?.projects?.length ?? 0) > 0);

  /* ── Single self-contained HTML download ── */
  const handleDownloadSingleHtml = () => {
    if (htmlDownloading) return;
    setHtmlDownloading(true);
    try {
      const html = buildSingleHtml(data);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      triggerDownload(
        blob,
        buildExportFilename(data, 'Portfolio', 'html'),
        'text/html'
      );
    } finally {
      setHtmlDownloading(false);
    }
  };

  /* ── Portfolio ZIP download ── */
  const handleDownloadPortfolioZip = async () => {
    if (zipDownloading) return;
    setZipDownloading(true);
    try {
      const { default: JSZip } = await import('jszip');
      const files = renderTemplate(data);
      const zip = new JSZip();
      Object.entries(files).forEach(([name, content]) => {
        zip.file(name, content);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      triggerDownload(
        blob,
        buildExportFilename(data, 'Portfolio', 'zip'),
        'application/zip'
      );
    } catch {
      // Fallback: download working self-contained HTML
      const html = buildSingleHtml(data);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      triggerDownload(
        blob,
        buildExportFilename(data, 'Portfolio', 'html'),
        'text/html'
      );
    } finally {
      setZipDownloading(false);
    }
  };

  /* ── CV HTML download ── */
  const handleDownloadCV = () => {
    if (cvDownloading) return;
    setCvDownloading(true);
    try {
      const html = generateCV(data);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      triggerDownload(blob, buildExportFilename(data, 'CV', 'html'), 'text/html');
    } finally {
      setCvDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-serif font-semibold">Export</h2>
        <p className="text-sm text-muted mt-1">
          Download a ready-to-open HTML file, export the full source bundle, or
          generate your CV.
        </p>
      </div>

      {!profileComplete && (
        <div className="p-4 border border-accent/40 bg-accent/5 rounded-[2px] text-sm text-accent">
          Complete at least your <strong>Full name</strong> and{' '}
          <strong>Job title</strong> in the Profile step before exporting.
        </div>
      )}

      {/* Portfolio export card */}
      <div className="border border-line rounded-[2px] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Download className="h-5 w-5 text-brand mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-semibold font-serif text-base">
              Download Portfolio
            </h3>
            <p className="text-sm text-muted mt-0.5">
              Download a single self-contained HTML file that opens styled with
              one click, or download the ZIP bundle (HTML + CSS + JS) for hosting.
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            variant="primary"
            onClick={handleDownloadSingleHtml}
            disabled={!profileComplete || htmlDownloading}
            className="w-full justify-center"
          >
            <FileCode2 className="h-4 w-4" aria-hidden="true" />
            {htmlDownloading ? 'Preparing…' : 'Download Single HTML'}
          </Button>
          <Button
            variant="secondary"
            onClick={handleDownloadPortfolioZip}
            disabled={!profileComplete || zipDownloading}
            className="w-full justify-center"
          >
            <FolderArchive className="h-4 w-4" aria-hidden="true" />
            {zipDownloading ? 'Zipping…' : 'Download ZIP'}
          </Button>
        </div>
      </div>

      {/* CV export card */}
      <div className="border border-line rounded-[2px] p-6 space-y-3">
        <div className="flex items-start gap-3">
          <FileText className="h-5 w-5 text-brand mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-semibold font-serif text-base">CV / Résumé</h3>
            <p className="text-sm text-muted mt-0.5">
              Generates a clean, print-ready CV from your profile, skills, and
              projects. Open in any browser and use <kbd>Ctrl + P</kbd> to print
              or save as PDF.
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          onClick={handleDownloadCV}
          disabled={!hasContent || cvDownloading}
          className="w-full justify-center"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          {cvDownloading ? 'Generating…' : 'Download CV'}
        </Button>
        {!hasContent && profileComplete && (
          <p className="text-xs text-muted font-mono">
            Add at least one skill or project to enable CV export.
          </p>
        )}
      </div>
    </div>
  );
}

function buildExportFilename(data, suffix, ext) {
  const rawName = (data?.profile?.fullName || data?.title || '').trim();
  const safeBase = rawName
    .replace(/[\\/?%*:|"<>]/g, '')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '');
  return safeBase ? `${safeBase}_${suffix}.${ext}` : `${suffix.toLowerCase()}.${ext}`;
}

function triggerDownload(blob, filename, type) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.type = type;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
