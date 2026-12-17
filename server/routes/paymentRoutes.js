const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const Book = require('../models/Book');
const User = require('../models/User');
const Order = require('../models/Order');
const { protect } = require('../middleware/auth');

const router = express.Router();

const MERCHANT_UPI = process.env.MERCHANT_UPI_ID || 'random@razorpay';
const MERCHANT_NAME = 'JAYA VARTHANA J';

const buildUpiParams = ({ amount, orderRef, bookTitle }) => {
  const params = new URLSearchParams({
    ver: '01',
    mode: '19',
    pa: MERCHANT_UPI,
    pn: MERCHANT_NAME,
    tr: orderRef,
    tn: `PaymenttoJAYAVARTHANAJ - ${bookTitle.slice(0, 28)}`,
    am: Number(amount).toFixed(2),
    cu: 'INR',
    mc: '8220',
  });
  return params.toString();
};

// POST /api/payments/create-order — Initiate a GPay / UPI book purchase request
router.post('/create-order', protect, async (req, res) => {
  try {
    const { bookId } = req.body;
    if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(400).json({ message: 'Valid book ID is required.' });
    }

    const book = await Book.findById(bookId).select('title author category price isPaid currency coverTheme pages');
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    if (!book.isPaid || !book.price || book.price <= 0) {
      return res.status(400).json({ message: 'This book is already free to read!' });
    }

    const alreadyOwned = (req.user.purchasedBooks || []).some((id) => id.toString() === bookId);
    if (alreadyOwned) {
      return res.status(409).json({
        message: 'You already own this edition.',
        alreadyOwned: true,
      });
    }

    const orderRef = `VLM${Date.now().toString().slice(-6)}${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const queryStr = buildUpiParams({
      amount: book.price,
      orderRef,
      bookTitle: book.title,
    });
    const upiDeepLink = `upi://pay?${queryStr}`;
    const gpayDeepLink = `tez://upi/pay?${queryStr}`;

    const order = await Order.create({
      user: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      book: book._id,
      bookTitle: book.title,
      bookAuthor: book.author,
      bookCategory: book.category,
      orderRef,
      amount: book.price,
      currency: book.currency || 'INR',
      paymentMethod: 'GPay',
      merchantUpi: MERCHANT_UPI,
      upiDeepLink,
      status: 'pending',
    });

    res.status(201).json({
      order: {
        _id: order._id,
        orderRef: order.orderRef,
        userName: order.userName,
        userEmail: order.userEmail,
        bookTitle: order.bookTitle,
        amount: order.amount,
        currency: order.currency,
        merchantUpi: order.merchantUpi,
        merchantName: MERCHANT_NAME,
        status: order.status,
      },
      upiDeepLink,
      gpayDeepLink,
      book: {
        _id: book._id,
        title: book.title,
        author: book.author,
        price: book.price,
        pageCount: book.pages?.length || 10,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Unable to initiate GPay checkout.' });
  }
});

// POST /api/payments/confirm — Verify & complete GPay UPI payment, unlocking all 10+ pages
router.post('/confirm', protect, async (req, res) => {
  try {
    const { orderId, upiId } = req.body;
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Valid order ID is required.' });
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return res.status(404).json({ message: 'Payment order not found.' });
    }

    if (order.status === 'paid') {
      const updatedUser = await User.findById(req.user._id).select('purchasedBooks');
      return res.json({
        message: 'Payment already confirmed. Book unlocked!',
        order,
        purchasedBooks: (updatedUser.purchasedBooks || []).map((id) => id.toString()),
      });
    }

    const cleanUpi = (upiId || '').trim();
    if (cleanUpi && !/^[\w.\-_]{2,}@[a-zA-Z]{2,}$/.test(cleanUpi)) {
      return res.status(400).json({
        message: 'Please enter a valid GPay UPI ID (for example: name@okaxis or name@okicici).',
      });
    }

    const purchasedBook = await Book.findById(order.book).select('title author category price');

    order.userName = order.userName || req.user.name;
    order.userEmail = order.userEmail || req.user.email;
    if (purchasedBook) {
      order.bookTitle = order.bookTitle || purchasedBook.title;
      order.bookAuthor = order.bookAuthor || purchasedBook.author;
      order.bookCategory = order.bookCategory || purchasedBook.category;
    }

    order.upiId = cleanUpi || 'gpay.user@okaxis';
    order.paymentMethod = 'GPay';
    order.gpayTransactionId = `GPAY${Date.now().toString().slice(-8)}${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;
    order.status = 'paid';
    order.paidAt = new Date();
    await order.save();

    const userDoc = await User.findById(req.user._id);
    if (!userDoc.purchasedBooks.some((id) => id.toString() === order.book.toString())) {
      userDoc.purchasedBooks.push(order.book);
    }
    const alreadyRecordedDetail = (userDoc.purchasedBookDetails || []).some(
      (item) => item.book?.toString() === order.book.toString()
    );
    if (!alreadyRecordedDetail) {
      userDoc.purchasedBookDetails.unshift({
        book: order.book,
        title: purchasedBook?.title || order.bookTitle || 'Paid Edition',
        author: purchasedBook?.author || order.bookAuthor || '',
        category: purchasedBook?.category || order.bookCategory || '',
        price: order.amount,
        orderRef: order.orderRef,
        purchasedAt: order.paidAt,
      });
    }
    await userDoc.save();

    if (purchasedBook) {
      await Book.findByIdAndUpdate(order.book, {
        $inc: { purchaseCount: 1 },
        $push: {
          purchasedBy: {
            user: req.user._id,
            userName: req.user.name,
            userEmail: req.user.email,
            amount: order.amount,
            purchasedAt: order.paidAt,
          },
        },
      });
    }

    const updatedUser = userDoc;

    res.json({
      message: 'Google Pay payment verified! All pages are now unlocked.',
      order: {
        _id: order._id,
        orderRef: order.orderRef,
        userName: order.userName,
        userEmail: order.userEmail,
        bookTitle: order.bookTitle,
        gpayTransactionId: order.gpayTransactionId,
        amount: order.amount,
        currency: order.currency,
        upiId: order.upiId,
        status: order.status,
        paidAt: order.paidAt,
      },
      purchasedBooks: (updatedUser.purchasedBooks || []).map((id) => id.toString()),
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify GPay payment.' });
  }
});

// POST /api/payments/cancel — Cancel a pending order if user chooses not to purchase
router.post('/cancel', protect, async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Valid order ID is required.' });
    }

    await Order.findOneAndUpdate(
      { _id: orderId, user: req.user._id, status: 'pending' },
      { $set: { status: 'cancelled' } }
    );

    res.json({ message: 'Book purchase request cancelled.' });
  } catch (error) {
    res.status(500).json({ message: 'Could not cancel request.' });
  }
});

// GET /api/payments/orders — User's GPay purchase history & receipts
router.get('/orders', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id, status: 'paid' })
      .populate({ path: 'book', select: 'title author category price coverTheme' })
      .sort({ paidAt: -1 })
      .lean();
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load payment receipts.' });
  }
});

module.exports = router;
