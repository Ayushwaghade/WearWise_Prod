const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');

const CSV_PATH = path.join(__dirname, 'Fashion Dataset.csv');

async function main() {
  const parser = fs.createReadStream(CSV_PATH).pipe(
    parse({
      columns: true,
      skip_empty_lines: true,
      trim: true
    })
  );

  let printCount = 0;
  for await (const row of parser) {
    const name = row.name || '';
    const nameLower = name.toLowerCase();
    
    const hasWomen = nameLower.includes('women') || nameLower.includes('girl') || nameLower.includes('female');
    const hasMen = nameLower.includes('men') || nameLower.includes('boy') || nameLower.includes('male');

    if (!hasWomen && !hasMen) {
      console.log(`- ${name} (Price: ${row.price})`);
      printCount++;
      if (printCount >= 40) break;
    }
  }
}

main();
