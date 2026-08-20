const fs = require('fs');
const readline = require('readline');
const path = require('path');

const csvPath = path.join(__dirname, 'dataset', 'Fashion Dataset.csv');

async function scanFullCSV() {
  const fileStream = fs.createReadStream(csvPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineCount = 0;
  const categories = {};

  for await (const line of rl) {
    if (lineCount === 0) {
      lineCount++;
      continue;
    }

    // A simple parse of the CSV row
    // Format: ,p_id,name,price,colour,brand,img,ratingCount,avg_rating,description,p_attributes
    // Since names contain commas inside quotes, simple split by comma is not perfect, 
    // but we can search the whole line for keyword matches to get a good count.
    
    const lineLower = line.toLowerCase();
    let foundCat = 'other';
    
    if (lineLower.includes('kurta') || lineLower.includes('kurti') || lineLower.includes('saree') || lineLower.includes('lehenga') || lineLower.includes('sherwani') || lineLower.includes('ethnic') || lineLower.includes('gown')) {
      foundCat = 'ethnic_wear';
    } else if (lineLower.includes('shirt') || lineLower.includes('t-shirt') || lineLower.includes('tee') || lineLower.includes('top')) {
      foundCat = 'shirt';
    } else if (lineLower.includes('pant') || lineLower.includes('jean') || lineLower.includes('trouser') || lineLower.includes('slacks') || lineLower.includes('chinos') || lineLower.includes('leggings') || lineLower.includes('palazzo') || lineLower.includes('churidar')) {
      foundCat = 'trouser';
    } else if (lineLower.includes('shoe') || lineLower.includes('sneaker') || lineLower.includes('heel') || lineLower.includes('flat') || lineLower.includes('mojari') || lineLower.includes('boots')) {
      foundCat = 'shoes';
    } else if (lineLower.includes('watch') || lineLower.includes('chronograph')) {
      foundCat = 'watch';
    } else if (lineLower.includes('bag') || lineLower.includes('handbag') || lineLower.includes('backpack') || lineLower.includes('tote')) {
      foundCat = 'bag';
    }

    categories[foundCat] = (categories[foundCat] || 0) + 1;
    lineCount++;
  }

  console.log('\n--- Full CSV scan results ---');
  console.log('Total rows scanned:', lineCount - 1);
  console.log('Category Distribution:', categories);
}

scanFullCSV().catch(err => console.error(err));
