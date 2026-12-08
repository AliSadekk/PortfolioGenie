import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { createPortfolio } from '../lib/portfolios';
import Button from './Button';
import { FileText, FolderKanban, Home as HomeIcon, LogIn, LogOut, Menu, Plus, Sparkles, X } from 'lucide-react';
import useAuth from '../hooks/useAuth';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: HomeIcon, end: true },
  { to: '/dashboard', label: 'My Portfolios', icon: FolderKanban },
  { to: '/cv', label: 'My CV', icon: FileText },
];

export default function Navbar() {
  const navigate = useNavigate();
  const { user, isAuthenticated, signOut } = useAuth();
  const [creating, setCreating] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const onToggle = (e) => {
      setMenuOpen(e.newState === 'open');
    };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, []);

  const handleNewPortfolio = async () => {
    if (!isAuthenticated) {
      closeMenu();
      navigate('/login', { state: { from: '/dashboard' } });
      return;
    }
    if (creating) return;
    setCreating(true);
    try {
      const row = await createPortfolio('Untitled');
      menuRef.current?.hidePopover?.();
      navigate(`/builder/${row.id}`);
    } finally {
      setCreating(false);
    }
  };

  const closeMenu = () => {
    menuRef.current?.hidePopover?.();
  };

  const handleSignOut = async () => {
    await signOut();
    closeMenu();
    navigate('/login');
  };

  return (
    <header className="site-header sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <NavLink
          to="/"
          className="flex items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand rounded-[2px]"
        >
          <span className="h-8 w-8 rounded-[4px] bg-brand text-paper flex items-center justify-center shadow-xs group-hover:bg-brand/90 transition-colors">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-serif font-bold text-ink tracking-tight text-lg">
            Portfolio<span className="text-brand">Genie</span>
          </span>
        </NavLink>

        {/* Primary Navigation */}
        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Primary">
          {/* Desktop inline links */}
          <ul className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-[4px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      isActive
                        ? 'bg-brand/10 text-brand font-semibold ring-1 ring-brand/25'
                        : 'text-muted hover:text-ink hover:bg-line/35'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{label}</span>
                      {isActive && <span className="sr-only">(current page)</span>}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="hidden sm:block">
            <Button
              variant="primary"
              onClick={handleNewPortfolio}
              disabled={creating}
              className="rounded-[4px] shadow-xs"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {creating ? 'Creating…' : 'New Portfolio'}
            </Button>
          </div>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <span className="max-w-40 truncate text-xs text-muted" title={user.email}>
                {user.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-muted hover:text-ink"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5">
              <NavLink
                to="/login"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-muted hover:text-ink"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign in
              </NavLink>
              <NavLink
                to="/register"
                className="inline-flex items-center px-3 py-2 text-sm font-medium text-brand hover:text-ink"
              >
                Register
              </NavLink>
            </div>
          )}

          {/* Mobile popover trigger */}
          <button
            type="button"
            popoverTarget="site-menu"
            popoverTargetAction="toggle"
            aria-controls="site-menu"
            aria-expanded={menuOpen}
            className="menu-button md:hidden inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-ink border border-line rounded-[4px] bg-paper hover:bg-line/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>

          {/* Mobile popover menu */}
          <ul
            id="site-menu"
            ref={menuRef}
            popover="auto"
            className="site-menu md:hidden m-0 p-2 w-[min(84dvw,20rem)] rounded-[6px] border border-line bg-paper shadow-lg text-ink space-y-1"
          >
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-[4px] transition-colors ${
                      isActive
                        ? 'bg-brand/10 text-brand font-semibold ring-1 ring-brand/25'
                        : 'text-ink hover:bg-line/35'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
            <li className="pt-2 mt-1 border-t border-line">
              <Button
                variant="primary"
                onClick={handleNewPortfolio}
                disabled={creating}
                className="w-full justify-center rounded-[4px]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {creating ? 'Creating…' : 'New Portfolio'}
              </Button>
            </li>
            {user ? (
              <li>
                <p className="truncate px-3 py-2 text-xs text-muted">{user.email}</p>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-ink hover:bg-line/35 rounded-[4px]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </li>
            ) : (
              <>
                <li>
                  <NavLink
                    to="/login"
                    onClick={closeMenu}
                    className="flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-ink hover:bg-line/35 rounded-[4px]"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Sign in
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/register"
                    onClick={closeMenu}
                    className="flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-ink hover:bg-line/35 rounded-[4px]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Register
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
