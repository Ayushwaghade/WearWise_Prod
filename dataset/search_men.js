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

  const brands = new Set();
  const sampleMenItems = [];

  for await (const row of parser) {
    const name = row.name || '';
    const desc = row.description || '';
    const attrs = row.p_attributes || '';
    const nameLower = name.toLowerCase();
    const descLower = desc.toLowerCase();
    const attrsLower = attrs.toLowerCase();

    // Check if name, description, or attributes contains gender info
    let isMen = false;
    let isWomen = false;

    // Standard checking
    if (nameLower.includes('women') || nameLower.includes('girl') || nameLower.includes('female')) {
      isWomen = true;
    }
    if (nameLower.includes('men') || nameLower.includes('boy') || nameLower.includes('male')) {
      isMen = true;
    }

    // Let's check if the description contains gender
    if (descLower.includes(' men ') || descLower.includes(' men\'s') || descLower.includes(' male') || descLower.includes(' boy') || descLower.includes('gentleman')) {
      isMen = true;
    }
    if (descLower.includes(' women') || descLower.includes(' women\'s') || descLower.includes(' female') || descLower.includes(' girl')) {
      isWomen = true;
    }

    // Let's check attributes (sometimes gender is written as 'Gender': 'Men' inside p_attributes JSON!)
    if (attrsLower.includes("'gender': 'men'") || attrsLower.includes('"gender": "men"') || attrsLower.includes("men's") || attrsLower.includes("'men'")) {
      isMen = true;
    }
    if (attrsLower.includes("'gender': 'women'") || attrsLower.includes('"gender": "women"') || attrsLower.includes("women's") || attrsLower.includes("'women'")) {
      isWomen = true;
    }

    if (isMen && !isWomen) {
      sampleMenItems.push(name);
    }
  }

  console.log(`Found ${sampleMenItems.length} candidate Men's products based on deep description/attribute checks.`);
  console.log('Sample Men\'s products:');
  sampleMenItems.slice(0, 30).forEach(item => {
    console.log(`- ${item}`);
  });
}

main();
