const mongoose = require('mongoose');

const pageSchema = new mongoose.Schema(
  {
    pageNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    chapterTitle: {
      type: String,
      required: true,
      trim: true,
    },
    heading: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Each page must contain at least one paragraph',
      },
    },
    quote: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: 160,
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: 220,
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Technology',
        'Literature',
        'Philosophy',
        'Science',
        'History',
        'Design',
        'Economics',
        'Tamil Heritage',
      ],
    },
    publishedYear: {
      type: Number,
      default: 2024,
    },
    isbn: {
      type: String,
      trim: true,
      default: () => `978-1-${Math.floor(10000 + Math.random() * 89999)}-${Math.floor(100 + Math.random() * 899)}-0`,
    },
    language: {
      type: String,
      default: 'English',
    },
    description: {
      type: String,
      required: [true, 'Book description is required'],
      maxlength: 1200,
    },
    coverTheme: {
      bgFrom: { type: String, default: '#1E3A34' },
      bgTo: { type: String, default: '#0F1F1C' },
      accent: { type: String, default: '#E0B56B' },
      pattern: {
        type: String,
        enum: ['arch', 'grid', 'rings', 'waves', 'botanical', 'prism'],
        default: 'arch',
      },
    },
    tags: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      default: 4.7,
      min: 1,
      max: 5,
    },
    ratingsCount: {
      type: Number,
      default: 42,
    },
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    featured: {
      type: Boolean,
      default: false,
    },
    purchaseCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    purchasedBy: {
      type: [
        {
          user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
          userName: { type: String, trim: true },
          userEmail: { type: String, trim: true },
          amount: { type: Number, default: 0 },
          purchasedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    pages: {
      type: [pageSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 10,
        message: 'Every book in Vellum must contain at least 10 readable pages',
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

bookSchema.virtual('pageCount').get(function () {
  return this.pages ? this.pages.length : 0;
});

bookSchema.index(
  { title: 'text', subtitle: 'text', author: 'text', description: 'text', tags: 'text' },
  { default_language: 'english', language_override: 'textIndexLanguage' }
);
bookSchema.index({ viewCount: -1 });
bookSchema.index({ category: 1 });

module.exports = mongoose.model('Book', bookSchema);
