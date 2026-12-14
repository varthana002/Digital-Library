require('dotenv').config();
const connectDB = require('../config/db');
const Book = require('../models/Book');
const User = require('../models/User');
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

  // Ensure demo reader account exists for easy testing
  const demoEmail = 'reader@vellum.io';
  let demoUser = await User.findOne({ email: demoEmail });
  if (!demoUser && books.length >= 3) {
    try {
      demoUser = await User.create({
        name: 'Kavin Selvan',
        email: demoEmail,
        password: 'Reader@123',
        bio: 'Explorer of Tamil classics, distributed systems, and archival histories.',
        avatarColor: '#C85A32',
        favoriteBooks: [books[0]._id, books[1]._id, books[2]._id],
        readingHistory: [
          {
            book: books[0]._id,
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
