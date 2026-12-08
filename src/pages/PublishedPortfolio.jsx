import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPublishedPortfolio } from '../lib/portfolios';
import { buildSingleHtml } from '../templates/index';
import Spinner from '../components/Spinner';
import { Globe, ArrowLeft } from 'lucide-react';

/**
 * PublishedPortfolio — Public view for a published portfolio at /p/:id.
 */
export default function PublishedPortfolio() {
  const { id } = useParams();
  const [state, setState] = useState({
    loadedId: null,
    portfolio: null,
    error: '',
  });

  useEffect(() => {
    let cancelled = false;

    getPublishedPortfolio(id)
      .then((row) => {
        if (!cancelled) {
          setState({ loadedId: id, portfolio: row, error: '' });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            loadedId: id,
            portfolio: null,
            error: err?.message || 'Portfolio not found or is not published.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const loading = state.loadedId !== id;
  const portfolio = loading ? null : state.portfolio;
  const error = loading ? '' : state.error;

  const portfolioData = useMemo(() => {
    if (!portfolio) return null;
    const baseData = portfolio.data && typeof portfolio.data === 'object' ? portfolio.data : {};
    return {
      ...baseData,
      template: portfolio.template || baseData.template || 'template1',
    };
  }, [portfolio]);

  const html = useMemo(() => {
    if (!portfolioData) return '';
    return buildSingleHtml(portfolioData);
  }, [portfolioData]);

  useEffect(() => {
    if (!portfolioData) return undefined;
    const previousTitle = document.title;
    const name = portfolioData.profile?.fullName?.trim();
    const role = portfolioData.profile?.jobTitle?.trim();
    if (name && role) {
      document.title = `${name} — ${role}`;
    } else if (name || portfolio?.title) {
      document.title = name || portfolio.title;
    }
    return () => {
      document.title = previousTitle;
    };
  }, [portfolioData, portfolio]);

  if (loading) {
    return (
      <main className="min-h-dvh flex flex-col items-center justify-center bg-paper text-ink gap-3">
        <Spinner size={36} />
        <p className="text-xs font-mono text-muted">Loading published portfolio…</p>
      </main>
    );
  }

  if (error || !html) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-paper text-ink px-4">
        <div className="max-w-md w-full border border-line rounded-[4px] bg-white/70 p-8 text-center space-y-4">
          <div className="h-11 w-11 rounded-full bg-brand/10 text-brand flex items-center justify-center mx-auto">
            <Globe className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-2xl font-bold">Portfolio Unavailable</h1>
          <p className="text-sm text-muted">
            {error || 'This portfolio is either unpublished or does not exist.'}
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-mono font-medium rounded-[4px] bg-ink text-paper hover:bg-brand transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Go to PortfolioGenie
          </Link>
        </div>
      </main>
    );
  }

  const frameTitle = portfolioData?.profile?.fullName
    ? `${portfolioData.profile.fullName} Portfolio`
    : 'Published Portfolio';

  return (
    <iframe
      title={frameTitle}
      srcDoc={html}
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      className="block h-dvh w-full border-0"
    />
  );
}
