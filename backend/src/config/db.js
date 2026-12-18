const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri || typeof uri !== 'string') {
    throw new Error('A MongoDB connection URI is required');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri);
  return connection;
}

module.exports = connectDB;