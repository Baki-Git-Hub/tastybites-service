const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');

async function ensureCategoryIndexes() {
  const indexes = await Category.collection.indexes();
  const legacyNameIndex = indexes.find(
    (index) => index.key?.name === 1 && Object.keys(index.key).length === 1,
  );

  if (legacyNameIndex) {
    await Category.collection.dropIndex(legacyNameIndex.name);
  }

  await Category.createIndexes();
}

async function ensureProductIndexes() {
  const indexes = await Product.collection.indexes();
  const legacyUniqueIndexes = indexes.filter(
    (index) => index.unique
      && (
        (index.key?.category === 1
          && index.key?.name === 1
          && Object.keys(index.key).length === 2)
        || (index.key?.category === 1
          && index.key?.name === 1
          && index.key?.status === 1
          && Object.keys(index.key).length === 3)
      ),
  );

  for (const index of legacyUniqueIndexes) {
    await Product.collection.dropIndex(index.name);
  }

  await Product.createIndexes();
}

async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';

  await mongoose.connect(uri, {
    dbName: process.env.MONGO_DB_NAME || 'tastybites-db',
  });

  await ensureCategoryIndexes();
  await ensureProductIndexes();

  console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
}

module.exports = connectDatabase;
