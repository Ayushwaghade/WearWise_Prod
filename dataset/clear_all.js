const fs = require('fs');
const path = require('path');

// Dynamically load models
const Product = require('../models/Product');
const mongoose = Product.db.base;

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DATASET_DIR = __dirname;
const RAW_DIR = path.join(DATASET_DIR, 'raw');
const DB_FALLBACK_PATH = path.join(DATASET_DIR, 'db_fallback.json');
const LOGS_DIR = path.join(__dirname, '..', 'logs');
const PROGRESS_PATH = path.join(LOGS_DIR, 'progress.csv');
const FAILED_IMAGES_PATH = path.join(LOGS_DIR, 'failed_images.csv');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/wearwise';

async function clearAll() {
  console.log('\n========================================================');
  console.log('🗑️  Clearing all WearWise Dataset progress...');
  console.log('========================================================\n');

  // 1. Clear MongoDB Product collection
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected successfully.');

    console.log('🧹 Deleting all documents from MongoDB Product collection...');
    const result = await Product.deleteMany({});
    console.log(`✅ Deleted ${result.deletedCount} products from MongoDB.`);

    await mongoose.connection.close();
    console.log('🏁 MongoDB connection closed.');
  } catch (err) {
    console.error('❌ Failed to clear MongoDB collection:', err.message);
  }

  // 2. Clear local raw images folder
  if (fs.existsSync(RAW_DIR)) {
    console.log(`🧹 Deleting local raw image directories inside: ${RAW_DIR}...`);
    try {
      const genders = ['mens', 'womens', 'unisex'];
      genders.forEach(gender => {
        const genderPath = path.join(RAW_DIR, gender);
        if (fs.existsSync(genderPath)) {
          fs.rmSync(genderPath, { recursive: true, force: true });
          console.log(`   └─ Deleted: ${genderPath}`);
        }
      });
      console.log('✅ Local raw images cleared.');
    } catch (err) {
      console.error('❌ Failed to delete raw images:', err.message);
    }
  }

  // 3. Clear db_fallback.json
  console.log(`🧹 Resetting db_fallback.json to empty array...`);
  try {
    fs.writeFileSync(DB_FALLBACK_PATH, '[]', 'utf-8');
    console.log('✅ db_fallback.json cleared.');
  } catch (err) {
    console.error('❌ Failed to clear db_fallback.json:', err.message);
  }

  // 4. Reset progress.csv and failed_images.csv
  console.log(`🧹 Resetting progress & failed images CSV logs...`);
  try {
    if (!fs.existsSync(LOGS_DIR)) {
      fs.mkdirSync(LOGS_DIR, { recursive: true });
    }
    fs.writeFileSync(PROGRESS_PATH, 'key,timestamp\n', 'utf-8');
    fs.writeFileSync(FAILED_IMAGES_PATH, 'productId,title,url,localPath,error\n', 'utf-8');
    console.log('✅ Logs reset.');
  } catch (err) {
    console.error('❌ Failed to reset logs:', err.message);
  }

  console.log('\n========================================================');
  console.log('✨ All dataset folders, logs, and database records cleared successfully!');
  console.log('========================================================\n');
}

clearAll().catch(err => console.error('❌ Clean-up Fatal Error:', err));
