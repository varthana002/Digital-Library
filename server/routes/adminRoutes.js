const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Order = require('../models/Order');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const AVATAR_PALETTE = ['#C85A32', '#2D5A4C', '#1D4ED8', '#7C3AED', '#B45309', '#0F766E'];

// GET /api/admin/users — List all non-admin users with login status, books read, and books purchased
router.get('/users', protect, requireAdmin, async (req, res) => {
  try {
    const [users, paidOrders] = await Promise.all([
      User.find({ role: { $ne: 'admin' } })
        .select(
          'name email role bio avatarColor purchasedBooks purchasedBookDetails readingHistory favoriteBooks lastLoginAt loginCount createdAt'
        )
        .populate({
          path: 'readingHistory.book',
          select: 'title author category pages',
        })
        .populate({
          path: 'purchasedBooks',
          select: 'title price',
        })
        .sort({ lastLoginAt: -1, createdAt: -1 })
        .lean(),
      Order.find({ status: 'paid' })
        .select('user book bookTitle amount paidAt')
        .lean(),
    ]);

    const ordersByUser = new Map();
    paidOrders.forEach((ord) => {
      const uid = ord.user?.toString();
      if (!uid) return;
      if (!ordersByUser.has(uid)) ordersByUser.set(uid, []);
      ordersByUser.get(uid).push(ord);
    });

    const formattedUsers = users.map((u) => {
      const uid = u._id.toString();
      const userOrders = ordersByUser.get(uid) || [];
      const orderSpent = userOrders.reduce((sum, o) => sum + (o.amount || 0), 0);
      const detailSpent = (u.purchasedBookDetails || []).reduce((sum, d) => sum + (d.price || 0), 0);
      const purchasedCount = Math.max(
        (u.purchasedBooks || []).length,
        (u.purchasedBookDetails || []).length,
        userOrders.length
      );
      const totalSpent = orderSpent || detailSpent;

      const booksRead = (u.readingHistory || [])
        .map((entry) => {
          const title = entry.bookTitle || entry.book?.title;
          if (!title) return null;
          const totalPages = entry.book?.pages?.length || 10;
          return {
            bookId: entry.book?._id || entry.book,
            title,
            currentPage: entry.currentPage || 1,
            totalPages,
            lastReadAt: entry.lastReadAt,
          };
        })
        .filter(Boolean);

      const booksPurchased =
        (u.purchasedBookDetails || []).length > 0
          ? u.purchasedBookDetails.map((d) => ({
              bookId: d.book,
              title: d.title,
              price: d.price || 0,
            }))
          : (u.purchasedBooks || []).filter(Boolean).map((b) => ({
              bookId: b._id,
              title: b.title,
              price: b.price || 0,
            }));

      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role || 'reader',
        bio: u.bio,
        avatarColor: u.avatarColor,
        lastLoginAt: u.lastLoginAt,
        loginCount: u.loginCount ?? 1,
        hasLoggedIn: (u.loginCount ?? 1) > 0 && Boolean(u.lastLoginAt),
        createdAt: u.createdAt,
        purchasedCount,
        totalSpent,
        booksReadCount: booksRead.length,
        favoritesCount: (u.favoriteBooks || []).length,
        booksRead,
        booksPurchased,
      };
    });

    const summary = {
      totalUsers: formattedUsers.length,
      totalPurchases: formattedUsers.reduce((sum, u) => sum + u.purchasedCount, 0),
      totalRevenue: formattedUsers.reduce((sum, u) => sum + u.totalSpent, 0),
      totalBooksRead: formattedUsers.reduce((sum, u) => sum + u.booksReadCount, 0),
    };

    res.json({ users: formattedUsers, summary });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load users list.' });
  }
});

// POST /api/admin/users — Create a new reader account from Admin Dashboard
router.post('/users', protect, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, bio } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'A user with this email already exists.' });
    }

    const avatarColor = AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];
    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'reader',
      bio: bio?.trim() || undefined,
      avatarColor,
      loginCount: 0,
      lastLoginAt: null,
    });

    res.status(201).json({
      message: `Created reader account for ${created.name}.`,
      user: {
        _id: created._id,
        name: created.name,
        email: created.email,
        role: created.role,
        bio: created.bio,
        avatarColor: created.avatarColor,
        lastLoginAt: created.lastLoginAt,
        loginCount: created.loginCount,
        hasLoggedIn: false,
        createdAt: created.createdAt,
        purchasedCount: 0,
        totalSpent: 0,
        booksReadCount: 0,
        favoritesCount: 0,
        booksRead: [],
        booksPurchased: [],
      },
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstErr = Object.values(error.errors)[0]?.message || 'Validation failed';
      return res.status(400).json({ message: firstErr });
    }
    res.status(500).json({ message: 'Failed to create user.' });
  }
});

// GET /api/admin/users/:id — Detailed view for one user (books purchased, orders, books read, favorites)
router.get('/users/:id', protect, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    const [user, paidOrders] = await Promise.all([
      User.findById(id)
        .select('-password')
        .populate({
          path: 'purchasedBooks',
          select: 'title subtitle author category coverTheme price currency viewCount pages',
        })
        .populate({
          path: 'favoriteBooks',
          select: 'title subtitle author category coverTheme price isPaid viewCount pages',
        })
        .populate({
          path: 'readingHistory.book',
          select: 'title subtitle author category coverTheme price isPaid viewCount pages',
        })
        .lean(),
      Order.find({ user: id, status: 'paid' })
        .populate({ path: 'book', select: 'title author category price coverTheme' })
        .sort({ paidAt: -1 })
        .lean(),
    ]);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const orderByBookId = new Map();
    paidOrders.forEach((ord) => {
      const bid = ord.book?._id?.toString() || ord.book?.toString();
      if (bid && !orderByBookId.has(bid)) {
        orderByBookId.set(bid, ord);
      }
    });

    const purchasedMap = new Map();
    (user.purchasedBooks || []).filter(Boolean).forEach((b) => {
      const bid = b._id.toString();
      const ord = orderByBookId.get(bid);
      purchasedMap.set(bid, {
        _id: bid,
        title: b.title,
        subtitle: b.subtitle,
        author: b.author,
        category: b.category,
        coverTheme: b.coverTheme,
        price: ord?.amount || b.price || 0,
        currency: ord?.currency || b.currency || 'INR',
        pageCount: b.pages ? b.pages.length : 10,
        orderRef: ord?.orderRef || '',
        gpayTransactionId: ord?.gpayTransactionId || '',
        upiId: ord?.upiId || '',
        purchasedAt: ord?.paidAt || null,
      });
    });

    (user.purchasedBookDetails || []).forEach((d) => {
      const bid = d.book?.toString();
      if (bid && !purchasedMap.has(bid)) {
        const ord = orderByBookId.get(bid);
        purchasedMap.set(bid, {
          _id: bid,
          title: d.title || ord?.bookTitle || 'Paid Edition',
          author: d.author || ord?.bookAuthor || '',
          category: d.category || ord?.bookCategory || '',
          price: d.price || ord?.amount || 0,
          currency: 'INR',
          pageCount: 10,
          orderRef: d.orderRef || ord?.orderRef || '',
          gpayTransactionId: ord?.gpayTransactionId || '',
          upiId: ord?.upiId || '',
          purchasedAt: d.purchasedAt || ord?.paidAt || null,
        });
      }
    });

    const purchasedBooks = Array.from(purchasedMap.values());
    const totalSpent =
      paidOrders.reduce((sum, o) => sum + (o.amount || 0), 0) ||
      purchasedBooks.reduce((sum, b) => sum + (b.price || 0), 0);

    const readingHistory = (user.readingHistory || [])
      .filter((entry) => entry.book || entry.bookTitle)
      .sort((a, b) => new Date(b.lastReadAt) - new Date(a.lastReadAt))
      .map((entry) => {
        const totalPages = entry.book?.pages ? entry.book.pages.length : 10;
        const progressPercent = Math.min(100, Math.round(((entry.currentPage || 1) / totalPages) * 100));
        return {
          book: {
            _id: entry.book?._id || entry.book,
            title: entry.book?.title || entry.bookTitle,
            author: entry.book?.author || entry.bookAuthor || '',
            category: entry.book?.category || entry.bookCategory || '',
            coverTheme: entry.book?.coverTheme,
            isPaid: Boolean(entry.book?.isPaid),
            price: entry.book?.price || 0,
            pageCount: totalPages,
          },
          currentPage: entry.currentPage || 1,
          totalPagesRead: entry.totalPagesRead || 1,
          progressPercent,
          bookmarks: entry.bookmarks || [],
          highlights: entry.highlights || [],
          lastReadAt: entry.lastReadAt,
        };
      });

    const favorites = (user.favoriteBooks || []).filter(Boolean).map((b) => ({
      _id: b._id,
      title: b.title,
      author: b.author,
      category: b.category,
      coverTheme: b.coverTheme,
      isPaid: Boolean(b.isPaid),
      price: b.price || 0,
      pageCount: b.pages ? b.pages.length : 10,
    }));

    res.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'reader',
        bio: user.bio,
        avatarColor: user.avatarColor,
        lastLoginAt: user.lastLoginAt,
        loginCount: user.loginCount ?? 1,
        createdAt: user.createdAt,
      },
      stats: {
        purchasedCount: purchasedBooks.length,
        totalSpent,
        booksReadCount: readingHistory.length,
        favoritesCount: favorites.length,
      },
      purchasedBooks,
      orders: paidOrders,
      readingHistory,
      favorites,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load user details.' });
  }
});

module.exports = router;
