const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'db_fallback.json');
if (!fs.existsSync(dbPath)) {
  console.log('No fallback DB found.');
  process.exit(0);
}

const data = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
const genderCounts = {};
const categoryCounts = {};
const genderCategory = {};

data.forEach(p => {
  genderCounts[p.gender] = (genderCounts[p.gender] || 0) + 1;
  categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
  
  const key = `${p.gender} - ${p.category}`;
  genderCategory[key] = (genderCategory[key] || 0) + 1;
});

console.log('Gender Counts:');
console.log(genderCounts);

console.log('\nCategory Counts:');
console.log(categoryCounts);

console.log('\nGender-Category Breakdown:');
console.log(genderCategory);
