/**
 * 🌱 WearWise Self-Growing Database Seeder
 * 
 * Run this script locally to rapidly populate the MongoDB product database
 * by scraping Myntra for a wide variety of search queries.
 * 
 * Usage: node scripts/seedDatabase.js
 * 
 * The script fires diverse search queries across genders, occasions,
 * colors, and categories, caching all results to MongoDB.
 * Each run grows the database without duplicates.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { fetchMyntraLive, autoCacheProducts } = require('../services/styleEngine');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/wearwise';

// Comprehensive search query sets for maximum coverage
const SEED_QUERIES = [
  // Men's Topwear
  { slug: 'men-casual-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-formal-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-tshirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-polo-tshirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-printed-tshirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-black-tshirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-white-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-blue-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-navy-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-green-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-sweatshirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-hoodies', gender: 'mens', category: 'shirt' },
  { slug: 'men-jackets', gender: 'mens', category: 'shirt' },
  { slug: 'men-kurta', gender: 'mens', category: 'shirt' },
  { slug: 'men-linen-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-oversized-tshirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-striped-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-checked-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'men-denim-shirts', gender: 'mens', category: 'shirt' },

  // Men's Bottomwear
  { slug: 'men-jeans', gender: 'mens', category: 'trouser' },
  { slug: 'men-trousers', gender: 'mens', category: 'trouser' },
  { slug: 'men-chinos', gender: 'mens', category: 'trouser' },
  { slug: 'men-joggers', gender: 'mens', category: 'trouser' },
  { slug: 'men-cargo-pants', gender: 'mens', category: 'trouser' },
  { slug: 'men-formal-trousers', gender: 'mens', category: 'trouser' },
  { slug: 'men-black-jeans', gender: 'mens', category: 'trouser' },
  { slug: 'men-blue-jeans', gender: 'mens', category: 'trouser' },
  { slug: 'men-slim-fit-jeans', gender: 'mens', category: 'trouser' },
  { slug: 'men-shorts', gender: 'mens', category: 'trouser' },
  { slug: 'men-track-pants', gender: 'mens', category: 'trouser' },

  // Men's Footwear
  { slug: 'men-casual-shoes', gender: 'mens', category: 'shoes' },
  { slug: 'men-sneakers', gender: 'mens', category: 'shoes' },
  { slug: 'men-formal-shoes', gender: 'mens', category: 'shoes' },
  { slug: 'men-white-sneakers', gender: 'mens', category: 'shoes' },
  { slug: 'men-black-sneakers', gender: 'mens', category: 'shoes' },
  { slug: 'men-loafers', gender: 'mens', category: 'shoes' },
  { slug: 'men-boots', gender: 'mens', category: 'shoes' },
  { slug: 'men-sandals', gender: 'mens', category: 'shoes' },
  { slug: 'men-sports-shoes', gender: 'mens', category: 'shoes' },

  // Men's Accessories
  { slug: 'men-watches', gender: 'mens', category: 'watch' },
  { slug: 'men-analog-watches', gender: 'mens', category: 'watch' },
  { slug: 'men-sunglasses', gender: 'mens', category: 'watch' },
  { slug: 'men-belts', gender: 'mens', category: 'watch' },
  { slug: 'men-backpacks', gender: 'mens', category: 'bag' },
  { slug: 'men-wallets', gender: 'mens', category: 'watch' },

  // Women's Topwear
  { slug: 'women-tops', gender: 'womens', category: 'shirt' },
  { slug: 'women-tshirts', gender: 'womens', category: 'shirt' },
  { slug: 'women-crop-tops', gender: 'womens', category: 'shirt' },
  { slug: 'women-blouses', gender: 'womens', category: 'shirt' },
  { slug: 'women-shirts', gender: 'womens', category: 'shirt' },
  { slug: 'women-black-tops', gender: 'womens', category: 'shirt' },
  { slug: 'women-white-tops', gender: 'womens', category: 'shirt' },
  { slug: 'women-floral-tops', gender: 'womens', category: 'shirt' },
  { slug: 'women-kurti', gender: 'womens', category: 'shirt' },
  { slug: 'women-kurta', gender: 'womens', category: 'shirt' },
  { slug: 'women-sweatshirts', gender: 'womens', category: 'shirt' },
  { slug: 'women-hoodies', gender: 'womens', category: 'shirt' },
  { slug: 'women-jackets', gender: 'womens', category: 'shirt' },
  { slug: 'women-printed-tops', gender: 'womens', category: 'shirt' },

  // Women's Bottomwear
  { slug: 'women-jeans', gender: 'womens', category: 'trouser' },
  { slug: 'women-trousers', gender: 'womens', category: 'trouser' },
  { slug: 'women-palazzos', gender: 'womens', category: 'trouser' },
  { slug: 'women-skirts', gender: 'womens', category: 'trouser' },
  { slug: 'women-leggings', gender: 'womens', category: 'trouser' },
  { slug: 'women-joggers', gender: 'womens', category: 'trouser' },
  { slug: 'women-cargo-pants', gender: 'womens', category: 'trouser' },
  { slug: 'women-shorts', gender: 'womens', category: 'trouser' },
  { slug: 'women-wide-leg-jeans', gender: 'womens', category: 'trouser' },

  // Women's Footwear
  { slug: 'women-casual-shoes', gender: 'womens', category: 'shoes' },
  { slug: 'women-sneakers', gender: 'womens', category: 'shoes' },
  { slug: 'women-heels', gender: 'womens', category: 'shoes' },
  { slug: 'women-flats', gender: 'womens', category: 'shoes' },
  { slug: 'women-boots', gender: 'womens', category: 'shoes' },
  { slug: 'women-sandals', gender: 'womens', category: 'shoes' },
  { slug: 'women-white-sneakers', gender: 'womens', category: 'shoes' },

  // Women's Accessories
  { slug: 'women-watches', gender: 'womens', category: 'watch' },
  { slug: 'women-sunglasses', gender: 'womens', category: 'watch' },
  { slug: 'women-handbags', gender: 'womens', category: 'bag' },
  { slug: 'women-tote-bags', gender: 'womens', category: 'bag' },
  { slug: 'women-sling-bags', gender: 'womens', category: 'bag' },

  // Extra color combos for rich DB
  { slug: 'men-beige-trousers', gender: 'mens', category: 'trouser' },
  { slug: 'men-olive-cargo-pants', gender: 'mens', category: 'trouser' },
  { slug: 'men-brown-shoes', gender: 'mens', category: 'shoes' },
  { slug: 'men-tan-loafers', gender: 'mens', category: 'shoes' },
  { slug: 'men-maroon-shirts', gender: 'mens', category: 'shirt' },
  { slug: 'women-pink-tops', gender: 'womens', category: 'shirt' },
  { slug: 'women-red-heels', gender: 'womens', category: 'shoes' },
  { slug: 'women-beige-trousers', gender: 'womens', category: 'trouser' },
  { slug: 'women-black-jeans', gender: 'womens', category: 'trouser' },
  { slug: 'women-blue-jeans', gender: 'womens', category: 'trouser' },
];

// Delay between requests to avoid rate limiting
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function seedDatabase() {
  console.log('🌱 WearWise Self-Growing Database Seeder');
  console.log('═'.repeat(50));
  
  try {
    await mongoose.connect(MONGO_URI);
    console.log(`✅ Connected to MongoDB: ${MONGO_URI}`);
  } catch (err) {
    console.error(`❌ MongoDB connection failed: ${err.message}`);
    process.exit(1);
  }

  const Product = require('../models/Product');
  const beforeCount = await Product.countDocuments();
  console.log(`📊 Products in DB before seeding: ${beforeCount}`);
  console.log(`📋 Total queries to run: ${SEED_QUERIES.length}`);
  console.log('═'.repeat(50));

  let successCount = 0;
  let failCount = 0;
  let totalCached = 0;

  for (let i = 0; i < SEED_QUERIES.length; i++) {
    const q = SEED_QUERIES[i];
    const progress = `[${i + 1}/${SEED_QUERIES.length}]`;
    
    console.log(`\n${progress} 🔍 Scraping: "${q.slug}" (${q.gender}, ${q.category})`);
    
    try {
      const items = await fetchMyntraLive(q.slug, 50);
      
      if (items && items.length > 0) {
        console.log(`   ✅ Got ${items.length} products`);
        await autoCacheProducts(items, q.slug, q.gender, q.category);
        successCount++;
        totalCached += items.length;
      } else {
        console.log(`   ⚠️ No results for "${q.slug}"`);
        failCount++;
      }
    } catch (err) {
      console.log(`   ❌ Error: ${err.message}`);
      failCount++;
    }

    // Gentle delay between requests (1.5-3s randomized)
    const waitMs = 1500 + Math.random() * 1500;
    await delay(waitMs);
  }

  const afterCount = await Product.countDocuments();
  const newProducts = afterCount - beforeCount;

  console.log('\n' + '═'.repeat(50));
  console.log('🎉 Seeding Complete!');
  console.log(`   ✅ Successful queries: ${successCount}/${SEED_QUERIES.length}`);
  console.log(`   ❌ Failed queries: ${failCount}/${SEED_QUERIES.length}`);
  console.log(`   📦 Total items scraped: ${totalCached}`);
  console.log(`   🆕 New products added: ${newProducts}`);
  console.log(`   📊 Total products in DB: ${afterCount}`);
  console.log('═'.repeat(50));

  await mongoose.disconnect();
  console.log('✅ Disconnected from MongoDB');
}

seedDatabase().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
