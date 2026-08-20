const axios = require('axios');

async function testPriceFilter(query, minPrice, maxPrice) {
  // Let's test different Myntra URL formats for price filters
  const url1 = `https://www.myntra.com/${query.replace(/\s+/g, '-')}?f=Price%3A${minPrice}.0_${maxPrice}.0_${minPrice}.0+TO+${maxPrice}.0`;
  const url2 = `https://www.myntra.com/${query.replace(/\s+/g, '-')}?f=Price%3A${minPrice}.0_${maxPrice}.0_${minPrice}.0-${maxPrice}.0`;
  const url3 = `https://www.myntra.com/${query.replace(/\s+/g, '-')}?f=Price%3A${minPrice}.0_${maxPrice}.0_any`;
  const url4 = `https://www.myntra.com/${query.replace(/\s+/g, '-')}?f=Price%3A${minPrice}.0_${maxPrice}.0_any_any`;

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept-Language': 'en-IN,en;q=0.9',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Referer': 'https://www.myntra.com/',
  };

  console.log(`\n🔍 Testing Price Filter (${minPrice} - ${maxPrice}) on query: "${query}"`);

  let count = 1;
  for (const url of [url1, url2, url3, url4]) {
    console.log(`   📡 [Try ${count++}] Fetching: ${url}`);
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
        const prices = products.map(p => p.price);
        console.log(`      Price range found: ₹${Math.min(...prices)} - ₹${Math.max(...prices)}`);
        console.log(`      First product: "${products[0].productName}" - ₹${products[0].price}`);
      }
    } catch (err) {
      console.log(`   ❌ Error: ${err.message}`);
    }
  }
}

async function run() {
  await testPriceFilter('men-jeans', 2000, 5000);
}

run();
