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

// Helper: Escape CSV fields
function escapeCSV(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function backupAndClear() {
  console.log('\n========================================================');
  console.log('📡 Starting WearWise Database Backup & Purge Pipeline');
  console.log('========================================================\n');

  let connectionSuccess = false;
  let productsCount = 0;

  // 1. Connect to DB and Export to CSV
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected successfully.');
    connectionSuccess = true;

    console.log('📦 Fetching all products from MongoDB...');
    const dbProducts = await Product.find({}).lean();
    productsCount = dbProducts.length;
    console.log(`🔍 Found ${productsCount} products in database.`);

    if (productsCount > 0) {
      console.log('🔀 Generating CSV backup data...');
      const headers = [
        'id', 'title', 'price', 'brand', 'platform', 'category', 'gender', 
        'originalImageUrl', 'localImagePath', 'productUrl', 'color_primary', 'season'
      ];
      
      let csvContent = headers.join(',') + '\n';
      dbProducts.forEach(p => {
        const row = [
          p._id ? p._id.toString() : '',
          p.title || '',
          p.price || '',
          p.brand || '',
          p.platform || '',
          p.category || '',
          p.gender || '',
          p.originalImageUrl || '',
          p.localImagePath || '',
          p.productUrl || '',
          p.metadata && p.metadata.color_primary ? p.metadata.color_primary : '',
          p.metadata && p.metadata.season ? p.metadata.season : ''
        ];
        csvContent += row.map(escapeCSV).join(',') + '\n';
      });

      // Ensure logs directory exists
      if (!fs.existsSync(LOGS_DIR)) {
        fs.mkdirSync(LOGS_DIR, { recursive: true });
      }

      const backupFilename = `backup_products_${Date.now()}.csv`;
      const backupPath = path.join(LOGS_DIR, backupFilename);
      fs.writeFileSync(backupPath, csvContent, 'utf-8');
      console.log(`💾 Successfully saved database backup to: ${path.relative(process.cwd(), backupPath)}`);
    } else {
      console.log('💡 Database is already empty. Skipping CSV backup creation.');
    }

  } catch (err) {
    console.error('❌ Failed to run database backup phase:', err.message);
    console.log('⚠️  Clean-up aborted because database backup failed.');
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    return;
  }

  // 2. Perform Database Clearing (Only after backup is complete)
  try {
    console.log('🧹 Deleting all documents from MongoDB Product collection...');
    const result = await Product.deleteMany({});
    console.log(`✅ Deleted ${result.deletedCount} products from MongoDB.`);

    await mongoose.connection.close();
    console.log('🏁 MongoDB connection closed.');
  } catch (err) {
    console.error('❌ Failed to drop collection:', err.message);
    return;
  }

  // 3. Clear local raw images folder
  if (fs.existsSync(RAW_DIR)) {
    console.log(`🧹 Deleting local raw image directories inside: ${RAW_DIR}...`);
    try {
      const subdirs = ['mens', 'womens', 'unisex'];
      subdirs.forEach(dirName => {
        const subdirPath = path.join(RAW_DIR, dirName);
        if (fs.existsSync(subdirPath)) {
          fs.rmSync(subdirPath, { recursive: true, force: true });
          console.log(`   └─ Deleted: ${subdirPath}`);
        }
      });
      console.log('✅ Local raw images cleared.');
    } catch (err) {
      console.error('❌ Failed to clear raw images:', err.message);
    }
  }

  // 4. Clear db_fallback.json
  console.log(`🧹 Resetting db_fallback.json...`);
  try {
    fs.writeFileSync(DB_FALLBACK_PATH, '[]', 'utf-8');
    console.log('✅ db_fallback.json cleared.');
  } catch (err) {
    console.error('❌ Failed to reset db_fallback.json:', err.message);
  }

  // 5. Reset progress logs
  console.log(`🧹 Resetting progress & failed images CSV logs...`);
  try {
    fs.writeFileSync(PROGRESS_PATH, 'key,timestamp\n', 'utf-8');
    fs.writeFileSync(FAILED_IMAGES_PATH, 'productId,title,url,localPath,error\n', 'utf-8');
    console.log('✅ Logs reset.');
  } catch (err) {
    console.error('❌ Failed to reset logs:', err.message);
  }

  console.log('\n========================================================');
  console.log('✨ Database backed up, then collection and local folders cleared successfully!');
  console.log('========================================================\n');
}

backupAndClear().catch(err => console.error('❌ Backup & Clear Fatal Error:', err));
