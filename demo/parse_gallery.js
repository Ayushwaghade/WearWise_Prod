const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, 'gallery_test.html');
const html = fs.readFileSync(htmlPath, 'utf-8');
const $ = cheerio.load(html);

console.log('📖 Parsing local gallery showroom...');
const products = [];

$('.card').each((i, el) => {
  const title = $(el).find('.title').text().trim();
  const price = $(el).find('.price').text().trim();
  const category = $(el).find('.tag').text().trim();
  const image = $(el).find('img').attr('src');

  if (title && image) {
    products.push({
      index: i + 1,
      title,
      price,
      category,
      image
    });
  }
});

console.log(`\n🎉 Success! Extracted all ${products.length} products and images from the file!`);
console.log('Sample data extracted:');
products.slice(0, 5).forEach(p => {
  console.log(`  [#${p.index}] (${p.category}) ${p.title} | Price: ${p.price} | Image: ${p.image.substring(0, 50)}...`);
});
