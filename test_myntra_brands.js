const axios = require('axios');

async function testBrandSearch(query) {
  const url = `https://www.myntra.com/${query.replace(/\s+/g, '-')}`;
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept-Language': 'en-IN,en;q=0.9',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Referer': 'https://www.myntra.com/',
  };

  console.log(`\n🔍 Testing Query: "${query}"`);
  console.log(`   📡 Fetching: ${url}`);
  try {
    const response = await axios.get(url, { headers, timeout: 10000 });
    const html = response.data;
    const marker = 'window.__myx =';
    const startIndex = html.indexOf(marker);

    if (startIndex === -1) {
      console.log(`   ❌ Failed: window.__myx bootstrap state missing.`);
      return;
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
      console.log(`      First product: "${products[0].brand}" "${products[0].productName}" - ₹${products[0].price}`);
    }
  } catch (err) {
    console.log(`   ❌ Error: ${err.message}`);
  }
}

async function run() {
  await testBrandSearch('men-levis-blue-jeans');
  await testBrandSearch('men-tommy-hilfiger-shirts');
  await testBrandSearch('men-nike-shoes');
}

run();
