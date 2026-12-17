const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Order = require('../models/Order');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/users — List all users with purchase count, total spent, and books read summary
router.get('/users', protect, requireAdmin, async (req, res) => {
  try {
    const [users, paidOrders] = await Promise.all([
      User.find()
        .select('name email role bio avatarColor purchasedBooks purchasedBookDetails readingHistory favoriteBooks lastLoginAt loginCount createdAt')
        .sort({ role: 1, lastLoginAt: -1, createdAt: -1 })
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

      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role || 'reader',
        bio: u.bio,
        avatarColor: u.avatarColor,
        lastLoginAt: u.lastLoginAt,
        loginCount: u.loginCount || 1,
        createdAt: u.createdAt,
        purchasedCount,
        totalSpent,
        booksReadCount: (u.readingHistory || []).length,
        favoritesCount: (u.favoriteBooks || []).length,
      };
    });

    const readerUsers = formattedUsers.filter((u) => u.role !== 'admin');
    const summary = {
      totalUsers: readerUsers.length,
      totalPurchases: readerUsers.reduce((sum, u) => sum + u.purchasedCount, 0),
      totalRevenue: readerUsers.reduce((sum, u) => sum + u.totalSpent, 0),
      totalBooksRead: readerUsers.reduce((sum, u) => sum + u.booksReadCount, 0),
    };

    res.json({ users: formattedUsers, summary });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load users list.' });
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
      .filter((entry) => entry.book)
      .sort((a, b) => new Date(b.lastReadAt) - new Date(a.lastReadAt))
      .map((entry) => {
        const totalPages = entry.book.pages ? entry.book.pages.length : 10;
        const progressPercent = Math.min(100, Math.round(((entry.currentPage || 1) / totalPages) * 100));
        return {
          book: {
            _id: entry.book._id,
            title: entry.book.title,
            author: entry.book.author,
            category: entry.book.category,
            coverTheme: entry.book.coverTheme,
            isPaid: Boolean(entry.book.isPaid),
            price: entry.book.price || 0,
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
        loginCount: user.loginCount || 1,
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
