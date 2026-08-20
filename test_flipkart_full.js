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
  // Grab full HTML (not truncated to 40KB)
  console.log('📡 [FLIPKART] Fetching full page...');
  const url = 'https://www.flipkart.com/search?q=men+casual+shirts&otracker=search&as-show=on&as=off&page=1';
  const response = await axios.get(url, { timeout: 20000, headers: HEADERS });
  const html = response.data;
  console.log(`   HTML size: ${(html.length / 1024).toFixed(1)} KB`);

  // Find pageDataV4
  const marker = 'window.__FLIPKART_PAGE_DATA__';
  const altMarker = 'window._pageDataV4';
  
  [marker, altMarker, 'pageDataV4', '__INITIAL_STATE__'].forEach(m => {
    const idx = html.indexOf(m);
    if (idx !== -1) {
      console.log(`✅ Found "${m}" at char ${idx}`);
      // Extract the JSON
      const afterMarker = html.substring(idx);
      const eqIdx = afterMarker.indexOf('=');
      if (eqIdx !== -1 && eqIdx < 50) {
        let jsonStart = idx + eqIdx + 1;
        // Find the closing </script>
        const scriptEnd = html.indexOf('</script>', jsonStart);
        let jsonStr = html.substring(jsonStart, scriptEnd).trim();
        if (jsonStr.endsWith(';')) jsonStr = jsonStr.slice(0, -1);
        
        try {
          const data = JSON.parse(jsonStr);
          const outFile = `flipkart_${m.replace(/[^a-zA-Z]/g, '_')}.json`;
          const dataStr = JSON.stringify(data, null, 2);
          fs.writeFileSync(path.join(__dirname, outFile), dataStr.substring(0, 150000), 'utf-8');
          console.log(`   💾 Saved to ${outFile} (${(dataStr.length/1024).toFixed(1)} KB total, first 150KB written)`);
          
          // Try to find products recursively
          function findProductArrays(obj, depth, objPath) {
            if (depth > 5 || !obj) return;
            if (typeof obj === 'object' && !Array.isArray(obj)) {
              for (const key of Object.keys(obj)) {
                if (key.toLowerCase().includes('product') || key.toLowerCase().includes('item') || key.toLowerCase().includes('widget')) {
                  const val = obj[key];
                  if (Array.isArray(val) && val.length > 0) {
                    console.log(`   🎯 Array at ${objPath}.${key}: ${val.length} items, keys: ${typeof val[0] === 'object' ? Object.keys(val[0]).slice(0, 8).join(', ') : typeof val[0]}`);
                  }
                }
                findProductArrays(obj[key], depth + 1, `${objPath}.${key}`);
              }
            }
          }
          findProductArrays(data, 0, 'root');
          
        } catch (e) {
          console.log(`   ⚠️ JSON parse failed: ${e.message.substring(0, 100)}`);
          fs.writeFileSync(path.join(__dirname, 'flipkart_raw_extract.txt'), jsonStr.substring(0, 5000), 'utf-8');
        }
      }
    }
  });

  // Also try to find product info from meta tags and data attributes
  const titleMatches = html.match(/<a[^>]*title="([^"]+)"[^>]*href="([^"]+)"[^>]*>/g);
  if (titleMatches) {
    console.log(`\n📋 Found ${titleMatches.length} anchor tags with titles (likely product links)`);
    const sample = titleMatches.slice(0, 5);
    sample.forEach((m, i) => {
      console.log(`   ${i + 1}. ${m.substring(0, 200)}`);
    });
  }
}

main().catch(err => console.error('❌ Fatal:', err.message));
