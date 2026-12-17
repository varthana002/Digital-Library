const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Book = require('../models/Book');
const Order = require('../models/Order');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/library/shelf — User's favorites, purchased books, reading history, bookmarks, and notes
router.get('/shelf', protect, async (req, res) => {
  try {
    const [user, paidOrders] = await Promise.all([
      User.findById(req.user._id)
        .populate({
          path: 'favoriteBooks',
          select: 'title subtitle author category coverTheme viewCount rating pages publishedYear isPaid price currency',
        })
        .populate({
          path: 'purchasedBooks',
          select: 'title subtitle author category coverTheme viewCount rating pages publishedYear isPaid price currency',
        })
        .populate({
          path: 'readingHistory.book',
          select: 'title subtitle author category coverTheme viewCount rating pages publishedYear isPaid price currency',
        })
        .lean(),
      Order.find({ user: req.user._id, status: 'paid' })
        .populate({ path: 'book', select: 'title author category' })
        .sort({ paidAt: -1 })
        .lean(),
    ]);

    const favorites = (user.favoriteBooks || []).map((book) => ({
      ...book,
      pageCount: book.pages ? book.pages.length : 10,
      pages: undefined,
    }));

    const purchasedBooks = (user.purchasedBooks || []).map((book) => ({
      ...book,
      pageCount: book.pages ? book.pages.length : 10,
      pages: undefined,
    }));

    const readingHistory = (user.readingHistory || [])
      .filter((item) => item.book)
      .sort((a, b) => new Date(b.lastReadAt) - new Date(a.lastReadAt))
      .map((item) => {
        const totalPages = item.book.pages ? item.book.pages.length : 10;
        const progressPercent = Math.min(100, Math.round((item.currentPage / totalPages) * 100));
        return {
          book: {
            ...item.book,
            pageCount: totalPages,
            pages: undefined,
          },
          currentPage: item.currentPage,
          totalPagesRead: item.totalPagesRead,
          progressPercent,
          bookmarks: item.bookmarks || [],
          highlights: item.highlights || [],
          lastReadAt: item.lastReadAt,
        };
      });

    res.json({
      reader: {
        name: user.name,
        email: user.email,
        lastLoginAt: user.lastLoginAt,
        loginCount: user.loginCount || 1,
      },
      favorites,
      purchasedBooks,
      purchasedBookDetails: user.purchasedBookDetails || [],
      orders: paidOrders,
      readingHistory,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load your personal shelf.' });
  }
});

// POST /api/library/favorite/:bookId — Toggle favorite book on user's shelf
router.post('/favorite/:bookId', protect, async (req, res) => {
  try {
    const { bookId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(400).json({ message: 'Invalid book ID.' });
    }

    const exists = await Book.exists({ _id: bookId });
    if (!exists) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    const user = await User.findById(req.user._id);
    const index = user.favoriteBooks.findIndex((id) => id.toString() === bookId);

    let isFavorite;
    if (index >= 0) {
      user.favoriteBooks.splice(index, 1);
      isFavorite = false;
    } else {
      user.favoriteBooks.push(bookId);
      isFavorite = true;
    }

    await user.save();
    res.json({
      isFavorite,
      favoriteBooks: user.favoriteBooks,
      message: isFavorite ? 'Saved to your personal shelf.' : 'Removed from your personal shelf.',
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update shelf favorite.' });
  }
});

// PUT /api/library/progress/:bookId — Save current page & optional bookmark toggle
router.put('/progress/:bookId', protect, async (req, res) => {
  try {
    const { bookId } = req.params;
    const { currentPage, toggleBookmarkPage } = req.body;

    if (!mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(400).json({ message: 'Invalid book ID.' });
    }

    const book = await Book.findById(bookId).select('title author category pages');
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    const maxPages = book.pages.length;
    const user = await User.findById(req.user._id);
    let entry = user.readingHistory.find((item) => item.book.toString() === bookId);

    if (!entry) {
      user.readingHistory.push({
        book: bookId,
        bookTitle: book.title,
        bookAuthor: book.author,
        bookCategory: book.category,
        currentPage: 1,
        totalPagesRead: 1,
        bookmarks: [],
        highlights: [],
        lastReadAt: new Date(),
      });
      entry = user.readingHistory[user.readingHistory.length - 1];
    } else {
      entry.bookTitle = entry.bookTitle || book.title;
      entry.bookAuthor = entry.bookAuthor || book.author;
      entry.bookCategory = entry.bookCategory || book.category;
    }

    if (typeof currentPage === 'number' && currentPage >= 1 && currentPage <= maxPages) {
      entry.currentPage = currentPage;
      entry.totalPagesRead = Math.max(entry.totalPagesRead || 1, currentPage);
    }

    if (typeof toggleBookmarkPage === 'number' && toggleBookmarkPage >= 1 && toggleBookmarkPage <= maxPages) {
      const bmIdx = entry.bookmarks.indexOf(toggleBookmarkPage);
      if (bmIdx >= 0) {
        entry.bookmarks.splice(bmIdx, 1);
      } else {
        entry.bookmarks.push(toggleBookmarkPage);
        entry.bookmarks.sort((a, b) => a - b);
      }
    }

    entry.lastReadAt = new Date();
    await user.save();

    res.json({
      currentPage: entry.currentPage,
      bookmarks: entry.bookmarks,
      highlights: entry.highlights,
    });
  } catch (error) {
    res.status(500).json({ message: 'Could not save reading progress.' });
  }
});

// POST /api/library/highlight/:bookId — Add margin note / highlight on a page
router.post('/highlight/:bookId', protect, async (req, res) => {
  try {
    const { bookId } = req.params;
    const { page, quote, note } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({ message: 'Please write a margin note before saving.' });
    }

    const user = await User.findById(req.user._id);
    let entry = user.readingHistory.find((item) => item.book.toString() === bookId);

    if (!entry) {
      user.readingHistory.push({
        book: bookId,
        currentPage: page || 1,
        totalPagesRead: page || 1,
        bookmarks: [],
        highlights: [],
        lastReadAt: new Date(),
      });
      entry = user.readingHistory[user.readingHistory.length - 1];
    }

    entry.highlights.unshift({
      page: Number(page) || 1,
      quote: quote?.trim() || '',
      note: note.trim(),
    });
    entry.lastReadAt = new Date();

    await user.save();
    res.status(201).json({
      message: 'Margin note saved to your reading journal.',
      highlights: entry.highlights,
    });
  } catch (error) {
    res.status(500).json({ message: 'Could not save margin note.' });
  }
});

module.exports = router;
