const axios = require('axios');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const OUTPUT_DIR = __dirname;
const HTML_FILE_PATH = path.join(OUTPUT_DIR, 'amazon_test.html');
const SEARCH_QUERY = 'mens watches under 2000';
const URL = `https://www.amazon.in/s?k=${encodeURIComponent(SEARCH_QUERY)}`;

async function downloadAndParse() {
  console.log(`📡 Attempting to download Amazon search page for: "${SEARCH_QUERY}"...`);
  
  try {
    const response = await axios.get(URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-IN,en;q=0.9,en-US;q=0.8',
        'Referer': 'https://www.google.com/',
        'Connection': 'keep-alive'
      }
    });

    const html = response.data;
    
    // Save the raw HTML to file
    fs.writeFileSync(HTML_FILE_PATH, html, 'utf-8');
    console.log(`💾 Successfully downloaded HTML page and saved to: ${path.relative(process.cwd(), HTML_FILE_PATH)}`);

    // Let's parse it using Cheerio to check what we got
    const $ = cheerio.load(html);
    
    // Check if it's a captcha page
    if (html.includes('Type the characters') || html.includes('robot check') || html.includes('captcha') || html.includes('s-captcha')) {
      console.log('⚠️  Notice: The downloaded page is an Amazon CAPTCHA page. Direct automated downloads were blocked.');
      console.log('💡 Tip: Open Amazon in your browser, search for the items, right-click, select "Save Page As...", rename it to "amazon_test.html", and place it in the "demo" folder for offline parsing testing.');
      return;
    }

    // Attempt to extract product listings if not blocked
    const products = [];
    $('div[data-component-type="s-search-result"]').each((i, el) => {
      const title = $(el).find('h2 a span').text().trim();
      const price = $(el).find('.a-price-whole').text().trim();
      if (title && price) {
        products.push({ index: i + 1, title, price: `₹${price}` });
      }
    });

    console.log(`\n🔍 Extracted ${products.length} products from the downloaded HTML file:`);
    products.slice(0, 5).forEach(p => {
      console.log(`  [#${p.index}] ${p.title.substring(0, 45)}... | Price: ${p.price}`);
    });

  } catch (err) {
    console.error('❌ Failed to download Amazon page:', err.message);
  }
}

downloadAndParse();
