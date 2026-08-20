const axios = require('axios');
const fs = require('fs');
const path = require('path');

const OUTPUT_CSV = path.join(__dirname, 'myntra_sample_data.csv');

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

  if (startIndex === -1) {
    console.error('❌ window.__myx not found. Myntra may have blocked the request.');
    return;
  }

  const scriptSnippet = html.substring(startIndex);
  const endScriptIndex = scriptSnippet.indexOf('</script>');
  let jsonStr = scriptSnippet.substring(0, endScriptIndex).trim();
  jsonStr = jsonStr.substring(jsonStr.indexOf('=') + 1).trim();
  if (jsonStr.endsWith(';')) jsonStr = jsonStr.slice(0, -1);

  const state = JSON.parse(jsonStr);
  const products = state?.searchData?.results?.products || [];

  if (products.length === 0) {
    console.error('❌ No products found in response.');
    return;
  }

  // Take first 5
  const sample = products.slice(0, 5);

  // Print every key available on the first product so we can see the full data shape
  console.log('\n📋 ALL KEYS available on a Myntra product object:');
  console.log(Object.keys(sample[0]).join(', '));
  console.log('\n📦 Full raw data for first product:');
  console.log(JSON.stringify(sample[0], null, 2));

  // Build CSV with all meaningful fields
  const csvHeaders = [
    'productId', 'productName', 'brand', 'price', 'mrp', 'discount',
    'primaryColour', 'category', 'gender', 'season',
    'articleType', 'masterCategory', 'subCategory', 'baseColour',
    'rating', 'ratingCount', 'isFastFashion',
    'searchImage', 'landingPageUrl'
  ];

  const rows = sample.map(p => {
    return csvHeaders.map(key => {
      let val = p[key];
      if (val === undefined || val === null) val = '';
      // Escape commas and quotes for CSV
      val = String(val).replace(/"/g, '""');
      return `"${val}"`;
    }).join(',');
  });

  const csvContent = csvHeaders.join(',') + '\n' + rows.join('\n');
  fs.writeFileSync(OUTPUT_CSV, csvContent, 'utf-8');

  console.log(`\n✅ Saved 5 products to: ${OUTPUT_CSV}`);
  
  // Also print a readable summary
  console.log('\n📊 Summary of 5 products:\n');
  sample.forEach((p, i) => {
    console.log(`--- Product ${i + 1} ---`);
    console.log(`  Name:      ${p.productName}`);
    console.log(`  Brand:     ${p.brand}`);
    console.log(`  Price:     ₹${p.price} (MRP: ₹${p.mrp || 'N/A'})`);
    console.log(`  Discount:  ${p.discount || 'N/A'}`);
    console.log(`  Color:     ${p.primaryColour || 'N/A'}`);
    console.log(`  Category:  ${p.articleType || p.category || 'N/A'}`);
    console.log(`  Gender:    ${p.gender || 'N/A'}`);
    console.log(`  Season:    ${p.season || 'N/A'}`);
    console.log(`  Rating:    ${p.rating || 'N/A'} (${p.ratingCount || 0} reviews)`);
    console.log(`  Image:     ${p.searchImage || 'N/A'}`);
    console.log(`  URL:       https://www.myntra.com/${p.landingPageUrl}`);
    console.log('');
  });
}

scrapeSample().catch(err => console.error('❌ Error:', err.message));
