import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  ShoppingBag,
  IndianRupee,
  BookOpen,
  Search,
  RefreshCw,
  CheckCircle2,
  Bookmark,
  Heart,
  Receipt,
  Clock,
  MessageSquareQuote,
  ArrowRight,
  Lock,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCover3D from '../components/BookCover3D';

const AdminDashboardPage = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({
    totalUsers: 0,
    totalPurchases: 0,
    totalRevenue: 0,
    totalBooksRead: 0,
  });
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login', { state: { from: '/admin' } });
    }
  }, [authLoading, isAuthenticated, navigate]);

  const loadUserDetail = useCallback(async (userId) => {
    if (!userId) return;
    setSelectedUserId(userId);
    setLoadingDetail(true);
    try {
      const { data } = await api.get(`/admin/users/${userId}`);
      setSelectedDetail(data);
    } catch (err) {
      console.error('Failed to load user detail:', err);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'admin') {
      setLoadingUsers(false);
      return;
    }
    setLoadingUsers(true);
    setError('');
    try {
      const { data } = await api.get('/admin/users');
      const list = data.users || [];
      setUsers(list);
      setSummary(
        data.summary || {
          totalUsers: 0,
          totalPurchases: 0,
          totalRevenue: 0,
          totalBooksRead: 0,
        }
      );

      if (list.length > 0) {
        const ajay = list.find((u) => u.name?.toLowerCase().includes('ajay'));
        const firstReader = list.find((u) => u.role !== 'admin') || list[0];
        const targetId = selectedUserId && list.some((u) => u._id === selectedUserId)
          ? selectedUserId
          : (ajay || firstReader)._id;
        loadUserDetail(targetId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load admin users dashboard.');
    } finally {
      setLoadingUsers(false);
    }
  }, [isAuthenticated, user?.role, selectedUserId, loadUserDetail]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role === 'admin') {
      loadUsers();
    } else if (!authLoading) {
      setLoadingUsers(false);
    }
  }, [authLoading, isAuthenticated, user?.role]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const readersFirst = [...users].sort((a, b) => {
      if (a.role === b.role) return 0;
      return a.role === 'admin' ? 1 : -1;
    });
    if (!q) return readersFirst;
    return readersFirst.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  if (authLoading || loadingUsers) {
    return (
      <div className="vellum-paper-bg min-h-screen mx-auto max-w-7xl px-4 py-12">
        <div className="h-36 rounded-3xl bg-vellum-200/70 animate-pulse" />
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="vellum-paper-bg min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl border border-vellum-300 bg-white p-8 text-center space-y-4 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink-900">Admin Access Required</h1>
          <p className="text-sm text-ink-600">
            This dashboard is restricted to library administrators. Sign in with the Admin account to
            inspect users, purchases, and reading history.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="rounded-full bg-ink-900 px-5 py-2 text-xs font-semibold text-white hover:bg-terracotta-500"
            >
              Sign In as Admin
            </Link>
            <Link
              to="/books"
              className="rounded-full border border-vellum-300 px-5 py-2 text-xs font-semibold text-ink-700"
            >
              Back to Catalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="vellum-paper-bg min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Admin Header */}
        <div className="rounded-3xl bg-ink-900 px-6 py-7 sm:px-8 text-vellum-50 shadow-xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold-500">
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Dashboard • User & Book Activity
              </span>
              <h1 className="font-display text-3xl font-bold text-white">
                Users, Purchases & Reading Tracker
              </h1>
              <p className="text-sm text-vellum-300">
                Click any user below (such as Ajay Kumar) to see exact books purchased, GPay receipts,
                and reading progress stored in MongoDB.
              </p>
            </div>

            <button
              onClick={loadUsers}
              className="inline-flex items-center gap-2 self-start lg:self-auto rounded-full bg-terracotta-500 px-5 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-600 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Users
            </button>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-vellum-300">
                <Users className="h-4 w-4 text-gold-500" />
                Registered Readers
              </div>
              <p className="mt-1 font-display text-2xl font-bold text-white">{summary.totalUsers}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-vellum-300">
                <ShoppingBag className="h-4 w-4 text-emerald-400" />
                Total Books Purchased
              </div>
              <p className="mt-1 font-display text-2xl font-bold text-white">
                {summary.totalPurchases}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-vellum-300">
                <IndianRupee className="h-4 w-4 text-sky-400" />
                Total GPay Revenue
              </div>
              <p className="mt-1 font-display text-2xl font-bold text-white">
                ₹{(summary.totalRevenue || 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-vellum-300">
                <BookOpen className="h-4 w-4 text-terracotta-400" />
                Books Read Entries
              </div>
              <p className="mt-1 font-display text-2xl font-bold text-white">
                {summary.totalBooksRead}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Master-Detail Users & Activity Explorer */}
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left: Users List */}
          <div className="lg:col-span-4 rounded-3xl border border-vellum-300 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-ink-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-terracotta-500" />
                Users ({filteredUsers.length})
              </h2>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search user (e.g. Ajay Kumar)..."
                className="w-full rounded-xl border border-vellum-300 bg-vellum-50 py-2 pl-9 pr-3 text-sm text-ink-900 focus:border-terracotta-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="divide-y divide-vellum-200 max-h-[620px] overflow-y-auto pr-1">
              {filteredUsers.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-500">No matching users found.</p>
              ) : (
                filteredUsers.map((u) => {
                  const isSelected = u._id === selectedUserId;
                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => loadUserDetail(u._id)}
                      className={`w-full text-left py-3.5 px-3 rounded-2xl my-1 transition-all flex items-start gap-3 ${
                        isSelected
                          ? 'bg-terracotta-100/80 border border-terracotta-500/40 shadow-sm'
                          : 'hover:bg-vellum-100 border border-transparent'
                      }`}
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                        style={{ backgroundColor: u.avatarColor || '#C85A32' }}
                      >
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm text-ink-900 truncate">{u.name}</p>
                          {u.role === 'admin' && (
                            <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[10px] font-bold text-white">
                              ADMIN
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-500 truncate">{u.email}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-700">
                            {u.purchasedCount} Bought (₹{u.totalSpent})
                          </span>
                          <span className="rounded-md bg-sage-100 px-2 py-0.5 text-sage-700">
                            {u.booksReadCount} Read
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Selected User Purchases + Reading History */}
          <div className="lg:col-span-8 space-y-6">
            {loadingDetail ? (
              <div className="h-96 rounded-3xl border border-vellum-300 bg-white animate-pulse" />
            ) : !selectedDetail ? (
              <div className="rounded-3xl border border-dashed border-vellum-400 bg-white p-12 text-center text-sm text-ink-500">
                Select a user from the list to view their purchased books and reading history.
              </div>
            ) : (
              <>
                {/* User Summary Card */}
                <div className="rounded-3xl border border-vellum-300 bg-white p-6 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-bold text-white shadow-sm"
                        style={{ backgroundColor: selectedDetail.user.avatarColor || '#2D5A4C' }}
                      >
                        {selectedDetail.user.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-display text-2xl font-bold text-ink-900">
                            {selectedDetail.user.name}
                          </h2>
                          <span className="rounded-full bg-vellum-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-ink-700">
                            {selectedDetail.user.role}
                          </span>
                        </div>
                        <p className="text-sm text-ink-500">{selectedDetail.user.email}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-400">
                          <Clock className="h-3.5 w-3.5" />
                          Logins: {selectedDetail.user.loginCount || 1} • Last active:{' '}
                          {selectedDetail.user.lastLoginAt
                            ? new Date(selectedDetail.user.lastLoginAt).toLocaleString()
                            : 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-center">
                      <div className="rounded-2xl bg-emerald-50 px-4 py-2.5">
                        <span className="block font-display text-xl font-bold text-emerald-700">
                          {selectedDetail.stats.purchasedCount}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700">
                          Books Bought
                        </span>
                      </div>
                      <div className="rounded-2xl bg-sky-50 px-4 py-2.5">
                        <span className="block font-display text-xl font-bold text-sky-700">
                          ₹{selectedDetail.stats.totalSpent}
                        </span>
                        <span className="text-[11px] font-semibold text-sky-700">Total Spent</span>
                      </div>
                      <div className="rounded-2xl bg-vellum-100 px-4 py-2.5">
                        <span className="block font-display text-xl font-bold text-ink-900">
                          {selectedDetail.stats.booksReadCount}
                        </span>
                        <span className="text-[11px] font-semibold text-ink-600">Books Read</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Books Purchased by Selected User */}
                <div className="rounded-3xl border border-vellum-300 bg-white p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold text-ink-900 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      Books Purchased by {selectedDetail.user.name} (
                      {selectedDetail.purchasedBooks.length})
                    </h3>
                    <span className="text-sm font-bold text-emerald-700">
                      Total: ₹{selectedDetail.stats.totalSpent}
                    </span>
                  </div>

                  {selectedDetail.purchasedBooks.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-vellum-300 bg-vellum-50 p-6 text-center text-sm text-ink-500">
                      {selectedDetail.user.name} hasn’t purchased any paid books yet.
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {selectedDetail.purchasedBooks.map((book) => (
                        <div
                          key={book._id}
                          className="flex gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4"
                        >
                          <Link to={`/read/${book._id}`} className="shrink-0">
                            <BookCover3D book={book} size="xs" />
                          </Link>
                          <div className="min-w-0 flex-1 space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                              {book.category || 'Paid Edition'}
                            </span>
                            <Link to={`/read/${book._id}`}>
                              <h4 className="font-display text-base font-bold text-ink-900 leading-snug hover:text-terracotta-600">
                                {book.title}
                              </h4>
                            </Link>
                            <p className="text-xs text-ink-500">{book.author}</p>
                            <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-700">
                                ₹{book.price} Paid
                              </span>
                              {book.purchasedAt && (
                                <span className="text-[11px] text-ink-500">
                                  {new Date(book.purchasedAt).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                            {book.gpayTransactionId && (
                              <p className="text-[11px] text-ink-500 truncate">
                                <Receipt className="inline h-3 w-3 mr-1 text-[#1A73E8]" />
                                Txn: <code>{book.gpayTransactionId}</code>
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Books Read / Reading History by Selected User */}
                <div className="rounded-3xl border border-vellum-300 bg-white p-6 shadow-sm space-y-4">
                  <h3 className="font-display text-xl font-bold text-ink-900 flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-sage-600" />
                    Books Read by {selectedDetail.user.name} (
                    {selectedDetail.readingHistory.length})
                  </h3>

                  {selectedDetail.readingHistory.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-vellum-300 bg-vellum-50 p-6 text-center text-sm text-ink-500">
                      {selectedDetail.user.name} hasn’t opened any books in the reader yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedDetail.readingHistory.map((item) => (
                        <div
                          key={item.book._id}
                          className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-vellum-200 bg-vellum-50/70 p-4"
                        >
                          <Link
                            to={`/read/${item.book._id}?page=${item.currentPage}`}
                            className="shrink-0"
                          >
                            <BookCover3D book={item.book} size="xs" />
                          </Link>
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-sage-700">
                                  {item.book.category}
                                </span>
                                <h4 className="font-display text-base font-bold text-ink-900">
                                  {item.book.title}
                                </h4>
                                <p className="text-xs text-ink-500">by {item.book.author}</p>
                              </div>
                              <Link
                                to={`/read/${item.book._id}?page=${item.currentPage}`}
                                className="inline-flex items-center gap-1 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-terracotta-500"
                              >
                                Open <ArrowRight className="h-3 w-3" />
                              </Link>
                            </div>

                            <div>
                              <div className="flex justify-between text-xs font-semibold text-ink-700 mb-1">
                                <span>
                                  Page {item.currentPage} of {item.book.pageCount} (Read{' '}
                                  {item.totalPagesRead} pages)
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
                              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                <Bookmark className="h-3.5 w-3.5 text-terracotta-500" />
                                <span className="text-ink-500">Bookmarks:</span>
                                {item.bookmarks.map((p) => (
                                  <span
                                    key={p}
                                    className="rounded-md bg-terracotta-100 px-2 py-0.5 font-semibold text-terracotta-600"
                                  >
                                    p.{p}
                                  </span>
                                ))}
                              </div>
                            )}

                            {item.highlights?.length > 0 && (
                              <div className="rounded-xl bg-white p-2.5 text-xs text-ink-700 border border-vellum-200">
                                <span className="inline-flex items-center gap-1 font-semibold text-ink-900">
                                  <MessageSquareQuote className="h-3.5 w-3.5 text-gold-500" />
                                  Note (p.{item.highlights[0].page}):
                                </span>{' '}
                                {item.highlights[0].note}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Saved Favorites */}
                {selectedDetail.favorites.length > 0 && (
                  <div className="rounded-3xl border border-vellum-300 bg-white p-6 shadow-sm space-y-3">
                    <h3 className="font-display text-lg font-bold text-ink-900 flex items-center gap-2">
                      <Heart className="h-4 w-4 text-terracotta-500 fill-terracotta-500" />
                      Saved Favorites ({selectedDetail.favorites.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedDetail.favorites.map((fav) => (
                        <Link
                          key={fav._id}
                          to={`/read/${fav._id}`}
                          className="rounded-full border border-vellum-300 bg-vellum-50 px-3.5 py-1.5 text-xs font-semibold text-ink-800 hover:border-terracotta-500 hover:text-terracotta-600"
                        >
                          {fav.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
