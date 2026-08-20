const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Read command line arguments
const isDryRun = process.argv.includes('--dry-run');

// Directory Configuration
const BASE_DIR = path.join(__dirname, '..');
const DATASET_DIR = __dirname;
const LOGS_DIR = path.join(BASE_DIR, 'logs');
const RAW_DIR = path.join(DATASET_DIR, 'raw');
const DB_FALLBACK_PATH = path.join(DATASET_DIR, 'db_fallback.json');
const PROGRESS_PATH = path.join(LOGS_DIR, 'progress.csv');
const FAILED_IMAGES_PATH = path.join(LOGS_DIR, 'failed_images.csv');

// Slot Targets Configuration (identical to master scraper)
const SLOT_TARGETS = {
  mens_topwear: { target: isDryRun ? 5 : 600, collected: 0, category: 'shirt', gender: 'mens' },
  mens_bottomwear: { target: isDryRun ? 5 : 450, collected: 0, category: 'trouser', gender: 'mens' },
  mens_footwear: { target: isDryRun ? 5 : 450, collected: 0, category: 'shoes', gender: 'mens' },
  mens_accessories: { target: isDryRun ? 5 : 300, collected: 0, category: 'watch', gender: 'mens' },
  womens_topwear: { target: isDryRun ? 5 : 600, collected: 0, category: 'shirt', gender: 'womens' },
  womens_bottomwear: { target: isDryRun ? 5 : 450, collected: 0, category: 'trouser', gender: 'womens' },
  womens_footwear: { target: isDryRun ? 5 : 450, collected: 0, category: 'shoes', gender: 'womens' },
  womens_accessories: { target: isDryRun ? 5 : 400, collected: 0, category: 'bag', gender: 'womens' },
  ethnic_mens: { target: isDryRun ? 5 : 350, collected: 0, category: 'ethnic_wear', gender: 'mens' },
  ethnic_womens: { target: isDryRun ? 5 : 500, collected: 0, category: 'ethnic_wear', gender: 'womens' }
};

// Global Tracking States
const completedKeys = new Set();
let scrapedProducts = [];

// Ensure directories exist
[LOGS_DIR, RAW_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Helper: Normalized deduplication key
function getNormalizedKey(title) {
  if (!title) return '';
  return title.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 40);
}

// Helper: Setup CSV files
function initializeCSVFiles() {
  if (!fs.existsSync(PROGRESS_PATH)) {
    fs.writeFileSync(PROGRESS_PATH, 'key,timestamp\n', 'utf-8');
  }
  if (!fs.existsSync(FAILED_IMAGES_PATH)) {
    fs.writeFileSync(FAILED_IMAGES_PATH, 'productId,title,url,localPath,error\n', 'utf-8');
  }
}

// Helper: Load checkpoint progress
function loadCheckpointProgress() {
  initializeCSVFiles();
  
  // Load from progress.csv
  const progressContent = fs.readFileSync(PROGRESS_PATH, 'utf-8');
  const lines = progressContent.split('\n').slice(1);
  lines.forEach(line => {
    const key = line.split(',')[0].trim();
    if (key) completedKeys.add(key);
  });

  // Load existing db_fallback.json
  if (fs.existsSync(DB_FALLBACK_PATH)) {
    try {
      scrapedProducts = JSON.parse(fs.readFileSync(DB_FALLBACK_PATH, 'utf-8'));
      console.log(`💾 Loaded ${scrapedProducts.length} existing products from db_fallback.json.`);
      
      scrapedProducts.forEach(p => {
        const key = getNormalizedKey(p.title);
        if (key) completedKeys.add(key);
        
        // Find matching slot to increment counter
        const slotKey = getSlotKey(p.category, p.gender);
        if (slotKey && SLOT_TARGETS[slotKey]) {
          SLOT_TARGETS[slotKey].collected++;
        }
      });
      printSlotSummary();
    } catch (err) {
      console.warn('⚠️ Warning: Failed to parse db_fallback.json. Recreating fallback database.', err.message);
    }
  }
}

// Helper: Identify slot key
function getSlotKey(category, gender) {
  if (category === 'ethnic_wear') {
    return gender === 'mens' ? 'ethnic_mens' : 'ethnic_womens';
  }
  if (category === 'shirt') {
    return gender === 'mens' ? 'mens_topwear' : 'womens_topwear';
  }
  if (category === 'trouser') {
    return gender === 'mens' ? 'mens_bottomwear' : 'womens_bottomwear';
  }
  if (category === 'shoes') {
    return gender === 'mens' ? 'mens_footwear' : 'womens_footwear';
  }
  if (category === 'watch' || category === 'bag') {
    return gender === 'mens' ? 'mens_accessories' : 'womens_accessories';
  }
  return null;
}

// Helper: Save item to progress and update file
function markItemCompleted(key, product) {
  completedKeys.add(key);
  fs.appendFileSync(PROGRESS_PATH, `${key},${Date.now()}\n`, 'utf-8');
  scrapedProducts.push(product);
  fs.writeFileSync(DB_FALLBACK_PATH, JSON.stringify(scrapedProducts, null, 2), 'utf-8');
}

// Helper: Image Download with Timeout
async function downloadImage(url, filepath, productId, title) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout
  
  const dir = path.dirname(filepath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  try {
    const response = await axios({
      url,
      method: 'GET',
      responseType: 'arraybuffer',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    fs.writeFileSync(filepath, Buffer.from(response.data));
    clearTimeout(timeout);
    return true;
  } catch (err) {
    clearTimeout(timeout);
    const errMsg = err.message || 'Timeout/Aborted';
    console.warn(`   └─ ⚠️ Image download failed for [${productId}] "${title.substring(0, 25)}": ${errMsg}`);
    
    const escapedTitle = title.replace(/"/g, '""');
    fs.appendFileSync(FAILED_IMAGES_PATH, `"${productId}","${escapedTitle}","${url}","${path.relative(BASE_DIR, filepath)}","${errMsg}"\n`, 'utf-8');
    return false;
  }
}

// Helper: Print Slot summary
function printSlotSummary() {
  console.log('\n📊 Meesho Slot Tracker Progress:');
  Object.keys(SLOT_TARGETS).forEach(slotKey => {
    const s = SLOT_TARGETS[slotKey];
    const percentage = Math.min(100, Math.round((s.collected / s.target) * 100));
    console.log(`  - [${slotKey.toUpperCase()}]: ${s.collected}/${s.target} collected (${percentage}%)`);
  });
  console.log('');
}

const delay = ms => new Promise(res => setTimeout(res, ms));

/* ==========================================================================
   PUPPETEER MEESHO SCRAPER FLOW
   ========================================================================== */

async function scrapeMeeshoSlot(browser, slotKey, query, targetCount) {
  console.log(`📡 [MEESHO-PUPPETEER] Scraping slot: ${slotKey} with query: "${query}"`);
  const slot = SLOT_TARGETS[slotKey];
  let pageNumber = 1;
  let collectedInSlot = 0;

  const page = await browser.newPage();
  
  // Set window size and custom User Agent to look human
  await page.setViewport({ width: 1280, height: 800 });
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36');

  while (slot.collected < slot.target && collectedInSlot < targetCount) {
    const url = `https://www.meesho.com/search?q=${encodeURIComponent(query)}&page=${pageNumber}`;
    console.log(`   [Page ${pageNumber}] Navigating to: ${url}`);

    try {
      // Navigate and wait until network is semi-idle or DOM elements load
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      
      // Let the page execute scripts for a brief moment
      await delay(2000);

      // Attempt to extract window.__NEXT_DATA__ and fallback to DOM scrape inside page context
      const scrapedData = await page.evaluate(() => {
        let products = [];
        let method = '';

        // Method A: Check for NEXT_DATA
        if (window.__NEXT_DATA__) {
          try {
            const state = window.__NEXT_DATA__;
            const searchResults = state?.props?.pageProps?.initialState?.search?.searchData?.products || 
                                  state?.props?.pageProps?.initialState?.catalogList?.catalogs || [];
            
            if (searchResults && searchResults.length > 0) {
              products = searchResults.map(p => ({
                id: p.id || p.catalog_id,
                title: p.name || p.title,
                price: Math.round(p.price || p.mrp || 499),
                image: p.images && p.images[0] ? p.images[0] : p.image || p.cover_image,
                url: p.share_url || `https://www.meesho.com/s/product/${p.id || p.catalog_id}`
              }));
              method = '__NEXT_DATA__ JSON';
            }
          } catch (e) {
            // Ignore
          }
        }

        // Method B: Fallback DOM Elements Parsing
        if (products.length === 0) {
          const links = document.querySelectorAll('a[href*="/p/"]');
          links.forEach((el, index) => {
            const href = el.getAttribute('href');
            
            // Try different class combinations or hierarchy
            const titleEl = el.querySelector('p[class*="ProductTitle"]') || el.querySelector('p');
            const priceEl = el.querySelector('h5[class*="ProductPrice"]') || el.querySelector('h5');
            const imgEl = el.querySelector('img');

            if (titleEl && priceEl && imgEl) {
              const titleText = titleEl.textContent || '';
              const priceText = priceEl.textContent || '499';
              const cleanPrice = parseInt(priceText.replace(/[^0-9]/g, ''), 10) || 499;
              const imgUrl = imgEl.getAttribute('src');

              if (titleText && imgUrl) {
                products.push({
                  id: href.split('/').pop() || `dom_${index}`,
                  title: titleText.trim(),
                  price: cleanPrice,
                  image: imgUrl,
                  url: href.startsWith('http') ? href : `https://www.meesho.com${href}`
                });
              }
            }
          });
          method = 'DOM Scraping (Cheerio-like)';
        }

        return { products, method };
      });

      const { products, method } = scrapedData;

      if (!products || products.length === 0) {
        console.log(`   💡 [MEESHO] No products found or parsed on page ${pageNumber}. Ending query pagination.`);
        break;
      }

      console.log(`   🔍 [MEESHO] Found ${products.length} products on page (Parsed via: ${method})`);
      let newItemsFound = 0;

      for (const p of products) {
        if (slot.collected >= slot.target || collectedInSlot >= targetCount) break;

        const key = getNormalizedKey(p.title);
        if (completedKeys.has(key)) continue;

        // Clean image URL (sometimes meesho serves lazy-loaded dummy images or placeholder first)
        if (p.image && (p.image.includes('placeholder') || p.image.includes('data:image'))) {
          // Skip placeholders to maintain catalog aesthetic quality
          continue;
        }

        const itemId = `meesho_${p.id}`;
        const relativeImgPath = path.join(slot.gender, slot.category, `${itemId}.jpg`);
        const absoluteImgPath = path.join(RAW_DIR, relativeImgPath);

        let imageSuccess = false;
        if (p.image) {
          imageSuccess = await downloadImage(p.image, absoluteImgPath, p.id, p.title);
        }

        const newProduct = {
          title: p.title,
          price: p.price,
          platform: 'Nykaa Fashion', // compatible with schema enum
          category: slot.category,
          gender: slot.gender,
          originalImageUrl: p.image,
          localImagePath: imageSuccess ? relativeImgPath.replace(/\\/g, '/') : null,
          productUrl: p.url,
          brand: 'Meesho',
          metadata: {
            color_primary: null
          }
        };

        markItemCompleted(key, newProduct);
        slot.collected++;
        collectedInSlot++;
        newItemsFound++;
      }

      console.log(`   ✅ [MEESHO] Added ${newItemsFound} new items to slot ${slotKey}.`);

      if (newItemsFound === 0) {
        console.log(`   💡 [MEESHO] Page only contains duplicates. Stopping pagination.`);
        break;
      }

      pageNumber++;
      // Wait between page requests to avoid rate limits
      console.log('   ⏳ Throttling for 5 seconds (Meesho Puppeteer)...');
      await delay(5000);

    } catch (err) {
      console.error(`   ❌ [MEESHO] Error on page ${pageNumber}:`, err.message);
      break;
    }
  }

  await page.close();
}

/* ==========================================================================
   ORCHESTRATOR MAIN LOOP
   ========================================================================== */

async function main() {
  console.log(`\n========================================================`);
  console.log(`📂 Starting Meesho Puppeteer Scraper`);
  if (isDryRun) {
    console.log(`🧪 DRY RUN MODE ACTIVE — Slot Targets set to 5 items each.`);
  }
  console.log(`========================================================\n`);

  loadCheckpointProgress();

  console.log('🚀 Launching Headless Chromium Browser...');
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-web-security'
    ]
  });
  console.log('✅ Browser launched successfully.');

  // Full Meesho crawls per category slot matching master targets
  const meeshoCrawls = [
    { slot: 'ethnic_womens', query: 'kurtis', count: isDryRun ? 5 : 250 },
    { slot: 'ethnic_womens', query: 'sarees', count: isDryRun ? 5 : 250 },
    
    { slot: 'womens_accessories', query: 'women bags', count: isDryRun ? 5 : 200 },
    { slot: 'womens_accessories', query: 'jewellery set', count: isDryRun ? 5 : 200 },
    
    { slot: 'ethnic_mens', query: 'men kurtas', count: isDryRun ? 5 : 350 },
    
    { slot: 'womens_topwear', query: 'women tops', count: isDryRun ? 5 : 300 },
    { slot: 'womens_topwear', query: 'women blouses', count: isDryRun ? 5 : 300 },
    
    { slot: 'womens_bottomwear', query: 'women jeans', count: isDryRun ? 5 : 225 },
    { slot: 'womens_bottomwear', query: 'women palazzos', count: isDryRun ? 5 : 225 },
    
    { slot: 'womens_footwear', query: 'women heels', count: isDryRun ? 5 : 225 },
    { slot: 'womens_footwear', query: 'women flats', count: isDryRun ? 5 : 225 },
    
    { slot: 'mens_topwear', query: 'men tshirts', count: isDryRun ? 5 : 300 },
    { slot: 'mens_topwear', query: 'men shirts', count: isDryRun ? 5 : 300 },
    
    { slot: 'mens_bottomwear', query: 'men jeans', count: isDryRun ? 5 : 225 },
    { slot: 'mens_bottomwear', query: 'men trousers', count: isDryRun ? 5 : 225 },
    
    { slot: 'mens_footwear', query: 'men shoes', count: isDryRun ? 5 : 225 },
    { slot: 'mens_footwear', query: 'men sneakers', count: isDryRun ? 5 : 225 },
    
    { slot: 'mens_accessories', query: 'men watches', count: isDryRun ? 5 : 300 }
  ];

  try {
    for (const c of meeshoCrawls) {
      if (SLOT_TARGETS[c.slot].collected >= SLOT_TARGETS[c.slot].target) {
        console.log(`⏭️ Skipping Meesho query "${c.query}" for slot ${c.slot} (Slot already full: ${SLOT_TARGETS[c.slot].collected}/${SLOT_TARGETS[c.slot].target})`);
        continue;
      }
      await scrapeMeeshoSlot(browser, c.slot, c.query, c.count);
      printSlotSummary();
      
      // Delay between queries
      console.log('   ⏳ Throttling for 8 seconds (Meesho Query delay)...');
      await delay(8000);
    }
  } catch (err) {
    console.error('❌ Scraper Loop Exception:', err.message);
  } finally {
    console.log('🔌 Closing Browser...');
    await browser.close();
  }

  console.log(`\n========================================================`);
  console.log(`🏁 Meesho Scraping Phase Completed!`);
  console.log(`📝 Total products collected in fallback: ${scrapedProducts.length}`);
  console.log(`📂 Progress checkpoint log: ${path.relative(BASE_DIR, PROGRESS_PATH)}`);
  console.log(`📂 Failed image log: ${path.relative(BASE_DIR, FAILED_IMAGES_PATH)}`);
  console.log(`========================================================\n`);
}

main().catch(err => console.error('❌ Meesho Scraper Fatal Error:', err));
