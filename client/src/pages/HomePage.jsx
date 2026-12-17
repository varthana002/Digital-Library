import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Search,
  TrendingUp,
  Layers,
  Sparkles,
  Eye,
  Compass,
  Gift,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCover3D from '../components/BookCover3D';
import BookCard from '../components/BookCard';
import BookRequestPayModal from '../components/BookRequestPayModal';
import DownloadPdfButton from '../components/DownloadPdfButton';

const HomePage = () => {
  const { user, isAuthenticated, toggleFavoriteLocal } = useAuth();
  const [featuredBooks, setFeaturedBooks] = useState([]);
  const [freeBooks, setFreeBooks] = useState([]);
  const [paidBooks, setPaidBooks] = useState([]);
  const [homeAccessTab, setHomeAccessTab] = useState('all'); // 'all' | 'free' | 'paid'
  const [topBooks, setTopBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [accessCounts, setAccessCounts] = useState({ free: 0, paid: 0 });
  const [heroSearch, setHeroSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [requestedBook, setRequestedBook] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchShowcase = async () => {
      try {
        const [catalogRes, freeRes, paidRes, topRes] = await Promise.all([
          api.get('/books?limit=8&sort=popular'),
          api.get('/books?access=free&limit=8&sort=popular'),
          api.get('/books?access=paid&limit=8&sort=popular'),
          api.get('/books/top-10'),
        ]);
        setFeaturedBooks(catalogRes.data.books || []);
        setFreeBooks(freeRes.data.books || []);
        setPaidBooks(paidRes.data.books || []);
        setCategories(catalogRes.data.categories || []);
        setTotalBooks(catalogRes.data.totalCatalog || 0);
        if (catalogRes.data.accessCounts) setAccessCounts(catalogRes.data.accessCounts);
        setTopBooks(topRes.data.topBooks || []);
      } catch (err) {
        console.error('Failed to load showcase:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchShowcase();
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/books?search=${encodeURIComponent(q)}` : '/books');
  };

  const handleFavorite = async (bookId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/library/favorite/${bookId}`);
      toggleFavoriteLocal(bookId, data.isFavorite);
    } catch (err) {
      console.error(err);
    }
  };

  const spotlightBook = topBooks[0] || featuredBooks[0];

  return (
    <div className="vellum-paper-bg">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-vellum-300/80">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-terracotta-500/25 bg-terracotta-100/70 px-3.5 py-1 text-xs font-semibold text-terracotta-600">
                <Sparkles className="h-3.5 w-3.5" />
                Digital Reading Room • Google Books-Inspired Experience
              </div>

              <h1 className="font-display text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl lg:text-6xl leading-[1.08]">
                Walk into an open library{' '}
                <span className="italic font-normal text-terracotta-600">
                  from anywhere.
                </span>
              </h1>

              <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-ink-700">
                Skip physical queues and read full, thoughtfully typeset digital editions right in
                your browser. Every volume holds at least 10 rich pages with dual-page spreads,
                bookmarks, margin notes, and live Top 10 rankings.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="flex flex-col sm:flex-row gap-2.5 max-w-xl rounded-2xl border border-vellum-300 bg-white p-2 shadow-sm"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                  <input
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search Thirukkural, distributed systems, history..."
                    className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-ink-900 placeholder:text-ink-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-terracotta-500 transition-colors"
                >
                  Explore Books
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Quick Actions & Live Metrics */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/books?access=free"
                  className="inline-flex items-center gap-2 rounded-full bg-sage-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sage-700 transition-colors"
                >
                  <Gift className="h-4 w-4" />
                  Free Books ({accessCounts.free || 8})
                </Link>
                <Link
                  to="/books?access=paid"
                  className="inline-flex items-center gap-2 rounded-full border border-vellum-300 bg-white px-5 py-2.5 text-sm font-semibold text-ink-900 hover:border-[#1A73E8] hover:text-[#1A73E8] transition-colors"
                >
                  Paid Books • GPay ({accessCounts.paid || 8})
                </Link>
              </div>

              {/* Live Metrics */}
              <div className="flex flex-wrap gap-6 pt-2 text-sm">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-terracotta-500" />
                  <span className="font-bold text-ink-900">{totalBooks || 14}</span>
                  <span className="text-ink-500">Curated Volumes</span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-sage-600" />
                  <span className="font-bold text-ink-900">10+ Pages</span>
                  <span className="text-ink-500">Per Edition</span>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-gold-500" />
                  <span className="font-bold text-ink-900">Live Top 10</span>
                  <span className="text-ink-500">Reader Leaderboard</span>
                </div>
              </div>
            </div>

            {/* Right Interactive Spotlight Card */}
            <div className="lg:col-span-5">
              {spotlightBook ? (
                <div className="relative rounded-3xl border border-vellum-300 bg-vellum-100/90 p-6 sm:p-8 shadow-xl">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-ink-500 mb-5">
                    <span className="inline-flex items-center gap-1.5 text-terracotta-600">
                      <TrendingUp className="h-3.5 w-3.5" />
                      #1 Most Viewed Right Now
                    </span>
                    <span>{(spotlightBook.viewCount || 0).toLocaleString()} reads</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <Link to={`/read/${spotlightBook._id}`} className="group shrink-0">
                      <BookCover3D book={spotlightBook} size="sm" rankBadge={1} />
                    </Link>
                    <div className="space-y-3 text-center sm:text-left">
                      <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink-700 border border-vellum-300">
                        {spotlightBook.category}
                      </span>
                      <h2 className="font-display text-2xl font-bold leading-snug text-ink-900">
                        {spotlightBook.title}
                      </h2>
                      <p className="text-xs font-medium text-ink-500">
                        by {spotlightBook.author}
                      </p>
                      <p className="text-xs leading-relaxed text-ink-700 line-clamp-3">
                        {spotlightBook.description}
                      </p>
                      <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-2">
                        <Link
                          to={`/read/${spotlightBook._id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-terracotta-600 transition-colors"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          Start Reading ({spotlightBook.pageCount || 10} Pages)
                        </Link>
                        <Link
                          to="/top-10"
                          className="inline-flex items-center gap-1 rounded-full border border-vellum-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink-800 hover:bg-vellum-200 transition-colors"
                        >
                          View Top 10
                        </Link>
                        {(!spotlightBook.isPaid ||
                          (user?.purchasedBooks || []).includes(spotlightBook._id)) && (
                          <DownloadPdfButton
                            bookId={spotlightBook._id}
                            label="PDF"
                            title="Download book PDF"
                            onPaymentRequired={setRequestedBook}
                            className="rounded-full border border-vellum-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink-800 hover:border-terracotta-500 hover:text-terracotta-600"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-64 rounded-3xl border border-vellum-300 bg-vellum-100 animate-pulse" />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Module Shortcuts: Books Catalog vs Top 10 */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-2">
          <Link
            to="/books"
            className="group relative overflow-hidden rounded-3xl border border-vellum-300 bg-white p-7 hover:border-sage-600/40 hover:shadow-lg transition-all"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-xs font-bold text-sage-700">
                  <Compass className="h-3.5 w-3.5" /> Dedicated Module
                </span>
                <h2 className="font-display text-2xl font-bold text-ink-900 group-hover:text-sage-700 transition-colors">
                  Browse Complete Books Catalog
                </h2>
                <p className="text-sm text-ink-600 max-w-md">
                  Filter across {categories.length || 8} curated subjects, inspect page counts,
                  search authors, or publish your own 10-page volume.
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-100 text-sage-700 group-hover:bg-sage-600 group-hover:text-white transition-colors">
                <ArrowRight className="h-5 w-5" />
              </span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {categories.slice(0, 5).map((cat) => (
                <span
                  key={cat.name}
                  className="rounded-full bg-vellum-100 px-3 py-1 text-xs font-medium text-ink-700 border border-vellum-200"
                >
                  {cat.name} ({cat.count})
                </span>
              ))}
            </div>
          </Link>

          <Link
            to="/top-10"
            className="group relative overflow-hidden rounded-3xl border border-vellum-300 bg-ink-900 p-7 text-vellum-50 hover:shadow-lg transition-all"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500/20 px-3 py-1 text-xs font-bold text-gold-500">
                  <TrendingUp className="h-3.5 w-3.5" /> Live Leaderboard
                </span>
                <h2 className="font-display text-2xl font-bold text-white">
                  Top 10 Most Viewed Books
                </h2>
                <p className="text-sm text-vellum-300 max-w-md">
                  Real-time ranking powered by MongoDB view tracking. Every time a book is opened,
                  its ranking responds dynamically.
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-gold-500 group-hover:bg-terracotta-500 group-hover:text-white transition-colors">
                <ArrowRight className="h-5 w-5" />
              </span>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-vellum-300">
              {topBooks.slice(0, 3).map((b) => (
                <span key={b._id} className="inline-flex items-center gap-1.5">
                  <span className="font-bold text-gold-500">#{b.rank}</span>
                  <span className="truncate max-w-[140px]">{b.title}</span>
                </span>
              ))}
            </div>
          </Link>
        </div>
      </section>

      {/* Featured Books Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-terracotta-600">
              Curated Collection • {accessCounts.free || 8} Free & {accessCounts.paid || 8} Paid
            </span>
            <h2 className="font-display text-3xl font-bold text-ink-900 mt-1">
              Popular Volumes Ready to Read
            </h2>
          </div>
          <Link
            to="/books"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta-600 hover:text-terracotta-500"
          >
            See all {totalBooks} books <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'all', label: 'All Popular' },
            { id: 'free', label: `Free Books (${accessCounts.free || 8})` },
            { id: 'paid', label: `Paid Books • GPay (${accessCounts.paid || 8})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setHomeAccessTab(tab.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                homeAccessTab === tab.id
                  ? tab.id === 'paid'
                    ? 'bg-[#1A73E8] text-white shadow-sm'
                    : tab.id === 'free'
                    ? 'bg-sage-600 text-white shadow-sm'
                    : 'bg-ink-900 text-white shadow-sm'
                  : 'border border-vellum-300 bg-white text-ink-700 hover:bg-vellum-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-80 rounded-2xl border border-vellum-300 bg-white/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(homeAccessTab === 'free'
              ? freeBooks
              : homeAccessTab === 'paid'
              ? paidBooks
              : featuredBooks
            )
              .slice(0, 8)
              .map((book) => (
                <BookCard
                  key={book._id}
                  book={book}
                  isFavorite={(user?.favoriteBooks || []).includes(book._id)}
                  isPurchased={(user?.purchasedBooks || []).includes(book._id)}
                  onToggleFavorite={handleFavorite}
                  onRequestBook={setRequestedBook}
                />
              ))}
          </div>
        )}
      </section>

      {/* Compact Top 5 Preview Strip */}
      {topBooks.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-vellum-300 bg-white/90 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="font-display text-2xl font-bold text-ink-900">
                  Trending on Vellum Today
                </h3>
                <p className="text-sm text-ink-500">
                  Snapshot of the top 5 most viewed editions — visit the Top 10 module for full analytics
                </p>
              </div>
              <Link
                to="/top-10"
                className="rounded-full bg-ink-900 px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-500 transition-colors"
              >
                Open Top 10 Leaderboard
              </Link>
            </div>

            <div className="grid gap-3 md:grid-cols-5">
              {topBooks.slice(0, 5).map((book) => (
                <Link
                  key={book._id}
                  to={`/read/${book._id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-vellum-200 bg-vellum-50 p-4 hover:border-terracotta-500/40 hover:bg-white transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-display text-2xl font-bold text-terracotta-500">
                        0{book.rank}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-600">
                        <Eye className="h-3.5 w-3.5" />
                        {(book.viewCount || 0).toLocaleString()}
                      </span>
                    </div>
                    <h4 className="font-display text-sm font-bold text-ink-900 line-clamp-2 group-hover:text-terracotta-600">
                      {book.title}
                    </h4>
                    <p className="mt-1 text-xs text-ink-500 truncate">{book.author}</p>
                  </div>
                  <span className="mt-3 text-[11px] font-semibold text-sage-700">
                    Open {book.pageCount || 10} pages →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <BookRequestPayModal
        book={requestedBook}
        isOpen={Boolean(requestedBook)}
        onClose={() => setRequestedBook(null)}
      />
    </div>
  );
};

export default HomePage;
