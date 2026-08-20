const axios = require('axios');
const fs = require('fs');
const path = require('path');

const OUTPUT_JSON = path.join(__dirname, 'myntra_sample_data.json');

async function scrapeSample() {
  const url = 'https://www.myntra.com/men-casual-shirts?p=1';
  console.log(`📡 Fetching: ${url}`);

  const response = await axios.get(url, {
    timeout: 15000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'en-IN,en;q=0.9',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Referer': 'https://www.myntra.com/',
    }
  });

  const html = response.data;
  const marker = 'window.__myx =';
  const startIndex = html.indexOf(marker);
  if (startIndex === -1) { console.error('❌ window.__myx not found.'); return; }

  const scriptSnippet = html.substring(startIndex);
  const endScriptIndex = scriptSnippet.indexOf('</script>');
  let jsonStr = scriptSnippet.substring(0, endScriptIndex).trim();
  jsonStr = jsonStr.substring(jsonStr.indexOf('=') + 1).trim();
  if (jsonStr.endsWith(';')) jsonStr = jsonStr.slice(0, -1);

  const state = JSON.parse(jsonStr);
  const products = (state?.searchData?.results?.products || []).slice(0, 5);

  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(products, null, 2), 'utf-8');
  console.log(`✅ Saved ${products.length} products to: ${OUTPUT_JSON}`);
}

scrapeSample().catch(err => console.error('❌ Error:', err.message));
