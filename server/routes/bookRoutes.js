const express = require('express');
const mongoose = require('mongoose');
const Book = require('../models/Book');
const { protect, optionalProtect } = require('../middleware/auth');

const router = express.Router();

const formatBookSummary = (book) => ({
  _id: book._id,
  title: book.title,
  subtitle: book.subtitle,
  author: book.author,
  category: book.category,
  publishedYear: book.publishedYear,
  isbn: book.isbn,
  language: book.language,
  description: book.description,
  coverTheme: book.coverTheme,
  tags: book.tags,
  rating: book.rating ?? 4.7,
  ratingsCount: book.ratingsCount ?? 42,
  viewCount: book.viewCount || 0,
  isPaid: Boolean(book.isPaid),
  price: book.price || 0,
  currency: book.currency || 'INR',
  featured: book.featured,
  pageCount: book.pages ? book.pages.length : book.pageCount || 10,
  createdAt: book.createdAt,
});

// GET /api/books/top-10 — Top 10 Most Viewed Books Module
router.get('/top-10', async (req, res) => {
  try {
    const topBooks = await Book.find()
      .sort({ viewCount: -1, rating: -1 })
      .limit(10)
      .lean({ virtuals: true });

    const totalLibraryViewsResult = await Book.aggregate([
      { $group: { _id: null, totalViews: { $sum: '$viewCount' }, totalBooks: { $sum: 1 } } },
    ]);

    const totalViews = totalLibraryViewsResult[0]?.totalViews || 1;
    const totalBooks = totalLibraryViewsResult[0]?.totalBooks || topBooks.length;

    const ranked = topBooks.map((book, index) => ({
      ...formatBookSummary(book),
      rank: index + 1,
      viewSharePercent: Number((((book.viewCount || 0) / totalViews) * 100).toFixed(1)),
    }));

    res.json({
      topBooks: ranked,
      stats: {
        totalLibraryViews: totalViews,
        totalCatalogBooks: totalBooks,
        topLeaderViews: ranked[0]?.viewCount || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load Top 10 Most Viewed books.' });
  }
});

// GET /api/books — Books Catalog Module (search, category filter, free/paid access filter, sort, pagination)
router.get('/', async (req, res) => {
  try {
    const {
      search = '',
      category = 'All',
      access = 'all',
      sort = 'popular',
      page = 1,
      limit = 24,
    } = req.query;

    const query = {};
    if (category && category !== 'All') {
      query.category = category;
    }

    if (access === 'free') {
      query.isPaid = { $ne: true };
    } else if (access === 'paid') {
      query.isPaid = true;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: regex },
        { subtitle: regex },
        { author: regex },
        { description: regex },
        { tags: regex },
        { category: regex },
      ];
    }

    const sortMap = {
      popular: { viewCount: -1, rating: -1 },
      rating: { rating: -1, viewCount: -1 },
      newest: { publishedYear: -1, createdAt: -1 },
      title: { title: 1 },
    };
    const sortOrder = sortMap[sort] || sortMap.popular;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [books, totalFiltered, categoryStats, totalCatalog, paidCount] = await Promise.all([
      Book.find(query).sort(sortOrder).skip(skip).limit(limitNum).lean({ virtuals: true }),
      Book.countDocuments(query),
      Book.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 }, views: { $sum: '$viewCount' } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Book.countDocuments(),
      Book.countDocuments({ isPaid: true }),
    ]);

    res.json({
      books: books.map(formatBookSummary),
      pagination: {
        total: totalFiltered,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalFiltered / limitNum) || 1,
      },
      categories: categoryStats.map((c) => ({
        name: c._id,
        count: c.count,
        views: c.views,
      })),
      totalCatalog,
      accessCounts: {
        free: totalCatalog - paidCount,
        paid: paidCount,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load books catalog.' });
  }
});

const SUPPORTED_TRANSLATION_LANGS = new Set([
  'en',
  'ta',
  'hi',
  'te',
  'kn',
  'ml',
  'bn',
  'mr',
  'gu',
  'pa',
  'or',
  'ur',
  'as',
]);
const translationCache = new Map();

const translateSingleText = async (text, targetLang) => {
  const clean = String(text || '').trim();
  if (!clean || targetLang === 'en') return String(text || '');

  const cacheKey = `${targetLang}:${clean}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  let translated = null;

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
      targetLang
    )}&dt=t&q=${encodeURIComponent(clean)}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (resp.ok) {
      const data = await resp.json();
      if (Array.isArray(data?.[0])) {
        translated = data[0].map((seg) => seg?.[0] || '').join('').trim();
      }
    }
  } catch {
    // Fallback below
  }

  if (!translated && clean.length <= 450) {
    try {
      const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        clean
      )}&langpair=en|${encodeURIComponent(targetLang)}`;
      const resp = await fetch(mmUrl, { signal: AbortSignal.timeout(8000) });
      if (resp.ok) {
        const data = await resp.json();
        const candidate = data?.responseData?.translatedText;
        if (candidate && typeof candidate === 'string') {
          translated = candidate.trim();
        }
      }
    } catch {
      // Return original if both services fail
    }
  }

  const finalResult = translated || clean;
  if (translationCache.size > 2000) {
    const firstKey = translationCache.keys().next().value;
    translationCache.delete(firstKey);
  }
  translationCache.set(cacheKey, finalResult);
  return finalResult;
};

// POST /api/books/translate — Translate reader page text into Tamil, Hindi, or other Indian languages
router.post('/translate', async (req, res) => {
  try {
    const { targetLang = 'ta', texts = [] } = req.body || {};
    if (!SUPPORTED_TRANSLATION_LANGS.has(targetLang)) {
      return res.status(400).json({ message: 'Unsupported target language.' });
    }
    if (!Array.isArray(texts) || texts.length === 0 || texts.length > 25) {
      return res.status(400).json({ message: 'Provide between 1 and 25 text segments to translate.' });
    }

    if (targetLang === 'en') {
      return res.json({ targetLang, translations: texts.map((t) => String(t || '')) });
    }

    const translations = await Promise.all(
      texts.map((item) => translateSingleText(String(item || '').slice(0, 3000), targetLang))
    );

    res.json({ targetLang, translations });
  } catch (error) {
    res.status(500).json({ message: 'Translation failed. Please try again.' });
  }
});

const odiaToDevanagari = (input = '') =>
  String(input).replace(/[\u0B00-\u0B7F]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code === 0x0b5f) return '\u092F';
    if (code === 0x0b71) return '\u0935';
    if (code >= 0x0b01 && code <= 0x0b63) return String.fromCharCode(code - 0x0200);
    return ch;
  });

const resolveTtsPayload = (lang, rawText) => {
  const clean = String(rawText || '').trim().slice(0, 180);
  if (lang === 'as') {
    return { ttsLang: 'bn', ttsText: clean };
  }
  if (lang === 'or') {
    return { ttsLang: 'hi', ttsText: odiaToDevanagari(clean) };
  }
  return { ttsLang: lang, ttsText: clean };
};

// GET /api/books/tts — Stream speech audio (MP3) for all supported languages
router.get('/tts', async (req, res) => {
  try {
    const lang = String(req.query.lang || 'en').trim();
    const rawText = String(req.query.text || '').trim();

    if (!SUPPORTED_TRANSLATION_LANGS.has(lang)) {
      return res.status(400).json({ message: 'Unsupported voice language.' });
    }
    if (!rawText) {
      return res.status(400).json({ message: 'Text query is required.' });
    }

    const { ttsLang, ttsText } = resolveTtsPayload(lang, rawText);
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(
      ttsLang
    )}&client=tw-ob&q=${encodeURIComponent(ttsText)}`;
    const upstream = await fetch(ttsUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!upstream.ok) {
      return res.status(502).json({ message: 'Voice service unavailable right now.' });
    }

    const audioBuffer = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(audioBuffer);
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate voice audio.' });
  }
});

// GET /api/books/:id — Full Book Details + All 10+ Readable Pages
router.get('/:id', optionalProtect, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid book ID.' });
    }

    const book = await Book.findById(id).lean({ virtuals: true });
    if (!book) {
      return res.status(404).json({ message: 'Book not found in Vellum library.' });
    }

    let userProgress = null;
    let isFavorite = false;
    let isPurchased = false;
    if (req.user) {
      isFavorite = (req.user.favoriteBooks || []).some((favId) => favId.toString() === id);
      isPurchased = (req.user.purchasedBooks || []).some((pId) => pId.toString() === id);
      userProgress = (req.user.readingHistory || []).find((entry) => entry.book.toString() === id) || null;
    }

    const hasAccess = !book.isPaid || isPurchased;

    // For unpurchased paid books, unlock Page 1 as a free sample and gate pages 2..N
    const preparedBook = hasAccess
      ? book
      : {
          ...book,
          pages: (book.pages || []).map((p, idx) =>
            idx === 0
              ? { ...p, locked: false }
              : {
                  pageNumber: p.pageNumber,
                  chapterTitle: p.chapterTitle,
                  heading: p.heading,
                  content: [],
                  quote: '',
                  locked: true,
                }
          ),
        };

    res.json({
      book: preparedBook,
      readerState: {
        isFavorite,
        isPurchased,
        hasAccess,
        currentPage: userProgress?.currentPage || 1,
        bookmarks: userProgress?.bookmarks || [],
        highlights: userProgress?.highlights || [],
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to open book.' });
  }
});

// POST /api/books/:id/view — Atomically record a reader opening the book (updates Top 10!)
router.post('/:id/view', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid book ID.' });
    }

    const updated = await Book.findByIdAndUpdate(
      id,
      { $inc: { viewCount: 1 } },
      { new: true, select: 'viewCount title' }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    res.json({ bookId: updated._id, viewCount: updated.viewCount });
  } catch (error) {
    res.status(500).json({ message: 'Could not update view count.' });
  }
});

// POST /api/books — Publish a new book (auto-generates 10+ pages if user provides chapters or full text)
router.post('/', protect, async (req, res) => {
  try {
    const { title, subtitle, author, category, description, language, publishedYear, tags, pages, isPaid, price } = req.body;

    if (!title || !author || !category || !description) {
      return res.status(400).json({ message: 'Title, author, category, and description are required.' });
    }

    if (!Array.isArray(pages) || pages.length < 10) {
      return res.status(400).json({
        message: 'Every book in Vellum must have at least 10 readable pages.',
      });
    }

    const coverThemes = [
      { bgFrom: '#1E3A34', bgTo: '#0F1F1C', accent: '#E0B56B', pattern: 'arch' },
      { bgFrom: '#4A2C2A', bgTo: '#241211', accent: '#F4A261', pattern: 'botanical' },
      { bgFrom: '#1E293B', bgTo: '#0F172A', accent: '#38BDF8', pattern: 'grid' },
      { bgFrom: '#3B2F63', bgTo: '#1B1433', accent: '#F7C948', pattern: 'rings' },
    ];

    const normalizedPages = pages.map((p, idx) => ({
      pageNumber: idx + 1,
      chapterTitle: p.chapterTitle?.trim() || `Chapter ${idx + 1}`,
      heading: p.heading?.trim() || `Section ${idx + 1}`,
      content: Array.isArray(p.content)
        ? p.content.filter(Boolean)
        : String(p.content || '')
            .split(/\n+/)
            .map((s) => s.trim())
            .filter(Boolean),
      quote: p.quote?.trim() || '',
    }));

    const newBook = await Book.create({
      title: title.trim(),
      subtitle: subtitle?.trim() || '',
      author: author.trim(),
      category,
      description: description.trim(),
      language: language?.trim() || 'English',
      publishedYear: Number(publishedYear) || new Date().getFullYear(),
      tags: Array.isArray(tags)
        ? tags
        : String(tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
      coverTheme: coverThemes[Math.floor(Math.random() * coverThemes.length)],
      viewCount: 1,
      isPaid: Boolean(isPaid),
      price: isPaid ? Math.max(1, Math.round(Number(price) || 149)) : 0,
      currency: 'INR',
      rating: 4.8,
      ratingsCount: 1,
      addedBy: req.user._id,
      pages: normalizedPages,
    });

    res.status(201).json({
      message: `"${newBook.title}" published with ${newBook.pages.length} pages!`,
      book: formatBookSummary(newBook),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstErr = Object.values(error.errors)[0]?.message || 'Validation error';
      return res.status(400).json({ message: firstErr });
    }
    res.status(500).json({ message: 'Failed to publish book.' });
  }
});

module.exports = router;
