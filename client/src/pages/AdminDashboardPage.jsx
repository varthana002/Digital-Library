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
  UserPlus,
  X,
  Loader2,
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

  // Create User form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newBio, setNewBio] = useState('');
  const [creating, setCreating] = useState(false);
  const [createMessage, setCreateMessage] = useState('');
  const [createError, setCreateError] = useState('');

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

  const loadUsers = useCallback(async (preferUserId = null) => {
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
        const targetId =
          (preferUserId && list.some((u) => u._id === preferUserId) && preferUserId) ||
          (selectedUserId && list.some((u) => u._id === selectedUserId) && selectedUserId) ||
          (ajay || list[0])._id;
        loadUserDetail(targetId);
      } else {
        setSelectedUserId(null);
        setSelectedDetail(null);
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

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreateMessage('');

    if (!newName.trim() || !newEmail.trim() || newPassword.length < 6) {
      setCreateError('Please provide Name, Email, and a Password (min 6 characters).');
      return;
    }

    setCreating(true);
    try {
      const { data } = await api.post('/admin/users', {
        name: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        bio: newBio.trim(),
      });
      setCreateMessage(data.message || `Created reader ${newName.trim()}.`);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewBio('');
      setShowCreateForm(false);
      await loadUsers(data.user?._id);
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Failed to create user.');
    } finally {
      setCreating(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        (u.booksRead || []).some((b) => b.title?.toLowerCase().includes(q)) ||
        (u.booksPurchased || []).some((b) => b.title?.toLowerCase().includes(q))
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
            manage users and inspect their purchases and reading history.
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
                Admin Dashboard • Users Table & Reading Tracker
              </span>
              <h1 className="font-display text-3xl font-bold text-white">
                Users, Books Read & Purchase Activity
              </h1>
              <p className="text-sm text-vellum-300">
                Create reader accounts, inspect who logged in, and click any user (such as Ajay
                Kumar) to see every book they read and purchased.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 self-start lg:self-auto">
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm((prev) => !prev);
                  setCreateError('');
                }}
                className="inline-flex items-center gap-2 rounded-full bg-sage-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-sage-700 transition-colors"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {showCreateForm ? 'Close Form' : 'Create New User'}
              </button>
              <button
                type="button"
                onClick={() => loadUsers()}
                className="inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-5 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-600 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh Table
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-vellum-300">
                <Users className="h-4 w-4 text-gold-500" />
                Users (Non-Admin)
              </div>
              <p className="mt-1 font-display text-2xl font-bold text-white">{summary.totalUsers}</p>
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
          </div>
        </div>

        {/* Create New User Form (Admin creates users saved directly to MongoDB users table) */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateUser}
            className="rounded-3xl border border-sage-600/30 bg-white p-6 shadow-md space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-ink-900 flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-sage-600" />
                  Create New Reader Account
                </h2>
                <p className="text-xs text-ink-500">
                  Saves immediately to the MongoDB <code>users</code> database so they can sign in,
                  read, and purchase books.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-full p-1.5 text-ink-400 hover:bg-vellum-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {createError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                {createError}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full Name * (e.g. Surya Kumar)"
                className="rounded-xl border border-vellum-300 bg-vellum-50 px-3.5 py-2.5 text-sm text-ink-900 focus:border-sage-600 focus:bg-white focus:outline-none"
              />
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email * (e.g. surya@vellum.io)"
                className="rounded-xl border border-vellum-300 bg-vellum-50 px-3.5 py-2.5 text-sm text-ink-900 focus:border-sage-600 focus:bg-white focus:outline-none"
              />
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Password * (min 6 chars)"
                className="rounded-xl border border-vellum-300 bg-vellum-50 px-3.5 py-2.5 text-sm text-ink-900 focus:border-sage-600 focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={newBio}
                onChange={(e) => setNewBio(e.target.value)}
                placeholder="Reading Interest (optional)"
                className="rounded-xl border border-vellum-300 bg-vellum-50 px-3.5 py-2.5 text-sm text-ink-900 focus:border-sage-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-full border border-vellum-300 px-4 py-2 text-xs font-semibold text-ink-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 rounded-full bg-sage-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sage-700 disabled:opacity-60"
              >
                {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
                Save User to Database
              </button>
            </div>
          </form>
        )}

        {createMessage && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-800">
            {createMessage}
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Dedicated Users Table (Non-Admin Readers) */}
        <div className="rounded-3xl border border-vellum-300 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-vellum-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-ink-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-terracotta-500" />
                User Table ({filteredUsers.length} Readers — Admin Excluded)
              </h2>
              <p className="text-xs text-ink-500">
                Shows all logged-in & created readers, which books they have read, and what they
                purchased. Click any row for full details.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search user or book title..."
                className="w-full rounded-xl border border-vellum-300 bg-vellum-50 py-2 pl-9 pr-3 text-sm text-ink-900 focus:border-terracotta-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-vellum-200 bg-vellum-50 text-[11px] font-bold uppercase tracking-wider text-ink-500">
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-4">Login Status</th>
                  <th className="py-3.5 px-4">Books Read</th>
                  <th className="py-3.5 px-4">Books Purchased</th>
                  <th className="py-3.5 px-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-vellum-200 text-sm">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sm text-ink-500">
                      No reader accounts match your search.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelected = u._id === selectedUserId;
                    return (
                      <tr
                        key={u._id}
                        onClick={() => loadUserDetail(u._id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-terracotta-100/60' : 'hover:bg-vellum-50'
                        }`}
                      >
                        <td className="py-4 px-5 align-top">
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                              style={{ backgroundColor: u.avatarColor || '#C85A32' }}
                            >
                              {u.name?.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-ink-900">{u.name}</p>
                              <p className="text-xs text-ink-500">{u.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-top">
                          {u.hasLoggedIn ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                Logged In ({u.loginCount}×)
                              </span>
                              <p className="text-[11px] text-ink-500">
                                {new Date(u.lastLoginAt).toLocaleString()}
                              </p>
                            </div>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                              Created • Not logged in yet
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 align-top max-w-xs">
                          {u.booksRead?.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {u.booksRead.slice(0, 3).map((br, idx) => (
                                <span
                                  key={`${br.bookId || idx}`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-sage-100 px-2 py-0.5 text-[11px] font-semibold text-sage-700"
                                >
                                  {br.title}
                                  <span className="opacity-75">
                                    (p.{br.currentPage}/{br.totalPages})
                                  </span>
                                </span>
                              ))}
                              {u.booksRead.length > 3 && (
                                <span className="text-[11px] font-semibold text-ink-500">
                                  +{u.booksRead.length - 3} more
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-ink-400">No books read yet</span>
                          )}
                        </td>

                        <td className="py-4 px-4 align-top">
                          {u.purchasedCount > 0 ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                                {u.purchasedCount} Bought • ₹{u.totalSpent}
                              </span>
                              <p className="text-[11px] text-ink-500 line-clamp-1">
                                {(u.booksPurchased || []).map((b) => b.title).join(', ')}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-ink-400">0 Purchased</span>
                          )}
                        </td>

                        <td className="py-4 px-5 text-right align-top">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              loadUserDetail(u._id);
                            }}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                              isSelected
                                ? 'bg-terracotta-500 text-white'
                                : 'border border-vellum-300 bg-white text-ink-800 hover:bg-ink-900 hover:text-white'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'View'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected User Detail Inspector */}
        {loadingDetail ? (
          <div className="h-72 rounded-3xl border border-vellum-300 bg-white animate-pulse" />
        ) : selectedDetail ? (
          <div className="space-y-6">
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
                      Logins: {selectedDetail.user.loginCount ?? 0} • Last active:{' '}
                      {selectedDetail.user.lastLoginAt
                        ? new Date(selectedDetail.user.lastLoginAt).toLocaleString()
                        : 'Not logged in yet'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-center">
                  <div className="rounded-2xl bg-vellum-100 px-4 py-2.5">
                    <span className="block font-display text-xl font-bold text-ink-900">
                      {selectedDetail.stats.booksReadCount}
                    </span>
                    <span className="text-[11px] font-semibold text-ink-600">Books Read</span>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 px-4 py-2.5">
                    <span className="block font-display text-xl font-bold text-emerald-700">
                      {selectedDetail.stats.purchasedCount}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700">Books Bought</span>
                  </div>
                  <div className="rounded-2xl bg-sky-50 px-4 py-2.5">
                    <span className="block font-display text-xl font-bold text-sky-700">
                      ₹{selectedDetail.stats.totalSpent}
                    </span>
                    <span className="text-[11px] font-semibold text-sky-700">Total Spent</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Books Read by Selected User */}
              <div className="rounded-3xl border border-vellum-300 bg-white p-6 shadow-sm space-y-4">
                <h3 className="font-display text-xl font-bold text-ink-900 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-sage-600" />
                  Books Read by {selectedDetail.user.name} ({selectedDetail.readingHistory.length})
                </h3>

                {selectedDetail.readingHistory.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-vellum-300 bg-vellum-50 p-6 text-center text-sm text-ink-500">
                    {selectedDetail.user.name} hasn’t opened any books in the reader yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedDetail.readingHistory.map((item, idx) => (
                      <div
                        key={item.book?._id || idx}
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
                  <div className="space-y-3">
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

                {selectedDetail.favorites.length > 0 && (
                  <div className="pt-4 border-t border-vellum-200 space-y-2.5">
                    <h4 className="font-display text-base font-bold text-ink-900 flex items-center gap-2">
                      <Heart className="h-4 w-4 text-terracotta-500 fill-terracotta-500" />
                      Saved Favorites ({selectedDetail.favorites.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedDetail.favorites.map((fav) => (
                        <Link
                          key={fav._id}
                          to={`/read/${fav._id}`}
                          className="rounded-full border border-vellum-300 bg-vellum-50 px-3 py-1 text-xs font-semibold text-ink-800 hover:border-terracotta-500 hover:text-terracotta-600"
                        >
                          {fav.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AdminDashboardPage;
