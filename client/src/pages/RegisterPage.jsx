import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, User, Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ name, email, password, bio });
      navigate('/books');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="vellum-paper-bg min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-vellum-300 bg-white shadow-2xl md:grid-cols-12">
        <div className="hidden md:flex md:col-span-5 flex-col justify-between bg-sage-700 p-8 text-vellum-50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sage-700">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold text-white">Vellum</span>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-3xl font-bold leading-snug text-white">
              Your personal reading room awaits.
            </h2>
            <ul className="space-y-2.5 text-sm text-sage-100">
              <li>• Read full 10+ page digital editions cleanly</li>
              <li>• Save page progress & favorite books</li>
              <li>• Capture margin highlights & personal notes</li>
              <li>• Publish your own books to the catalog</li>
            </ul>
          </div>

          <p className="text-xs text-sage-100/75">
            Free forever for curious readers & learners.
          </p>
        </div>

        <div className="md:col-span-7 p-7 sm:p-10">
          <h1 className="font-display text-3xl font-bold text-ink-900">Create Reader Account</h1>
          <p className="mt-1 text-sm text-ink-500">Join Vellum Digital Library in seconds</p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                Full Name *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Aravind Kumar"
                  className="w-full rounded-xl border border-vellum-300 bg-vellum-50/50 py-2.5 pl-10 pr-4 text-sm focus:border-terracotta-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                Email Address *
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
                Password * (min 6 characters)
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-xl border border-vellum-300 bg-vellum-50/50 py-2.5 pl-10 pr-4 text-sm focus:border-terracotta-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                Reading Interests (optional)
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g., History, Tamil Classics, Backend Architecture"
                className="w-full rounded-xl border border-vellum-300 bg-vellum-50/50 py-2.5 px-4 text-sm focus:border-terracotta-500 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-terracotta-500 py-3 text-sm font-semibold text-white shadow-sm hover:bg-terracotta-600 disabled:opacity-60 transition-colors"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Create Account & Start Reading
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-terracotta-600 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
