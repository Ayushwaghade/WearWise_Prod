require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const mongoose = Product.db.base;


const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/wearwise';
const DB_FALLBACK_PATH = path.join(__dirname, 'db_fallback.json');

async function syncToMongo() {
  console.log('🔌 Connecting to MongoDB...');
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('✅ Connected successfully to MongoDB.');
  } catch (err) {
    console.error('❌ Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }

  if (!fs.existsSync(DB_FALLBACK_PATH)) {
    console.error(`❌ db_fallback.json not found at ${DB_FALLBACK_PATH}. Run scrape:bulk first!`);
    await mongoose.disconnect();
    process.exit(1);
  }

  let products = [];
  try {
    products = JSON.parse(fs.readFileSync(DB_FALLBACK_PATH, 'utf-8'));
    console.log(`📖 Loaded ${products.length} products from db_fallback.json.`);
  } catch (err) {
    console.error('❌ Failed to parse db_fallback.json:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }

  if (products.length === 0) {
    console.log('💡 No products found to sync. Exiting.');
    await mongoose.disconnect();
    process.exit(0);
  }

  // Segment products into batches of 500 for bulk write
  const BATCH_SIZE = 500;
  let batchCounter = 1;
  let successCount = 0;

  console.log(`📡 Syncing ${products.length} products to MongoDB in batches of ${BATCH_SIZE}...`);

  for (let i = 0; i < products.length; i += BATCH_SIZE) {
    const batch = products.slice(i, i + BATCH_SIZE);
    
    // Build batch bulk operations
    const bulkOps = batch.map(p => {
      // Clean and map record fields matching mongoose model schema
      const updateData = {
        title: p.title,
        price: p.price,
        platform: p.platform,
        category: p.category,
        gender: p.gender,
        originalImageUrl: p.originalImageUrl,
        localImagePath: p.localImagePath,
        productUrl: p.productUrl,
        brand: p.brand
      };

      // Merge metadata properties safely
      const meta = p.metadata || {};
      updateData.metadata = {
        color_primary: meta.color_primary || null,
        color_secondary: meta.color_secondary || null,
        material: meta.material || null,
        fit_type: meta.fit_type || null,
        formality: meta.formality || null,
        occasion_tags: Array.isArray(meta.occasion_tags) ? meta.occasion_tags : [],
        pattern: meta.pattern || null,
        season: meta.season || null
      };

      return {
        updateOne: {
          filter: { productUrl: p.productUrl }, // Unique key constraint
          update: { $set: updateData },
          upsert: true
        }
      };
    });

    try {
      console.log(`⏳ Writing batch ${batchCounter++}...`);
      const result = await Product.bulkWrite(bulkOps);
      successCount += (result.upsertedCount + result.modifiedCount + result.matchedCount);
    } catch (bulkErr) {
      console.error(`❌ BulkWrite failed for batch ${batchCounter - 1}:`, bulkErr.message);
    }
  }

  console.log(`\n🎉 Synchronization Completed!`);
  console.log(`✅ Successfully synced/upserted ${successCount}/${products.length} products to MongoDB.`);

  await mongoose.disconnect();
  console.log('🏁 MongoDB Connection Closed.');
}

syncToMongo().catch(err => {
  console.error('❌ Sync Fatal Error:', err);
  process.exit(1);
});
