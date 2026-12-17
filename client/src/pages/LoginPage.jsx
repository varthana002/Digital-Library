import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { BookOpen, Mail, Lock, User, ArrowRight, Sparkles, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('signin'); // 'signin' | 'new'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data =
        mode === 'new'
          ? await register({ name, email, password })
          : await login(email, password);
      const nextRoute =
        location.state?.from || (data?.user?.role === 'admin' ? '/admin' : '/my-shelf');
      navigate(nextRoute, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (mode === 'new'
            ? 'Could not create reader account.'
            : 'Sign in failed. Please check your credentials.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoUser = () => {
    setMode('signin');
    setEmail('reader@vellum.io');
    setPassword('Reader@123');
    setError('');
  };

  const fillAdminUser = () => {
    setMode('signin');
    setEmail('admin@vellum.io');
    setPassword('Admin@123');
    setError('');
  };

  return (
    <div className="vellum-paper-bg min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-vellum-300 bg-white shadow-2xl md:grid-cols-12">
        {/* Editorial Left Panel */}
        <div className="hidden md:flex md:col-span-5 flex-col justify-between bg-ink-900 p-8 text-vellum-50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta-500 text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold text-white">Vellum</span>
          </div>

          <div className="space-y-4">
            <p className="font-display text-3xl font-semibold leading-snug text-white">
              “A room without books is like a body without a soul.”
            </p>
            <p className="text-sm text-vellum-300 leading-relaxed">
              Sign in to sync your current reading page across devices, save bookmarks, write margin
              notes, and curate your personal shelf.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/5 p-4 text-xs text-vellum-300 space-y-2">
            <div>
              <p className="font-semibold text-gold-500">Demo Reader Credentials</p>
              <p>Email: reader@vellum.io • Pass: Reader@123</p>
            </div>
            <div className="pt-2 border-t border-white/10">
              <p className="font-semibold text-emerald-400">Admin Credentials (Users & Purchases)</p>
              <p>Email: admin@vellum.io • Pass: Admin@123</p>
            </div>
          </div>
        </div>

        {/* Form Panel */}
        <div className="md:col-span-7 p-7 sm:p-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-3xl font-bold text-ink-900">Welcome back</h1>
              <p className="mt-1 text-sm text-ink-500">Sign in to continue your reading journey</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={fillDemoUser}
                className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1.5 text-xs font-semibold text-ink-900 hover:bg-gold-500 hover:text-white transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Reader Demo
              </button>
              <button
                type="button"
                onClick={fillAdminUser}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-terracotta-500 transition-colors"
              >
                Admin Demo
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-vellum-300 bg-vellum-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
              }}
              className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                mode === 'signin' ? 'bg-ink-900 text-white shadow-sm' : 'text-ink-600'
              }`}
            >
              Existing User Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('new');
                setError('');
              }}
              className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                mode === 'new' ? 'bg-terracotta-500 text-white shadow-sm' : 'text-ink-600'
              }`}
            >
              New Reader (Your Name)
            </button>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'new' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                  Your Name *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ajay Kumar"
                    className="w-full rounded-xl border border-vellum-300 bg-vellum-50/50 py-2.5 pl-10 pr-4 text-sm focus:border-terracotta-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-vellum-300 bg-vellum-50/50 py-2.5 pl-10 pr-4 text-sm focus:border-terracotta-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-vellum-300 bg-vellum-50/50 py-2.5 pl-10 pr-4 text-sm focus:border-terracotta-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-ink-900 py-3 text-sm font-semibold text-white shadow-sm hover:bg-terracotta-500 disabled:opacity-60 transition-colors"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              {mode === 'new' ? 'Sign In With My Name' : 'Sign In to Vellum'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-600">
            New to Vellum?{' '}
            <Link to="/register" className="font-semibold text-terracotta-600 hover:underline">
              Create your free reader account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
