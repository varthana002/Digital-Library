const dns = require('dns');
const mongoose = require('mongoose');

// Use Google Public DNS so MongoDB Atlas SRV lookups succeed reliably on Windows
dns.setServers(['8.8.8.8', '8.8.4.4']);

let cached = global.__vellumMongoose;
if (!cached) {
  cached = global.__vellumMongoose = { conn: null, promise: null };
}

const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/vellum_digital_library';

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((conn) => {
        console.log(`MongoDB Connected: ${conn.connection.host} (${conn.connection.name})`);
        return conn;
      })
      .catch((error) => {
        cached.promise = null;
        console.error(`MongoDB Connection Error: ${error.message}`);
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

module.exports = connectDB;
