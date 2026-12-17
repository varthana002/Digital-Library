const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userName: {
      type: String,
      trim: true,
      default: '',
    },
    userEmail: {
      type: String,
      trim: true,
      default: '',
    },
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
    orderRef: {
      type: String,
      required: true,
      unique: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    paymentMethod: {
      type: String,
      enum: ['GPay', 'UPI'],
      default: 'GPay',
    },
    upiId: {
      type: String,
      trim: true,
      default: '',
    },
    merchantUpi: {
      type: String,
      default: 'random@razorpay',
    },
    upiDeepLink: {
      type: String,
      default: '',
    },
    gpayTransactionId: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'cancelled'],
      default: 'pending',
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, book: 1, status: 1 });

module.exports = mongoose.model('Order', orderSchema);
