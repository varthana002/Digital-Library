const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const highlightSchema = new mongoose.Schema(
  {
    page: { type: Number, required: true },
    quote: { type: String, trim: true, default: '' },
    note: { type: String, required: true, trim: true, maxlength: 800 },
  },
  { timestamps: true }
);

const readingEntrySchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    bookTitle: {
      type: String,
      trim: true,
      default: '',
    },
    bookAuthor: {
      type: String,
      trim: true,
      default: '',
    },
    bookCategory: {
      type: String,
      trim: true,
      default: '',
    },
    currentPage: {
      type: Number,
      default: 1,
      min: 1,
    },
    totalPagesRead: {
      type: Number,
      default: 1,
    },
    bookmarks: {
      type: [Number],
      default: [],
    },
    highlights: {
      type: [highlightSchema],
      default: [],
    },
    lastReadAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your full name'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    bio: {
      type: String,
      default: 'Avid digital reader exploring timeless ideas.',
      maxlength: 240,
    },
    avatarColor: {
      type: String,
      default: '#C85A32',
    },
    role: {
      type: String,
      enum: ['reader', 'admin'],
      default: 'reader',
    },
    favoriteBooks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book',
      },
    ],
    purchasedBooks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book',
      },
    ],
    purchasedBookDetails: {
      type: [
        {
          book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book' },
          title: { type: String, trim: true },
          author: { type: String, trim: true },
          category: { type: String, trim: true },
          price: { type: Number, default: 0 },
          orderRef: { type: String, trim: true },
          purchasedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
    loginCount: {
      type: Number,
      default: 1,
    },
    readingHistory: {
      type: [readingEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
