require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Product = require('./models/Product');

// Configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/wearwise';
const FALLBACK_DB_PATH = path.join(__dirname, 'dataset', 'db_fallback.json');
const RAW_DIR = path.join(__dirname, 'dataset', 'raw');

// Concurrency limits and delays
const API_DELAY_MS = 4000; // 4s delay per worker to stay safe under RPM limits
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite-preview';

// Initialize multiple API keys from env
const apiKeys = [];
for (let i = 1; i <= 6; i++) {
  const key = process.env[`GEMINI_API_KEY_${i}`];
  if (key) apiKeys.push(key);
}
// Fallback if index keys aren't set
if (apiKeys.length === 0 && process.env.GEMINI_API_KEY) {
  apiKeys.push(process.env.GEMINI_API_KEY);
}

// Initialize Clients
const clients = apiKeys.map(key => new GoogleGenAI({ apiKey: key }));

// Helper: Convert local file to generative part object
function fileToGenerativePart(filePath, mimeType) {
  return {
    inlineData: {
      data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
      mimeType
    },
  };
}

// Load skill file dynamically from root directory
const SKILL_FILE_PATH = path.join(__dirname, 'fashion-item-labeling-SKILL.md');
const skillInstructions = fs.existsSync(SKILL_FILE_PATH)
  ? fs.readFileSync(SKILL_FILE_PATH, 'utf-8')
  : '';

// Generate structured prompt aligned with fashion-item-labeling-SKILL.md
function getPrompt(category, context) {
  return `You are a fashion expert AI agent labeling items for a recommendation engine.
Analyze this product image and context details to generate a structured compatibility profile.

Here is the context of the product from the retailer database:
${context}

Here are the strict guidelines, parameters, and vocabularies you MUST follow for labeling this item:
---
${skillInstructions || 'Please extract fashion compatibility fields: color_primary, color_secondary, material, fit_type, formality, occasion_tags, pattern, season.'}
---

Your output must strictly follow the output rules defined at the end of the guidelines. Return ONLY a single valid JSON object. No preamble, no explanation, no markdown blocks.`;
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function runLabeler() {
  if (clients.length === 0) {
    console.error('❌ Error: No Gemini API keys found. Please set GEMINI_API_KEY_1 to GEMINI_API_KEY_6 in your .env file.');
    process.exit(1);
  }

  console.log(`\n========================================================`);
  console.log(`📡 Starting Concurrent Gemini Labeling Pipeline`);
  console.log(`   - Model: ${GEMINI_MODEL}`);
  console.log(`   - Workers: ${clients.length} (Key count: ${clients.length})`);
  console.log(`========================================================\n`);

  let isMongoConnected = false;
  let products = [];
  
  // 1. Establish connection to Mongo
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 2000 });
    console.log('✅ Connected to MongoDB.');
    isMongoConnected = true;
    products = await Product.find({});
  } catch (err) {
    console.warn(`⚠️ MongoDB connection failed. Checking fallback database file...`);
    if (fs.existsSync(FALLBACK_DB_PATH)) {
      console.log(`📁 Loaded products from local JSON file: ${FALLBACK_DB_PATH}`);
      products = JSON.parse(fs.readFileSync(FALLBACK_DB_PATH, 'utf-8'));
    } else {
      console.error('❌ Error: No product data found. Please run scraper script first.');
      process.exit(1);
    }
  }

  // Filter out products that have already been labeled (checkpoint resume)
  const itemsToProcess = products.filter(p => {
    const meta = p.metadata || {};
    return !meta.formality || meta.formality === null;
  });

  console.log(`\n📊 Pipeline Status:`);
  console.log(`  - Total catalog size: ${products.length} products`);
  console.log(`  - Already labeled: ${products.length - itemsToProcess.length} products`);
  console.log(`  - Remaining to label: ${itemsToProcess.length} products`);

  if (itemsToProcess.length === 0) {
    console.log('🎉 All items have already been labeled! Nothing to process.');
    if (isMongoConnected) await mongoose.connection.close();
    process.exit(0);
  }

  // Initialize shared concurrent processing queue
  // Support dry-run mode (limit tasks to 6 items total)
  const isDryRun = process.argv.includes('--dry-run');
  const taskQueue = isDryRun ? [...itemsToProcess].slice(0, 6) : [...itemsToProcess];
  let processedCount = 0;

  console.log(`\n🚀 Launching ${clients.length} concurrent workers...`);

  // Shared worker executor function
  async function worker(workerId, client) {
    console.log(`   [Worker ${workerId}] Started.`);
    
    while (taskQueue.length > 0) {
      // Pull next item atomically
      const product = taskQueue.shift();
      if (!product) break;

      const masterIndex = products.findIndex(p => 
        isMongoConnected ? p._id.toString() === product._id.toString() : p.title === product.title && p.productUrl === product.productUrl
      );

      const imagePath = path.join(RAW_DIR, product.localImagePath || '');
      processedCount++;
      const currentProgress = processedCount;

      console.log(`\n[Worker ${workerId}] (${currentProgress}/${itemsToProcess.length}) Processing index ${masterIndex + 1}: "${product.title.substring(0, 30)}..."`);

      if (!product.localImagePath || !fs.existsSync(imagePath)) {
        console.warn(`[Worker ${workerId}] ⚠️ Image file not found or invalid: ${imagePath}. Skipping.`);
        continue;
      }

      try {
        // Enriched Context Block
        const context = `Product Title: "${product.title}"
Brand: "${product.brand || 'Myntra'}"
Retail Category Tag: "${product.category}"
Target Gender: "${product.gender}"
Price: ₹${product.price}`;

        const prompt = getPrompt(product.category, context);
        const imagePart = fileToGenerativePart(imagePath, "image/jpeg");

        const response = await client.models.generateContent({
          model: GEMINI_MODEL,
          contents: [prompt, imagePart],
          config: {
            responseMimeType: 'application/json'
          }
        });

        const responseText = response.text ? response.text.trim() : '';
        let extractedMetadata;
        try {
          extractedMetadata = JSON.parse(responseText);
        } catch (parseError) {
          console.warn(`[Worker ${workerId}] ⚠️ JSON parse error on response: "${responseText.substring(0, 100)}..."`);
          continue;
        }

        console.log(`[Worker ${workerId}] ✨ Extracted attributes for "${product.title.substring(0, 20)}":`, JSON.stringify(extractedMetadata));

        // Save metadata
        if (isMongoConnected) {
          await Product.findByIdAndUpdate(product._id, { metadata: extractedMetadata });
        } else {
          // Lock fallback update
          products[masterIndex].metadata = extractedMetadata;
          fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(products, null, 2), 'utf-8');
        }
        console.log(`[Worker ${workerId}] 💾 Saved index ${masterIndex + 1} to database.`);

      } catch (apiError) {
        console.error(`[Worker ${workerId}] ❌ Gemini API failed for item: ${apiError.message}`);
      }

      // Throttle specific worker before next query to stay under RPM limits
      if (taskQueue.length > 0) {
        await delay(API_DELAY_MS);
      }
    }
    
    console.log(`   [Worker ${workerId}] Finished tasks.`);
  }

  // Spawn all worker threads concurrently
  const workerPromises = clients.map((client, index) => worker(index + 1, client));
  await Promise.all(workerPromises);

  console.log('\n🎉 Parallel Gemini Vision Labeling Pipeline Run Complete!');
  if (isMongoConnected) {
    await mongoose.connection.close();
    console.log('🔌 MongoDB connection closed.');
  }
}

// Run if called directly
if (require.main === module) {
  runLabeler();
} else {
  module.exports = runLabeler;
}
