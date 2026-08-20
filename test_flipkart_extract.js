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
  console.log('📡 [FLIPKART] Fetching search page...');
  const url = 'https://www.flipkart.com/search?q=men+casual+shirts&page=1';
  const response = await axios.get(url, { timeout: 20000, headers: HEADERS });
  const html = response.data;

  // Extract __INITIAL_STATE__ fully
  const marker = 'window.__INITIAL_STATE__';
  const idx = html.indexOf(marker);
  if (idx === -1) { console.log('❌ __INITIAL_STATE__ not found'); return; }

  const afterMarker = html.substring(idx);
  const eqIdx = afterMarker.indexOf('=');
  const jsonStartIdx = idx + eqIdx + 1;
  const scriptEnd = html.indexOf('</script>', jsonStartIdx);
  let jsonStr = html.substring(jsonStartIdx, scriptEnd).trim();
  if (jsonStr.endsWith(';')) jsonStr = jsonStr.slice(0, -1);

  const data = JSON.parse(jsonStr);

  // Navigate to pageDataV4 -> page -> data -> find product widgets
  const pageData = data?.pageDataV4?.page?.data;
  
  if (!pageData) {
    console.log('pageDataV4 keys:', Object.keys(data?.pageDataV4 || {}).join(', '));
    return;
  }

  // pageData is typically a map of slot IDs to widget data
  // Find widgets that contain product cards
  const products = [];
  
  for (const [slotKey, slotValue] of Object.entries(pageData)) {
    if (!Array.isArray(slotValue)) continue;
    for (const widget of slotValue) {
      const widgetData = widget?.widget?.data;
      if (!widgetData) continue;
      
      // Look for product arrays in widget data
      const productArr = widgetData?.products || widgetData?.productData || widgetData?.data;
      if (Array.isArray(productArr) && productArr.length > 0) {
        productArr.forEach(p => products.push(p));
      }
    }
  }

  if (products.length === 0) {
    // Try alternate approach: search for products in the entire data tree
    const jsonFull = JSON.stringify(data);
    
    // Find all objects with "pid" key (Flipkart product ID)
    const pidRegex = /"pid":"([^"]+)"/g;
    const pids = [];
    let m;
    while ((m = pidRegex.exec(jsonFull)) !== null) pids.push(m[1]);
    
    console.log(`Found ${pids.length} PIDs in data.`);
    
    // Try to find product info by navigating the data structure differently
    // Flipkart often uses a "slots" array
    const slots = data?.pageDataV4?.page?.data;
    if (slots && typeof slots === 'object') {
      console.log('Slot keys:', Object.keys(slots).slice(0, 10).join(', '));
      
      for (const [key, val] of Object.entries(slots)) {
        if (Array.isArray(val)) {
          for (const item of val) {
            // Deep search for product-like objects
            const str = JSON.stringify(item).substring(0, 200);
            if (str.includes('pid') || str.includes('productName') || str.includes('price')) {
              console.log(`\n🎯 Found product data in slot "${key}":`);
              console.log(`   Preview: ${str}`);
              
              // Save this slot's full data
              fs.writeFileSync(
                path.join(__dirname, `flipkart_slot_${key.substring(0, 20)}.json`),
                JSON.stringify(val, null, 2).substring(0, 50000),
                'utf-8'
              );
              break;
            }
          }
        }
      }
    }
  }

  if (products.length > 0) {
    console.log(`\n✅ Found ${products.length} products!`);
    const sample = products.slice(0, 5);
    fs.writeFileSync(path.join(__dirname, 'flipkart_products.json'), JSON.stringify(sample, null, 2), 'utf-8');
    console.log('💾 Saved 5 products to flipkart_products.json');
    
    sample.forEach((p, i) => {
      console.log(`\n--- Flipkart Product ${i + 1} ---`);
      console.log(JSON.stringify(p, null, 2).substring(0, 500));
    });
  }
}

main().catch(err => console.error('❌ Fatal:', err.message));
