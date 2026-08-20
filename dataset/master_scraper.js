const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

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

// Slot Targets Configuration (baseline totals)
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

// Rotating request headers configuration (to mimic browser sessions)
const userAgents = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/120.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36 Edge/119.0.0.0'
];

let sessionRequestCount = 0;
let currentAxios = null;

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

// Helper: Rotate HTTP Client Session to mimic real browsers
function getBrowserAxios() {
  sessionRequestCount++;
  if (!currentAxios || sessionRequestCount > 50) {
    if (currentAxios) {
      console.log('🔄 Rotating Scraping Session to bypass IP tracking...');
    }
    sessionRequestCount = 1;
    const randomUserAgent = userAgents[Math.floor(Math.random() * userAgents.length)];
    currentAxios = axios.create({
      timeout: 15000,
      headers: {
        'User-Agent': randomUserAgent,
        'Accept-Language': 'en-IN,en;q=0.9,en-US;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Referer': 'https://www.myntra.com/',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Connection': 'keep-alive',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Upgrade-Insecure-Requests': '1'
      }
    });
  }
  return currentAxios;
}

// Helper: Image Download with Timeout & Size Validation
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
        'User-Agent': userAgents[Math.floor(Math.random() * userAgents.length)]
      }
    });

    fs.writeFileSync(filepath, Buffer.from(response.data));
    clearTimeout(timeout);
    
    // Validation check: ensure downloaded image size is >= 5KB
    const stats = fs.statSync(filepath);
    if (stats.size < 5000) {
      console.log(`   └─ ⚠️ Image too small (${stats.size} bytes) - deleting placeholder`);
      fs.unlinkSync(filepath);
      
      // Log as failure
      logImageFailure(productId, title, url, filepath, `Broken placeholder (File size: ${stats.size} bytes)`);
      return false;
    }
    
    return true;
  } catch (err) {
    clearTimeout(timeout);
    const errMsg = err.message || 'Timeout/Aborted';
    console.warn(`   └─ ⚠️ Image download failed for [${productId}] "${title.substring(0, 25)}": ${errMsg}`);
    
    // Log failure
    logImageFailure(productId, title, url, filepath, errMsg);
    return false;
  }
}

// Helper: Log image failure to failed_images.csv
function logImageFailure(productId, title, url, filepath, errorMsg) {
  const escapedTitle = title.replace(/"/g, '""');
  fs.appendFileSync(FAILED_IMAGES_PATH, `"${productId}","${escapedTitle}","${url}","${path.relative(BASE_DIR, filepath)}","${errorMsg}"\n`, 'utf-8');
}

// Helper: Print Slot summary
function printSlotSummary() {
  console.log('\n📊 Slot Tracker Progress Status:');
  Object.keys(SLOT_TARGETS).forEach(slotKey => {
    const s = SLOT_TARGETS[slotKey];
    const percentage = Math.min(100, Math.round((s.collected / s.target) * 100));
    console.log(`  - [${slotKey.toUpperCase()}]: ${s.collected}/${s.target} collected (${percentage}%)`);
  });
  console.log('');
}

const delay = ms => new Promise(res => setTimeout(res, ms));

/* ==========================================================================
   MYNTRA SCRAPER ENGINE
   ========================================================================== */

async function scrapeMyntraSlot(slotKey, searchQuery, targetCount) {
  console.log(`📡 [MYNTRA] Scraping slot: ${slotKey} with query: "${searchQuery}"`);
  const slot = SLOT_TARGETS[slotKey];
  const axiosClient = getBrowserAxios();
  let page = 1;
  let collectedInSlot = 0;

  // Enforce duplicate safety check before and during loop
  while (slot.collected < slot.target && collectedInSlot < targetCount) {
    // CAP: 5 pages max per query to avoid recycled pages
    if (page > 5) {
      console.log(`   💡 [MYNTRA] Reached max page cap (5). Stopping query pagination.`);
      break;
    }

    const url = `https://www.myntra.com/${searchQuery}?p=${page}`;
    console.log(`   [Page ${page}] Fetching: ${url}`);

    try {
      const response = await axiosClient.get(url);
      const html = response.data;
      const marker = 'window.__myx =';
      const startIndex = html.indexOf(marker);

      if (startIndex === -1) {
        console.error(`   ❌ [MYNTRA] window.__myx bootstrap state missing. Blocked or page structure changed.`);
        break;
      }

      const scriptSnippet = html.substring(startIndex);
      const endScriptIndex = scriptSnippet.indexOf('</script>');
      if (endScriptIndex === -1) {
        console.error(`   ❌ [MYNTRA] Closing script tag missing.`);
        break;
      }

      let jsonStr = scriptSnippet.substring(0, endScriptIndex).trim();
      jsonStr = jsonStr.substring(jsonStr.indexOf('=') + 1).trim();
      if (jsonStr.endsWith(';')) {
        jsonStr = jsonStr.substring(0, jsonStr.length - 1);
      }

      const state = JSON.parse(jsonStr);
      const products = state?.searchData?.results?.products || [];

      if (products.length === 0) {
        console.log(`   💡 [MYNTRA] No products found on this page. Ending query scraping.`);
        break;
      }

      console.log(`   🔍 [MYNTRA] Found ${products.length} products on page.`);
      
      let newItemsFound = 0;
      for (const p of products) {
        if (slot.collected >= slot.target || collectedInSlot >= targetCount) break;

        const key = getNormalizedKey(p.productName);
        if (completedKeys.has(key)) continue;

        // Determine correct subfolder name for raw image download
        const itemId = `myntra_${p.productId}`;
        const relativeImgPath = path.join(slot.gender, slot.category, `${itemId}.jpg`);
        const absoluteImgPath = path.join(RAW_DIR, relativeImgPath);

        let imageSuccess = false;
        if (p.searchImage) {
          imageSuccess = await downloadImage(p.searchImage, absoluteImgPath, p.productId, p.productName);
        }

        const newProduct = {
          title: p.productName,
          price: p.price,
          platform: 'Myntra',
          category: slot.category,
          gender: slot.gender,
          originalImageUrl: p.searchImage,
          localImagePath: imageSuccess ? relativeImgPath.replace(/\\/g, '/') : null,
          productUrl: `https://www.myntra.com/${p.landingPageUrl}`,
          brand: p.brand || 'Myntra',
          metadata: {
            color_primary: p.primaryColour || null,
            season: p.season || null
          }
        };

        markItemCompleted(key, newProduct);
        slot.collected++;
        collectedInSlot++;
        newItemsFound++;
      }

      console.log(`   ✅ [MYNTRA] Added ${newItemsFound} new items to slot ${slotKey}.`);

      if (newItemsFound === 0) {
        console.log(`   💡 [MYNTRA] Page only contains duplicates. Stopping pagination.`);
        break;
      }

      page++;
      console.log('   ⏳ Throttling for 5 seconds (Myntra)...');
      await delay(5000);

    } catch (err) {
      console.error(`   ❌ [MYNTRA] Request Error on page ${page}:`, err.message);
      break;
    }
  }
}

/* ==========================================================================
   ORCHESTRATOR MAIN LOOP
   ========================================================================== */

async function main() {
  console.log(`\n========================================================`);
  console.log(`📂 Starting WearWise Myntra-Only Scraper`);
  if (isDryRun) {
    console.log(`🧪 DRY RUN MODE ACTIVE — Slot Targets set to 5 items each.`);
  }
  console.log(`========================================================\n`);

  loadCheckpointProgress();

  // Define Myntra queries and targets per slot (125 narrow queries total)
  const myntraCrawls = [
    // 1. MENS_TOPWEAR (Target: 600)
    { slot: 'mens_topwear', query: 'men-shirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-casual-shirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-formal-shirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-linen-shirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-oversized-shirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-tshirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-graphic-tshirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-polo-tshirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-printed-tshirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-sweatshirts', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-hoodies', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-jackets', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-denim-jackets', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-blazers', count: isDryRun ? 5 : 40 },
    { slot: 'mens_topwear', query: 'men-sweaters', count: isDryRun ? 5 : 40 },

    // 2. MENS_BOTTOMWEAR (Target: 450)
    { slot: 'mens_bottomwear', query: 'men-jeans', count: isDryRun ? 5 : 45 },
    { slot: 'mens_bottomwear', query: 'men-slim-fit-jeans', count: isDryRun ? 5 : 45 },
    { slot: 'mens_bottomwear', query: 'men-trousers', count: isDryRun ? 5 : 45 },
    { slot: 'mens_bottomwear', query: 'men-formal-trousers', count: isDryRun ? 5 : 45 },
    { slot: 'mens_bottomwear', query: 'men-chinos', count: isDryRun ? 5 : 45 },
    { slot: 'mens_bottomwear', query: 'men-shorts', count: isDryRun ? 5 : 45 },
    { slot: 'mens_bottomwear', query: 'men-cargo-shorts', count: isDryRun ? 5 : 45 },
    { slot: 'mens_bottomwear', query: 'men-track-pants', count: isDryRun ? 5 : 45 },
    { slot: 'mens_bottomwear', query: 'men-joggers', count: isDryRun ? 5 : 45 },
    { slot: 'mens_bottomwear', query: 'men-cargo-pants', count: isDryRun ? 5 : 45 },

    // 3. MENS_FOOTWEAR (Target: 450)
    { slot: 'mens_footwear', query: 'men-sneakers', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-casual-shoes', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-formal-shoes', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-loafers', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-sandals', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-sports-shoes', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-running-shoes', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-boots', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-kolhapuri-sandals', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-moccasins', count: isDryRun ? 5 : 38 },
    { slot: 'mens_footwear', query: 'men-slip-on-shoes', count: isDryRun ? 5 : 37 },
    { slot: 'mens_footwear', query: 'men-derby-shoes', count: isDryRun ? 5 : 37 },

    // 4. MENS_ACCESSORIES (Target: 300)
    { slot: 'mens_accessories', query: 'men-watches', count: isDryRun ? 5 : 30 },
    { slot: 'mens_accessories', query: 'men-analog-watches', count: isDryRun ? 5 : 30 },
    { slot: 'mens_accessories', query: 'men-digital-watches', count: isDryRun ? 5 : 30 },
    { slot: 'mens_accessories', query: 'men-sunglasses', count: isDryRun ? 5 : 30 },
    { slot: 'mens_accessories', query: 'men-belts', count: isDryRun ? 5 : 30 },
    { slot: 'mens_accessories', query: 'men-leather-belts', count: isDryRun ? 5 : 30 },
    { slot: 'mens_accessories', query: 'men-wallets', count: isDryRun ? 5 : 30 },
    { slot: 'mens_accessories', query: 'men-caps', count: isDryRun ? 5 : 30 },
    { slot: 'mens_accessories', query: 'men-bags', count: isDryRun ? 5 : 30 },
    { slot: 'mens_accessories', query: 'men-backpacks', count: isDryRun ? 5 : 30 },

    // 5. WOMENS_TOPWEAR (Target: 600)
    { slot: 'womens_topwear', query: 'women-tops', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-casual-tops', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-crop-tops', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-blouses', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-shirts', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-tshirts', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-sweatshirts', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-hoodies', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-jackets', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-shrugs', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-sweaters', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-tank-tops', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-tube-tops', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-off-shoulder-tops', count: isDryRun ? 5 : 40 },
    { slot: 'womens_topwear', query: 'women-peplum-tops', count: isDryRun ? 5 : 40 },

    // 6. WOMENS_BOTTOMWEAR (Target: 450)
    { slot: 'womens_bottomwear', query: 'women-jeans', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-skinny-jeans', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-trousers', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-skirts', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-mini-skirts', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-midi-skirts', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-palazzos', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-shorts', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-leggings', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-track-pants', count: isDryRun ? 5 : 38 },
    { slot: 'womens_bottomwear', query: 'women-joggers', count: isDryRun ? 5 : 37 },
    { slot: 'womens_bottomwear', query: 'women-culottes', count: isDryRun ? 5 : 37 },

    // 7. WOMENS_FOOTWEAR (Target: 450)
    { slot: 'womens_footwear', query: 'women-heels', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-block-heels', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-stilettos', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-wedges', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-flats', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-sandals', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-kolhapuri', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-sneakers', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-boots', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-mules', count: isDryRun ? 5 : 38 },
    { slot: 'womens_footwear', query: 'women-ballet-flats', count: isDryRun ? 5 : 37 },
    { slot: 'womens_footwear', query: 'women-platforms', count: isDryRun ? 5 : 37 },

    // 8. WOMENS_ACCESSORIES (Target: 400)
    { slot: 'womens_accessories', query: 'women-handbags', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-tote-bags', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-sling-bags', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-clutches', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-backpacks', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-watches', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-sunglasses', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-jewelry', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-necklaces', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-earrings', count: isDryRun ? 5 : 31 },
    { slot: 'womens_accessories', query: 'women-belts', count: isDryRun ? 5 : 30 },
    { slot: 'womens_accessories', query: 'women-scarves', count: isDryRun ? 5 : 30 },
    { slot: 'womens_accessories', query: 'women-hair-accessories', count: isDryRun ? 5 : 30 },

    // 9. ETHNIC_MENS (Target: 350)
    { slot: 'ethnic_mens', query: 'men-kurtas', count: isDryRun ? 5 : 32 },
    { slot: 'ethnic_mens', query: 'men-cotton-kurtas', count: isDryRun ? 5 : 32 },
    { slot: 'ethnic_mens', query: 'men-nehru-jackets', count: isDryRun ? 5 : 32 },
    { slot: 'ethnic_mens', query: 'men-sherwanis', count: isDryRun ? 5 : 32 },
    { slot: 'ethnic_mens', query: 'men-ethnic-jackets', count: isDryRun ? 5 : 32 },
    { slot: 'ethnic_mens', query: 'men-pathani-suits', count: isDryRun ? 5 : 32 },
    { slot: 'ethnic_mens', query: 'men-dhotis', count: isDryRun ? 5 : 32 },
    { slot: 'ethnic_mens', query: 'men-mundus', count: isDryRun ? 5 : 32 },
    { slot: 'ethnic_mens', query: 'men-churidars', count: isDryRun ? 5 : 32 },
    { slot: 'ethnic_mens', query: 'men-ethnic-sets', count: isDryRun ? 5 : 31 },
    { slot: 'ethnic_mens', query: 'men-bandhgala', count: isDryRun ? 5 : 31 },

    // 10. ETHNIC_WOMENS (Target: 500)
    { slot: 'ethnic_womens', query: 'women-kurtas', count: isDryRun ? 5 : 34 },
    { slot: 'ethnic_womens', query: 'women-kurta-sets', count: isDryRun ? 5 : 34 },
    { slot: 'ethnic_womens', query: 'women-salwar-suits', count: isDryRun ? 5 : 34 },
    { slot: 'ethnic_womens', query: 'sarees', count: isDryRun ? 5 : 34 },
    { slot: 'ethnic_womens', query: 'silk-sarees', count: isDryRun ? 5 : 34 },
    { slot: 'ethnic_womens', query: 'chiffon-sarees', count: isDryRun ? 5 : 34 },
    { slot: 'ethnic_womens', query: 'lehengas', count: isDryRun ? 5 : 34 },
    { slot: 'ethnic_womens', query: 'bridal-lehengas', count: isDryRun ? 5 : 34 },
    { slot: 'ethnic_womens', query: 'women-anarkali-suits', count: isDryRun ? 5 : 33 },
    { slot: 'ethnic_womens', query: 'women-palazzos-ethnic', count: isDryRun ? 5 : 33 },
    { slot: 'ethnic_womens', query: 'dupattas', count: isDryRun ? 5 : 33 },
    { slot: 'ethnic_womens', query: 'women-ethnic-dresses', count: isDryRun ? 5 : 33 },
    { slot: 'ethnic_womens', query: 'women-indo-western', count: isDryRun ? 5 : 33 },
    { slot: 'ethnic_womens', query: 'women-kaftans', count: isDryRun ? 5 : 33 },
    { slot: 'ethnic_womens', query: 'women-sharara-sets', count: isDryRun ? 5 : 33 }
  ];

  try {
    for (const c of myntraCrawls) {
      if (SLOT_TARGETS[c.slot].collected >= SLOT_TARGETS[c.slot].target) {
        console.log(`⏭️ Skipping query "${c.query}" for slot ${c.slot} (Slot already full: ${SLOT_TARGETS[c.slot].collected}/${SLOT_TARGETS[c.slot].target})`);
        continue;
      }
      await scrapeMyntraSlot(c.slot, c.query, c.count);
      printSlotSummary();
      
      // Heartbeat pause between queries to avoid request throttling
      console.log('   ⏳ Throttling for 8 seconds (Myntra Query delay)...');
      await delay(8000);
    }
  } catch (err) {
    console.error('❌ Scraper Loop Exception:', err.message);
  }

  console.log(`\n========================================================`);
  console.log(`🏁 WearWise Bulk Scraping Phase Completed!`);
  console.log(`📝 Total products collected in fallback: ${scrapedProducts.length}`);
  console.log(`📂 Progress checkpoint log: ${path.relative(BASE_DIR, PROGRESS_PATH)}`);
  console.log(`📂 Failed image log: ${path.relative(BASE_DIR, FAILED_IMAGES_PATH)}`);
  console.log(`========================================================\n`);
}

main().catch(err => console.error('❌ Master Scraper Fatal Error:', err));
