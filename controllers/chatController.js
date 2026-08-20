const { fetchMyntraLive, getLocalProducts, searchLocalFallback, deduplicateBrands, buildCandidateCatalog, callAIEngine } = require('../services/styleEngine');

/**
 * Handle Conversational AI Styling Chat
 * POST /api/chat/style
 */
async function handleChatStylist(req, res) {
  try {
    const { 
      message, 
      chatHistory = [], 
      currentOutfit = null, 
      budget = 5000, 
      gender = 'womens',
      colorSeason = null,
      prioritizeSeasonColors = false
    } = req.body;

    // 1. Validation
    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({ success: false, message: 'User message is required.' });
    }

    console.log(`💬 Chat Stylist Prompt: "${message}", budget=₹${budget}, gender=${gender}`);

    // 2. PASS 1: Analyze Intent and CRUD Operations
    const currentItemsDesc = currentOutfit && Array.isArray(currentOutfit.items) && currentOutfit.items.length > 0
      ? currentOutfit.items.map((item, idx) => `- Category: ${item.category}, Title: "${item.brand} ${item.title}" (Price: ₹${item.price})`).join('\n')
      : 'None (No active outfit yet)';

    const intentPrompt = `You are an AI Fashion Stylist Intent Analyzer. Your job is to analyze the user's chat message relative to their current outfit and generate a structured JSON update plan.

=== FASHION STYLING SKILL & RULE BOOK ===
1. Occasion Rules:
   - Western Casual: comfort-first, denim, cotton, relaxed (budget: ₹800–2,500).
   - Office: formal/semi-formal, structured, max 2 subtle patterns, solid/neutrals, monochromatic/analogous colors (budget: ₹1,500–4,000).
   - Festive/Indian: Kurta sets, Sarees, Lehengas, Shararas, Patialas. Cotton/silk/chanderi for breathable comfort (budget: ₹2,000–8,000).
   - Traditional Indian Social Rules (STRICT):
     - Avoid white/black for Diwali or Weddings (seen as inauspicious).
     - Avoid RED for wedding guests (reserved strictly for the bride).
     - Mehndi: green/yellow/vibrant shades.
2. Color & Silhouette Harmony:
   - 60-30-10 Rule: 60% dominant color (usually bottom/dress), 30% secondary (top/layer), 10% accent (accessory/bag/shoes).
   - Monochromatic (shades of one hue), Analogous (wheel neighbors, safe blend), Complementary (wheel opposites, bold, needs neutral ground).
   - Proportion: Rule of thirds (1:2 ratio, e.g., crop top + wide pants or tunic + churidar).
   - Volume Zone: Choose exactly ONE dominant volume zone (relaxed top + slim bottoms, or structured top + flowy pants). Never pair two baggy or two tight pieces.
   - Pattern anchor: Always pair patterns with a solid neutral piece to avoid visual noise.

=== CURRENT STATE ===
Current Outfit:
${currentItemsDesc}

User Budget: ₹${budget} INR
Target Gender fit: ${gender}
Active Message: "${message}"
Chat History:
${chatHistory.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n')}

=== OUTPUT REQUIREMENT ===
Evaluate the user message and determine:
- Which current items should be kept ("keep").
- Which items need to be replaced ("replace"). Specify a category, a simple 2-word Myntra search query, and the reason.
- Which new item types should be added ("add"). Specify category, a simple 2-word Myntra search query, and reason.
- Which items should be deleted ("remove").
- A friendly conversational message explaining your styling choices and what you are doing (e.g. "Let's change those pants to dark denim! I'm keeping the white shirt and shoes.").

=== STRICT SLUG RULES FOR "search_query" ===
- The "search_query" MUST be extremely concise, containing ONLY 2-3 keywords (e.g. "denim skirt", "white loafers", "navy trousers", "cotton kurta").
- DO NOT generate long, complex, or descriptive phrases (e.g. "high waisted denim mini skirt", "chunky platform loafers white socks").
- Long descriptive queries cause Myntra's server to redirect-loop and time out! Keep it simple: Color + Item type.

=== JSON SCHEMA ===
Return ONLY a minified JSON block matching this structure:
{
  "keep": ["category_name"],
  "replace": [
    { "category": "shirt | trouser | shoes | watch | bag | belt | dupatta | jacket", "search_query": "string (2-3 words)", "reason": "string" }
  ],
  "add": [
    { "category": "shirt | trouser | shoes | watch | bag | belt | dupatta | jacket", "search_query": "string (2-3 words)", "reason": "string" }
  ],
  "remove": [
    { "category": "shirt | trouser | shoes | watch | bag | belt | dupatta | jacket", "reason": "string" }
  ],
  "message": "string (conversational explanation under 60 words)"
}
Output only the raw JSON. No markdown blocks, no explain.`;

    const intentText = await callAIEngine(intentPrompt);
    console.log("🤖 Chat Intent Analyzer output:\n", intentText);

    let plan;
    try {
      const firstBrace = intentText.indexOf('{');
      const lastBrace = intentText.lastIndexOf('}');
      if (firstBrace === -1 || lastBrace === -1) throw new Error("No JSON boundaries found.");
      plan = JSON.parse(intentText.substring(firstBrace, lastBrace + 1));
    } catch (err) {
      console.error("Malformed Intent JSON response:", err.message, intentText);
      return res.status(500).json({ success: false, message: 'AI failed to process conversation intent.' });
    }

    // 3. Scrape Myntra live for new/replaced items
    const scrapeTasks = [...(plan.replace || []), ...(plan.add || [])];
    const scrapedResults = {};

    const fetchPromises = scrapeTasks.map(async (task) => {
      // Build a localized search query
      const genderSlug = gender === 'womens' ? 'women' : gender === 'mens' ? 'men' : '';
      const finalQuery = `${genderSlug} ${task.search_query}`.trim().toLowerCase().replace(/\s+/g, ' ');
      
      console.log(`📡 Scrape Query for chat swap [${task.category}]: "${finalQuery}"`);
      let scraped = await fetchMyntraLive(finalQuery, 12);
      
      if (!scraped || scraped.length === 0) {
        const local = await getLocalProducts();
        scraped = searchLocalFallback(local, task.category, finalQuery);
      }
      
      scrapedResults[task.category] = (scraped || []).slice(0, 12);
    });

    await Promise.all(fetchPromises);

    // 4. Merge Kept items with Scraped candidates
    const finalCandidates = [];
    const idMap = new Map();
    let counter = 1;

    // Retain kept items (locked anchors)
    const activeItems = currentOutfit && Array.isArray(currentOutfit.items) ? currentOutfit.items : [];
    const keepCategories = plan.keep || [];
    
    // Identify items being kept, making sure they are not in the remove list
    const removeCategories = (plan.remove || []).map(r => r.category);
    
    activeItems.forEach(item => {
      const isKept = keepCategories.includes(item.category) && !removeCategories.includes(item.category);
      if (isKept) {
        const id = `locked_${item.category}`;
        // Map to standard internal format
        const lockedItem = {
          ...item,
          productId: id,
          id: id
        };
        finalCandidates.push(lockedItem);
        idMap.set(id, lockedItem);
      }
    });

    // Add scraped candidates for replacements/additions
    Object.keys(scrapedResults).forEach(cat => {
      scrapedResults[cat].forEach(item => {
        const id = `item_${counter++}`;
        const normalizedItem = {
          ...item,
          category: cat,
          productId: id,
          id: id
        };
        finalCandidates.push(normalizedItem);
        idMap.set(id, normalizedItem);
      });
    });

    // 5. PASS 2: AI Styling Selection Resolver
    // Format candidate catalog for styling decision
    let catalogText = "";
    finalCandidates.forEach(c => {
      const id = c.id;
      const title = c.productName || c.title || '';
      const brand = c.brand || '';
      const price = c.price || 0;
      const color = c.primaryColour || c.metadata?.color_primary || '';
      const isLocked = id.startsWith('locked_') ? 'LOCKED (User Selected)' : 'CANDIDATE';
      
      catalogText += `${id} | ${isLocked} | category: ${c.category} | price: ${price} | brand: "${brand}" | color: ${color} | title: "${title}"\n`;
    });

    // Determine target final category list
    const finalTargetCategories = [];
    // Kept categories remain
    activeItems.forEach(item => {
      if (keepCategories.includes(item.category) && !removeCategories.includes(item.category)) {
        finalTargetCategories.push(item.category);
      }
    });
    // Replaced categories remain
    (plan.replace || []).forEach(r => {
      if (!finalTargetCategories.includes(r.category)) finalTargetCategories.push(r.category);
    });
    // Added categories append
    (plan.add || []).forEach(a => {
      if (!finalTargetCategories.includes(a.category)) finalTargetCategories.push(a.category);
    });

    if (finalTargetCategories.length === 0) {
      // Empty outfit state, generate default topwear + bottomwear
      finalTargetCategories.push('shirt', 'trouser');
    }

    const lockedDescriptions = activeItems
      .filter(item => keepCategories.includes(item.category) && !removeCategories.includes(item.category))
      .map(item => `- Kept ${item.category.toUpperCase()}: ${item.brand} ${item.title} (₹${item.price})`)
      .join('\n');

    const resolvePrompt = `You are a professional fashion stylist. You are assembling an outfit for a user.

=== USER REQUEST ===
- The user is modifying their outfit.
- Budget Ceiling: ₹${budget} INR
- Locked items you MUST include:
${lockedDescriptions || 'None (Initial generation)'}
- Target Categories to include in the completed look: ${finalTargetCategories.join(', ')}

=== CATALOG ===
${catalogText}

=== FASHION RULES (STRICTLY APPLY) ===
1. Select exactly one item from the CATALOG for each of the target categories.
2. For locked items, you MUST select the exact locked item ID from the catalog (which starts with 'locked_' like 'locked_shirt', 'locked_trouser').
3. CRITICAL ID RULE: In the "items" output array, you MUST use the exact "item_id" value from the CATALOG (e.g., 'item_1', 'item_2', 'locked_shirt'). DO NOT make up, change, or hallucinate your own IDs (like 'SHIRT_NAVY_001'). If you hallucinate IDs, the lookup fails and the user gets nothing.
4. Total Price of selected items MUST be less than or equal to ₹${budget}.
5. Maintain color harmony (analogous, complementary, monochromatic) and proportion rules (one dominant volume zone).
6. Avoid white/black for Diwali. Avoid RED for wedding guests.
7. Ensure the newly selected items coordinate beautifully with the locked items.

=== OUTPUT SCHEMA ===
Return a single minified JSON object containing exactly one outfit matching this structure:
{
  "outfit": {
    "total_price": number (sum of prices of selected items),
    "why_this_works": "string (under 15 words explaining styling choices)",
    "styling_notes": "string (optional tucking/layering tip)",
    "color_story": {
      "relationship": "analogous | complementary | monochromatic | triadic | neutral-anchored",
      "colors": ["string", "string"]
    },
    "items": [
      { "item_id": "string (matching item_id from catalog)", "category": "shirt | trouser | shoes | watch | bag | belt | dupatta | jacket" }
    ]
  }
}
Output only the raw JSON. No explanation.`;

    const resolveText = await callAIEngine(resolvePrompt);
    console.log("🤖 Chat Selection Resolver output:\n", resolveText);

    let resolveResult;
    try {
      const firstBrace = resolveText.indexOf('{');
      const lastBrace = resolveText.lastIndexOf('}');
      if (firstBrace === -1 || lastBrace === -1) throw new Error("No JSON boundaries found.");
      resolveResult = JSON.parse(resolveText.substring(firstBrace, lastBrace + 1));
    } catch (err) {
      console.error("Malformed Resolve JSON response:", err.message, resolveText);
      return res.status(500).json({ success: false, message: 'AI failed to complete styling layout.' });
    }

    const outfit = resolveResult.outfit;
    if (!outfit || !outfit.items) {
      throw new Error("Stylist AI returned empty outfit layout.");
    }

    // Rewrite remote image paths to use local caching proxy
    const host = req.get('host');
    const protocol = req.protocol;
    const baseUrl = `${protocol}://${host}`;

    // Hydrate items
    const hydratedItems = outfit.items.map(oItem => {
      const matched = idMap.get(oItem.item_id);
      if (!matched) return null;

      const image_url = matched.image_url || matched.searchImage || (matched.images && matched.images[0]?.src) || matched.localImagePath || '';
      const productUrl = matched.productUrl || (matched.landingPageUrl ? `https://www.myntra.com/${matched.landingPageUrl}` : '');
      const title = matched.productName || matched.title || '';
      
      let finalLocalImage = matched.localImagePath || image_url;
      if (finalLocalImage && finalLocalImage.startsWith('http') && !finalLocalImage.includes('/api/image-proxy?url=')) {
        finalLocalImage = `${baseUrl}/api/image-proxy?url=${encodeURIComponent(finalLocalImage)}`;
      }

      return {
        title: title,
        brand: matched.brand || 'Myntra',
        price: matched.price,
        localImagePath: finalLocalImage,
        productUrl: productUrl,
        category: oItem.category
      };
    }).filter(Boolean);

    // 6. Return response to frontend
    return res.status(200).json({
      success: true,
      plan: {
        keep: plan.keep,
        replace: plan.replace,
        add: plan.add,
        remove: plan.remove
      },
      message: plan.message,
      outfit: {
        totalPrice: outfit.total_price,
        whyThisWorks: outfit.why_this_works,
        stylingNotes: outfit.styling_notes || null,
        colorStory: outfit.color_story || null,
        items: hydratedItems
      }
    });

  } catch (error) {
    console.error('❌ Chat Stylist Controller Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to process chat styling command.',
      error: error.message
    });
  }
}

module.exports = {
  handleChatStylist
};
