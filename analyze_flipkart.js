const fs = require('fs');
const html = fs.readFileSync('flipkart_raw_response.html', 'utf-8');

// Find all script tags and look for data markers
const markers = ['pageDataV4', '__INITIAL_STATE__', 'STARTER_KIT_DATA', 'productSchema', 'application/ld+json'];
markers.forEach(m => {
  const idx = html.indexOf(m);
  if (idx !== -1) {
    console.log(`\n✅ Found "${m}" at char index ${idx}`);
    console.log(`   Context: ...${html.substring(Math.max(0, idx - 80), idx + 200)}...`);
  }
});

// Check for JSON-LD structured data (schema.org) which many e-commerce sites embed
const jsonLdRegex = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
let match;
let ldCount = 0;
while ((match = jsonLdRegex.exec(html)) !== null) {
  ldCount++;
  try {
    const parsed = JSON.parse(match[1]);
    console.log(`\n📦 JSON-LD Block ${ldCount}:`);
    console.log(`   @type: ${parsed['@type'] || (Array.isArray(parsed) ? parsed.map(p => p['@type']).join(', ') : 'unknown')}`);
    if (parsed['@type'] === 'Product' || parsed['@type'] === 'ItemList') {
      fs.writeFileSync(`flipkart_jsonld_${ldCount}.json`, JSON.stringify(parsed, null, 2), 'utf-8');
      console.log(`   Saved to flipkart_jsonld_${ldCount}.json`);
    }
    console.log(`   Preview: ${JSON.stringify(parsed).substring(0, 300)}`);
  } catch (e) {
    console.log(`   ⚠️ Parse error: ${e.message}`);
  }
}

if (ldCount === 0) console.log('\n❌ No JSON-LD blocks found.');
