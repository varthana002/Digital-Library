require('dotenv').config();
const connectDB = require('../config/db');
const Book = require('../models/Book');
const User = require('../models/User');
const Order = require('../models/Order');
const { getSeedBooks, PAID_BOOK_PRICES } = require('./bookCatalog');

const seedIfEmpty = async ({ forceReset = false } = {}) => {
  const existingBooksCount = await Book.countDocuments();

  if (forceReset) {
    await Book.deleteMany({});
    console.log('Cleared existing books collection.');
  }

  let books;
  if (forceReset || existingBooksCount === 0) {
    await Book.collection.dropIndexes().catch(() => {});
    await Book.syncIndexes();
    const seedBooks = getSeedBooks();
    await Book.bulkWrite(
      seedBooks.map((book) => ({
        updateOne: {
          filter: { title: book.title, addedBy: null },
          update: { $setOnInsert: book },
          upsert: true,
        },
      }))
    );
    books = await Book.find().sort({ viewCount: -1 });
    console.log(`Seeded ${books.length} books (each with 10+ readable pages).`);
  } else {
    // Clean up any duplicate seeded books created by concurrent serverless cold starts
    const dupGroups = await Book.aggregate([
      { $match: { addedBy: null } },
      { $sort: { createdAt: 1, _id: 1 } },
      { $group: { _id: '$title', ids: { $push: '$_id' }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ]);
    if (dupGroups.length > 0) {
      const idsToDelete = dupGroups.flatMap((g) => g.ids.slice(1));
      if (idsToDelete.length > 0) {
        await Book.deleteMany({ _id: { $in: idsToDelete } });
        console.log(`Removed ${idsToDelete.length} duplicate seeded book entries.`);
      }
    }

    // Ensure existing seeded libraries receive the 50/50 Free vs Paid pricing split
    const paidCount = await Book.countDocuments({ isPaid: true });
    if (paidCount === 0) {
      const bulkOps = Object.entries(PAID_BOOK_PRICES).map(([title, price]) => ({
        updateOne: {
          filter: { title },
          update: { $set: { isPaid: true, price, currency: 'INR' } },
        },
      }));
      if (bulkOps.length > 0) {
        await Book.bulkWrite(bulkOps);
        console.log('Applied 50/50 Free vs Paid pricing to existing library catalog.');
      }
    }
    books = await Book.find().sort({ viewCount: -1 });
  }

  // Ensure Admin account exists for viewing users, purchases & reading history
  const adminEmail = 'admin@vellum.io';
  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    try {
      adminUser = await User.create({
        name: 'Library Admin',
        email: adminEmail,
        password: 'Admin@123',
        role: 'admin',
        bio: 'Vellum Digital Library Administrator',
        avatarColor: '#1E293B',
      });
      console.log(`Created admin account: ${adminEmail} / Admin@123`);
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  } else if (adminUser.role !== 'admin') {
    adminUser.role = 'admin';
    await adminUser.save();
  }

  // Ensure demo reader account exists for easy testing
  const demoEmail = 'reader@vellum.io';
  let demoUser = await User.findOne({ email: demoEmail });
  if (!demoUser && books.length >= 3) {
    try {
      demoUser = await User.create({
        name: 'Kavin Selvan',
        email: demoEmail,
        password: 'Reader@123',
        role: 'reader',
        bio: 'Explorer of Tamil classics, distributed systems, and archival histories.',
        avatarColor: '#C85A32',
        favoriteBooks: [books[0]._id, books[1]._id, books[2]._id],
        readingHistory: [
          {
            book: books[0]._id,
            bookTitle: books[0].title,
            bookAuthor: books[0].author,
            bookCategory: books[0].category,
            currentPage: 4,
            totalPagesRead: 4,
            bookmarks: [2, 4],
            highlights: [
              {
                page: 2,
                quote: 'A wound caused by fire heals in time; a burn inflicted by the tongue never fades.',
                note: 'Great reminder about thoughtful communication in team discussions.',
              },
            ],
          },
          {
            book: books[1]._id,
            bookTitle: books[1].title,
            bookAuthor: books[1].author,
            bookCategory: books[1].category,
            currentPage: 3,
            totalPagesRead: 3,
            bookmarks: [3],
            highlights: [],
          },
        ],
      });
      console.log(`Created demo reader account: ${demoEmail} / Reader@123`);
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }

  // Ensure sample reader Ajay Kumar exists with purchased & read books
  const ajayEmail = 'ajay@vellum.io';
  let ajayUser = await User.findOne({ email: ajayEmail });
  if (!ajayUser && books.length >= 2) {
    try {
      const paidBooks = books.filter((b) => b.isPaid && b.price > 0).slice(0, 2);
      const freeBooks = books.filter((b) => !b.isPaid).slice(0, 2);
      const readTargets = [...paidBooks, ...freeBooks].slice(0, 3);
      const now = new Date();

      ajayUser = await User.create({
        name: 'Ajay Kumar',
        email: ajayEmail,
        password: 'Ajay@123',
        role: 'reader',
        bio: 'Computer science reader exploring distributed systems, physics, and Tamil classics.',
        avatarColor: '#2D5A4C',
        favoriteBooks: readTargets.map((b) => b._id),
        purchasedBooks: paidBooks.map((b) => b._id),
        purchasedBookDetails: paidBooks.map((b, idx) => ({
          book: b._id,
          title: b.title,
          author: b.author,
          category: b.category,
          price: b.price,
          orderRef: `VLMAJAY00${idx + 1}`,
          purchasedAt: new Date(now.getTime() - (idx + 1) * 86400000),
        })),
        readingHistory: readTargets.map((b, idx) => ({
          book: b._id,
          bookTitle: b.title,
          bookAuthor: b.author,
          bookCategory: b.category,
          currentPage: idx === 0 ? 7 : idx === 1 ? 4 : 10,
          totalPagesRead: idx === 0 ? 7 : idx === 1 ? 4 : 10,
          bookmarks: idx === 0 ? [3, 7] : [2],
          highlights:
            idx === 0
              ? [
                  {
                    page: 3,
                    quote: b.subtitle || b.title,
                    note: 'Key chapter summary saved during revision.',
                  },
                ]
              : [],
          lastReadAt: new Date(now.getTime() - idx * 43200000),
        })),
      });

      for (let i = 0; i < paidBooks.length; i += 1) {
        const pb = paidBooks[i];
        const orderRef = `VLMAJAY00${i + 1}`;
        const paidAt = new Date(now.getTime() - (i + 1) * 86400000);
        const existsOrder = await Order.exists({ orderRef });
        if (!existsOrder) {
          await Order.create({
            user: ajayUser._id,
            userName: ajayUser.name,
            userEmail: ajayUser.email,
            book: pb._id,
            bookTitle: pb.title,
            bookAuthor: pb.author,
            bookCategory: pb.category,
            orderRef,
            amount: pb.price,
            currency: 'INR',
            paymentMethod: 'GPay',
            upiId: 'ajay.kumar@okaxis',
            gpayTransactionId: `GPAYAJAY00${i + 1}`,
            status: 'paid',
            paidAt,
          });
        }
        await Book.findByIdAndUpdate(pb._id, {
          $inc: { purchaseCount: 1 },
          $push: {
            purchasedBy: {
              user: ajayUser._id,
              userName: ajayUser.name,
              userEmail: ajayUser.email,
              amount: pb.price,
              purchasedAt: paidAt,
            },
          },
        });
      }
      console.log(`Created sample reader: Ajay Kumar (${ajayEmail} / Ajay@123)`);
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }

  return { booksCount: books.length };
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedIfEmpty({ forceReset: true });
      console.log('Database seeding completed successfully.');
      process.exit(0);
    } catch (error) {
      console.error('Seeding failed:', error);
      process.exit(1);
    }
  })();
}

module.exports = { seedIfEmpty };
