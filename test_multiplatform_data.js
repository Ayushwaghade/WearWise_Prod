const axios = require('axios');
const fs = require('fs');
const path = require('path');

const OUTPUT_DIR = __dirname;
const delay = ms => new Promise(res => setTimeout(res, ms));

// Single request per site, full browser headers, no repeated calls
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'en-IN,en;q=0.9',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Encoding': 'gzip, deflate, br',
  'Connection': 'keep-alive',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Upgrade-Insecure-Requests': '1'
};

// ============================================================
// 1. AJIO
// ============================================================
async function scrapeAjio() {
  console.log('\n========================================');
  console.log('📡 [AJIO] Fetching men casual shirts...');
  console.log('========================================');

  try {
    // Ajio uses an internal API that returns JSON directly
    const url = 'https://www.ajio.com/api/category/83?currentPage=0&pageSize=5&format=json&query=%3Arelevance%3Abricksubtype%3AShirts&curated=true&gridColumns=3';
    const response = await axios.get(url, {
      timeout: 15000,
      headers: {
        ...HEADERS,
        'Referer': 'https://www.ajio.com/men-shirts/c/83',
      }
    });

    const data = response.data;
    const products = data?.products || [];
    
    if (products.length === 0) {
      console.log('❌ [AJIO] No products found in API response.');
      console.log('   Response keys:', Object.keys(data || {}));
      // Save raw response for analysis
      fs.writeFileSync(path.join(OUTPUT_DIR, 'ajio_raw_response.json'), JSON.stringify(data, null, 2), 'utf-8');
      console.log('   Saved raw response to ajio_raw_response.json for analysis');
      return;
    }

    const sample = products.slice(0, 5);
    console.log(`✅ [AJIO] Got ${products.length} products. Saving first ${sample.length}.`);
    console.log('\n📋 ALL KEYS on first product:', Object.keys(sample[0]).join(', '));
    
    fs.writeFileSync(path.join(OUTPUT_DIR, 'ajio_sample_data.json'), JSON.stringify(sample, null, 2), 'utf-8');
    console.log('💾 Saved to ajio_sample_data.json');

    // Print summary
    sample.forEach((p, i) => {
      console.log(`\n--- AJIO Product ${i + 1} ---`);
      console.log(`  Name:       ${p.name || p.fnlColorVariantData?.productName || 'N/A'}`);
      console.log(`  Brand:      ${p.brandName || p.fnlColorVariantData?.brandName || 'N/A'}`);
      console.log(`  Price:      ₹${p.price?.value || p.wasPriceData?.value || 'N/A'}`);
      console.log(`  MRP:        ₹${p.wasPriceData?.value || 'N/A'}`);
      console.log(`  Discount:   ${p.discountPercent || p.discount || 'N/A'}`);
      console.log(`  Color:      ${p.fnlColorVariantData?.colorGroup || p.color || 'N/A'}`);
      console.log(`  Image:      ${p.images?.[0]?.url || p.url || 'N/A'}`);
    });
  } catch (err) {
    console.error(`❌ [AJIO] Failed: ${err.message}`);
    if (err.response) {
      console.log(`   Status: ${err.response.status}`);
    }
  }
}

// ============================================================
// 2. MEESHO (HTML + __NEXT_DATA__)
// ============================================================
async function scrapeMeesho() {
  console.log('\n========================================');
  console.log('📡 [MEESHO] Fetching men shirts...');
  console.log('========================================');

  try {
    const url = 'https://www.meesho.com/men-shirts/pl/7mz';
    const response = await axios.get(url, {
      timeout: 15000,
      headers: {
        ...HEADERS,
        'Referer': 'https://www.meesho.com/',
      }
    });

    const html = response.data;
    
    // Try __NEXT_DATA__ extraction (Meesho is a Next.js app)
    const nextDataMarker = '<script id="__NEXT_DATA__" type="application/json">';
    const startIdx = html.indexOf(nextDataMarker);
    
    if (startIdx === -1) {
      console.log('❌ [MEESHO] __NEXT_DATA__ not found in page source.');
      
      // Try to find any JSON data in the page
      const scriptRegex = /window\.__INITIAL_STATE__\s*=\s*({.*?});/s;
      const match = html.match(scriptRegex);
      if (match) {
        console.log('   Found __INITIAL_STATE__ instead, parsing...');
        const state = JSON.parse(match[1]);
        fs.writeFileSync(path.join(OUTPUT_DIR, 'meesho_raw_response.json'), JSON.stringify(state, null, 2).substring(0, 50000), 'utf-8');
      } else {
        // Save a snippet of HTML to analyze the structure
        fs.writeFileSync(path.join(OUTPUT_DIR, 'meesho_raw_response.html'), html.substring(0, 30000), 'utf-8');
        console.log('   Saved first 30KB of HTML to meesho_raw_response.html for analysis');
      }
      return;
    }

    const jsonStart = startIdx + nextDataMarker.length;
    const jsonEnd = html.indexOf('</script>', jsonStart);
    const nextData = JSON.parse(html.substring(jsonStart, jsonEnd));

    // Navigate into the Next.js data structure to find products
    const pageProps = nextData?.props?.pageProps;
    const catalogData = pageProps?.initialCatalogData || pageProps?.catalogData || pageProps;
    
    fs.writeFileSync(path.join(OUTPUT_DIR, 'meesho_sample_data.json'), JSON.stringify(catalogData, null, 2).substring(0, 80000), 'utf-8');
    console.log('💾 Saved page data to meesho_sample_data.json');
    console.log('📋 Top-level keys:', Object.keys(pageProps || nextData?.props || {}).join(', '));

    // Try to extract products
    let products = [];
    if (catalogData?.productList) products = catalogData.productList;
    else if (catalogData?.catalogs) products = catalogData.catalogs;
    else if (Array.isArray(catalogData)) products = catalogData;

    if (products.length > 0) {
      const sample = products.slice(0, 5);
      console.log(`✅ [MEESHO] Found ${products.length} products. Keys: ${Object.keys(sample[0]).join(', ')}`);
      
      sample.forEach((p, i) => {
        console.log(`\n--- MEESHO Product ${i + 1} ---`);
        console.log(`  Name:       ${p.name || p.product_name || 'N/A'}`);
        console.log(`  Price:      ₹${p.price || p.min_catalog_price || 'N/A'}`);
        console.log(`  MRP:        ₹${p.mrp || p.min_product_price || 'N/A'}`);
        console.log(`  Rating:     ${p.rating || p.catalog_reviews_summary?.average_rating || 'N/A'}`);
        console.log(`  Image:      ${p.image || p.product_images?.[0]?.url || 'N/A'}`);
      });
    } else {
      console.log('⚠️ [MEESHO] Could not locate product array in __NEXT_DATA__.');
    }
  } catch (err) {
    console.error(`❌ [MEESHO] Failed: ${err.message}`);
    if (err.response) {
      console.log(`   Status: ${err.response.status}`);
    }
  }
}

// ============================================================
// 3. FLIPKART (Search API)
// ============================================================
async function scrapeFlipkart() {
  console.log('\n========================================');
  console.log('📡 [FLIPKART] Fetching men casual shirts...');
  console.log('========================================');

  try {
    const url = 'https://www.flipkart.com/mens-shirts/pr?sid=clo,wsh&otracker=categorytree&p%5B%5D=facets.ideal_for%255B%255D%3DMen';
    const response = await axios.get(url, {
      timeout: 15000,
      headers: {
        ...HEADERS,
        'Referer': 'https://www.flipkart.com/',
      }
    });

    const html = response.data;

    // Flipkart embeds data in a pageDataV4 script
    const marker = 'window.__FLIPKART_PAGE_DATA__';
    const altMarker = 'pageDataV4';
    
    let dataFound = false;

    // Try pageDataV4 in script tags
    if (html.includes(marker)) {
      const start = html.indexOf(marker);
      const scriptEnd = html.indexOf('</script>', start);
      let jsonStr = html.substring(start, scriptEnd);
      jsonStr = jsonStr.substring(jsonStr.indexOf('=') + 1).trim();
      if (jsonStr.endsWith(';')) jsonStr = jsonStr.slice(0, -1);
      
      try {
        const data = JSON.parse(jsonStr);
        fs.writeFileSync(path.join(OUTPUT_DIR, 'flipkart_sample_data.json'), JSON.stringify(data, null, 2).substring(0, 80000), 'utf-8');
        console.log('💾 Saved to flipkart_sample_data.json');
        dataFound = true;
      } catch (e) {
        console.log('⚠️ Failed to parse __FLIPKART_PAGE_DATA__');
      }
    }
    
    if (!dataFound) {
      // Try to find product data in the page via NEXT_DATA or other markers
      const nextMarker = '__NEXT_DATA__';
      if (html.includes(nextMarker)) {
        console.log('   Found __NEXT_DATA__, extracting...');
      }
      
      // Save raw HTML snippet for analysis
      fs.writeFileSync(path.join(OUTPUT_DIR, 'flipkart_raw_response.html'), html.substring(0, 40000), 'utf-8');
      console.log('   Saved first 40KB of HTML to flipkart_raw_response.html');
      
      // Check for common markers
      const markers = ['pageDataV4', '__NEXT_DATA__', 'window.__INITIAL_STATE__', 'productData', 'searchResult'];
      markers.forEach(m => {
        if (html.includes(m)) console.log(`   ✅ Found marker: ${m}`);
        else console.log(`   ❌ Missing marker: ${m}`);
      });
    }
  } catch (err) {
    console.error(`❌ [FLIPKART] Failed: ${err.message}`);
    if (err.response) {
      console.log(`   Status: ${err.response.status}`);
    }
  }
}

// ============================================================
// MAIN — Run all with delays between them
// ============================================================
async function main() {
  console.log('🚀 WearWise Multi-Platform Data Probe');
  console.log('   Making exactly 1 request per site.\n');

  await scrapeAjio();
  await delay(3000); // 3s gap between sites

  await scrapeMeesho();
  await delay(3000);

  await scrapeFlipkart();

  console.log('\n========================================');
  console.log('✅ All probes complete. Check JSON files in project root.');
  console.log('========================================');
}

main().catch(err => console.error('❌ Fatal:', err.message));
