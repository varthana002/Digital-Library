import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, LayoutGrid, List, Plus, BookOpen, SlidersHorizontal } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCard from '../components/BookCard';
import PublishBookModal from '../components/PublishBookModal';
import BookRequestPayModal from '../components/BookRequestPayModal';

const BooksCatalogPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, toggleFavoriteLocal } = useAuth();
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [totalCatalog, setTotalCatalog] = useState(0);
  const [accessCounts, setAccessCounts] = useState({ free: 0, paid: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [accessFilter, setAccessFilter] = useState(searchParams.get('access') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');
  const [viewMode, setViewMode] = useState('grid');
  const [publishOpen, setPublishOpen] = useState(false);
  const [requestedBook, setRequestedBook] = useState(null);

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setSelectedCategory(searchParams.get('category') || 'All');
    setAccessFilter(searchParams.get('access') || 'all');
  }, [searchParams]);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (selectedCategory !== 'All') params.set('category', selectedCategory);
      if (accessFilter !== 'all') params.set('access', accessFilter);
      params.set('sort', sort);
      params.set('limit', '50');

      const { data } = await api.get(`/books?${params.toString()}`);
      setBooks(data.books || []);
      setCategories(data.categories || []);
      setTotalCatalog(data.totalCatalog || 0);
      if (data.accessCounts) setAccessCounts(data.accessCounts);
    } catch (err) {
      console.error('Failed to load catalog:', err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, accessFilter, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadBooks();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadBooks]);

  const handleAccessChange = (nextAccess) => {
    setAccessFilter(nextAccess);
    const next = new URLSearchParams(searchParams);
    if (nextAccess === 'all') next.delete('access');
    else next.set('access', nextAccess);
    setSearchParams(next, { replace: true });
  };

  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next, { replace: true });
  };

  const handleToggleFavorite = async (bookId) => {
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

  return (
    <div className="vellum-paper-bg min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between border-b border-vellum-300 pb-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sage-700">
              <BookOpen className="h-3.5 w-3.5" />
              Books Catalog Module
            </span>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-ink-900">
              Explore Every Available Volume
            </h1>
            <p className="mt-1 text-sm text-ink-600">
              Showing {books.length} of {totalCatalog} digital books • {accessCounts.free} Free &{' '}
              {accessCounts.paid} Paid editions (10+ pages each)
            </p>
          </div>

          <button
            onClick={() => (isAuthenticated ? setPublishOpen(true) : navigate('/login'))}
            className="inline-flex items-center gap-2 self-start md:self-auto rounded-full bg-terracotta-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-terracotta-600 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Publish New Book
          </button>
        </div>

        {/* Search + Sort + View Controls */}
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by book title, author, topic, or tag..."
              className="w-full rounded-2xl border border-vellum-300 bg-white py-2.5 pl-10 pr-4 text-sm text-ink-900 shadow-sm focus:border-terracotta-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl border border-vellum-300 bg-white px-3 py-2 text-sm">
              <SlidersHorizontal className="h-4 w-4 text-ink-500" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="bg-transparent font-medium text-ink-800 focus:outline-none"
              >
                <option value="popular">Sort: Most Viewed</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="newest">Sort: Newest Editions</option>
                <option value="title">Sort: Title (A–Z)</option>
              </select>
            </div>

            <div className="inline-flex rounded-xl border border-vellum-300 bg-white p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`rounded-lg p-1.5 transition-colors ${
                  viewMode === 'grid' ? 'bg-ink-900 text-white' : 'text-ink-500 hover:text-ink-900'
                }`}
                title="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`rounded-lg p-1.5 transition-colors ${
                  viewMode === 'list' ? 'bg-ink-900 text-white' : 'text-ink-500 hover:text-ink-900'
                }`}
                title="List view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Free vs Paid Access Filter + Category Filter Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `All Books (${totalCatalog})` },
            { id: 'free', label: `Free Editions (${accessCounts.free})` },
            { id: 'paid', label: `Paid • GPay (${accessCounts.paid})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleAccessChange(tab.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                accessFilter === tab.id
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

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => handleCategoryChange('All')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === 'All'
                ? 'bg-ink-900 text-white shadow-sm'
                : 'border border-vellum-300 bg-white text-ink-700 hover:bg-vellum-200'
            }`}
          >
            All Categories ({totalCatalog})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => handleCategoryChange(cat.name)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat.name
                  ? 'bg-terracotta-500 text-white shadow-sm'
                  : 'border border-vellum-300 bg-white text-ink-700 hover:bg-vellum-200'
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>

        {/* Catalog Grid / List */}
        <div className="mt-8">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-80 rounded-2xl border border-vellum-300 bg-white/60 animate-pulse" />
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-vellum-400 bg-white/80 p-12 text-center">
              <p className="font-display text-2xl font-bold text-ink-900">No matching books found</p>
              <p className="mt-2 text-sm text-ink-500">
                Try clearing your search query or switching to another category.
              </p>
              <button
                onClick={() => {
                  setSearch('');
                  setAccessFilter('all');
                  handleCategoryChange('All');
                }}
                className="mt-4 rounded-full bg-ink-900 px-5 py-2 text-sm font-semibold text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {books.map((book) => (
                <BookCard
                  key={book._id}
                  book={book}
                  viewMode="grid"
                  isFavorite={(user?.favoriteBooks || []).includes(book._id)}
                  isPurchased={(user?.purchasedBooks || []).includes(book._id)}
                  onToggleFavorite={handleToggleFavorite}
                  onRequestBook={setRequestedBook}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {books.map((book) => (
                <BookCard
                  key={book._id}
                  book={book}
                  viewMode="list"
                  isFavorite={(user?.favoriteBooks || []).includes(book._id)}
                  isPurchased={(user?.purchasedBooks || []).includes(book._id)}
                  onToggleFavorite={handleToggleFavorite}
                  onRequestBook={setRequestedBook}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <PublishBookModal
        isOpen={publishOpen}
        onClose={() => setPublishOpen(false)}
        onPublished={() => loadBooks()}
      />

      <BookRequestPayModal
        book={requestedBook}
        isOpen={Boolean(requestedBook)}
        onClose={() => setRequestedBook(null)}
      />
    </div>
  );
};

export default BooksCatalogPage;
