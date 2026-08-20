const axios = require('axios');
const fs = require('fs');
const path = require('path');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'en-IN,en;q=0.9',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Referer': 'https://www.flipkart.com/',
};

async function main() {
  console.log('📡 [FLIPKART] Fetching men casual shirts...');

  const url = 'https://www.flipkart.com/mens-shirts/pr?sid=clo,wsh&otracker=categorytree&p%5B%5D=facets.ideal_for%255B%255D%3DMen';
  const response = await axios.get(url, { timeout: 15000, headers: HEADERS });
  const html = response.data;

  // Extract pageDataV4
  const marker = 'pageDataV4';
  const scriptStart = html.indexOf(marker);

  if (scriptStart === -1) {
    console.log('❌ pageDataV4 not found');
    return;
  }

  // Find the script tag containing pageDataV4
  // Go backwards to find <script
  const beforeMarker = html.substring(Math.max(0, scriptStart - 500), scriptStart);
  const scriptTagStart = beforeMarker.lastIndexOf('<script');
  const actualStart = Math.max(0, scriptStart - 500) + scriptTagStart;
  
  // Find the content between <script> and </script>
  const scriptContent = html.substring(actualStart);
  const scriptEndTag = scriptContent.indexOf('</script>');
  const scriptBody = scriptContent.substring(scriptContent.indexOf('>') + 1, scriptEndTag).trim();

  // Try to extract the JSON assignment
  let jsonStr = scriptBody;
  
  // If it starts with something like "window.pageDataV4 = ..."
  const eqIdx = jsonStr.indexOf('=');
  if (eqIdx !== -1 && eqIdx < 100) {
    jsonStr = jsonStr.substring(eqIdx + 1).trim();
  }
  if (jsonStr.endsWith(';')) jsonStr = jsonStr.slice(0, -1);

  try {
    const data = JSON.parse(jsonStr);
    
    // Navigate the Flipkart data structure to find products
    console.log('📋 Top-level keys:', Object.keys(data).join(', '));
    
    // Flipkart typically nests products in page.data or similar
    const pageKeys = Object.keys(data);
    
    // Save the full structure (capped) for analysis
    const fullStr = JSON.stringify(data, null, 2);
    fs.writeFileSync(path.join(__dirname, 'flipkart_pagedata.json'), fullStr.substring(0, 100000), 'utf-8');
    console.log(`💾 Saved first 100KB of pageDataV4 to flipkart_pagedata.json`);
    
    // Try to find product arrays by recursively searching for common product keys
    function findProducts(obj, depth = 0, path = '') {
      if (depth > 6 || !obj) return;
      if (Array.isArray(obj)) {
        if (obj.length > 0 && obj[0] && (obj[0].productId || obj[0].pid || obj[0].title || obj[0].productName || obj[0].itemData)) {
          console.log(`\n🎯 Found product array at path: ${path} (${obj.length} items)`);
          console.log('   Keys:', Object.keys(obj[0]).join(', '));
          const sample = obj.slice(0, 3);
          sample.forEach((p, i) => {
            console.log(`\n--- Flipkart Product ${i + 1} ---`);
            console.log(JSON.stringify(p, null, 2).substring(0, 800));
          });
          fs.writeFileSync(path.join ? path.join(__dirname, 'flipkart_products.json') : (__dirname + '/flipkart_products.json'), JSON.stringify(obj.slice(0, 5), null, 2), 'utf-8');
        }
        obj.forEach((item, i) => {
          if (typeof item === 'object' && i < 3) findProducts(item, depth + 1, `${path}[${i}]`);
        });
      } else if (typeof obj === 'object') {
        for (const key of Object.keys(obj)) {
          findProducts(obj[key], depth + 1, `${path}.${key}`);
        }
      }
    }
    
    findProducts(data);
    
  } catch (e) {
    console.log('⚠️ JSON parse failed:', e.message);
    // Save raw script for manual inspection
    fs.writeFileSync(path.join(__dirname, 'flipkart_raw_script.txt'), scriptBody.substring(0, 50000), 'utf-8');
    console.log('   Saved raw script to flipkart_raw_script.txt');
  }
}

main().catch(err => console.error('❌ Fatal:', err.message));
