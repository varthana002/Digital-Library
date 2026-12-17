import { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Library,
  TrendingUp,
  Bookmark,
  Search,
  LogOut,
  Menu,
  X,
  Sparkles,
  Sun,
  Moon,
  Gift,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isFreeActive =
    location.pathname === '/books' && new URLSearchParams(location.search).get('access') === 'free';

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/books?search=${encodeURIComponent(q)}` : '/books');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
      isActive
        ? 'bg-ink-900 text-vellum-50 shadow-sm'
        : 'text-ink-700 hover:text-ink-900 hover:bg-vellum-200/70'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-vellum-300/80 bg-vellum-50/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink-900 text-gold-500 shadow-sm group-hover:bg-terracotta-500 group-hover:text-white transition-colors">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="leading-none">
              <span className="font-display text-xl font-bold tracking-tight text-ink-900">
                Vellum
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-500">
                Digital Library
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Modules */}
          <nav className="hidden md:flex items-center gap-1.5">
            <NavLink to="/" end className={navLinkClass}>
              <Sparkles className="h-3.5 w-3.5" />
              Discover
            </NavLink>
            <NavLink to="/books" className={navLinkClass}>
              <Library className="h-3.5 w-3.5" />
              Books Catalog
            </NavLink>
            <Link
              to="/books?access=free"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                isFreeActive
                  ? 'bg-sage-600 text-white shadow-sm'
                  : 'bg-sage-100 text-sage-700 hover:bg-sage-600 hover:text-white'
              }`}
            >
              <Gift className="h-3.5 w-3.5" />
              Free Books
            </Link>
            <NavLink to="/top-10" className={navLinkClass}>
              <TrendingUp className="h-3.5 w-3.5" />
              Top 10 Most Viewed
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/my-shelf" className={navLinkClass}>
                <Bookmark className="h-3.5 w-3.5" />
                My Shelf
              </NavLink>
            )}
            {isAuthenticated && user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Users
              </NavLink>
            )}
          </nav>

          {/* Quick Search + Theme Toggle + Auth Controls */}
          <div className="hidden md:flex items-center gap-2.5">
            <form onSubmit={handleSearch} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, author..."
                className="w-44 lg:w-52 rounded-full border border-vellum-300 bg-white/80 py-1.5 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-500 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-100 transition-all"
              />
            </form>

            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to White Theme' : 'Switch to Dark Theme'}
              className="inline-flex items-center gap-1.5 rounded-full border border-vellum-300 bg-white px-3 py-1.5 text-xs font-bold text-ink-800 hover:border-terracotta-500 transition-colors shrink-0"
            >
              {isDark ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span>White</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-ink-700" />
                  <span>Dark</span>
                </>
              )}
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-2 pl-2 border-l border-vellum-300">
                <Link
                  to="/my-shelf"
                  className="flex items-center gap-2 rounded-full bg-vellum-200/80 pl-1.5 pr-3 py-1 hover:bg-vellum-200 transition-colors"
                >
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: user.avatarColor || '#C85A32' }}
                  >
                    {user.name?.charAt(0).toUpperCase()}
                  </span>
                  <span className="text-sm font-medium text-ink-900 max-w-[110px] truncate">
                    {user.name}
                  </span>
                </Link>
                <button
                  onClick={logout}
                  title="Sign out"
                  className="rounded-full p-2 text-ink-500 hover:bg-terracotta-100 hover:text-terracotta-600 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-full px-3.5 py-1.5 text-sm font-semibold text-ink-800 hover:bg-vellum-200 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-terracotta-500 px-4 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-terracotta-600 transition-colors"
                >
                  Join Free
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Theme + Menu Toggle */}
          <div className="md:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1 rounded-full border border-vellum-300 bg-white px-2.5 py-1.5 text-xs font-bold text-ink-800"
              aria-label="Toggle White or Dark Theme"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              <span>{isDark ? 'White' : 'Dark'}</span>
            </button>
            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="rounded-lg p-2 text-ink-800 hover:bg-vellum-200"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-vellum-300 bg-vellum-50 px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books, authors, topics..."
              className="w-full rounded-xl border border-vellum-300 bg-white py-2 pl-9 pr-3 text-sm"
            />
          </form>

          <div className="flex flex-col gap-1.5">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <Sparkles className="h-4 w-4" /> Discover
            </NavLink>
            <NavLink to="/books" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <Library className="h-4 w-4" /> Books Catalog
            </NavLink>
            <Link
              to="/books?access=free"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold bg-sage-100 text-sage-700"
            >
              <Gift className="h-4 w-4" /> Free Books
            </Link>
            <NavLink to="/top-10" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <TrendingUp className="h-4 w-4" /> Top 10 Most Viewed
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/my-shelf" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <Bookmark className="h-4 w-4" /> My Shelf
              </NavLink>
            )}
            {isAuthenticated && user?.role === 'admin' && (
              <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <ShieldCheck className="h-4 w-4" /> Admin Users
              </NavLink>
            )}
          </div>

          <div className="pt-2 border-t border-vellum-300 flex items-center justify-between">
            {isAuthenticated ? (
              <>
                <span className="text-sm font-medium text-ink-900">Signed in as {user.name}</span>
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="rounded-lg bg-terracotta-100 px-3 py-1.5 text-sm font-semibold text-terracotta-600"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex w-full gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-xl border border-vellum-300 py-2 text-sm font-semibold"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-xl bg-terracotta-500 py-2 text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
