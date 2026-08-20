const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/wearwise';
const FALLBACK_DB_PATH = path.join(__dirname, 'db_fallback.json');

async function seed() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('✅ Connected successfully to MongoDB.');
    
    console.log('🗑️ Clearing existing product collection...');
    await Product.deleteMany({});
    
    console.log('📖 Loading product dataset from db_fallback.json...');
    if (!fs.existsSync(FALLBACK_DB_PATH)) {
      throw new Error(`Fallback file not found at: ${FALLBACK_DB_PATH}`);
    }

    const products = JSON.parse(fs.readFileSync(FALLBACK_DB_PATH, 'utf-8'));
    console.log(`📊 Found ${products.length} products to seed.`);
    
    console.log('📥 Seeding products in batch...');
    await Product.insertMany(products);
    
    console.log('✅ Seeding completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding Fatal Error:', err.message);
    process.exit(1);
  }
}

seed();
