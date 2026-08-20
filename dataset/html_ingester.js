const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Directory Configuration
const BASE_DIR = path.join(__dirname, '..');
const DATASET_DIR = __dirname;
const RAW_HTML_DIR = path.join(DATASET_DIR, 'raw_html');
const ARCHIVE_DIR = path.join(DATASET_DIR, 'raw_html_archive');
const RAW_DIR = path.join(DATASET_DIR, 'raw');
const LOGS_DIR = path.join(BASE_DIR, 'logs');
const DB_FALLBACK_PATH = path.join(DATASET_DIR, 'db_fallback.json');
const PROGRESS_PATH = path.join(LOGS_DIR, 'progress.csv');
const FAILED_IMAGES_PATH = path.join(LOGS_DIR, 'failed_images.csv');

// Slot Targets (identifying schema validation constraints)
const VALID_CATEGORIES = ['shirt', 'trouser', 'shoes', 'watch', 'bag', 'ethnic_wear'];
const VALID_GENDERS = ['mens', 'womens', 'unisex'];

// Tracking States
const completedKeys = new Set();
let scrapedProducts = [];

// Ensure folders exist
[RAW_HTML_DIR, ARCHIVE_DIR, RAW_DIR, LOGS_DIR].forEach(dir => {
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
      });
    } catch (err) {
      console.warn('⚠️ Warning: Failed to parse db_fallback.json. Recreating fallback database.', err.message);
    }
  }
}

// Helper: Save item to progress and update file
function markItemCompleted(key, product) {
  completedKeys.add(key);
  fs.appendFileSync(PROGRESS_PATH, `${key},${Date.now()}\n`, 'utf-8');
  scrapedProducts.push(product);
  fs.writeFileSync(DB_FALLBACK_PATH, JSON.stringify(scrapedProducts, null, 2), 'utf-8');
}

// Helper: Image Download with Timeout & Size Validation
async function downloadAndValidateImage(url, filepath, productId, title) {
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

    const buffer = Buffer.from(response.data);
    fs.writeFileSync(filepath, buffer);
    clearTimeout(timeout);

    // Validation step: check file size (must be >= 5KB)
    const stats = fs.statSync(filepath);
    if (stats.size < 5000) {
      console.log(`   └─ ⚠️ Image too small (${stats.size} bytes) - likely broken placeholder. Deleting.`);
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
  const relativePath = path.relative(BASE_DIR, filepath);
  fs.appendFileSync(FAILED_IMAGES_PATH, `"${productId}","${escapedTitle}","${url}","${relativePath}","${errorMsg}"\n`, 'utf-8');
}

/* ==========================================================================
   PLATFORM SELECTORS & PARSERS
   ========================================================================== */

// 1. AMAZON PARSER
function parseAmazon(html) {
  const $ = cheerio.load(html);
  const products = [];
  
  $('div[data-component-type="s-search-result"]').each((i, el) => {
    const asin = $(el).attr('data-asin') || `amz_${i}_${Date.now()}`;
    const title = $(el).find('h2').text().replace(/\s+/g, ' ').trim();
    const priceText = $(el).find('.a-price-whole').first().text().replace(/[^0-9]/g, '');
    const imgUrl = $(el).find('img.s-image').attr('src');
    
    // Find product landing page link
    const href = $(el).find('a[href*="/dp/"]').first().attr('href') || $(el).find('a').first().attr('href');
    
    if (title && priceText && imgUrl) {
      products.push({
        id: asin,
        title,
        price: parseInt(priceText, 10),
        imageUrl: imgUrl,
        productUrl: href ? (href.startsWith('http') ? href : `https://www.amazon.in${href}`) : 'https://www.amazon.in',
        brand: 'Amazon'
      });
    }
  });

  return products;
}

// 2. MYNTRA PARSER
function parseMyntra(html) {
  const products = [];
  const marker = 'window.__myx =';
  const startIndex = html.indexOf(marker);

  if (startIndex === -1) {
    console.error('   ❌ window.__myx bootstrap state missing. Skipping file.');
    return [];
  }

  const scriptSnippet = html.substring(startIndex);
  const endScriptIndex = scriptSnippet.indexOf('</script>');
  if (endScriptIndex === -1) {
    console.error('   ❌ Closing script tag for window.__myx missing.');
    return [];
  }

  let jsonStr = scriptSnippet.substring(0, endScriptIndex).trim();
  jsonStr = jsonStr.substring(jsonStr.indexOf('=') + 1).trim();
  if (jsonStr.endsWith(';')) {
    jsonStr = jsonStr.substring(0, jsonStr.length - 1);
  }

  try {
    const state = JSON.parse(jsonStr);
    const rawProducts = state?.searchData?.results?.products || [];
    
    rawProducts.forEach(p => {
      products.push({
        id: p.productId,
        title: p.productName,
        price: p.price,
        imageUrl: p.searchImage,
        productUrl: `https://www.myntra.com/${p.landingPageUrl}`,
        brand: p.brand || 'Myntra',
        primaryColour: p.primaryColour || null,
        season: p.season || null
      });
    });
  } catch (err) {
    console.error('   ❌ Failed to parse Myntra bootstrap state JSON:', err.message);
  }

  return products;
}

// 3. MEESHO PARSER
function parseMeesho(html) {
  let products = [];
  
  // Method A: Check for NEXT_DATA
  const nextDataMarker = '<script id="__NEXT_DATA__" type="application/json">';
  const nextDataIndex = html.indexOf(nextDataMarker);
  if (nextDataIndex !== -1) {
    try {
      const jsonStr = html.substring(nextDataIndex + nextDataMarker.length).split('</script>')[0].trim();
      const parsed = JSON.parse(jsonStr);
      
      const searchResults = parsed?.props?.pageProps?.initialState?.search?.searchData?.products || 
                            parsed?.props?.pageProps?.initialState?.catalogList?.catalogs || [];
      if (searchResults && searchResults.length > 0) {
        products = searchResults.map(p => ({
          id: p.id || p.catalog_id,
          title: p.name || p.title,
          price: Math.round(p.price || p.mrp || 499),
          imageUrl: p.images && p.images[0] ? p.images[0] : p.image || p.cover_image,
          productUrl: p.share_url || `https://www.meesho.com/s/product/${p.id || p.catalog_id}`,
          brand: 'Meesho'
        }));
      }
    } catch (e) {
      // Ignore, fall back to cheerio
    }
  }

  // Method B: Cheerio Fallback
  if (products.length === 0) {
    const $ = cheerio.load(html);
    $('a[href*="/p/"]').each((i, el) => {
      const href = $(el).attr('href');
      const titleEl = $(el).find('p[class*="ProductTitle"]') || $(el).find('p').first();
      const priceEl = $(el).find('h5[class*="ProductPrice"]') || $(el).find('h5');
      const imgEl = $(el).find('img').first();

      if (titleEl.length && priceEl.length && imgEl.length) {
        const titleText = titleEl.text().trim();
        const priceText = priceEl.text().replace(/[^0-9]/g, '');
        const imgUrl = imgEl.attr('src');

        if (titleText && priceText && imgUrl) {
          products.push({
            id: href.split('/').pop() || `meesho_${i}`,
            title: titleText,
            price: parseInt(priceText, 10) || 499,
            imageUrl: imgUrl,
            productUrl: href.startsWith('http') ? href : `https://www.meesho.com${href}`,
            brand: 'Meesho'
          });
        }
      }
    });
  }

  return products;
}

// 4. FLIPKART PARSER
function parseFlipkart(html) {
  const $ = cheerio.load(html);
  const products = [];

  $('div[data-id]').each((i, el) => {
    const dataId = $(el).attr('data-id');
    const title = $(el).find('a[title]').attr('title') || $(el).find('.wR33QC').text() || $(el).find('a').first().text();
    const href = $(el).find('a').first().attr('href');
    const priceText = $(el).find('._30jeq3').text() || $(el).find('.Nx97tz').text();
    const imgUrl = $(el).find('img').first().attr('src');

    if (title && priceText && imgUrl) {
      const cleanPrice = parseInt(priceText.replace(/[^0-9]/g, ''), 10) || 999;
      products.push({
        id: dataId || `fk_${i}_${Date.now()}`,
        title: title.trim(),
        price: cleanPrice,
        imageUrl: imgUrl,
        productUrl: href ? (href.startsWith('http') ? href : `https://www.flipkart.com${href}`) : 'https://www.flipkart.com',
        brand: 'Flipkart'
      });
    }
  });

  return products;
}

// 5. SHOPIFY PARSER (Generic DOM Search Page Scraper)
function parseShopify(html) {
  const $ = cheerio.load(html);
  const products = [];

  // General Shopify product grid selectors
  $('a[href*="/products/"]').each((i, el) => {
    const href = $(el).attr('href');
    const title = $(el).find('.product-card__title, .product-title, h3, p').first().text().trim();
    const priceText = $(el).find('.price, .product-card__price, span').text().replace(/[^0-9]/g, '');
    const imgUrl = $(el).find('img').first().attr('src') || $(el).find('img').first().attr('data-src');

    if (title && priceText && imgUrl) {
      products.push({
        id: href.split('/').pop() || `shop_${i}_${Date.now()}`,
        title,
        price: parseInt(priceText, 10) || 999,
        imageUrl: imgUrl.startsWith('//') ? `https:${imgUrl}` : imgUrl,
        productUrl: href.startsWith('http') ? href : `https://${href.split('/products/')[0]}/products/${href.split('/products/')[1]}`,
        brand: 'Shopify'
      });
    }
  });

  return products;
}

/* ==========================================================================
   ORCHESTRATOR PIPELINE
   ========================================================================== */

async function runIngester() {
  console.log(`\n========================================================`);
  console.log(`📂 Starting WearWise Offline HTML Ingestor`);
  console.log(`========================================================\n`);

  loadCheckpointProgress();

  // Read raw_html directory
  const files = fs.readdirSync(RAW_HTML_DIR).filter(file => file.endsWith('.html'));

  if (files.length === 0) {
    console.log(`💡 No HTML files found in: ${path.relative(BASE_DIR, RAW_HTML_DIR)}`);
    console.log('💡 Save search pages as platform_gender_category_query.html to start.');
    console.log('🏁 Pipeline finished.');
    return;
  }

  console.log(`🔍 Found ${files.length} HTML files ready to ingest.`);

  for (const file of files) {
    const filename = path.basename(file);
    const absolutePath = path.join(RAW_HTML_DIR, file);

    console.log(`\n📦 Processing: "${filename}"`);

    // Parse filename details
    const parts = filename.replace('.html', '').split('_');
    if (parts.length < 3) {
      console.warn(`   ⚠️  Filename violates convention. Expected: platform_gender_category_slug.html. Skipping.`);
      continue;
    }

    const platformName = parts[0].toLowerCase();
    const gender = parts[1].toLowerCase();
    const category = parts[2].toLowerCase();

    // Validations
    if (!VALID_GENDERS.includes(gender)) {
      console.warn(`   ⚠️  Invalid gender "${gender}". Expected: ${VALID_GENDERS.join(', ')}. Skipping.`);
      continue;
    }
    if (!VALID_CATEGORIES.includes(category)) {
      console.warn(`   ⚠️  Invalid category "${category}". Expected: ${VALID_CATEGORIES.join(', ')}. Skipping.`);
      continue;
    }

    // Read HTML
    const html = fs.readFileSync(absolutePath, 'utf-8');
    let parsedProducts = [];

    // Parse based on platform name
    switch (platformName) {
      case 'amazon':
        parsedProducts = parseAmazon(html);
        break;
      case 'myntra':
        parsedProducts = parseMyntra(html);
        break;
      case 'meesho':
        parsedProducts = parseMeesho(html);
        break;
      case 'flipkart':
        parsedProducts = parseFlipkart(html);
        break;
      case 'shopify':
        parsedProducts = parseShopify(html);
        break;
      default:
        console.warn(`   ⚠️  Unknown platform "${platformName}". Defaulting to generic Shopify parsing.`);
        parsedProducts = parseShopify(html);
        break;
    }

    console.log(`   🔍 Parsed ${parsedProducts.length} items from HTML.`);
    
    let addedCount = 0;
    for (const p of parsedProducts) {
      const key = getNormalizedKey(p.title);
      if (completedKeys.has(key)) continue;

      // Ensure valid image URL
      if (!p.imageUrl || p.imageUrl.includes('placeholder') || p.imageUrl.startsWith('data:image')) {
        continue; // skip empty/lazy placeholder images
      }

      // Download and validate image locally
      const itemId = `${platformName}_${p.id}`;
      const relativeImgPath = path.join(gender, category, `${itemId}.jpg`);
      const absoluteImgPath = path.join(RAW_DIR, relativeImgPath);

      // Check size validation inside download
      const imageSuccess = await downloadAndValidateImage(p.imageUrl, absoluteImgPath, p.id, p.title);

      const record = {
        title: p.title,
        price: p.price,
        platform: platformName === 'shopify' ? 'MockStore' : (platformName === 'meesho' ? 'Nykaa Fashion' : (platformName === 'flipkart' ? 'Ajio' : (platformName === 'amazon' ? 'Amazon' : 'Myntra'))),
        category: category,
        gender: gender,
        originalImageUrl: p.imageUrl,
        localImagePath: imageSuccess ? relativeImgPath.replace(/\\/g, '/') : null,
        productUrl: p.productUrl,
        brand: p.brand || platformName,
        metadata: {
          color_primary: p.primaryColour || null,
          season: p.season || null
        }
      };

      markItemCompleted(key, record);
      addedCount++;
    }

    console.log(`   ✅ Ingested ${addedCount} new products.`);

    // Archive the HTML file after successful processing
    const archivePath = path.join(ARCHIVE_DIR, file);
    fs.renameSync(absolutePath, archivePath);
    console.log(`   📦 Archived HTML file to: ${path.relative(BASE_DIR, archivePath)}`);
  }

  console.log(`\n========================================================`);
  console.log(`🏁 Ingestion Complete!`);
  console.log(`📝 Total products collected in fallback: ${scrapedProducts.length}`);
  console.log(`========================================================\n`);
}

runIngester().catch(err => console.error('❌ Ingester Fatal Error:', err));
