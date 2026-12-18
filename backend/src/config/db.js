const dns = require('dns');
const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri || typeof uri !== 'string') {
    throw new Error('A MongoDB connection URI is required');
  }

  if (uri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(uri);
  return connection;
}

module.exports = connectDB;
