import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Bookmark, Heart, MessageSquareQuote, ArrowRight, CheckCircle2, Receipt } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCover3D from '../components/BookCover3D';
import DownloadPdfButton from '../components/DownloadPdfButton';

const MyShelfPage = () => {
  const { user, isAuthenticated, loading: authLoading, toggleFavoriteLocal } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [purchasedBooks, setPurchasedBooks] = useState([]);
  const [orders, setOrders] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const loadShelf = async () => {
      try {
        const { data } = await api.get('/library/shelf');
        setFavorites(data.favorites || []);
        setPurchasedBooks(data.purchasedBooks || []);
        setOrders(data.orders || []);
        setHistory(data.readingHistory || []);
      } catch (err) {
        console.error('Failed to load shelf:', err);
      } finally {
        setLoading(false);
      }
    };
    loadShelf();
  }, [isAuthenticated]);

  const handleRemoveFavorite = async (bookId) => {
    try {
      const { data } = await api.post(`/library/favorite/${bookId}`);
      toggleFavoriteLocal(bookId, data.isFavorite);
      setFavorites((prev) => prev.filter((b) => b._id !== bookId));
    } catch (err) {
      console.error(err);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="vellum-paper-bg min-h-screen mx-auto max-w-7xl px-4 py-12">
        <div className="h-44 rounded-3xl bg-vellum-200/70 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="vellum-paper-bg min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
        {/* Reader Profile Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-3xl border border-vellum-300 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold text-white shadow-md"
              style={{ backgroundColor: user?.avatarColor || '#C85A32' }}
            >
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-terracotta-600">
                Logged-In Reader • Personal Shelf
              </span>
              <h1 className="font-display text-3xl font-bold text-ink-900">{user?.name}</h1>
              <p className="text-sm text-ink-500">
                {user?.email}
                {user?.bio ? ` • ${user.bio}` : ''}
              </p>
              {user?.lastLoginAt && (
                <p className="mt-1 text-xs text-ink-400">
                  Logins: {user.loginCount || 1} • Last active:{' '}
                  {new Date(user.lastLoginAt).toLocaleString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-4 text-center">
            <div className="rounded-2xl bg-vellum-100 px-5 py-3">
              <span className="block font-display text-2xl font-bold text-ink-900">
                {history.length}
              </span>
              <span className="text-xs text-ink-500">In Progress</span>
            </div>
            <div className="rounded-2xl bg-vellum-100 px-5 py-3">
              <span className="block font-display text-2xl font-bold text-terracotta-600">
                {favorites.length}
              </span>
              <span className="text-xs text-ink-500">Saved Books</span>
            </div>
            <div className="rounded-2xl bg-emerald-50 px-5 py-3">
              <span className="block font-display text-2xl font-bold text-emerald-700">
                {purchasedBooks.length}
              </span>
              <span className="text-xs text-emerald-700">Owned Paid</span>
            </div>
          </div>
        </div>

        {/* Currently Reading & Progress */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-bold text-ink-900 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-sage-600" />
              Continue Reading
            </h2>
            <Link to="/books" className="text-sm font-semibold text-terracotta-600 hover:underline">
              Discover more →
            </Link>
          </div>

          {history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-vellum-400 bg-white/80 p-8 text-center">
              <p className="text-sm text-ink-600">
                You haven’t opened a book yet. Pick any volume from the catalog to start reading!
              </p>
              <Link
                to="/books"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-5 py-2 text-xs font-semibold text-white"
              >
                Browse Books Catalog <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {history.map((item) => (
                <div
                  key={item.book._id}
                  className="flex flex-col sm:flex-row gap-5 rounded-2xl border border-vellum-300 bg-white p-5 shadow-sm"
                >
                  <Link to={`/read/${item.book._id}?page=${item.currentPage}`} className="shrink-0">
                    <BookCover3D book={item.book} size="sm" />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-sage-700">
                        {item.book.category}
                      </span>
                      <h3 className="font-display text-xl font-bold text-ink-900">
                        {item.book.title}
                      </h3>
                      <p className="text-xs text-ink-500">by {item.book.author}</p>

                      <div className="mt-3">
                        <div className="flex justify-between text-xs font-semibold text-ink-700 mb-1">
                          <span>
                            Page {item.currentPage} of {item.book.pageCount}
                          </span>
                          <span>{item.progressPercent}%</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-vellum-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-sage-600"
                            style={{ width: `${item.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      {item.bookmarks?.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                          <Bookmark className="h-3.5 w-3.5 text-terracotta-500" />
                          <span className="text-ink-500">Bookmarks:</span>
                          {item.bookmarks.map((p) => (
                            <Link
                              key={p}
                              to={`/read/${item.book._id}?page=${p}`}
                              className="rounded-md bg-terracotta-100 px-2 py-0.5 font-semibold text-terracotta-600 hover:bg-terracotta-500 hover:text-white"
                            >
                              p.{p}
                            </Link>
                          ))}
                        </div>
                      )}

                      {item.highlights?.length > 0 && (
                        <div className="mt-2.5 rounded-xl bg-vellum-100 p-2.5 text-xs text-ink-700">
                          <span className="inline-flex items-center gap-1 font-semibold text-ink-900">
                            <MessageSquareQuote className="h-3.5 w-3.5 text-gold-500" />
                            Latest Note (p.{item.highlights[0].page}):
                          </span>{' '}
                          {item.highlights[0].note}
                        </div>
                      )}
                    </div>

                    <Link
                      to={`/read/${item.book._id}?page=${item.currentPage}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-ink-900 px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-500 transition-colors"
                    >
                      Resume Page {item.currentPage}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Purchased Books & GPay Receipts */}
        <section>
          <h2 className="font-display text-2xl font-bold text-ink-900 flex items-center gap-2 mb-4">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Books Purchased by {user?.name}
          </h2>

          {purchasedBooks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-vellum-400 bg-white/80 p-8 text-center text-sm text-ink-500">
              No paid books purchased yet. Any paid volume you unlock via Google Pay (GPay) will appear here permanently.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {purchasedBooks.map((book) => (
                  <div
                    key={book._id}
                    className="group rounded-2xl border border-emerald-200 bg-white p-4 flex flex-col justify-between shadow-sm"
                  >
                    <div>
                      <Link to={`/read/${book._id}`}>
                        <BookCover3D book={book} size="md" />
                      </Link>
                      <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Unlocked via GPay
                      </span>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-ink-900 line-clamp-2">
                        {book.title}
                      </h3>
                      <p className="text-xs text-ink-500">{book.author}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-vellum-200 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink-600">₹{book.price}</span>
                      <div className="flex items-center gap-1.5">
                        <DownloadPdfButton
                          bookId={book._id}
                          label="PDF"
                          title="Download book PDF"
                          className="rounded-full border border-vellum-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink-800 hover:border-terracotta-500 hover:text-terracotta-600"
                        />
                        <Link
                          to={`/read/${book._id}`}
                          className="rounded-full bg-ink-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-terracotta-500"
                        >
                          Read ({book.pageCount || 10}p)
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {orders.length > 0 && (
                <div className="rounded-2xl border border-vellum-300 bg-white overflow-hidden">
                  <div className="border-b border-vellum-200 px-5 py-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-700">
                    <Receipt className="h-4 w-4 text-[#1A73E8]" />
                    Recent Google Pay Receipts
                  </div>
                  <div className="divide-y divide-vellum-200">
                    {orders.map((ord) => (
                      <div key={ord._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs">
                        <div>
                          <p className="font-semibold text-ink-900">
                            {ord.bookTitle || ord.book?.title || 'Paid Edition'}
                          </p>
                          <p className="text-ink-500">
                            Buyer: <strong className="text-ink-700">{ord.userName || user?.name}</strong> • GPay UPI:{' '}
                            {ord.upiId || 'GPay'} • Txn: <code>{ord.gpayTransactionId}</code>
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-emerald-700">₹{ord.amount} Paid</span>
                          <p className="text-[11px] text-ink-400">
                            {ord.paidAt ? new Date(ord.paidAt).toLocaleDateString() : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Saved Favorites */}
        <section>
          <h2 className="font-display text-2xl font-bold text-ink-900 flex items-center gap-2 mb-4">
            <Heart className="h-5 w-5 text-terracotta-500 fill-terracotta-500" />
            Saved Favorites
          </h2>

          {favorites.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-vellum-400 bg-white/80 p-8 text-center text-sm text-ink-500">
              Tap the heart icon on any book in the catalog to save it here.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {favorites.map((book) => (
                <div
                  key={book._id}
                  className="group rounded-2xl border border-vellum-300 bg-white p-4 flex flex-col justify-between"
                >
                  <div>
                    <Link to={`/read/${book._id}`}>
                      <BookCover3D book={book} size="md" />
                    </Link>
                    <h3 className="mt-3 font-display text-lg font-bold text-ink-900 line-clamp-2">
                      {book.title}
                    </h3>
                    <p className="text-xs text-ink-500">{book.author}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-vellum-200">
                    <button
                      onClick={() => handleRemoveFavorite(book._id)}
                      className="text-xs font-semibold text-ink-500 hover:text-terracotta-600"
                    >
                      Remove
                    </button>
                    <div className="flex items-center gap-1.5">
                      {(!book.isPaid || (user?.purchasedBooks || []).includes(book._id)) && (
                        <DownloadPdfButton
                          bookId={book._id}
                          iconOnly
                          title="Download book PDF"
                          className="rounded-full border border-vellum-300 bg-white p-1.5 text-ink-700 hover:border-terracotta-500 hover:text-terracotta-600"
                        />
                      )}
                      <Link
                        to={`/read/${book._id}`}
                        className="rounded-full bg-ink-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-terracotta-500"
                      >
                        Read ({book.pageCount || 10}p)
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default MyShelfPage;
