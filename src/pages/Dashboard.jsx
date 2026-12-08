import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  listPortfolios,
  createPortfolio,
  createPortfolioWithData,
  deletePortfolio,
  clonePortfolio,
} from '../lib/portfolios';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import DeleteDialog from '../builder/DeleteDialog';
import ImportCvDialog from '../builder/ImportCvDialog';
import { Plus, Copy, Trash2, FileText, ArrowUpRight, FolderKanban, Globe, FileUp } from 'lucide-react';

/**
 * Dashboard — My Portfolios
 * Lists all portfolios belonging to the user.
 * Actions: New · Open · Clone · Delete
 */
export default function Dashboard() {
  const navigate = useNavigate();
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [cvImportOpen, setCvImportOpen] = useState(false);

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, title }
  const [deleting, setDeleting] = useState(false);

  /* ── Load list on mount ── */
  useEffect(() => {
    let cancelled = false;
    listPortfolios()
      .then((rows) => { if (!cancelled) setPortfolios(rows); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  /* ── Actions ── */
  const handleNew = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const row = await createPortfolio('Untitled');
      navigate(`/builder/${row.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleCreateFromCv = async (cvPayload) => {
    if (creating) return;
    setError('');
    setCreating(true);
    try {
      const row = await createPortfolioWithData(cvPayload);
      navigate(`/builder/${row.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleClone = async (id) => {
    try {
      const row = await clonePortfolio(id);
      setPortfolios((prev) => [row, ...prev]);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deletePortfolio(deleteTarget.id);
      setPortfolios((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  /* ── Render ── */
  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <Navbar />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-8 border-b border-line">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-brand mb-1">
              <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
              Workspace
            </div>
            <h1 className="text-3xl font-serif font-bold text-ink">My Portfolios</h1>
            <p className="text-sm text-muted mt-1">
              Click any portfolio to edit it, duplicate it, or export a CV.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/cv"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-mono font-medium rounded-[4px] border border-line text-ink bg-white/60 hover:bg-white transition-colors"
            >
              <FileText className="h-4 w-4 text-brand" aria-hidden="true" />
              CV Maker
            </Link>
            <Button
              variant="secondary"
              onClick={() => setCvImportOpen(true)}
              disabled={creating}
              className="rounded-[4px] bg-white/60 hover:bg-white"
            >
              <FileUp className="h-4 w-4 text-brand" aria-hidden="true" />
              Upload CV
            </Button>
            <Button
              variant="primary"
              onClick={handleNew}
              disabled={creating}
              className="rounded-[4px]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {creating ? 'Creating…' : 'New portfolio'}
            </Button>
          </div>
        </div>

        {error && <ErrorMessage className="mb-6">{error}</ErrorMessage>}

        {loading && (
          <div className="flex justify-center py-20">
            <Spinner size={32} />
          </div>
        )}

        {!loading && portfolios.length === 0 && (
          <div className="border border-dashed border-line rounded-[6px] bg-white/40 p-14 text-center max-w-xl mx-auto mt-6">
            <div className="h-12 w-12 rounded-full bg-brand/10 text-brand flex items-center justify-center mx-auto mb-4">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="font-serif font-semibold text-lg text-ink mb-1">
              No portfolios yet
            </h2>
            <p className="text-muted text-sm mb-6">
              Create your first portfolio or jump straight into the CV Maker.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="primary" onClick={handleNew} disabled={creating} className="rounded-[4px]">
                <Plus className="h-4 w-4" aria-hidden="true" />
                New portfolio
              </Button>
              <Button variant="secondary" onClick={() => setCvImportOpen(true)} disabled={creating} className="rounded-[4px]">
                <FileUp className="h-4 w-4 text-brand" aria-hidden="true" />
                Upload CV
              </Button>
              <Link
                to="/cv"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-mono font-medium rounded-[4px] border border-line bg-paper text-ink hover:bg-line/35 transition-colors"
              >
                <FileText className="h-4 w-4 text-brand" aria-hidden="true" />
                Make a CV
              </Link>
            </div>
          </div>
        )}

        {!loading && portfolios.length > 0 && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {portfolios.map((p) => (
              <li
                key={p.id}
                className="group border border-line rounded-[6px] bg-white/60 hover:bg-white hover:border-brand/50 shadow-2xs transition-all flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/builder/${p.id}`)}
                  className="w-full text-left p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-t-[6px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-serif font-semibold text-lg text-ink truncate group-hover:text-brand transition-colors">
                      {p.title || 'Untitled'}
                    </p>
                    <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-brand shrink-0 mt-1 transition-colors" aria-hidden="true" />
                  </div>
                  <div className="flex items-center flex-wrap gap-2 mt-2">
                    <span className="inline-block px-2 py-0.5 text-[11px] font-mono uppercase tracking-wider rounded-[3px] bg-brand/10 text-brand">
                      {p.template || 'template1'}
                    </span>
                    {p.is_published && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono uppercase tracking-wider rounded-[3px] bg-emerald-500/10 text-emerald-700 border border-emerald-500/25">
                        <Globe className="h-3 w-3" aria-hidden="true" />
                        Live
                      </span>
                    )}
                    <span className="text-xs text-muted font-mono">
                      {new Date(p.updated_at).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </button>
                <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-line/70 bg-paper/40 rounded-b-[6px]">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      className="text-xs px-2.5 py-1 h-7 rounded-[4px]"
                      onClick={() => handleClone(p.id)}
                      title="Duplicate portfolio"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      Clone
                    </Button>
                    {p.is_published && (
                      <a
                        href={`/p/${p.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-mono px-2.5 py-1 h-7 rounded-[4px] border border-brand/30 text-brand hover:bg-brand hover:text-paper transition-colors"
                        title="Open live published link"
                      >
                        <Globe className="h-3 w-3" aria-hidden="true" />
                        Live
                      </a>
                    )}
                  </div>
                  <Button
                    variant="danger"
                    className="text-xs px-2.5 py-1 h-7 rounded-[4px]"
                    onClick={() => setDeleteTarget({ id: p.id, title: p.title })}
                    title="Delete portfolio"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      <DeleteDialog
        open={!!deleteTarget}
        title={deleteTarget?.title || ''}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />

      <ImportCvDialog
        open={cvImportOpen}
        onClose={() => setCvImportOpen(false)}
        applyImportedCv={handleCreateFromCv}
      />
    </div>
  );
}
