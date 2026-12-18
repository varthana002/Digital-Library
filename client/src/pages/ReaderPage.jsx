import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  List,
  Search,
  Bookmark,
  Heart,
  Type,
  Columns2,
  Square,
  MessageSquarePlus,
  Eye,
  X,
  Check,
  BookOpen,
  Lock,
  CheckCircle2,
  Sun,
  Moon,
  Languages,
  Loader2,
  Volume2,
  VolumeX,
  Pause,
  Play,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import BookRequestPayModal from '../components/BookRequestPayModal';
import DownloadPdfButton from '../components/DownloadPdfButton';
import { createVoiceReaderController } from '../utils/voiceReader';

const INDIAN_LANGUAGES = [
  { code: 'en', label: 'English (Original)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'or', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'as', label: 'অসমীয়া (Assamese)' },
];

const READER_THEMES = {
  ivory: {
    name: 'Ivory Vellum',
    shell: 'bg-[#F5EFE6] text-[#1D1B18]',
    page: 'bg-[#FFFDF9] text-[#1D1B18] border-[#E5D9C5]',
    muted: 'text-[#6D655B]',
    toolbar: 'bg-[#FAF6EE]/95 border-[#E5D9C5] text-[#1D1B18]',
    swatch: '#FAF6EE',
  },
  sepia: {
    name: 'Warm Sepia',
    shell: 'bg-[#EADBC8] text-[#2F2419]',
    page: 'bg-[#F6ECDC] text-[#2F2419] border-[#D8C3A5]',
    muted: 'text-[#6E5A44]',
    toolbar: 'bg-[#EFE1CE]/95 border-[#D8C3A5] text-[#2F2419]',
    swatch: '#F6ECDC',
  },
  daylight: {
    name: 'Crisp White',
    shell: 'bg-slate-100 text-slate-900',
    page: 'bg-white text-slate-900 border-slate-200',
    muted: 'text-slate-500',
    toolbar: 'bg-white/95 border-slate-200 text-slate-900',
    swatch: '#FFFFFF',
  },
  midnight: {
    name: 'Midnight Ink',
    shell: 'bg-[#121316] text-[#E6E4DF]',
    page: 'bg-[#1C1D22] text-[#E6E4DF] border-[#2E3038]',
    muted: 'text-[#9A9AA4]',
    toolbar: 'bg-[#18191E]/95 border-[#2E3038] text-[#E6E4DF]',
    swatch: '#1C1D22',
  },
};

const ReaderPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, toggleFavoriteLocal } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [bookmarks, setBookmarks] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [hasAccess, setHasAccess] = useState(true);
  const [isPurchased, setIsPurchased] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payModalStep, setPayModalStep] = useState('decision');

  // Google Books-like reader controls
  const [themeKey, setThemeKey] = useState(() => (isDark ? 'midnight' : 'daylight'));
  const [fontSize, setFontSize] = useState(18);

  useEffect(() => {
    setThemeKey(isDark ? 'midnight' : 'daylight');
  }, [isDark]);
  const [fontFamily, setFontFamily] = useState('serif');
  const [spreadMode, setSpreadMode] = useState('single'); // 'single' | 'double'
  const [activeDrawer, setActiveDrawer] = useState(null); // 'toc' | 'search' | 'notes' | 'appearance' | null

  const [inBookQuery, setInBookQuery] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [noteSavedToast, setNoteSavedToast] = useState(false);

  // Indian languages translation state
  const [targetLang, setTargetLang] = useState('en');
  const [translatedCache, setTranslatedCache] = useState({});
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState('');

  // Multilingual Voice Reader state
  const [voiceState, setVoiceState] = useState('idle'); // 'idle' | 'loading' | 'playing' | 'paused'
  const [voiceRate, setVoiceRate] = useState(1);
  const [voiceError, setVoiceError] = useState('');
  const voiceRef = useRef(null);

  const viewRecordedRef = useRef(null);

  // Load book + reader state
  const fetchBook = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/books/${id}`);
      setBook(data.book);
      setIsFavorite(Boolean(data.readerState?.isFavorite));
      setIsPurchased(Boolean(data.readerState?.isPurchased));
      setHasAccess(data.readerState?.hasAccess !== false);
      setBookmarks(data.readerState?.bookmarks || []);
      setHighlights(data.readerState?.highlights || []);

      const urlPage = parseInt(searchParams.get('page'), 10);
      const pageTotal = data.book?.pages?.length || 1;
      const initialPage =
        urlPage >= 1 && urlPage <= pageTotal
          ? urlPage
          : data.readerState?.currentPage || 1;
      setCurrentPage(initialPage);
      if (localStorage.getItem('vellum_token') && data.book?._id) {
        api.put(`/library/progress/${data.book._id}`, { currentPage: initialPage }).catch(() => {});
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to open this book.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setTranslatedCache({});
    setTargetLang('en');
    setTranslateError('');
    fetchBook();
  }, [fetchBook]);

  // Translate currently visible unlocked page(s) when an Indian language is selected
  useEffect(() => {
    if (!book?.pages || targetLang === 'en') {
      setTranslating(false);
      setTranslateError('');
      return;
    }

    const visiblePages = [
      book.pages[currentPage - 1],
      spreadMode === 'double' && currentPage < book.pages.length ? book.pages[currentPage] : null,
    ].filter((p) => p && !p.locked);

    const missingPages = visiblePages.filter(
      (p) => !translatedCache[`${targetLang}:${p.pageNumber}`]
    );
    if (missingPages.length === 0) return;

    let cancelled = false;
    const runTranslation = async () => {
      setTranslating(true);
      setTranslateError('');
      try {
        const results = await Promise.all(
          missingPages.map(async (page) => {
            const paraCount = Array.isArray(page.content) ? page.content.length : 0;
            const texts = [
              page.chapterTitle || '',
              page.heading || '',
              ...(page.content || []),
              page.quote || '',
            ];
            const { data } = await api.post('/books/translate', { targetLang, texts });
            const t = data.translations || texts;
            return {
              key: `${targetLang}:${page.pageNumber}`,
              value: {
                chapterTitle: t[0] || page.chapterTitle,
                heading: t[1] || page.heading,
                content: t.slice(2, 2 + paraCount),
                quote: page.quote ? t[2 + paraCount] || page.quote : '',
              },
            };
          })
        );

        if (!cancelled) {
          setTranslatedCache((prev) => {
            const next = { ...prev };
            results.forEach((item) => {
              next[item.key] = item.value;
            });
            return next;
          });
        }
      } catch (err) {
        if (!cancelled) {
          setTranslateError(
            err.response?.data?.message || 'Unable to translate right now. Showing original text.'
          );
        }
      } finally {
        if (!cancelled) setTranslating(false);
      }
    };

    runTranslation();
    return () => {
      cancelled = true;
    };
  }, [book, currentPage, spreadMode, targetLang, translatedCache]);

  // Increment MongoDB viewCount once per opened book (powers Top 10 leaderboard!)
  useEffect(() => {
    if (!book?._id || viewRecordedRef.current === book._id) return;
    viewRecordedRef.current = book._id;

    api
      .post(`/books/${book._id}/view`)
      .then(({ data }) => {
        setBook((prev) => (prev ? { ...prev, viewCount: data.viewCount } : prev));
      })
      .catch(() => {});
  }, [book?._id]);

  // Sync page progress to MongoDB for logged-in readers
  const persistPageProgress = useCallback(
    async (pageNum) => {
      if (!isAuthenticated || !book?._id) return;
      try {
        await api.put(`/library/progress/${book._id}`, { currentPage: pageNum });
      } catch {
        // Silent fallback so reading flow is never interrupted
      }
    },
    [isAuthenticated, book?._id]
  );

  const totalPages = book?.pages?.length || 10;

  const goToPage = useCallback(
    (target) => {
      const clamped = Math.max(1, Math.min(totalPages, target));
      setCurrentPage(clamped);
      setSearchParams({ page: String(clamped) }, { replace: true });
      persistPageProgress(clamped);
    },
    [totalPages, setSearchParams, persistPageProgress]
  );

  const stepAmount = spreadMode === 'double' ? 2 : 1;

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowRight') goToPage(currentPage + stepAmount);
      if (e.key === 'ArrowLeft') goToPage(currentPage - stepAmount);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, stepAmount, goToPage]);

  const handleToggleBookmark = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.put(`/library/progress/${book._id}`, {
        currentPage,
        toggleBookmarkPage: currentPage,
      });
      setBookmarks(data.bookmarks || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/library/favorite/${book._id}`);
      setIsFavorite(data.isFavorite);
      toggleFavoriteLocal(book._id, data.isFavorite);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!noteInput.trim()) return;
    try {
      const pageObj = book.pages[currentPage - 1];
      const { data } = await api.post(`/library/highlight/${book._id}`, {
        page: currentPage,
        quote: pageObj?.quote || pageObj?.heading || '',
        note: noteInput,
      });
      setHighlights(data.highlights || []);
      setNoteInput('');
      setNoteSavedToast(true);
      setTimeout(() => setNoteSavedToast(false), 2000);
    } catch (err) {
      console.error(err);
    }
  };

  const searchMatches = useMemo(() => {
    if (!book?.pages || !inBookQuery.trim()) return [];
    const q = inBookQuery.trim().toLowerCase();
    return book.pages
      .filter(
        (p) =>
          p.chapterTitle.toLowerCase().includes(q) ||
          p.heading.toLowerCase().includes(q) ||
          p.content.some((para) => para.toLowerCase().includes(q))
      )
      .map((p) => ({
        pageNumber: p.pageNumber,
        chapterTitle: p.chapterTitle,
        snippet:
          p.content.find((para) => para.toLowerCase().includes(q)) ||
          p.heading,
      }));
  }, [book?.pages, inBookQuery]);

  useEffect(() => {
    voiceRef.current?.stop();
  }, [currentPage, targetLang, book?._id]);

  useEffect(() => {
    return () => {
      voiceRef.current?.stop();
    };
  }, []);

  const translatedPagesForLang = useMemo(() => {
    if (targetLang === 'en') return {};
    const prefix = `${targetLang}:`;
    const map = {};
    Object.entries(translatedCache).forEach(([key, val]) => {
      if (key.startsWith(prefix)) {
        const pageNum = Number(key.slice(prefix.length));
        if (pageNum) map[pageNum] = val;
      }
    });
    return map;
  }, [translatedCache, targetLang]);

  const getSpeakableText = useCallback(() => {
    if (!book?.pages) return '';
    const visible = [
      book.pages[currentPage - 1],
      spreadMode === 'double' && currentPage < book.pages.length ? book.pages[currentPage] : null,
    ].filter((p) => p && !p.locked);

    return visible
      .map((page) => {
        const t = targetLang !== 'en' ? translatedCache[`${targetLang}:${page.pageNumber}`] : null;
        const heading = t?.heading || page.heading || '';
        const paragraphs = t?.content?.length ? t.content : page.content || [];
        const quote = t ? t.quote : page.quote || '';
        return [heading, ...paragraphs, quote].filter(Boolean).join('. ');
      })
      .filter(Boolean)
      .join('. ');
  }, [book?.pages, currentPage, spreadMode, targetLang, translatedCache]);

  const handleToggleVoice = () => {
    if (!voiceRef.current) {
      voiceRef.current = createVoiceReaderController();
    }
    setVoiceError('');

    if (voiceState === 'playing') {
      voiceRef.current.pause();
      return;
    }
    if (voiceState === 'paused') {
      voiceRef.current.resume();
      return;
    }

    const textToRead = getSpeakableText();
    if (!textToRead) {
      setVoiceError('Open an unlocked page to use the Voice Reader.');
      return;
    }

    voiceRef.current.speak({
      text: textToRead,
      lang: targetLang,
      rate: voiceRate,
      onStateChange: setVoiceState,
      onError: (msg) => setVoiceError(msg),
    });
  };

  const handleStopVoice = () => {
    voiceRef.current?.stop();
    setVoiceState('idle');
    setVoiceError('');
  };

  const handleVoiceRateChange = (nextRate) => {
    setVoiceRate(nextRate);
    voiceRef.current?.setRate(nextRate);
  };

  const theme = READER_THEMES[themeKey];

  if (loading) {
    return (
      <div className="min-h-screen bg-vellum-100 flex items-center justify-center">
        <div className="text-center space-y-3">
          <BookOpen className="h-10 w-10 text-terracotta-500 animate-pulse mx-auto" />
          <p className="font-display text-xl font-semibold text-ink-900">Opening Digital Edition...</p>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-screen bg-vellum-50 flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4 rounded-3xl border border-vellum-300 bg-white p-8">
          <h2 className="font-display text-2xl font-bold text-ink-900">Volume Unavailable</h2>
          <p className="text-sm text-ink-500">{error || 'Book could not be located.'}</p>
          <Link
            to="/books"
            className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const leftPage = book.pages?.[currentPage - 1];
  const rightPage =
    spreadMode === 'double' && currentPage < totalPages ? book.pages?.[currentPage] : null;
  const isCurrentBookmarked = bookmarks.includes(currentPage);
  const progressPercent = Math.round((currentPage / totalPages) * 100);

  const renderPageSheet = (pageData, sideLabel = '') => {
    if (!pageData) return null;

    if (pageData.locked) {
      return (
        <article
          key={pageData.pageNumber}
          className={`page-turn-enter flex flex-col justify-between rounded-2xl border p-7 sm:p-10 lg:p-12 shadow-[0_12px_36px_-14px_rgba(0,0,0,0.16)] min-h-[540px] ${theme.page}`}
        >
          <div className={`flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] pb-4 border-b border-current/10 ${theme.muted}`}>
            <span className="truncate max-w-[70%]">{pageData.chapterTitle}</span>
            <span>
              Page {pageData.pageNumber} of {totalPages}
            </span>
          </div>

          <div className="my-auto py-8 text-center max-w-md mx-auto space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 shadow-sm">
              <Lock className="h-7 w-7" />
            </div>
            <div className="space-y-2">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Paid Edition • ₹{book.price}
              </span>
              <h2 className="font-display text-2xl font-bold">
                Page {pageData.pageNumber} is Locked
              </h2>
              <p className={`text-sm leading-relaxed ${theme.muted}`}>
                You are viewing the free Page 1 sample of <strong>{book.title}</strong>. Would you
                like to purchase this book via Google Pay (GPay) to unlock all {totalPages} pages?
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                onClick={() => {
                  setPayModalStep('decision');
                  setPayModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1A73E8] px-5 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#1557B0] transition-colors"
              >
                <Lock className="h-4 w-4" />
                Buy & Pay ₹{book.price} via GPay
              </button>
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  onClick={() => goToPage(1)}
                  className="rounded-full border border-current/20 px-4 py-2 text-xs font-semibold hover:bg-black/5 transition-colors"
                >
                  Back to Page 1 Sample
                </button>
                <Link
                  to="/books"
                  className={`text-xs font-semibold hover:underline ${theme.muted}`}
                >
                  No, Back to Catalog
                </Link>
              </div>
            </div>
          </div>

          <div className={`pt-4 border-t border-current/10 flex items-center justify-between text-xs ${theme.muted}`}>
            <span className="truncate">{book.title}</span>
            <span className="font-semibold">
              Locked ({pageData.pageNumber} / {totalPages})
            </span>
          </div>
        </article>
      );
    }

    const translated =
      targetLang !== 'en' ? translatedCache[`${targetLang}:${pageData.pageNumber}`] : null;
    const displayChapter = translated?.chapterTitle || pageData.chapterTitle;
    const displayHeading = translated?.heading || pageData.heading;
    const displayContent = translated?.content?.length ? translated.content : pageData.content;
    const displayQuote = translated ? translated.quote : pageData.quote;

    return (
      <article
        key={pageData.pageNumber}
        className={`page-turn-enter flex flex-col justify-between rounded-2xl border p-7 sm:p-10 lg:p-12 shadow-[0_12px_36px_-14px_rgba(0,0,0,0.16)] min-h-[540px] ${theme.page}`}
      >
        <div>
          <div className={`flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] pb-4 mb-6 border-b border-current/10 ${theme.muted}`}>
            <span className="truncate max-w-[70%]">{displayChapter}</span>
            <span>
              Page {pageData.pageNumber} of {totalPages}
              {sideLabel ? ` • ${sideLabel}` : ''}
            </span>
          </div>

          <h2
            className={`font-display font-bold leading-snug mb-5 ${
              fontSize >= 20 ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
            }`}
          >
            {displayHeading}
          </h2>

          <div
            className={`space-y-4 leading-[1.82] ${
              fontFamily === 'serif' ? 'font-serif' : 'font-sans'
            }`}
            style={{ fontSize: `${fontSize}px` }}
          >
            {displayContent.map((paragraph, idx) => (
              <p
                key={idx}
                className={
                  idx === 0 && targetLang === 'en'
                    ? 'first-letter:float-left first-letter:mr-2.5 first-letter:font-display first-letter:text-4xl first-letter:font-bold first-letter:leading-none first-letter:text-terracotta-500'
                    : ''
                }
              >
                {paragraph}
              </p>
            ))}
          </div>

          {displayQuote && (
            <blockquote className="mt-7 border-l-4 border-terracotta-500 pl-4 py-1 italic font-serif text-base opacity-90">
              “{displayQuote}”
            </blockquote>
          )}
        </div>

        <div className={`mt-10 pt-4 border-t border-current/10 flex items-center justify-between text-xs ${theme.muted}`}>
          <span className="truncate">{book.title}</span>
          <span className="font-semibold">
            {pageData.pageNumber} / {totalPages}
          </span>
        </div>
      </article>
    );
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-200 ${theme.shell}`}>
      {/* Google Books-style Top Reader Bar */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${theme.toolbar}`}>
        <div className="mx-auto max-w-7xl px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          {/* Left: Back & Book Identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/books"
              className="rounded-full p-2 hover:bg-black/10 transition-colors shrink-0"
              title="Back to Books Catalog"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold truncate">
                {book.title}
              </h1>
              <div className={`flex items-center gap-2 text-[11px] ${theme.muted}`}>
                <span className="truncate">{book.author}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  <Eye className="h-3 w-3 text-terracotta-500" />
                  {(book.viewCount || 0).toLocaleString()} views
                </span>
              </div>
            </div>
          </div>

          {/* Right: Reader Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {book.isPaid && !hasAccess && (
              <button
                onClick={() => {
                  setPayModalStep('gpay');
                  setPayModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#1557B0] transition-colors"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Unlock ₹{book.price} (GPay)</span>
              </button>
            )}
            {book.isPaid && isPurchased && (
              <span className="hidden xl:inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" /> Owned
              </span>
            )}
            <div className="inline-flex items-center gap-1 rounded-full border border-current/20 px-2.5 py-1 text-xs font-semibold">
              {translating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-terracotta-500 shrink-0" />
              ) : (
                <Languages className="h-3.5 w-3.5 text-terracotta-500 shrink-0" />
              )}
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                aria-label="Translate book language"
                title="Translate book into Indian languages"
                className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer max-w-[120px] sm:max-w-none"
              >
                {INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="text-slate-900 bg-white">
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleToggleVoice}
              disabled={translating}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                voiceState === 'playing' || voiceState === 'paused' || voiceState === 'loading'
                  ? 'bg-sage-600 text-white shadow-sm'
                  : 'hover:bg-black/10'
              }`}
              title={`Read page aloud in ${
                INDIAN_LANGUAGES.find((l) => l.code === targetLang)?.label || 'English'
              }`}
            >
              {voiceState === 'loading' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : voiceState === 'playing' ? (
                <Pause className="h-4 w-4" />
              ) : voiceState === 'paused' ? (
                <Play className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4 text-sage-600" />
              )}
              <span className="hidden md:inline">
                {voiceState === 'playing'
                  ? 'Pause'
                  : voiceState === 'paused'
                  ? 'Resume'
                  : 'Listen'}
              </span>
            </button>
            <DownloadPdfButton
              book={hasAccess ? book : null}
              bookId={book._id}
              targetLang={targetLang}
              translatedPages={translatedPagesForLang}
              label={targetLang === 'en' ? 'PDF' : `PDF (${targetLang.toUpperCase()})`}
              title={
                hasAccess
                  ? `Download full book PDF in ${
                      INDIAN_LANGUAGES.find((l) => l.code === targetLang)?.label || 'English'
                    }`
                  : `Unlock ₹${book.price} via GPay to download PDF`
              }
              onPaymentRequired={() => {
                setPayModalStep('decision');
                setPayModalOpen(true);
              }}
              className="rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-black/10"
            />
            <button
              onClick={() => setActiveDrawer(activeDrawer === 'toc' ? null : 'toc')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeDrawer === 'toc' ? 'bg-terracotta-500 text-white' : 'hover:bg-black/10'
              }`}
              title="Table of Contents"
            >
              <List className="h-4 w-4" />
              <span className="hidden md:inline">Contents</span>
            </button>

            <button
              onClick={() => setActiveDrawer(activeDrawer === 'search' ? null : 'search')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeDrawer === 'search' ? 'bg-terracotta-500 text-white' : 'hover:bg-black/10'
              }`}
              title="Search inside book"
            >
              <Search className="h-4 w-4" />
              <span className="hidden md:inline">Search</span>
            </button>

            <button
              onClick={toggleTheme}
              className="rounded-full p-2 hover:bg-black/10 transition-colors"
              title={isDark ? 'Switch to White Theme' : 'Switch to Dark Theme'}
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              onClick={() => setActiveDrawer(activeDrawer === 'appearance' ? null : 'appearance')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeDrawer === 'appearance' ? 'bg-terracotta-500 text-white' : 'hover:bg-black/10'
              }`}
              title="Typography & Theme"
            >
              <Type className="h-4 w-4" />
              <span className="hidden md:inline">Display</span>
            </button>

            <button
              onClick={() => setSpreadMode(spreadMode === 'single' ? 'double' : 'single')}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-black/10 transition-colors"
              title="Toggle Single / Two-Page Book Spread"
            >
              {spreadMode === 'single' ? (
                <>
                  <Columns2 className="h-4 w-4" /> 2-Page
                </>
              ) : (
                <>
                  <Square className="h-4 w-4" /> 1-Page
                </>
              )}
            </button>

            <button
              onClick={handleToggleBookmark}
              className={`rounded-full p-2 transition-colors ${
                isCurrentBookmarked ? 'text-terracotta-500 bg-terracotta-100/80' : 'hover:bg-black/10'
              }`}
              title={isCurrentBookmarked ? 'Remove bookmark on this page' : 'Bookmark this page'}
            >
              <Bookmark className={`h-4 w-4 ${isCurrentBookmarked ? 'fill-current' : ''}`} />
            </button>

            <button
              onClick={() => setActiveDrawer(activeDrawer === 'notes' ? null : 'notes')}
              className={`rounded-full p-2 transition-colors ${
                activeDrawer === 'notes' ? 'bg-terracotta-500 text-white' : 'hover:bg-black/10'
              }`}
              title="Margin Notes & Highlights"
            >
              <MessageSquarePlus className="h-4 w-4" />
            </button>

            <button
              onClick={handleToggleFavorite}
              className={`rounded-full p-2 transition-colors ${
                isFavorite ? 'text-terracotta-500' : 'hover:bg-black/10'
              }`}
              title={isFavorite ? 'Saved on Shelf' : 'Save to Shelf'}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Thin reading progress bar */}
        <div className="h-[3px] w-full bg-black/10">
          <div
            className="h-full bg-terracotta-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Reading Stage + Optional Side Drawer */}
      <div className="relative flex-1 flex">
        <main className="flex-1 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col justify-center">
          {(targetLang !== 'en' || translateError) && (
            <div className="mb-4 mx-auto w-full max-w-3xl flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-terracotta-500/30 bg-terracotta-500/10 px-4 py-2 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                {translating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-terracotta-500" />
                    <span>
                      Translating page into{' '}
                      {INDIAN_LANGUAGES.find((l) => l.code === targetLang)?.label}...
                    </span>
                  </>
                ) : translateError ? (
                  <span className="text-red-600">{translateError}</span>
                ) : (
                  <>
                    <Languages className="h-3.5 w-3.5 text-terracotta-500" />
                    <span>
                      Reading in{' '}
                      {INDIAN_LANGUAGES.find((l) => l.code === targetLang)?.label}
                    </span>
                  </>
                )}
              </div>
              {targetLang !== 'en' && (
                <button
                  type="button"
                  onClick={() => setTargetLang('en')}
                  className="rounded-full bg-white/80 px-3 py-0.5 text-[11px] font-bold text-ink-900 hover:bg-white transition-colors"
                >
                  Original English
                </button>
              )}
            </div>
          )}

          {(voiceState !== 'idle' || voiceError) && (
            <div className="mb-4 mx-auto w-full max-w-3xl flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sage-600/30 bg-sage-600/10 px-4 py-2 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                {voiceState === 'loading' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-sage-600" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-sage-600" />
                )}
                {voiceError ? (
                  <span className="text-red-600">{voiceError}</span>
                ) : (
                  <span>
                    {voiceState === 'paused'
                      ? 'Voice Reader paused'
                      : voiceState === 'loading'
                      ? 'Preparing voice audio...'
                      : `Reading aloud in ${
                          INDIAN_LANGUAGES.find((l) => l.code === targetLang)?.label
                        }`}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={voiceRate}
                  onChange={(e) => handleVoiceRateChange(Number(e.target.value))}
                  aria-label="Voice speed"
                  className="rounded-full border border-current/20 bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-ink-900 focus:outline-none"
                >
                  <option value={0.85}>0.85x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                </select>
                {voiceState !== 'idle' && (
                  <>
                    <button
                      type="button"
                      onClick={handleToggleVoice}
                      className="rounded-full bg-sage-600 px-3 py-0.5 text-[11px] font-bold text-white hover:bg-sage-700"
                    >
                      {voiceState === 'playing' ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      onClick={handleStopVoice}
                      className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-ink-900 hover:bg-white"
                    >
                      <VolumeX className="h-3 w-3" /> Stop
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Pages Canvas */}
          <div
            className={`grid gap-6 ${
              spreadMode === 'double' && rightPage ? 'lg:grid-cols-2' : 'max-w-3xl mx-auto w-full'
            }`}
          >
            {renderPageSheet(leftPage, spreadMode === 'double' && rightPage ? 'Left' : '')}
            {rightPage && renderPageSheet(rightPage, 'Right')}
          </div>

          {/* Page Navigation & Scrubber Footer */}
          <div className="mt-8 mx-auto w-full max-w-3xl space-y-4">
            <div className="flex items-center justify-between gap-4">
              <button
                onClick={() => goToPage(currentPage - stepAmount)}
                disabled={currentPage <= 1}
                className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-4 py-2 text-xs font-semibold hover:bg-black/5 disabled:opacity-35 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" /> Previous Page
              </button>

              <div className="text-center">
                <span className="text-xs font-bold">
                  Page {currentPage} of {totalPages}
                </span>
                <span className={`block text-[11px] ${theme.muted}`}>
                  {progressPercent}% complete • Use ← → keys
                </span>
              </div>

              <button
                onClick={() => goToPage(currentPage + stepAmount)}
                disabled={currentPage >= totalPages}
                className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-500 px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-600 disabled:opacity-35 transition-colors"
              >
                Next Page <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Direct 10+ Page Selector Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {book.pages.map((p) => {
                const isActive =
                  p.pageNumber === currentPage ||
                  (spreadMode === 'double' && rightPage && p.pageNumber === rightPage.pageNumber);
                const hasBookmark = bookmarks.includes(p.pageNumber);
                return (
                  <button
                    key={p.pageNumber}
                    onClick={() => goToPage(p.pageNumber)}
                    className={`relative h-8 min-w-[2rem] px-2 rounded-lg text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-terracotta-500 text-white shadow-sm scale-105'
                        : p.locked
                        ? 'border border-amber-500/30 opacity-70 hover:opacity-100'
                        : 'border border-current/15 hover:bg-black/10'
                    }`}
                  >
                    {p.locked ? `🔒${p.pageNumber}` : p.pageNumber}
                    {hasBookmark && (
                      <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-gold-500 ring-1 ring-white" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </main>

        {/* Contextual Side Drawer */}
        {activeDrawer && (
          <aside className={`w-80 sm:w-96 border-l p-5 overflow-y-auto shadow-2xl ${theme.toolbar}`}>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-current/15">
              <h3 className="font-display text-lg font-bold capitalize">
                {activeDrawer === 'toc' && 'Table of Contents'}
                {activeDrawer === 'search' && 'Search Inside Book'}
                {activeDrawer === 'appearance' && 'Reading Display'}
                {activeDrawer === 'notes' && 'Margin Notes & Journal'}
              </h3>
              <button
                onClick={() => setActiveDrawer(null)}
                className="rounded-full p-1.5 hover:bg-black/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Table of Contents */}
            {activeDrawer === 'toc' && (
              <div className="space-y-2">
                {book.pages.map((p) => (
                  <button
                    key={p.pageNumber}
                    onClick={() => {
                      goToPage(p.pageNumber);
                      setActiveDrawer(null);
                    }}
                    className={`w-full text-left rounded-xl p-3 border transition-colors ${
                      p.pageNumber === currentPage
                        ? 'border-terracotta-500 bg-terracotta-500/10'
                        : 'border-current/10 hover:bg-black/5'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-terracotta-500">
                      <span>Page {p.pageNumber}</span>
                      {bookmarks.includes(p.pageNumber) && (
                        <Bookmark className="h-3 w-3 fill-current" />
                      )}
                    </div>
                    <p className="text-sm font-semibold mt-0.5">{p.chapterTitle}</p>
                    <p className={`text-xs mt-0.5 line-clamp-1 ${theme.muted}`}>{p.heading}</p>
                  </button>
                ))}
              </div>
            )}

            {/* In-Book Search */}
            {activeDrawer === 'search' && (
              <div className="space-y-4">
                <input
                  type="text"
                  value={inBookQuery}
                  onChange={(e) => setInBookQuery(e.target.value)}
                  placeholder="Search words across all pages..."
                  className="w-full rounded-xl border border-current/20 bg-transparent px-3.5 py-2 text-sm focus:border-terracotta-500 focus:outline-none"
                  autoFocus
                />
                {inBookQuery.trim() ? (
                  searchMatches.length === 0 ? (
                    <p className={`text-xs ${theme.muted}`}>No passages matched "{inBookQuery}".</p>
                  ) : (
                    <div className="space-y-2.5">
                      <p className={`text-xs font-semibold ${theme.muted}`}>
                        Found on {searchMatches.length} page(s):
                      </p>
                      {searchMatches.map((m) => (
                        <button
                          key={m.pageNumber}
                          onClick={() => {
                            goToPage(m.pageNumber);
                            setActiveDrawer(null);
                          }}
                          className="w-full text-left rounded-xl border border-current/10 p-3 hover:border-terracotta-500 transition-colors"
                        >
                          <span className="text-xs font-bold text-terracotta-500">
                            Page {m.pageNumber} • {m.chapterTitle}
                          </span>
                          <p className="mt-1 text-xs line-clamp-3 opacity-85">{m.snippet}</p>
                        </button>
                      ))}
                    </div>
                  )
                ) : (
                  <p className={`text-xs ${theme.muted}`}>
                    Type any keyword to search all {totalPages} pages of this edition.
                  </p>
                )}
              </div>
            )}

            {/* Display & Typography Settings */}
            {activeDrawer === 'appearance' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-2">
                    Paper Theme
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {Object.entries(READER_THEMES).map(([key, t]) => (
                      <button
                        key={key}
                        onClick={() => setThemeKey(key)}
                        className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                          themeKey === key
                            ? 'border-terracotta-500 ring-2 ring-terracotta-500/30'
                            : 'border-current/15'
                        }`}
                      >
                        <span
                          className="h-5 w-5 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span className="truncate">{t.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-2">
                    Font Size ({fontSize}px)
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setFontSize((s) => Math.max(15, s - 1))}
                      className="flex-1 rounded-xl border border-current/20 py-2 text-sm font-bold hover:bg-black/5"
                    >
                      A-
                    </button>
                    <button
                      onClick={() => setFontSize((s) => Math.min(23, s + 1))}
                      className="flex-1 rounded-xl border border-current/20 py-2 text-base font-bold hover:bg-black/5"
                    >
                      A+
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-2">
                    Typeface
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setFontFamily('serif')}
                      className={`rounded-xl border py-2 text-xs font-serif font-semibold ${
                        fontFamily === 'serif' ? 'border-terracotta-500 bg-terracotta-500/10' : 'border-current/15'
                      }`}
                    >
                      Editorial Serif
                    </button>
                    <button
                      onClick={() => setFontFamily('sans')}
                      className={`rounded-xl border py-2 text-xs font-sans font-semibold ${
                        fontFamily === 'sans' ? 'border-terracotta-500 bg-terracotta-500/10' : 'border-current/15'
                      }`}
                    >
                      Clean Sans
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Margin Notes & Highlights */}
            {activeDrawer === 'notes' && (
              <div className="space-y-5">
                {!isAuthenticated ? (
                  <div className="rounded-2xl border border-current/15 p-4 text-center space-y-3">
                    <p className="text-xs leading-relaxed">
                      Sign in to save page bookmarks and personal margin notes to your MongoDB shelf.
                    </p>
                    <Link
                      to="/login"
                      className="inline-block rounded-full bg-terracotta-500 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Sign In Now
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleAddNote} className="space-y-2.5">
                    <label className="block text-xs font-semibold">
                      Add note for Page {currentPage}
                    </label>
                    <textarea
                      rows={3}
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Write a reflection or takeaway from this page..."
                      className="w-full rounded-xl border border-current/20 bg-transparent p-3 text-xs focus:border-terracotta-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-terracotta-500 py-2 text-xs font-semibold text-white hover:bg-terracotta-600"
                    >
                      {noteSavedToast ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Saved to Journal!
                        </>
                      ) : (
                        'Save Margin Note'
                      )}
                    </button>
                  </form>
                )}

                <div className="space-y-2.5 pt-2 border-t border-current/15">
                  <p className="text-xs font-bold uppercase tracking-wider">
                    Saved Notes ({highlights.length})
                  </p>
                  {highlights.length === 0 ? (
                    <p className={`text-xs ${theme.muted}`}>No margin notes yet for this volume.</p>
                  ) : (
                    highlights.map((h, i) => (
                      <div key={i} className="rounded-xl border border-current/10 p-3 text-xs space-y-1">
                        <button
                          onClick={() => goToPage(h.page)}
                          className="font-bold text-terracotta-500 hover:underline"
                        >
                          Page {h.page}
                        </button>
                        <p className="leading-relaxed">{h.note}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      <BookRequestPayModal
        book={{ ...book, pageCount: totalPages }}
        isOpen={payModalOpen}
        initialStep={payModalStep}
        hidePreviewButton
        onClose={() => setPayModalOpen(false)}
        onPurchased={() => {
          fetchBook();
        }}
      />
    </div>
  );
};

export default ReaderPage;
