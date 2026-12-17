import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Eye, Star, BookOpen, RefreshCw, Flame, Lock, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCover3D from '../components/BookCover3D';
import BookRequestPayModal from '../components/BookRequestPayModal';
import DownloadPdfButton from '../components/DownloadPdfButton';

const medalStyles = {
  1: {
    ring: 'border-gold-500 bg-gradient-to-b from-gold-100/80 to-white',
    badge: 'bg-gold-500 text-ink-900',
    label: '#1 Most Viewed',
  },
  2: {
    ring: 'border-slate-300 bg-gradient-to-b from-slate-100/70 to-white',
    badge: 'bg-slate-700 text-white',
    label: '#2 Runner Up',
  },
  3: {
    ring: 'border-amber-700/30 bg-gradient-to-b from-amber-50/80 to-white',
    badge: 'bg-amber-700 text-white',
    label: '#3 Top Pick',
  },
};

const TopTenPage = () => {
  const { user } = useAuth();
  const [topBooks, setTopBooks] = useState([]);
  const [stats, setStats] = useState({ totalLibraryViews: 0, totalCatalogBooks: 0, topLeaderViews: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requestedBook, setRequestedBook] = useState(null);

  const loadTopTen = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const { data } = await api.get('/books/top-10');
      setTopBooks(data.topBooks || []);
      setStats(data.stats || {});
    } catch (err) {
      console.error('Failed to load Top 10:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTopTen();
  }, []);

  const maxViews = topBooks[0]?.viewCount || 1;
  const podiumBooks = topBooks.slice(0, 3);
  const restBooks = topBooks.slice(3, 10);

  return (
    <div className="vellum-paper-bg min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Banner */}
        <div className="rounded-3xl bg-ink-900 px-6 py-8 sm:px-10 sm:py-10 text-vellum-50 shadow-xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-gold-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold-500">
                <Trophy className="h-3.5 w-3.5" />
                Top 10 Most Viewed Module
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Most-Read Books Across Vellum
              </h1>
              <p className="text-sm text-vellum-300 leading-relaxed">
                Ranked live by total reader openings stored in MongoDB. Open any volume in the
                interactive reader to increment its view count and watch the leaderboard evolve.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3">
                <span className="block text-[11px] uppercase tracking-wider text-vellum-400">
                  Total Library Reads
                </span>
                <span className="font-display text-2xl font-bold text-white">
                  {stats.totalLibraryViews?.toLocaleString() || '—'}
                </span>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3">
                <span className="block text-[11px] uppercase tracking-wider text-vellum-400">
                  #1 Leader Views
                </span>
                <span className="font-display text-2xl font-bold text-gold-500">
                  {stats.topLeaderViews?.toLocaleString() || '—'}
                </span>
              </div>
              <button
                onClick={() => loadTopTen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-600 transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh Live Ranks
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-80 rounded-3xl border border-vellum-300 bg-white/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* Top 3 Editorial Podium */}
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {podiumBooks.map((book) => {
                const style = medalStyles[book.rank] || medalStyles[3];
                const barWidth = Math.max(18, Math.round(((book.viewCount || 0) / maxViews) * 100));

                return (
                  <div
                    key={book._id}
                    className={`group relative flex flex-col justify-between rounded-3xl border-2 p-6 shadow-sm hover:shadow-xl transition-all ${style.ring}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${style.badge}`}>
                          <Flame className="h-3.5 w-3.5" />
                          {style.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-700">
                          <Eye className="h-3.5 w-3.5 text-terracotta-500" />
                          {(book.viewCount || 0).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex gap-4 items-start">
                        <Link to={`/read/${book._id}`} className="shrink-0">
                          <BookCover3D book={book} size="sm" rankBadge={book.rank} />
                        </Link>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-terracotta-600">
                              {book.category}
                            </span>
                            {!book.isPaid ? (
                              <span className="rounded-full bg-sage-100 px-2 py-0.5 text-[10px] font-bold text-sage-700">
                                FREE
                              </span>
                            ) : (user?.purchasedBooks || []).includes(book._id) ? (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                <CheckCircle2 className="h-2.5 w-2.5" /> OWNED
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                <Lock className="h-2.5 w-2.5" /> ₹{book.price}
                              </span>
                            )}
                          </div>
                          <Link to={`/read/${book._id}`}>
                            <h2 className="mt-1 font-display text-xl font-bold leading-snug text-ink-900 group-hover:text-terracotta-600 transition-colors">
                              {book.title}
                            </h2>
                          </Link>
                          <p className="mt-1 text-xs font-medium text-ink-500">{book.author}</p>
                          <div className="mt-2 flex items-center gap-2 text-xs text-ink-600">
                            <span className="inline-flex items-center gap-1">
                              <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                              {book.rating}
                            </span>
                            <span>• {book.pageCount || 10} pages</span>
                          </div>
                        </div>
                      </div>

                      <p className="mt-4 text-xs leading-relaxed text-ink-600 line-clamp-2">
                        {book.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-vellum-200 space-y-3">
                      <div>
                        <div className="flex justify-between text-[11px] font-semibold text-ink-500 mb-1">
                          <span>Popularity Index</span>
                          <span>{book.viewSharePercent}% of library reads</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-vellum-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-terracotta-500 transition-all duration-500"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>

                      {book.isPaid && !(user?.purchasedBooks || []).includes(book._id) ? (
                        <button
                          onClick={() => setRequestedBook(book)}
                          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1A73E8] py-2.5 text-xs font-semibold text-white hover:bg-[#1557B0] transition-colors"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Buy ₹{book.price} via GPay
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/read/${book._id}`}
                            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-ink-900 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-500 transition-colors"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            Open {book.pageCount || 10}-Page Reader
                          </Link>
                          <DownloadPdfButton
                            bookId={book._id}
                            label="PDF"
                            title="Download book PDF"
                            onPaymentRequired={setRequestedBook}
                            className="rounded-full border border-vellum-300 bg-white px-4 py-2.5 text-xs font-semibold text-ink-800 hover:border-terracotta-500 hover:text-terracotta-600"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ranks #4 to #10 Leaderboard */}
            <div className="mt-10 rounded-3xl border border-vellum-300 bg-white/90 overflow-hidden shadow-sm">
              <div className="border-b border-vellum-200 px-6 py-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-ink-900">
                  Ranks #4 – #10 Leaderboard
                </h2>
                <span className="text-xs font-medium text-ink-500">
                  Updated live from MongoDB view counts
                </span>
              </div>

              <div className="divide-y divide-vellum-200">
                {restBooks.map((book) => {
                  const barWidth = Math.max(10, Math.round(((book.viewCount || 0) / maxViews) * 100));
                  return (
                    <div
                      key={book._id}
                      className="group flex flex-col sm:flex-row sm:items-center gap-4 px-6 py-4 hover:bg-vellum-50 transition-colors"
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <span className="w-8 shrink-0 font-display text-2xl font-bold text-ink-400 group-hover:text-terracotta-500 transition-colors">
                          {String(book.rank).padStart(2, '0')}
                        </span>
                        <Link to={`/read/${book._id}`} className="shrink-0">
                          <BookCover3D book={book} size="xs" />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-sage-700">
                              {book.category}
                            </span>
                            <span className="text-[11px] text-ink-400">•</span>
                            <span className="text-[11px] text-ink-500">{book.pageCount || 10} pages</span>
                            {!book.isPaid ? (
                              <span className="rounded-full bg-sage-100 px-2 py-0.5 text-[10px] font-bold text-sage-700">
                                FREE
                              </span>
                            ) : (user?.purchasedBooks || []).includes(book._id) ? (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                OWNED
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                ₹{book.price}
                              </span>
                            )}
                          </div>
                          <Link to={`/read/${book._id}`}>
                            <h3 className="font-display text-lg font-bold text-ink-900 truncate group-hover:text-terracotta-600 transition-colors">
                              {book.title}
                            </h3>
                          </Link>
                          <p className="text-xs text-ink-500 truncate">{book.author}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-6 sm:w-80">
                        <div className="flex-1 sm:w-40">
                          <div className="flex items-center justify-between text-xs font-semibold text-ink-700 mb-1">
                            <span className="inline-flex items-center gap-1">
                              <Eye className="h-3.5 w-3.5 text-terracotta-500" />
                              {(book.viewCount || 0).toLocaleString()}
                            </span>
                            <span className="text-[11px] text-ink-500">{book.viewSharePercent}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-vellum-200 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-sage-600"
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                        </div>

                        {book.isPaid && !(user?.purchasedBooks || []).includes(book._id) ? (
                          <button
                            onClick={() => setRequestedBook(book)}
                            className="shrink-0 rounded-full bg-[#1A73E8] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1557B0] transition-colors"
                          >
                            Buy ₹{book.price}
                          </button>
                        ) : (
                          <div className="flex items-center gap-2 shrink-0">
                            <DownloadPdfButton
                              bookId={book._id}
                              iconOnly
                              title="Download book PDF"
                              onPaymentRequired={setRequestedBook}
                              className="rounded-full border border-vellum-300 bg-white p-1.5 text-ink-700 hover:border-terracotta-500 hover:text-terracotta-600"
                            />
                            <Link
                              to={`/read/${book._id}`}
                              className="shrink-0 rounded-full border border-vellum-300 bg-white px-4 py-1.5 text-xs font-semibold text-ink-900 group-hover:border-ink-900 group-hover:bg-ink-900 group-hover:text-white transition-colors"
                            >
                              Read Now
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      <BookRequestPayModal
        book={requestedBook}
        isOpen={Boolean(requestedBook)}
        onClose={() => setRequestedBook(null)}
      />
    </div>
  );
};

export default TopTenPage;
