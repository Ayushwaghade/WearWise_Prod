require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');
const axios = require('axios');
const Product = require('./models/Product');

// Configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/wearwise';
const CSV_PATH = path.join(__dirname, 'dataset', 'Fashion Dataset.csv');
const DOWNLOAD_DIR = path.join(__dirname, 'dataset', 'raw');
const TARGET_COUNT = 1000;
const BATCH_SIZE = 15; // Download 15 concurrent images

// Helper: Download image with custom User-Agent
async function downloadImage(url, localPath) {
  const dir = path.dirname(localPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const writer = fs.createWriteStream(localPath);
  
  try {
    const response = await axios({
      url,
      method: 'GET',
      responseType: 'stream',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
      },
      timeout: 15000 // 15 seconds timeout
    });

    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', resolve);
      writer.on('error', reject);
    });
  } catch (error) {
    writer.close();
    if (fs.existsSync(localPath)) {
      fs.unlinkSync(localPath);
    }
    throw new Error(`Failed to download: ${error.message}`);
  }
}

// Categorize items based on keywords in product name
function getCategory(name) {
  const nameLower = name.toLowerCase();
  
  if (nameLower.includes('kurta') || nameLower.includes('kurti') || nameLower.includes('saree') || nameLower.includes('lehenga') || nameLower.includes('sherwani') || nameLower.includes('ethnic') || nameLower.includes('gown')) {
    return 'ethnic_wear';
  }
  if (nameLower.includes('shirt') || nameLower.includes('t-shirt') || nameLower.includes('tee') || nameLower.includes('top')) {
    return 'shirt';
  }
  if (nameLower.includes('pant') || nameLower.includes('jean') || nameLower.includes('trouser') || nameLower.includes('slacks') || nameLower.includes('chinos') || nameLower.includes('leggings') || nameLower.includes('palazzo') || nameLower.includes('churidar')) {
    return 'trouser';
  }
  if (nameLower.includes('shoe') || nameLower.includes('sneaker') || nameLower.includes('heel') || nameLower.includes('flat') || nameLower.includes('mojari') || nameLower.includes('boots')) {
    return 'shoes';
  }
  if (nameLower.includes('watch') || nameLower.includes('chronograph')) {
    return 'watch';
  }
  if (nameLower.includes('bag') || nameLower.includes('handbag') || nameLower.includes('backpack') || nameLower.includes('tote')) {
    return 'bag';
  }
  return null;
}

// Parse gender
function getGender(name) {
  const nameLower = name.toLowerCase();
  if (nameLower.includes('women') || nameLower.includes('girls') || nameLower.includes('female')) {
    return 'womens';
  }
  if (nameLower.includes('men') || nameLower.includes('boys') || nameLower.includes('male')) {
    return 'mens';
  }
  return 'unisex';
}

// Evenly sample records from a list to get uniform dataset representation
function sampleEvenly(list, count) {
  if (list.length <= count) return [...list];
  const sampled = [];
  const step = list.length / count;
  for (let i = 0; i < count; i++) {
    const index = Math.floor(i * step);
    sampled.push(list[index]);
  }
  return sampled;
}

async function runScraper() {
  let isMongoConnected = false;
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
    console.log('✅ Connected successfully to MongoDB.');
    isMongoConnected = true;

    // Clear existing products
    console.log('🗑️ Clearing previous product collection...');
    await Product.deleteMany({});
  } catch (error) {
    console.warn(`⚠️ MongoDB connection failed (${error.message}).`);
    console.warn('📁 Falling back to local JSON database storage (dataset/db_fallback.json)');
  }

  console.log(`📖 Parsing fashion dataset CSV at ${CSV_PATH}...`);
  
  const parser = fs.createReadStream(CSV_PATH).pipe(
    parse({
      columns: true,
      skip_empty_lines: true,
      trim: true
    })
  );

  // Group by category to balance the dataset
  const grouped = {
    ethnic_wear: [],
    shirt: [],
    trouser: [],
    shoes: [],
    bag: [],
    watch: []
  };

  for await (const row of parser) {
    const name = row.name || '';
    const img = row.img || '';
    const priceStr = row.price || '0';
    const pId = row.p_id || '';

    if (!name || !img || img === 'NA') continue;

    const category = getCategory(name);
    if (!category) continue;

    const gender = getGender(name);
    const price = Math.round(parseFloat(priceStr)) || 999;

    grouped[category].push({
      title: name,
      price: price,
      platform: 'Myntra',
      category: category,
      gender: gender,
      originalImageUrl: img,
      productUrl: `https://www.myntra.com/${Math.round(parseFloat(pId))}`
    });
  }

  console.log('📊 Available items by category in CSV:');
  Object.keys(grouped).forEach(cat => {
    console.log(`  - ${cat}: ${grouped[cat].length} items`);
  });

  // Balanced selection to hit 1000 items
  const finalSelection = [];
  
  // 1. Take all available minor categories
  finalSelection.push(...grouped.bag);
  finalSelection.push(...grouped.shoes);
  finalSelection.push(...grouped.watch);

  console.log(`💼 Seeded accessory categories: Shoes/Bags/Watches = ${finalSelection.length} items.`);

  // 2. Symmetrically fill the rest from main categories using even sampling
  const remainingTarget = TARGET_COUNT - finalSelection.length;
  const mainCategories = ['shirt', 'trouser', 'ethnic_wear'];
  const itemsPerMainCat = Math.ceil(remainingTarget / mainCategories.length);

  mainCategories.forEach(cat => {
    const list = grouped[cat];
    // Sample evenly across the entire list to distribute brands, price ranges, and designs
    const sampledList = sampleEvenly(list, itemsPerMainCat);
    finalSelection.push(...sampledList);
  });

  // Slice down to exactly 1000 items
  const selectedProducts = finalSelection.slice(0, TARGET_COUNT);
  console.log(`🎯 Selected exactly ${selectedProducts.length} evenly-sampled products for download.`);

  // Clean raw directory before download
  if (fs.existsSync(DOWNLOAD_DIR)) {
    console.log('🧹 Cleaning previous download directory...');
    fs.rmSync(DOWNLOAD_DIR, { recursive: true, force: true });
  }

  // 3. Process, Download, and Save
  console.log(`📥 Downloading ${selectedProducts.length} real Myntra images in batches of ${BATCH_SIZE}...`);
  const processedProducts = [];

  for (let i = 0; i < selectedProducts.length; i += BATCH_SIZE) {
    const batch = selectedProducts.slice(i, i + BATCH_SIZE);
    console.log(`⏳ Processing batch ${Math.floor(i / BATCH_SIZE) + 1} of ${Math.ceil(selectedProducts.length / BATCH_SIZE)} (Items ${i+1} to ${Math.min(i + BATCH_SIZE, selectedProducts.length)})...`);
    
    const downloadPromises = batch.map(async (productData, index) => {
      const globalIndex = i + index + 1;
      const itemId = `prod_${String(globalIndex).padStart(3, '0')}`;
      const fileExt = '.jpg';
      
      const relativePath = path.join(productData.gender, productData.category, `${itemId}${fileExt}`);
      const absolutePath = path.join(DOWNLOAD_DIR, relativePath);

      try {
        await downloadImage(productData.originalImageUrl, absolutePath);
        
        const record = {
          title: productData.title,
          price: productData.price,
          platform: productData.platform,
          category: productData.category,
          gender: productData.gender,
          originalImageUrl: productData.originalImageUrl,
          localImagePath: relativePath.replace(/\\/g, '/'), // uniform slash format
          productUrl: productData.productUrl
        };

        if (isMongoConnected) {
          const product = new Product(record);
          await product.save();
        }

        processedProducts.push(record);
      } catch (err) {
        console.error(`   ⚠️ Failed to download "${productData.title.substring(0, 30)}" from ${productData.originalImageUrl}: ${err.message}`);
      }
    });

    await Promise.all(downloadPromises);
  }

  // Save database fallback file if not connected to MongoDB
  if (!isMongoConnected) {
    const fallbackFile = path.join(__dirname, 'dataset', 'db_fallback.json');
    fs.writeFileSync(fallbackFile, JSON.stringify(processedProducts, null, 2), 'utf-8');
    console.log(`💾 Saved ${processedProducts.length} products to local JSON database: ${fallbackFile}`);
  } else {
    console.log(`💾 Seeded ${processedProducts.length} products directly to MongoDB.`);
  }

  console.log(`🎉 Ingestion complete! Successfully processed and downloaded ${processedProducts.length}/${selectedProducts.length} real clothing items.`);
}

runScraper().catch(err => console.error('❌ Scraper Fatal Error:', err));
