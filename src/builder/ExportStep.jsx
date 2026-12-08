import { useEffect, useId, useRef, useState } from 'react';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  FolderArchive,
  Globe,
} from 'lucide-react';
import { renderTemplate, buildSingleHtml } from '../templates/index';
import { generateCV } from '../lib/cv';
import { isSupabaseConfigured } from '../lib/supabase';

/**
 * ExportStep — Portfolio downloads (Single HTML + ZIP), Live Link publishing, and CV export.
 */
export default function ExportStep({
  portfolioId,
  data,
  isPublished = false,
  onPublishedChange,
}) {
  const [zipDownloading, setZipDownloading] = useState(false);
  const [htmlDownloading, setHtmlDownloading] = useState(false);
  const [cvDownloading, setCvDownloading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [copyState, setCopyState] = useState(null); // null | 'copied' | 'failed'
  const [copyAnnouncement, setCopyAnnouncement] = useState('');

  const copyTimerRef = useRef(null);
  const lastAnnouncementRef = useRef('');
  const liveUrlInputId = useId();

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const profileComplete = Boolean(
    data?.profile?.fullName?.trim() && data?.profile?.jobTitle?.trim()
  );
  const hasContent =
    profileComplete &&
    ((data?.skills?.length ?? 0) > 0 || (data?.projects?.length ?? 0) > 0);

  const livePath = portfolioId ? `/p/${portfolioId}` : '';
  const liveUrl =
    livePath && typeof window !== 'undefined'
      ? `${window.location.origin}${livePath}`
      : livePath;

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

  /* ── Publish / Unpublish live link ── */
  const handleTogglePublish = async () => {
    if (!portfolioId || !onPublishedChange || publishing) return;
    setPublishError('');
    setPublishing(true);
    try {
      await onPublishedChange(!isPublished);
    } catch (err) {
      setPublishError(err?.message || 'Failed to update publish status.');
    } finally {
      setPublishing(false);
    }
  };

  /* ── Copy live link ── */
  const handleCopyLiveUrl = async () => {
    if (!liveUrl) return;
    let ok;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(liveUrl);
        ok = true;
      } else {
        ok = legacyCopy(liveUrl);
      }
    } catch {
      ok = legacyCopy(liveUrl);
    }

    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    let message = ok ? 'Copied' : 'Copy failed';
    if (message === lastAnnouncementRef.current) {
      message += '\u00A0';
    }
    lastAnnouncementRef.current = message;

    setCopyState(ok ? 'copied' : 'failed');
    setCopyAnnouncement('');
    requestAnimationFrame(() => setCopyAnnouncement(message));

    copyTimerRef.current = setTimeout(() => {
      setCopyState(null);
      setCopyAnnouncement('');
    }, 2000);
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
        <h2 className="text-xl font-serif font-semibold">Publish &amp; Export</h2>
        <p className="text-sm text-muted mt-1">
          Publish a live shareable link, download a ready-to-open HTML file, or
          export the full source bundle.
        </p>
      </div>

      {!profileComplete && (
        <div className="p-4 border border-accent/40 bg-accent/5 rounded-[2px] text-sm text-accent">
          Complete at least your <strong>Full name</strong> and{' '}
          <strong>Job title</strong> in the Profile step before publishing or
          exporting.
        </div>
      )}

      {/* Publish Live Link card */}
      <div className="border border-line rounded-[2px] p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Globe className="h-5 w-5 text-brand mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-semibold font-serif text-base">
                Publish Live Link
              </h3>
              <p className="text-sm text-muted mt-0.5">
                Make your portfolio publicly viewable at{' '}
                <code className="font-mono text-xs text-ink">
                  /p/{portfolioId || ':id'}
                </code>
                .
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 inline-flex items-center px-2 py-0.5 text-[11px] font-mono uppercase tracking-wider rounded-[3px] border ${
              isPublished
                ? 'bg-brand/10 text-brand border-brand/30'
                : 'bg-line/30 text-muted border-line'
            }`}
          >
            {isPublished ? 'Published' : 'Draft'}
          </span>
        </div>

        {publishError && <ErrorMessage>{publishError}</ErrorMessage>}

        {isPublished && liveUrl && (
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id={liveUrlInputId}
                type="text"
                readOnly
                value={liveUrl}
                aria-label="Published portfolio URL"
                onFocus={(e) => e.target.select()}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-white/70 border border-line rounded-[2px] text-ink focus:outline-none focus:border-brand"
              />
              <div className="relative flex items-center gap-2 shrink-0">
                <Button
                  variant="secondary"
                  onClick={handleCopyLiveUrl}
                  className="min-h-[36px] text-xs"
                >
                  {copyState === 'copied' ? (
                    <Check className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copyState === 'copied'
                    ? 'Copied'
                    : copyState === 'failed'
                      ? 'Copy failed'
                      : 'Copy link'}
                </Button>
                <span role="status" className="sr-only">
                  {copyAnnouncement}
                </span>
                <a
                  href={livePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-mono font-medium rounded-[2px] border border-brand text-brand hover:bg-brand hover:text-paper transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Open
                </a>
              </div>
            </div>
            {!isSupabaseConfigured && (
              <p className="text-xs text-muted font-mono">
                Local mode: live link works in this browser. Connect Supabase to share publicly.
              </p>
            )}
          </div>
        )}

        <Button
          variant={isPublished ? 'secondary' : 'primary'}
          onClick={handleTogglePublish}
          disabled={
            !portfolioId ||
            !onPublishedChange ||
            publishing ||
            (!isPublished && !profileComplete)
          }
          className="w-full justify-center"
        >
          <Globe className="h-4 w-4" aria-hidden="true" />
          {publishing
            ? isPublished
              ? 'Unpublishing…'
              : 'Publishing…'
            : isPublished
              ? 'Unpublish Link'
              : 'Publish Live Link'}
        </Button>
      </div>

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

function legacyCopy(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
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
