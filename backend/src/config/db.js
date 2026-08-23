const mongoose = require('mongoose');

const DEFAULT_MONGO_URI = 'mongodb://localhost:27017/e-canteen';

async function connectToDatabase() {
  const mongoUri = process.env.MONGODB_URI || DEFAULT_MONGO_URI;
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');
}

module.exports = connectToDatabase;
