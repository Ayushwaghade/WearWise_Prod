const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Target directory paths
const DEMO_DIR = __dirname;
const IMAGES_DIR = path.join(DEMO_DIR, 'images');
const JSON_OUTPUT_PATH = path.join(DEMO_DIR, 'baggy_pants.json');

// Helper: Download image and save it locally
async function downloadImage(url, localPath) {
  const writer = fs.createWriteStream(localPath);
  try {
    const response = await axios({
      url,
      method: 'GET',
      responseType: 'stream',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
      },
      timeout: 10000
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
    throw error;
  }
}

async function scrapeBaggyPants() {
  console.log('🚀 Starting Baggy Pants Scraper...');
  
  // Ensure directories exist
  if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
    console.log(`📁 Created images directory at: ${IMAGES_DIR}`);
  }

  const searchUrl = 'https://www.myntra.com/baggy-pants';
  console.log(`📡 Fetching search results from: ${searchUrl}`);

  try {
    const response = await axios.get(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });

    const html = response.data;
    const marker = 'window.__myx =';
    const startIndex = html.indexOf(marker);

    if (startIndex === -1) {
      throw new Error('Could not find the products data bootstrap state in the HTML (window.__myx was missing).');
    }

    // Extract JSON string from script block
    const scriptSnippet = html.substring(startIndex);
    const endScriptIndex = scriptSnippet.indexOf('</script>');
    if (endScriptIndex === -1) {
      throw new Error('Could not find closing script tag for window.__myx.');
    }

    let jsonStr = scriptSnippet.substring(0, endScriptIndex).trim();
    // Strip "window.__myx ="
    jsonStr = jsonStr.substring(jsonStr.indexOf('=') + 1).trim();
    if (jsonStr.endsWith(';')) {
      jsonStr = jsonStr.substring(0, jsonStr.length - 1);
    }

    // Parse JSON
    const state = JSON.parse(jsonStr);
    const productsList = state?.searchData?.results?.products;

    if (!productsList || !Array.isArray(productsList) || productsList.length === 0) {
      throw new Error('No products found in the parsed Myntra state JSON.');
    }

    console.log(`🔍 Found ${productsList.length} total products in search results.`);
    const targetProducts = productsList.slice(0, 10);
    console.log(`🎯 Processing the top 10 baggy pants...`);

    const scrapedProducts = [];

    for (let i = 0; i < targetProducts.length; i++) {
      const p = targetProducts[i];
      const indexStr = String(i + 1).padStart(3, '0');
      const filename = `baggy_pant_${indexStr}.jpg`;
      const localImagePath = path.join(IMAGES_DIR, filename);

      console.log(`[${i + 1}/10] Extracting: "${p.productName}"`);

      // Try downloading the product image
      let imageDownloaded = false;
      if (p.searchImage) {
        try {
          await downloadImage(p.searchImage, localImagePath);
          imageDownloaded = true;
          console.log(`   └─ ✅ Image downloaded to: ${path.relative(DEMO_DIR, localImagePath)}`);
        } catch (downloadErr) {
          console.error(`   └─ ⚠️ Failed to download image: ${downloadErr.message}`);
        }
      } else {
        console.log(`   └─ ⚠️ No search image URL found for this product.`);
      }

      const productRecord = {
        id: p.productId,
        title: p.productName,
        brand: p.brand,
        price: p.price,
        mrp: p.mrp,
        discount: p.discountDisplayLabel || null,
        gender: p.gender,
        primaryColour: p.primaryColour,
        sizes: p.sizes,
        originalImageUrl: p.searchImage,
        localImagePath: imageDownloaded ? `images/${filename}` : null,
        productUrl: `https://www.myntra.com/${p.landingPageUrl}`
      };

      scrapedProducts.push(productRecord);
    }

    // Write metadata to JSON file
    fs.writeFileSync(JSON_OUTPUT_PATH, JSON.stringify(scrapedProducts, null, 2), 'utf-8');
    console.log(`\n💾 Successfully saved metadata of 10 products to: ${path.relative(DEMO_DIR, JSON_OUTPUT_PATH)}`);
    console.log('🏁 Scraper execution completed successfully!');

  } catch (err) {
    console.error('❌ Scraper Failed:', err.message);
  }
}

// Execute
scrapeBaggyPants();
