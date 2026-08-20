const { generateOutfits, completeOutfitWithAI } = require('../services/styleEngine');

/**
 * Handle Outfit Recommendation request
 * POST /api/recommend
 */
async function getRecommendations(req, res) {
  try {
    const { 
      budget, 
      occasion, 
      gender, 
      style, 
      mood, 
      colorSeason, 
      prioritizeSeasonColors, 
      bodyShape, 
      fabricPreference, 
      topColor, 
      bottomColor 
    } = req.body;

    // 1. Basic validation
    if (!budget || typeof budget !== 'number' || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid budget. Budget must be a positive number in INR.'
      });
    }

    if (!occasion || typeof occasion !== 'string' || occasion.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Occasion is required (e.g., daily, wedding, date, party, office).'
      });
    }

    const validGenders = ['mens', 'womens', 'unisex'];
    if (!gender || !validGenders.includes(gender)) {
      return res.status(400).json({
        success: false,
        message: 'Gender must be one of: mens, womens, unisex.'
      });
    }

    // 2. Call AI Styling Engine with merged parameters
    console.log(`📡 Recommendation Request: budget=₹${budget}, occasion=${occasion}, gender=${gender}, style=${style || 'default'}, topColor=${topColor || 'none'}, bottomColor=${bottomColor || 'none'}, mood=${mood || 'default'}, colorSeason=${colorSeason || 'none'}, prioritizeSeasonColors=${prioritizeSeasonColors || false}, bodyShape=${bodyShape || 'none'}, fabricPreference=${fabricPreference || 'none'}`);
    
    const outfits = await generateOutfits(
      budget,
      occasion.toLowerCase().trim(),
      gender.toLowerCase().trim(),
      style ? style.toLowerCase().trim() : 'casual',
      topColor ? topColor.toLowerCase().trim() : '',
      bottomColor ? bottomColor.toLowerCase().trim() : '',
      mood ? mood.toLowerCase().trim() : 'default',
      colorSeason ? colorSeason.toLowerCase().trim() : null,
      prioritizeSeasonColors || false,
      bodyShape ? bodyShape.toLowerCase().trim() : null,
      fabricPreference ? fabricPreference.toLowerCase().trim() : null
    );

    // Rewrite remote image paths to use local caching proxy in outfits items
    const host = req.get('host');
    const protocol = req.protocol;
    const baseUrl = `${protocol}://${host}`;

    const processedOutfits = outfits.map(outfit => {
      const processedItems = (outfit.items || []).map(item => {
        if (item.localImagePath && item.localImagePath.startsWith('http')) {
          return {
            ...item,
            localImagePath: `${baseUrl}/api/image-proxy?url=${encodeURIComponent(item.localImagePath)}`
          };
        }
        return item;
      });
      return {
        ...outfit,
        items: processedItems
      };
    });

    // 3. Send response
    return res.status(200).json({
      success: true,
      outfits: processedOutfits
    });

  } catch (error) {
    console.error('❌ Recommendation Controller Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate outfit recommendations.',
      error: error.message
    });
  }
}

/**
 * Handle Outfit Autocomplete recommendation from Dressing Room/Playground
 * POST /api/recommend/complete
 */
async function getPlaygroundCompletion(req, res) {
  try {
    const { 
      lockedItems, 
      budget, 
      gender, 
      colorSeason, 
      prioritizeSeasonColors 
    } = req.body;

    // 1. Validation
    if (!lockedItems || typeof lockedItems !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'lockedItems map is required.'
      });
    }

    if (!budget || typeof budget !== 'number' || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid budget. Budget must be a positive number in INR.'
      });
    }

    const validGenders = ['mens', 'womens', 'unisex'];
    if (!gender || !validGenders.includes(gender)) {
      return res.status(400).json({
        success: false,
        message: 'Gender fit must be mens, womens, or unisex.'
      });
    }

    console.log(`📡 Autocomplete Playground Request: budget=₹${budget}, gender=${gender}, colorSeason=${colorSeason || 'none'}`);

    // 2. Call AI Complete Engine
    const completion = await completeOutfitWithAI(
      lockedItems,
      budget,
      gender,
      colorSeason ? colorSeason.toLowerCase().trim() : null,
      prioritizeSeasonColors || false
    );

    // 3. Rewrite remote image paths
    const host = req.get('host');
    const protocol = req.protocol;
    const baseUrl = `${protocol}://${host}`;

    const processedItems = completion.items.map(item => {
      if (item.localImagePath && item.localImagePath.startsWith('http')) {
        return {
          ...item,
          localImagePath: `${baseUrl}/api/image-proxy?url=${encodeURIComponent(item.localImagePath)}`
        };
      }
      return item;
    });

    return res.status(200).json({
      success: true,
      totalPrice: completion.totalPrice,
      whyThisWorks: completion.whyThisWorks,
      items: processedItems
    });

  } catch (error) {
    console.error('❌ Autocomplete Controller Error:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to complete outfit.',
    });
  }
}

module.exports = {
  getRecommendations,
  getPlaygroundCompletion
};
