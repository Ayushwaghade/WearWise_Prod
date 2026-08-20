const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'db_fallback.json');
const data = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

console.log('Total items in JSON:', data.length);
const withId = data.filter(p => p.itemId);
console.log('Items with itemId:', withId.length);

const mensSeeded = data.filter(p => p.itemId && p.itemId.startsWith('mens_seeded_'));
console.log('Mens seeded:', mensSeeded.length);

const womensSeeded = data.filter(p => p.itemId && p.itemId.startsWith('womens_seeded_'));
console.log('Womens seeded:', womensSeeded.length);

if (withId.length > 0) {
  console.log('Sample itemIds:', withId.slice(0, 5).map(p => p.itemId));
}
