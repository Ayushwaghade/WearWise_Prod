const fs = require('fs');
const readline = require('readline');
const path = require('path');

const csvPath = path.join(__dirname, 'dataset', 'Fashion Dataset.csv');

async function analyzeCSV() {
  const fileStream = fs.createReadStream(csvPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineCount = 0;
  const categories = {};
  const sampleRows = [];

  for await (const line of rl) {
    if (lineCount === 0) {
      console.log('Headers:', line);
      lineCount++;
      continue;
    }

    // A very simple CSV parse just for quick analysis
    const parts = line.split(',');
    if (parts.length > 2) {
      const name = parts[2] || '';
      const img = parts[6] || '';
      
      // Categorize roughly by keyword
      let foundCat = 'other';
      const nameLower = name.toLowerCase();
      if (nameLower.includes('kurta') || nameLower.includes('kurti') || nameLower.includes('saree') || nameLower.includes('lehenga') || nameLower.includes('sherwani') || nameLower.includes('ethnic')) {
        foundCat = 'ethnic_wear';
      } else if (nameLower.includes('shirt') || nameLower.includes('t-shirt') || nameLower.includes('tee') || nameLower.includes('top')) {
        foundCat = 'shirt';
      } else if (nameLower.includes('pant') || nameLower.includes('jean') || nameLower.includes('trouser') || nameLower.includes('slacks') || nameLower.includes('chinos')) {
        foundCat = 'trouser';
      } else if (nameLower.includes('shoe') || nameLower.includes('sneaker') || nameLower.includes('heel') || nameLower.includes('flat') || nameLower.includes('mojari')) {
        foundCat = 'shoes';
      } else if (nameLower.includes('watch') || nameLower.includes('chronograph')) {
        foundCat = 'watch';
      } else if (nameLower.includes('bag') || nameLower.includes('handbag') || nameLower.includes('backpack')) {
        foundCat = 'bag';
      }

      categories[foundCat] = (categories[foundCat] || 0) + 1;
      
      if (sampleRows.length < 5) {
        sampleRows.push({ name, img, foundCat });
      }
    }

    lineCount++;
    if (lineCount > 3000) {
      break; // check first 3000 rows
    }
  }

  console.log('\n--- Analysis of first 3000 rows ---');
  console.log('Total rows scanned:', lineCount - 1);
  console.log('Category Counts:', categories);
  console.log('Sample Rows:', JSON.stringify(sampleRows, null, 2));
}

analyzeCSV().catch(err => console.error(err));
