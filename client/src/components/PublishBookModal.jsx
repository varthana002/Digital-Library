import { useState } from 'react';
import { X, Sparkles, BookPlus, Loader2 } from 'lucide-react';
import api from '../api/client';

const CATEGORIES = [
  'Technology',
  'Literature',
  'Philosophy',
  'Science',
  'History',
  'Design',
  'Economics',
  'Tamil Heritage',
];

const buildDefaultTenPages = (title, author, summary) => {
  const chapterFocuses = [
    'Opening Prologue & Core Question',
    'Historical Context & Origins',
    'Foundational Principles',
    'Patterns Observed in Practice',
    'Case Study & Real-World Tension',
    'Turning Point & Deeper Inquiry',
    'Human Perspective & Craft',
    'Synthesis & Counterarguments',
    'Practical Application Today',
    'Closing Reflections & Horizon',
  ];

  return chapterFocuses.map((focus, idx) => ({
    chapterTitle: `Chapter ${idx + 1}: ${focus}`,
    heading: focus,
    content: [
      `${summary || `Exploring the central thesis of "${title}".`} In this section (${focus.toLowerCase()}), ${author || 'the author'} examines how foundational ideas evolve when tested in real life.`,
      `Readers pausing on page ${idx + 1} will notice how careful observation bridges theory and lived experience—inviting reflection rather than hurried skimming.`,
    ],
    quote: idx === 0 || idx === 9 ? `"Every enduring book is a quiet conversation across distance." — ${author || 'Vellum Press'}` : '',
  }));
};

const PublishBookModal = ({ isOpen, onClose, onPublished }) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('Technology');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState(149);
  const [pages, setPages] = useState(() => buildDefaultTenPages('Untitled Volume', 'Author', ''));
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleAutoDraft = () => {
    if (!title.trim()) {
      setError('Enter a book title first so we can draft 10 structured chapter pages.');
      return;
    }
    setError('');
    setPages(buildDefaultTenPages(title.trim(), author.trim() || 'Contributor', description.trim()));
  };

  const updatePageField = (idx, field, value) => {
    setPages((prev) =>
      prev.map((p, i) => {
        if (i !== idx) return p;
        if (field === 'contentText') {
          return {
            ...p,
            content: value
              .split(/\n+/)
              .map((s) => s.trim())
              .filter(Boolean),
          };
        }
        return { ...p, [field]: value };
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !author.trim() || !description.trim()) {
      setError('Please fill in Title, Author, and Description.');
      return;
    }
    if (pages.length < 10) {
      setError('Every Vellum book requires at least 10 pages.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/books', {
        title,
        subtitle,
        author,
        category,
        description,
        tags,
        isPaid,
        price: isPaid ? Number(price) || 149 : 0,
        pages,
      });
      onPublished(data.book);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish book.');
    } finally {
      setSubmitting(false);
    }
  };

  const currentPage = pages[activePageIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/60 backdrop-blur-sm p-4">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-vellum-300 bg-vellum-50 shadow-2xl">
        <div className="flex items-center justify-between border-b border-vellum-300 px-6 py-4 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta-100 text-terracotta-600">
              <BookPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-ink-900">Publish Digital Edition</h2>
              <p className="text-xs text-ink-500">Minimum 10 readable pages enforced for Vellum readers</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-ink-500 hover:bg-vellum-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1">
                Book Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., The Art of Clean APIs"
                className="w-full rounded-xl border border-vellum-300 bg-white px-3.5 py-2.5 text-sm focus:border-terracotta-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1">
                Author *
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g., Sundar Raj"
                className="w-full rounded-xl border border-vellum-300 bg-white px-3.5 py-2.5 text-sm focus:border-terracotta-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1">
                Subtitle
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Short editorial tagline"
                className="w-full rounded-xl border border-vellum-300 bg-white px-3.5 py-2.5 text-sm focus:border-terracotta-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-vellum-300 bg-white px-3.5 py-2.5 text-sm focus:border-terracotta-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1">
              Synopsis / Description *
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What makes this book worth reading?"
              className="w-full rounded-xl border border-vellum-300 bg-white px-3.5 py-2.5 text-sm focus:border-terracotta-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Architecture, Systems, Guide"
                className="w-full rounded-xl border border-vellum-300 bg-white px-3.5 py-2 text-sm focus:border-terracotta-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1">
                Edition Pricing
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaid(false)}
                  className={`flex-1 rounded-xl border py-2 text-xs font-bold transition-colors ${
                    !isPaid
                      ? 'border-sage-600 bg-sage-100 text-sage-700'
                      : 'border-vellum-300 bg-white text-ink-600'
                  }`}
                >
                  Free Edition
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaid(true)}
                  className={`flex-1 rounded-xl border py-2 text-xs font-bold transition-colors ${
                    isPaid
                      ? 'border-[#1A73E8] bg-[#E8F0FE] text-[#1A73E8]'
                      : 'border-vellum-300 bg-white text-ink-600'
                  }`}
                >
                  Paid (GPay)
                </button>
                {isPaid && (
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-24 rounded-xl border border-vellum-300 bg-white px-2.5 py-2 text-xs font-bold text-ink-900 focus:border-[#1A73E8] focus:outline-none"
                    placeholder="₹149"
                  />
                )}
              </div>
            </div>
          </div>

          {/* 10-Page Manuscript Editor */}
          <div className="rounded-2xl border border-vellum-300 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-ink-900">10-Page Manuscript Editor</h3>
                <p className="text-xs text-ink-500">Customize each page or auto-scaffold 10 chapters from your title</p>
              </div>
              <button
                type="button"
                onClick={handleAutoDraft}
                className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1.5 text-xs font-semibold text-sage-700 hover:bg-sage-600 hover:text-white transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto-Scaffold 10 Pages
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {pages.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePageIndex(idx)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    activePageIndex === idx
                      ? 'bg-ink-900 text-white'
                      : 'bg-vellum-100 text-ink-700 hover:bg-vellum-200'
                  }`}
                >
                  Pg {idx + 1}
                </button>
              ))}
            </div>

            <div className="space-y-3 pt-2 border-t border-vellum-200">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={currentPage.chapterTitle}
                  onChange={(e) => updatePageField(activePageIndex, 'chapterTitle', e.target.value)}
                  placeholder="Chapter Title"
                  className="rounded-lg border border-vellum-300 px-3 py-2 text-xs font-medium"
                />
                <input
                  type="text"
                  value={currentPage.heading}
                  onChange={(e) => updatePageField(activePageIndex, 'heading', e.target.value)}
                  placeholder="Page Heading"
                  className="rounded-lg border border-vellum-300 px-3 py-2 text-xs font-medium"
                />
              </div>
              <textarea
                rows={4}
                value={currentPage.content.join('\n\n')}
                onChange={(e) => updatePageField(activePageIndex, 'contentText', e.target.value)}
                placeholder="Write paragraphs for this page (separate paragraphs with blank lines)"
                className="w-full rounded-lg border border-vellum-300 px-3 py-2 text-sm font-serif"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-vellum-300 px-5 py-2 text-sm font-semibold text-ink-700 hover:bg-vellum-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-terracotta-600 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Publish 10-Page Book
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PublishBookModal;
