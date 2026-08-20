const axios = require('axios');

async function testSearch(query) {
  // Test both URL styles
  const url1 = `https://www.myntra.com/${query.replace(/\s+/g, '-')}`;
  const url2 = `https://www.myntra.com/search?q=${encodeURIComponent(query)}`;

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept-Language': 'en-IN,en;q=0.9',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Referer': 'https://www.myntra.com/',
  };

  console.log(`\n🔍 Testing Query: "${query}"`);

  for (const url of [url1, url2]) {
    console.log(`   📡 Fetching: ${url}`);
    try {
      const response = await axios.get(url, { headers, timeout: 10000 });
      const html = response.data;
      const marker = 'window.__myx =';
      const startIndex = html.indexOf(marker);

      if (startIndex === -1) {
        console.log(`   ❌ Failed: window.__myx bootstrap state missing.`);
        continue;
      }

      const scriptSnippet = html.substring(startIndex);
      const endScriptIndex = scriptSnippet.indexOf('</script>');
      let jsonStr = scriptSnippet.substring(0, endScriptIndex).trim();
      jsonStr = jsonStr.substring(jsonStr.indexOf('=') + 1).trim();
      if (jsonStr.endsWith(';')) jsonStr = jsonStr.slice(0, -1);

      const state = JSON.parse(jsonStr);
      const products = state?.searchData?.results?.products || [];
      console.log(`   ✅ Success: Found ${products.length} products!`);
      if (products.length > 0) {
        console.log(`      First product: "${products[0].productName}" - ₹${products[0].price}`);
      }
    } catch (err) {
      console.log(`   ❌ Error: ${err.message}`);
    }
  }
}

async function run() {
  await testSearch('men navy blue casual shirt');
  await testSearch('men beige chinos');
}

run();
