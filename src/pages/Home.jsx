import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Code2, FileText, FileUp, LayoutTemplate, Plus } from 'lucide-react';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import ImportCvDialog from '../builder/ImportCvDialog';
import useAuth from '../hooks/useAuth';
import { createPortfolio, createPortfolioWithData, listPortfolios } from '../lib/portfolios';

const FEATURES = [
  { icon: LayoutTemplate, number: '01', title: 'Build your portfolio', text: 'Turn your work, skills, and GitHub projects into a portfolio that feels like you.' },
  { icon: FileText, number: '02', title: 'Create your CV', text: 'Write an ATS-friendly, single-column CV with a live preview and a clear structure.' },
  { icon: Code2, number: '03', title: 'Export when ready', text: 'Download your CV as PDF or DOCX and publish a polished portfolio without rebuilding it.' },
];

export default function Home() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [creating, setCreating] = useState(false);
  const [recent, setRecent] = useState([]);
  const [cvImportOpen, setCvImportOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    listPortfolios().then((rows) => { if (!cancelled) setRecent((rows || []).slice(0, 3)); }).catch(() => {});
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  const create = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/dashboard' } });
      return;
    }
    if (creating) return;
    setError('');
    setCreating(true);
    try { const row = await createPortfolio('Untitled'); navigate(`/builder/${row.id}`); }
    catch (err) { setError(err?.message || 'Sign in to create a portfolio.'); }
    finally { setCreating(false); }
  };

  const createFromCv = async (cvPayload) => {
    if (creating) return;
    setError('');
    setCreating(true);
    try { const row = await createPortfolioWithData(cvPayload); navigate(`/builder/${row.id}`); }
    catch (err) { setError(err?.message || 'Sign in to save your extracted CV portfolio.'); }
    finally { setCreating(false); }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />
      <main>
        <section className="relative overflow-hidden border-b border-line">
          <div aria-hidden="true" className="absolute inset-0 opacity-70" style={{ background: 'radial-gradient(circle at 83% 15%, rgba(31,77,58,.15), transparent 28%), radial-gradient(circle at 14% 90%, rgba(196,80,27,.12), transparent 25%)' }} />
          <div className="relative mx-auto grid max-w-[1200px] gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
            <div className="max-w-2xl">
              <h1 className="font-serif text-4xl font-bold leading-[1.04] tracking-tight sm:text-5xl lg:text-[3.65rem]">
                Make the work you’re proud of <span className="text-brand">impossible to miss.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                PortfolioGenie brings your portfolio and your CV into one focused workspace—so your next opportunity sees the complete picture.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button variant="primary" onClick={create} disabled={creating} className="rounded-[4px] px-5 py-2.5 shadow-xs">
                  <Plus className="h-4 w-4" /> {creating ? 'Creating…' : 'Build my portfolio'}
                </Button>
                <Button variant="secondary" onClick={() => setCvImportOpen(true)} disabled={creating} className="rounded-[4px] bg-white/75 px-5 py-2.5 hover:bg-white">
                  <FileUp className="h-4 w-4 text-brand" /> Upload CV
                </Button>
                <Link to="/cv" className="inline-flex items-center gap-2 rounded-[4px] border border-line bg-white/65 px-5 py-2.5 text-sm font-mono font-medium hover:border-brand/50 hover:bg-white">
                  <FileText className="h-4 w-4 text-brand" /> Open My CV
                </Link>
              </div>
              {error && <ErrorMessage className="mt-3">{error}</ErrorMessage>}
              <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                {['Live preview', 'ATS-friendly CV', 'PDF & DOCX export'].map((item) => <span key={item} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-brand" />{item}</span>)}
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[470px]">
              <div className="absolute -inset-4 -rotate-3 rounded-[10px] border border-brand/15 bg-brand/5" />
              <div className="relative overflow-hidden rounded-[8px] border border-line bg-white shadow-lg">
                <div className="flex items-center justify-between border-b border-line bg-paper px-5 py-3">
                  <div className="flex gap-1.5"><span className="h-2 w-2 rounded-full bg-accent/70" /><span className="h-2 w-2 rounded-full bg-brand/50" /><span className="h-2 w-2 rounded-full bg-line" /></div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-muted">Your career hub</span>
                </div>
                <div className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-serif text-2xl font-bold">Your Name</p><p className="mt-1 text-sm text-brand">Frontend Developer</p></div>
                    <div className="rounded-[4px] bg-brand px-2.5 py-1 text-[10px] font-mono uppercase tracking-wide text-paper">Ready</div>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <div className="rounded-[5px] border border-line bg-paper p-3"><p className="text-[10px] font-mono uppercase tracking-wide text-muted">Portfolio</p><p className="mt-3 font-serif text-lg font-semibold">Projects that speak</p><div className="mt-3 h-1.5 w-4/5 rounded-full bg-brand" /></div>
                    <div className="rounded-[5px] border border-line p-3"><p className="text-[10px] font-mono uppercase tracking-wide text-muted">My CV</p><p className="mt-3 font-serif text-lg font-semibold">Built for ATS</p><div className="mt-3 h-1.5 w-3/5 rounded-full bg-accent" /></div>
                  </div>
                  <div className="mt-4 rounded-[5px] border border-brand/20 bg-brand/5 p-3"><p className="text-xs font-medium">Everything stays connected.</p><p className="mt-1 text-xs leading-relaxed text-muted">Update your experience once, then present it beautifully everywhere.</p></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div><p className="text-xs font-mono uppercase tracking-widest text-brand">A simple, complete workflow</p><h2 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">From first draft to confident send.</h2></div>
            <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-mono font-medium text-brand hover:underline">View my portfolios <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, number, title, text }) => <article key={number} className="group rounded-[7px] border border-line bg-white/55 p-6 transition-all hover:-translate-y-1 hover:border-brand/45 hover:bg-white hover:shadow-md"><div className="flex items-center justify-between"><div className="flex h-10 w-10 items-center justify-center rounded-[5px] bg-brand/10 text-brand group-hover:bg-brand group-hover:text-paper"><Icon className="h-5 w-5" /></div><span className="font-mono text-xs text-muted">{number}</span></div><h3 className="mt-6 font-serif text-xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{text}</p></article>)}
          </div>
        </section>

        <section className="border-y border-line bg-white/35">
          <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div><p className="text-xs font-mono uppercase tracking-widest text-accent">My CV</p><h2 className="mt-2 font-serif text-3xl font-bold">A CV that stays sharp and readable.</h2><p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">Use standard ATS headings, selectable text, a centered name, and a clean single-column layout. Tailor it to a job description before you export.</p></div>
            <Link to="/cv" className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-ink px-5 py-3 text-sm font-mono font-medium text-paper transition-colors hover:bg-brand"><FileText className="h-4 w-4" /> Work on My CV</Link>
          </div>
        </section>

        {isAuthenticated && recent.length > 0 && <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6"><div className="flex items-center justify-between gap-4"><div><p className="text-xs font-mono uppercase tracking-widest text-brand">Continue creating</p><h2 className="mt-2 font-serif text-2xl font-bold">Recent portfolios</h2></div><Link to="/dashboard" className="text-sm font-mono text-brand hover:underline">See all</Link></div><div className="mt-6 grid gap-3 sm:grid-cols-3">{recent.map((p) => <Link key={p.id} to={`/builder/${p.id}`} className="group rounded-[6px] border border-line bg-white/60 p-4 transition-colors hover:border-brand/50 hover:bg-white"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate font-serif text-lg font-semibold group-hover:text-brand">{p.title || 'Untitled'}</p><p className="mt-1 text-xs font-mono text-muted">Updated {new Date(p.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p></div><ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted group-hover:text-brand" /></div></Link>)}</div></section>}
      </main>
      <ImportCvDialog open={cvImportOpen} onClose={() => setCvImportOpen(false)} applyImportedCv={createFromCv} />
    </div>
  );
}
