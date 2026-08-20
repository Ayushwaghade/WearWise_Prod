const axios = require('axios');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const delay = ms => new Promise(res => setTimeout(res, ms));

// ============================================================
// 1. AMAZON INDIA
// ============================================================
async function scrapeAmazon() {
  console.log('\n========================================');
  console.log('📡 [AMAZON.IN] Fetching men casual shirts...');
  console.log('========================================');

  try {
    const url = 'https://www.amazon.in/s?k=men+casual+shirts&rh=n%3A1968024031&page=1';
    const response = await axios.get(url, {
      timeout: 20000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Referer': 'https://www.amazon.in/',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'same-origin',
      }
    });

    const html = response.data;
    console.log(`   HTML size: ${(html.length / 1024).toFixed(1)} KB`);

    const $ = cheerio.load(html);

    // Amazon search results are in div[data-component-type="s-search-result"]
    const results = $('div[data-component-type="s-search-result"]');
    console.log(`   Found ${results.length} search result cards.`);

    if (results.length === 0) {
      // Check if we got a captcha page
      if (html.includes('captcha') || html.includes('CAPTCHA')) {
        console.log('   ⚠️ Amazon returned a CAPTCHA page. Blocked.');
      }
      // Save raw HTML for debugging
      fs.writeFileSync(path.join(__dirname, 'amazon_raw.html'), html.substring(0, 50000), 'utf-8');
      console.log('   Saved raw HTML to amazon_raw.html');
      return;
    }

    const products = [];
    results.slice(0, 5).each((i, el) => {
      const $el = $(el);
      const asin = $el.attr('data-asin');
      
      // Title
      const title = $el.find('h2 span').text().trim();
      
      // Price
      const priceWhole = $el.find('.a-price .a-price-whole').first().text().replace(/,/g, '').trim();
      const priceFraction = $el.find('.a-price .a-price-fraction').first().text().trim();
      const price = priceWhole ? parseFloat(priceWhole + '.' + (priceFraction || '00')) : null;
      
      // MRP (strikethrough price)
      const mrpText = $el.find('.a-price.a-text-price .a-offscreen').first().text().replace(/[₹,]/g, '').trim();
      const mrp = mrpText ? parseFloat(mrpText) : null;
      
      // Rating
      const ratingText = $el.find('.a-icon-alt').first().text();
      const rating = ratingText ? parseFloat(ratingText) : null;
      
      // Review count
      const reviewText = $el.find('.a-size-base.s-underline-text').first().text().replace(/,/g, '').trim();
      const reviews = reviewText ? parseInt(reviewText) : null;
      
      // Image
      const image = $el.find('img.s-image').attr('src');
      
      // Product URL
      const productLink = $el.find('h2 a').attr('href');
      const productUrl = productLink ? `https://www.amazon.in${productLink}` : null;
      
      // Brand (sometimes in a separate row)
      const brand = $el.find('.a-size-base-plus.a-color-base').first().text().trim() || 
                     $el.find('span.a-size-base.a-color-secondary').first().text().trim();
      
      // Sizes available
      const sizes = [];
      $el.find('.a-button-inner .a-button-text').each((_, s) => {
        sizes.push($(s).text().trim());
      });

      if (title) {
        products.push({
          asin, title, brand, price, mrp, rating, reviews,
          image, productUrl, sizes: sizes.length > 0 ? sizes : undefined
        });
      }
    });

    fs.writeFileSync(path.join(__dirname, 'amazon_sample_data.json'), JSON.stringify(products, null, 2), 'utf-8');
    console.log(`✅ [AMAZON] Extracted ${products.length} products. Saved to amazon_sample_data.json`);

    products.forEach((p, i) => {
      console.log(`\n--- Amazon Product ${i + 1} ---`);
      console.log(`  ASIN:     ${p.asin}`);
      console.log(`  Title:    ${p.title}`);
      console.log(`  Brand:    ${p.brand || 'N/A'}`);
      console.log(`  Price:    ₹${p.price || 'N/A'} (MRP: ₹${p.mrp || 'N/A'})`);
      console.log(`  Rating:   ${p.rating || 'N/A'} (${p.reviews || 0} reviews)`);
      console.log(`  Image:    ${p.image ? p.image.substring(0, 80) + '...' : 'N/A'}`);
      console.log(`  URL:      ${p.productUrl ? p.productUrl.substring(0, 80) + '...' : 'N/A'}`);
    });

  } catch (err) {
    console.error(`❌ [AMAZON] Failed: ${err.message}`);
    if (err.response) console.log(`   Status: ${err.response.status}`);
  }
}

// ============================================================
// 2. MEESHO (Internal catalog API)
// ============================================================
async function scrapeMeesho() {
  console.log('\n========================================');
  console.log('📡 [MEESHO] Fetching men shirts via API...');
  console.log('========================================');

  try {
    // Meesho's internal search API (used by their frontend)
    const url = 'https://api.meesho.com/api/v1/products/search';
    const response = await axios.post(url, {
      "query": "men casual shirts",
      "page": 1,
      "num": 5,
      "sort": "relevance"
    }, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Origin': 'https://www.meesho.com',
        'Referer': 'https://www.meesho.com/',
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'same-site',
      }
    });

    const data = response.data;
    fs.writeFileSync(path.join(__dirname, 'meesho_sample_data.json'), JSON.stringify(data, null, 2).substring(0, 80000), 'utf-8');
    console.log(`✅ [MEESHO] Got response. Top keys: ${Object.keys(data).join(', ')}`);
    
    const products = data?.catalogs || data?.products || data?.data || [];
    if (products.length > 0) {
      console.log(`   Found ${products.length} products. Keys: ${Object.keys(products[0]).join(', ')}`);
      products.slice(0, 5).forEach((p, i) => {
        console.log(`\n--- Meesho Product ${i + 1} ---`);
        console.log(`  Name:     ${p.name || p.product_name || 'N/A'}`);
        console.log(`  Price:    ₹${p.price || p.min_catalog_price || 'N/A'}`);
        console.log(`  MRP:      ₹${p.mrp || p.min_product_price || 'N/A'}`);
        console.log(`  Rating:   ${p.rating || p.catalog_reviews_summary?.average_rating || 'N/A'}`);
        console.log(`  Image:    ${(p.image || p.product_images?.[0]?.url || 'N/A').substring(0, 80)}`);
      });
    } else {
      console.log('   Response preview:', JSON.stringify(data).substring(0, 500));
    }
  } catch (err) {
    console.error(`❌ [MEESHO API] Failed: ${err.message}`);
    if (err.response) console.log(`   Status: ${err.response.status}`);
    
    // Fallback: try their catalog page with different approach
    console.log('\n   🔄 Trying Meesho catalog page approach...');
    try {
      // Try the GraphQL-like endpoint Meesho uses internally
      const fallbackUrl = 'https://www.meesho.com/api/v1/products/search';
      const fallbackResp = await axios.get('https://www.meesho.com/men-tshirts/pl/7mt', {
        timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-IN,en;q=0.9',
          'Cookie': '_fbp=fb.1; _ga=GA1.1',
        }
      });

      const html = fallbackResp.data;
      console.log(`   Fallback HTML size: ${(html.length / 1024).toFixed(1)} KB`);

      // Try __NEXT_DATA__
      const nextMarker = '<script id="__NEXT_DATA__" type="application/json">';
      const startIdx = html.indexOf(nextMarker);
      if (startIdx !== -1) {
        const jsonStart = startIdx + nextMarker.length;
        const jsonEnd = html.indexOf('</script>', jsonStart);
        const nextData = JSON.parse(html.substring(jsonStart, jsonEnd));
        const catalogs = nextData?.props?.pageProps?.initialCatalogData?.catalogs || 
                         nextData?.props?.pageProps?.catalogData?.catalogs || [];
        
        if (catalogs.length > 0) {
          fs.writeFileSync(path.join(__dirname, 'meesho_sample_data.json'), JSON.stringify(catalogs.slice(0, 5), null, 2), 'utf-8');
          console.log(`   ✅ Found ${catalogs.length} catalogs via __NEXT_DATA__!`);
          console.log(`   Keys: ${Object.keys(catalogs[0]).join(', ')}`);
          catalogs.slice(0, 5).forEach((p, i) => {
            console.log(`\n--- Meesho Product ${i + 1} ---`);
            console.log(JSON.stringify(p, null, 2).substring(0, 400));
          });
        } else {
          console.log('   __NEXT_DATA__ found but no catalogs. pageProps keys:', Object.keys(nextData?.props?.pageProps || {}).join(', '));
          fs.writeFileSync(path.join(__dirname, 'meesho_nextdata.json'), JSON.stringify(nextData?.props?.pageProps, null, 2).substring(0, 50000), 'utf-8');
        }
      } else {
        console.log('   ❌ __NEXT_DATA__ not found in fallback page either.');
      }
    } catch (fallbackErr) {
      console.error(`   ❌ Meesho fallback also failed: ${fallbackErr.message}`);
      if (fallbackErr.response) console.log(`   Status: ${fallbackErr.response.status}`);
    }
  }
}

// ============================================================
// 3. AJIO (HTML page with embedded data)
// ============================================================
async function scrapeAjio() {
  console.log('\n========================================');
  console.log('📡 [AJIO] Fetching men shirts page...');
  console.log('========================================');

  try {
    // Try the regular HTML page instead of the API
    const url = 'https://www.ajio.com/men-shirts/c/83';
    const response = await axios.get(url, {
      timeout: 20000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Referer': 'https://www.ajio.com/',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'same-origin',
      }
    });

    const html = response.data;
    console.log(`   HTML size: ${(html.length / 1024).toFixed(1)} KB`);

    // Check for embedded JSON data
    const markers = ['__NEXT_DATA__', 'window.__PRELOADED_STATE__', 'window.__INITIAL_STATE__', 
                     'window.__PRELOADED_DATA__', 'application/ld+json', 'productData', 'itemList'];
    
    markers.forEach(m => {
      const idx = html.indexOf(m);
      if (idx !== -1) {
        console.log(`   ✅ Found "${m}" at char ${idx}`);
        // Try to extract JSON
        if (m === 'application/ld+json') {
          const start = html.indexOf('>', idx) + 1;
          const end = html.indexOf('</script>', start);
          try {
            const parsed = JSON.parse(html.substring(start, end));
            console.log(`      Type: ${parsed['@type']}`);
            fs.writeFileSync(path.join(__dirname, 'ajio_jsonld.json'), JSON.stringify(parsed, null, 2), 'utf-8');
          } catch (e) {}
        } else if (m.startsWith('window.')) {
          const afterMarker = html.substring(idx);
          const eqIdx = afterMarker.indexOf('=');
          if (eqIdx < 60) {
            const jsonStartIdx = idx + eqIdx + 1;
            const scriptEnd = html.indexOf('</script>', jsonStartIdx);
            let jsonStr = html.substring(jsonStartIdx, scriptEnd).trim();
            if (jsonStr.endsWith(';')) jsonStr = jsonStr.slice(0, -1);
            try {
              const data = JSON.parse(jsonStr);
              fs.writeFileSync(path.join(__dirname, 'ajio_state.json'), JSON.stringify(data, null, 2).substring(0, 80000), 'utf-8');
              console.log(`      Parsed! Keys: ${Object.keys(data).join(', ')}`);
            } catch (e) {
              console.log(`      Parse failed: ${e.message.substring(0, 60)}`);
            }
          }
        }
      }
    });

    // Try to find product data with cheerio
    const $ = cheerio.load(html);
    
    // Check for JSON-LD
    const jsonLdScripts = $('script[type="application/ld+json"]');
    jsonLdScripts.each((i, el) => {
      try {
        const parsed = JSON.parse($(el).html());
        if (parsed['@type'] === 'ItemList' || parsed['@type'] === 'Product' || parsed.itemListElement) {
          console.log(`   🎯 Found JSON-LD ItemList with ${(parsed.itemListElement || []).length} items`);
          fs.writeFileSync(path.join(__dirname, 'ajio_sample_data.json'), JSON.stringify(parsed, null, 2).substring(0, 50000), 'utf-8');
          
          (parsed.itemListElement || []).slice(0, 5).forEach((item, idx) => {
            console.log(`\n--- Ajio Product ${idx + 1} ---`);
            console.log(JSON.stringify(item, null, 2).substring(0, 400));
          });
        }
      } catch (e) {}
    });

  } catch (err) {
    console.error(`❌ [AJIO] Failed: ${err.message}`);
    if (err.response) console.log(`   Status: ${err.response.status}`);
  }
}

// ============================================================
// MAIN
// ============================================================
async function main() {
  console.log('🚀 WearWise — Amazon / Meesho / Ajio Data Probe');
  console.log('   Making exactly 1 request per site (+ 1 fallback for Meesho)\n');

  await scrapeAmazon();
  await delay(3000);

  await scrapeMeesho();
  await delay(3000);

  await scrapeAjio();

  console.log('\n========================================');
  console.log('✅ All probes complete.');
  console.log('========================================');
}

main().catch(err => console.error('❌ Fatal:', err.message));
