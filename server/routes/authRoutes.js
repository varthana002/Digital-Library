const express = require('express');
const User = require('../models/User');
const { generateToken, protect } = require('../middleware/auth');

const router = express.Router();

const AVATAR_PALETTE = ['#C85A32', '#2D5A4C', '#1D4ED8', '#7C3AED', '#B45309', '#0F766E'];

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  bio: user.bio,
  avatarColor: user.avatarColor,
  role: user.role || 'reader',
  favoriteBooks: (user.favoriteBooks || []).map((id) => id.toString()),
  purchasedBooks: (user.purchasedBooks || []).map((id) => id.toString()),
  purchasedBookDetails: user.purchasedBookDetails || [],
  lastLoginAt: user.lastLoginAt,
  loginCount: user.loginCount || 1,
  readingHistoryCount: user.readingHistory ? user.readingHistory.length : 0,
  createdAt: user.createdAt,
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, bio } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const avatarColor = AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      bio: bio?.trim() || undefined,
      avatarColor,
    });

    const token = generateToken(user._id);
    res.status(201).json({
      message: 'Welcome to Vellum Digital Library!',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstErr = Object.values(error.errors)[0]?.message || 'Validation failed';
      return res.status(400).json({ message: firstErr });
    }
    res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Please enter both email and password.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    user.lastLoginAt = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    const token = generateToken(user._id);
    res.json({
      message: 'Signed in successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Unable to sign in right now.' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;
