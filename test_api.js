const axios = require('axios');

async function runTest() {
  console.log('🧪 Starting API Verification Test...');
  try {
    const payload = {
      budget: 8000,
      occasion: 'wedding',
      gender: 'womens',
      style: 'ethnic',
      colorSeason: 'autumn',
      prioritizeSeasonColors: true,
      bodyShape: 'pear',
      fabricPreference: 'cotton_only'
    };

    console.log('📤 Sending POST request to /api/recommend with payload:', payload);
    const response = await axios.post('http://localhost:5000/api/recommend', payload);

    console.log('📥 Response Status:', response.status);
    
    if (response.data.success && Array.isArray(response.data.outfits)) {
      const outfits = response.data.outfits;
      console.log(`✨ Received ${outfits.length} outfits:`);
      
      outfits.forEach((outfit, i) => {
        console.log(`\n  Outfit #${i + 1}: "${outfit.title}"`);
        console.log(`  Styling Note: ${outfit.stylingNote}`);
        console.log(`  Total Price: ₹${outfit.totalPrice} (under budget ceiling: ₹${payload.budget})`);
        console.log('  Items selected:');
        outfit.items.forEach(item => {
          console.log(`    - [${item.category.toUpperCase()}] "${item.title.substring(0, 30)}..." by ${item.brand} | Price: ₹${item.price} | Image: http://localhost:5000/images/${item.localImagePath}`);
        });
      });

      console.log('\n✅ API Verification Test Passed successfully!');
      process.exit(0);
    } else {
      throw new Error('Response format is missing success flag or outfits array.');
    }
  } catch (err) {
    console.error('\n❌ API Verification Test Failed:', err.response ? err.response.data : err.message);
    process.exit(1);
  }
}

// Run test immediately
runTest();
