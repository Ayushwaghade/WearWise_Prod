const axios = require('axios');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const modelConfig = require('../config/modelConfig');

const FALLBACK_DB_PATH = path.join(__dirname, '..', 'dataset', 'db_fallback.json');

// Load reference guidelines files
const skillMain = fs.readFileSync(path.join(__dirname, '..', 'Skill', 'Fashion_Stylist_Skill', 'SKILL.md'), 'utf-8');
const skillColor = fs.readFileSync(path.join(__dirname, '..', 'Skill', 'Fashion_Stylist_Skill', 'color-and-silhouette.md'), 'utf-8');
const skillOccasions = fs.readFileSync(path.join(__dirname, '..', 'Skill', 'Fashion_Stylist_Skill', 'occasions.md'), 'utf-8');
const skillSchema = fs.readFileSync(path.join(__dirname, '..', 'Skill', 'Fashion_Stylist_Skill', 'output-schema.md'), 'utf-8');

/**
 * Use Gemini (ALWAYS) to generate diverse Myntra search query slugs
 * based on user preferences. This runs regardless of the active styling provider.
 */
async function generateAISearchQueries(gender, occasion, style, mood, topColor, bottomColor, budget) {
  if (!modelConfig.gemini.apiKey) {
    throw new Error("Gemini API key is required for search query generation. Set GEMINI_API_KEY in .env");
  }

  const g = gender === 'womens' ? 'women' : 'men';

  // Determine price tier for Myntra filtering
  let priceTier = 'mid';
  if (budget >= 8000) priceTier = 'premium';
  else if (budget >= 4000) priceTier = 'mid';
  else priceTier = 'budget';

  const prompt = `You are a Myntra.com product search expert. Generate exactly 8 search URL slugs for myntra.com that will return real products.

=== PROVEN MYNTRA SLUG PATTERNS (use these as reference) ===
TOPWEAR (men): men-shirts, men-casual-shirts, men-printed-shirts, men-slim-fit-shirts, men-tshirts, men-polo-tshirts, men-graphic-tshirts, men-oversized-tshirts, men-hoodies, men-sweatshirts, men-kurtas, men-nehru-jackets, men-blazers, men-denim-jackets, men-bomber-jackets
TOPWEAR (women): women-shirts, women-tops, women-crop-tops, women-blouses, women-tunics, women-tshirts, women-kurtas, women-kurti-sets, women-blazers, women-jackets, women-sweatshirts, women-co-ords
BOTTOMWEAR (men): men-jeans, men-slim-fit-jeans, men-joggers, men-chinos, men-trousers, men-cargo-pants, men-shorts, men-track-pants, men-pyjamas, men-churidars
BOTTOMWEAR (women): women-jeans, women-palazzos, women-trousers, women-skirts, women-leggings, women-shorts, women-joggers, women-culottes, women-cargo-pants, women-wide-leg-jeans
FOOTWEAR (men): men-casual-shoes, men-sneakers, men-white-sneakers, men-loafers, men-sports-shoes, men-sandals, men-boots, men-formal-shoes, men-mojaris, men-flip-flops
FOOTWEAR (women): women-casual-shoes, women-sneakers, women-heels, women-flats, women-sandals, women-boots, women-loafers, women-wedges, women-sports-shoes, women-mules, women-kolhapuri-chappals
ACCESSORIES (men): men-watches, men-analog-watches, men-sunglasses, men-belts, men-wallets, men-caps, men-backpacks
ACCESSORIES (women): women-watches, women-analog-watches, women-sunglasses, women-earrings, women-handbags, women-clutches, women-belts, women-bracelets

=== COLOR MODIFIERS (prepend to slug if color specified) ===
Pattern: ${g}-{color}-{category}. Examples: men-blue-shirts, women-black-jeans, men-white-sneakers

=== PRICE TIER: ${priceTier.toUpperCase()} (Budget: ₹${budget}) ===
${priceTier === 'premium' ? '- Target premium/branded results. Use descriptors like: premium, branded' : ''}
${priceTier === 'budget' ? '- Target affordable results. Avoid premium descriptors.' : ''}

=== RULES ===
1. Generate EXACTLY 8 slugs covering: 3 topwear (mix shirts + tshirts/polos), 2 bottomwear (mix types), 2 footwear (different styles), 1 accessory (watches preferred)
2. Use ONLY slug patterns from the reference list above or close variations
3. Do NOT invent creative slugs — stick to Myntra's actual category naming
4. Do NOT include brand names in slugs
5. If colors are specified, include them: ${topColor ? `topwear color = ${topColor}` : 'no topwear color preference'}${bottomColor ? `, bottomwear color = ${bottomColor}` : ''}
6. Match the occasion and aesthetic: occasion=${occasion}, style=${style}, mood=${mood}
7. For ethnic occasions (wedding/festival), use kurtas, churidars, mojaris, nehru-jackets
8. For casual/party, use shirts, tshirts, jeans, sneakers, watches

=== USER ===
Gender: ${g} | Occasion: ${occasion} | Style: ${style} | Mood: ${mood} | Budget: ₹${budget}

Return ONLY this JSON format:
{"queries":[{"slug":"${g}-casual-shirts","category":"topwear"},{"slug":"${g}-jeans","category":"bottomwear"},{"slug":"${g}-sneakers","category":"footwear"},{"slug":"${g}-analog-watches","category":"accessory"}]}`;

  const ai = new GoogleGenAI({ apiKey: modelConfig.gemini.apiKey });
  console.log(`🔍 Gemini generating search queries for: ${g} | ${occasion} | ${style} | ${mood} | ${priceTier}...`);

  const response = await ai.models.generateContent({
    model: modelConfig.gemini.modelName,
    contents: [prompt],
    config: { responseMimeType: "application/json" }
  });

  if (!response.text) {
    throw new Error('AI response was blocked or empty. Reason: ' + (response.candidates?.[0]?.finishReason || 'unknown'));
  }
  const text = (response.text || '').trim();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    // Try to extract JSON substring
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      parsed = JSON.parse(text.substring(firstBrace, lastBrace + 1));
    } else {
      throw new Error(`Failed to parse Gemini search query response: ${text.substring(0, 200)}`);
    }
  }

  const queries = (parsed && (parsed.queries || parsed.slugs)) || [];
  if (!queries.length) {
    throw new Error("Gemini returned zero search queries.");
  }

  console.log(`✅ Gemini generated ${queries.length} search queries:`, queries.map(q => q.slug));
  return queries;
}

/**
 * Deduplicate candidates: cap at maxPerBrand items per brand within each category
 */
function deduplicateBrands(candidates, maxPerBrand = 3) {
  const brandCount = {}; // key: "category|brand" → count
  return candidates.filter(item => {
    const brand = (item.brand || 'unknown').toLowerCase();
    if (brand === 'unknown') return true;
    const cat = (item.category || 'unknown').toLowerCase();
    const key = `${cat}|${brand}`;
    brandCount[key] = (brandCount[key] || 0) + 1;
    return brandCount[key] <= maxPerBrand;
  });
}

/**
 * Fetch top products from Myntra live search
 */
async function fetchMyntraLive(query, limit = 50) {
  const cleanQuery = query.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
  const url = `https://www.myntra.com/${cleanQuery}?sort=popularity`;
  
  console.log(`📡 Live Scrape: Fetching ${url}`);
  
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-IN,en;q=0.9',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Referer': 'https://www.myntra.com/',
      }
    });

    const html = response.data;
    const marker = 'window.__myx =';
    const startIndex = html.indexOf(marker);
    if (startIndex === -1) {
      console.warn(`⚠️ Live Scrape: window.__myx missing for query: ${query}`);
      return null;
    }

    const afterMarker = html.substring(startIndex + marker.length);
    const jsonStart = afterMarker.indexOf('{');
    if (jsonStart === -1) return [];
    let braceDepth = 0, jsonEnd = -1;
    for (let i = jsonStart; i < afterMarker.length; i++) {
      if (afterMarker[i] === '{') braceDepth++;
      else if (afterMarker[i] === '}') { braceDepth--; if (braceDepth === 0) { jsonEnd = i; break; } }
    }
    if (jsonEnd === -1) return [];
    const jsonStr = afterMarker.substring(jsonStart, jsonEnd + 1);

    const state = JSON.parse(jsonStr);
    const products = state?.searchData?.results?.products || [];
    return products.slice(0, limit);
  } catch (err) {
    console.error(`❌ Live Scrape Failed for query "${query}": ${err.message}`);
    return null;
  }
}

/**
 * AUTO-CACHE: Save live-scraped products to MongoDB for self-growing database.
 * Uses upsert on productUrl to prevent duplicates.
 * Appends the searchSlug to each product's searchSlugs array for future lookups.
 */
async function autoCacheProducts(scrapedItems, slug, gender, mappedCategory) {
  if (mongoose.connection.readyState !== 1) return; // Skip if no DB connection
  
  let cached = 0;
  const ops = scrapedItems.map(p => {
    const productUrl = p.landingPageUrl 
      ? `https://www.myntra.com/${p.landingPageUrl}` 
      : (p.productUrl || `https://www.myntra.com/product/${p.productId || Date.now()}`);
    
    const doc = {
      title: p.productName || p.title || 'Unknown',
      price: p.price || p.mrp || 0,
      mrp: p.mrp || p.price || 0,
      platform: 'Myntra',
      category: mappedCategory,
      gender: gender,
      brand: p.brand || '',
      primaryColour: p.primaryColour || '',
      searchImage: p.searchImage || (p.images && p.images[0]?.src) || '',
      rating: p.rating ? Number(p.rating) : null,
      sizes: p.sizes || '',
      productUrl: productUrl
    };

    return {
      updateOne: {
        filter: { productUrl: productUrl },
        update: { 
          $set: doc,
          $addToSet: { searchSlugs: slug }
        },
        upsert: true
      }
    };
  });

  try {
    if (ops.length > 0) {
      const result = await Product.bulkWrite(ops, { ordered: false });
      cached = (result.upsertedCount || 0) + (result.modifiedCount || 0);
      console.log(`   💾 Auto-cached ${cached} products to DB for slug "${slug}" (${result.upsertedCount || 0} new, ${result.modifiedCount || 0} updated).`);
    }
  } catch (err) {
    // Ignore duplicate key errors gracefully
    if (err.code !== 11000) {
      console.warn(`   ⚠️ Auto-cache warning for "${slug}": ${err.message}`);
    }
  }
}

/**
 * SLUG-BASED DB LOOKUP: Query the self-growing database by matching searchSlugs.
 * This is the primary fallback when live scraping fails on cloud.
 */
async function getProductsBySlug(slug, gender, limit = 15) {
  if (mongoose.connection.readyState !== 1) return [];
  
  try {
    const results = await Product.find({
      searchSlugs: slug,
      gender: gender
    }).limit(limit).lean();
    
    if (results.length > 0) {
      console.log(`   🗄️ Slug cache hit! Found ${results.length} products for "${slug}" in database.`);
      return results;
    }

    // Fuzzy fallback: search by category + partial slug term matching
    const slugTerms = slug.split('-').filter(t => !['men', 'women', 'mens', 'womens'].includes(t));
    const regexPattern = slugTerms.map(t => `(?=.*${t})`).join('');
    
    const fuzzyResults = await Product.find({
      gender: gender,
      $or: [
        { searchSlugs: { $regex: regexPattern, $options: 'i' } },
        { title: { $regex: regexPattern, $options: 'i' } }
      ]
    }).limit(limit).lean();
    
    if (fuzzyResults.length > 0) {
      console.log(`   🗄️ Fuzzy DB match found ${fuzzyResults.length} products for "${slug}".`);
    }
    return fuzzyResults;
  } catch (err) {
    console.warn(`   ⚠️ DB slug lookup failed: ${err.message}`);
    return [];
  }
}

/**
 * Load local fallback products
 */
async function getLocalProducts() {
  let products = [];
  try {
    if (mongoose.connection.readyState === 1) {
      products = await Product.find({}).lean();
    }
  } catch (_) {}

  if (products.length === 0 && fs.existsSync(FALLBACK_DB_PATH)) {
    products = JSON.parse(fs.readFileSync(FALLBACK_DB_PATH, "utf-8"));
  }
  return products;
}

/**
 * Text-search fallback on local data if scraping fails
 */
function searchLocalFallback(localProducts, categoryGroup, query) {
  const queryLower = query.toLowerCase();
  const queryTerms = queryLower.split('-');
  
  let targetCategory = '';
  if (queryTerms.some(t => ['shirt', 'tshirt', 'tee', 'top', 'sweatshirt', 'hoodie', 'kurta', 'kurti'].includes(t))) {
    targetCategory = 'shirt';
  } else if (queryTerms.some(t => ['pant', 'jeans', 'trouser', 'chinos', 'jogger', 'cargo', 'skirt', 'palazzo', 'leggings'].includes(t))) {
    targetCategory = 'trouser';
  } else if (queryTerms.some(t => ['shoes', 'sneaker', 'heels', 'flat', 'boots', 'footwear', 'loafers'].includes(t))) {
    targetCategory = 'shoes';
  } else if (queryTerms.some(t => ['watch', 'accessory', 'belt', 'sunglasses'].includes(t))) {
    targetCategory = 'watch';
  } else if (queryTerms.some(t => ['bag', 'backpack', 'tote', 'handbag'].includes(t))) {
    targetCategory = 'bag';
  }

  if (queryTerms.some(t => ['saree', 'lehenga', 'sherwani', 'ethnic', 'dupatta', 'suits'].includes(t))) {
    targetCategory = 'ethnic_wear';
  }

  const categoryFilter = targetCategory || categoryGroup;
  
  const matches = localProducts.filter(p => {
    if (p.category !== categoryFilter) return false;
    
    const titleLower = (p.title || p.productName || '').toLowerCase();
    const brandLower = (p.brand || '').toLowerCase();
    const primaryColor = (p.primaryColour || p.metadata?.color_primary || '').toLowerCase();
    
    const colors = ["blue", "red", "green", "black", "white", "beige", "brown", "grey", "gray", "navy", "pink", "yellow", "orange", "purple", "olive", "mustard", "khaki", "gold", "silver"];
    const queryColor = queryTerms.find(t => colors.includes(t));
    
    if (queryColor) {
      const colorMatches = titleLower.includes(queryColor) || primaryColor.includes(queryColor) || (queryColor === 'navy' && titleLower.includes('blue'));
      if (!colorMatches) return false;
    }

    const descriptiveTerms = queryTerms.filter(t => !['men', 'women', 'mens', 'womens', 'shirt', 'shirts', 'tshirt', 'tshirts', 'pant', 'pants', 'jeans', 'trouser', 'trousers', 'shoes', 'sneakers', 'watch', 'watches', 'bag', 'bags', 'casual', 'formal', queryColor].includes(t));
    if (descriptiveTerms.length > 0) {
      const matchesDescriptive = descriptiveTerms.some(t => titleLower.includes(t) || brandLower.includes(t));
      if (!matchesDescriptive) return false;
    }

    return true;
  });

  return matches.slice(0, 15);
}

/**
 * Format catalog with clean metadata for LLM input
 */
function buildCandidateCatalog(candidates) {
  let catalogText = "";
  const idMap = new Map();
  let counter = 1;

  candidates.forEach(c => {
    const id = `item_${counter++}`;
    idMap.set(id, c);

    const title = c.productName || c.title || '';
    const brand = c.brand || '';
    const price = c.price || 0;
    const color = c.primaryColour || c.metadata?.color_primary || '';
    const sizes = c.sizes || '';
    const rating = c.rating ? Number(c.rating).toFixed(1) : 'N/A';

    catalogText += `${id} | price: ${price} | brand: "${brand}" | color: ${color} | sizes: ${sizes} | rating: ${rating} | title: "${title}"\n`;
  });

  return { idMap, catalogText };
}

/**
 * Hydrate LLM output item IDs back to UI models
 */
function hydrateOutfits(outfits, idMap) {
  console.log(`🔄 Hydrating ${outfits.length} outfits against ${idMap.size} catalog items...`);
  
  return outfits.map(o => {
    let totalPrice = 0;
    const items = (o.items || []).map(entry => {
      let product = null;
      
      if (entry.item_id) {
        product = idMap.get(entry.item_id);
      }
      
      if (!product && entry.name) {
        const entryNameLower = entry.name.toLowerCase();
        for (const [id, prod] of idMap.entries()) {
          const prodTitle = (prod.productName || prod.title || '').toLowerCase();
          if (
            prodTitle === entryNameLower || 
            prodTitle.includes(entryNameLower) || 
            entryNameLower.includes(prodTitle)
          ) {
            product = prod;
            entry.item_id = id;
            break;
          }
        }
      }

      if (product) {
        totalPrice += product.price;
        const image_url = product.image_url || product.searchImage || (product.images && product.images[0]?.src) || '';
        return {
          item_id: entry.item_id,
          category: product.category || entry.category,
          title: product.productName || product.title,
          price: product.price,
          mrp: product.mrp || product.price,
          brand: product.brand || 'Myntra',
          color: product.primaryColour || product.metadata?.color_primary || null,
          colorHex: product.baseColourHex || null,
          sizes: product.sizes || null,
          rating: product.rating ? Number(product.rating).toFixed(1) : null,
          platform: 'Myntra',
          image_url: image_url,
          localImagePath: product.localImagePath || image_url,
          productUrl: product.productUrl || (product.landingPageUrl ? `https://www.myntra.com/${product.landingPageUrl}` : null)
        };
      }
      
      console.warn(`⚠️ Hydration miss: ${entry.item_id} not found in catalog (catalog has item_1 to item_${idMap.size})`);
      return null;
    }).filter(Boolean);

    return {
      title: o.title || o.why_this_works || o.outfit_id.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'Coordinated Outfit',
      stylingNote: o.styling_notes || o.stylingNotes || o.why_this_works || 'Classy, minimal outfit tailored for your request.',
      outfit_id: o.outfit_id,
      occasion: o.occasion || '',
      totalPrice: totalPrice || o.total_price || 0,
      budget: o.budget || 0,
      currency: o.currency || 'INR',
      color_story: o.color_story || {},
      items: items,
      why_this_works: o.why_this_works || o.whyThisWorks || '',
      styling_notes: o.styling_notes || o.stylingNotes || '',
      formality_tier: o.formality_tier || o.formalityTier || 'low',
      score: o.score || 0.9
    };
  }).filter(o => o.items.length >= 2);
}

/**
 * Call the configured AI model provider (Gemini or Nvidia Nemotron)
 */
async function callAIEngine(prompt) {
  const provider = modelConfig.activeProvider;

  if (provider === 'gemini') {
    if (!modelConfig.gemini.apiKey) {
      throw new Error("Gemini API key is not configured. Please set GEMINI_API_KEY in .env");
    }
    const ai = new GoogleGenAI({ apiKey: modelConfig.gemini.apiKey });
    console.log(`🤖 Querying Gemini stylist model: ${modelConfig.gemini.modelName}...`);
    
    const response = await ai.models.generateContent({
      model: modelConfig.gemini.modelName,
      contents: [prompt],
      config: { responseMimeType: "application/json" }
    });
    if (!response.text) {
      throw new Error('AI response was blocked or empty. Reason: ' + (response.candidates?.[0]?.finishReason || 'unknown'));
    }
    return response.text ? response.text.trim() : "";
  } else if (provider === 'nemotron') {
    if (!modelConfig.nemotron.apiKey) {
      throw new Error("Nemotron API key is not configured. Please set NEMOTRON_API_KEY in .env");
    }
    console.log(`🤖 Querying Nvidia Nemotron model: ${modelConfig.nemotron.modelName}...`);

    try {
      const response = await axios.post(
        modelConfig.nemotron.endpoint,
        {
          model: modelConfig.nemotron.modelName,
          messages: [
            {
              role: 'system',
              content: 'You are a fashion stylist API that outputs raw JSON only. Do not write any conversational text, explanation, preamble, or markdown code blocks. Start your response directly with { and end with }.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          top_p: 0.95,
          max_tokens: 16384
        },
        {
          headers: {
            'Authorization': `Bearer ${modelConfig.nemotron.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const choices = response.data?.choices;
      if (!choices || choices.length === 0) {
        throw new Error("No response choices returned from Nvidia NIM API.");
      }
      return choices[0].message?.content?.trim() || "";
    } catch (err) {
      console.error("❌ Nvidia Nemotron API Call Failed:", err.response?.data || err.message);
      throw new Error(`Nemotron API call failed: ${err.message}`);
    }
  } else {
    throw new Error(`Unsupported active AI provider: ${provider}`);
  }
}

/**
 * Core Stylist Engine Entry Point
 */
async function generateOutfits(
  budget,
  occasion,
  gender,
  style = 'casual',
  topColor = '',
  bottomColor = '',
  mood = 'default',
  colorSeason = null,
  prioritizeSeasonColors = false,
  bodyShape = null,
  fabricPreference = null
) {
  // 1. AI-driven search query generation (ALWAYS uses Gemini)
  const searchQueries = await generateAISearchQueries(gender, occasion, style, mood, topColor, bottomColor, budget);
  console.log("📋 AI-Generated Search Queries:", JSON.stringify(searchQueries));

  // 2. Fetch candidates from Myntra in parallel with 3-tier fallback
  // Tier 1: Live scrape → auto-cache to MongoDB
  // Tier 2: Slug-based DB lookup (self-growing cache)
  // Tier 3: Generic text-search fallback
  const allCandidates = [];
  const fetchPromises = searchQueries.map(async (step) => {
    const cat = (step.category || '');
    const mappedCategory = cat.startsWith('topwear') ? 'shirt' : 
                           cat === 'bottomwear' ? 'trouser' : 
                           cat === 'footwear' ? 'shoes' : 
                           cat.includes('bag') ? 'bag' : 'watch';
    
    // Tier 1: Live scrape from Myntra
    let scraped = await fetchMyntraLive(step.slug, 15);
    
    if (scraped && scraped.length > 0) {
      console.log(`✅ Live scrape got ${scraped.length} items for "${step.slug}".`);
      // 🔥 AUTO-CACHE: Save to MongoDB for future fallback (fire and forget)
      autoCacheProducts(scraped, step.slug, gender, mappedCategory).catch(() => {});
    } else {
      // Tier 2: Slug-based database lookup (self-growing cache)
      console.log(`⚠️ Live fetch failed for "${step.slug}". Trying slug-based DB cache...`);
      scraped = await getProductsBySlug(step.slug, gender, 15);
      
      if (!scraped || scraped.length === 0) {
        // Tier 3: Generic text-search fallback on all local products
        console.log(`   ⚠️ No slug cache for "${step.slug}". Falling back to generic text search...`);
        const localProducts = await getLocalProducts();
        scraped = searchLocalFallback(localProducts, step.category, step.slug);
        console.log(`   💡 Generic fallback found ${scraped.length} items for "${step.slug}".`);
      }
    }

    // Take top 15 per query (8 queries × 15 = 120 products)
    scraped = (scraped || []).slice(0, 15);
    
    scraped.forEach(p => {
      p.category = mappedCategory;
      allCandidates.push(p);
    });
  });

  await Promise.all(fetchPromises);

  // 3. Deduplicate: cap at 3 items per brand per category
  const diverseCandidates = deduplicateBrands(allCandidates, 3);
  console.log(`📊 Collected ${allCandidates.length} raw items → ${diverseCandidates.length} after brand dedup.`);

  if (diverseCandidates.length === 0) {
    throw new Error("No candidate products found online or in fallback catalog.");
  }

  // 4. Build Candidate Catalog text
  const { idMap, catalogText } = buildCandidateCatalog(diverseCandidates);

  // 4. Construct styling subjective prompt sections
  let colorConstraintPrompt = '';
  if (prioritizeSeasonColors && colorSeason) {
    const seasonDescriptions = {
      spring: "vibrant, warm tones (coral, peach, light teal, golden yellow, camel, gold, beige)",
      summer: "soft, cool tones (lavender, sky blue, pastel pink, soft grey, slate, silver, lilac, white)",
      autumn: "warm, rich earthy tones (terracotta, mustard, olive green, tan, deep burgundy, brown, maroon, gold)",
      winter: "cool, high-contrast jewel tones (navy blue, emerald green, royal purple, ruby red, stark black & white, rose_gold)"
    };
    const desc = seasonDescriptions[colorSeason.toLowerCase()] || "";
    colorConstraintPrompt = `\nCOLOR SEASON CONSTRAINT: The user's seasonal color palette is strictly ${colorSeason.toUpperCase()}.
You MUST select clothing items and accessories from the catalog matching these colors: ${desc}.
Do NOT select color swatches that clash with this seasonal profile. This color alignment is a strict requirement.\n`;
  }

  let shapeConstraintPrompt = '';
  if (bodyShape) {
    shapeConstraintPrompt = `\nBODY SHAPE FIT DIRECTION (USER BODY SHAPE: ${bodyShape.toUpperCase()}):
Select styling fits that complement this silhouette:
- trapezoid / rectangle: choose structured, classic and clean-cut proportions.
- hourglass: emphasize waistline definition, belted layers, or fitted silhouettes.
- inverted_triangle: balance broad shoulders by selecting relaxed or flared bottoms, and avoid heavy shoulder designs.
- pear: highlight the upper torso with patterned shirts and keep bottoms solid, clean, and tapered.\n`;
  }

  let fabricConstraintPrompt = '';
  if (fabricPreference && fabricPreference !== 'all_fabrics') {
    fabricConstraintPrompt = `\nFABRIC FILTER CONSTRAINT (USER PREFERENCE: ${fabricPreference.toUpperCase()}):
Exclude or prioritize materials matching these filters:
- cotton_only: strictly select products having 'cotton', 'linen', or 'art_silk' materials. Avoid synthetics.
- avoid_polyester: do not select items with synthetic, polyester, or acrylic blend materials.
- avoid_wool: filter out and completely avoid woolen textures.\n`;
  }

  const cleanOutputSchema = `{
  "outfits": [
    {
      "outfit_id": "string (unique ID, e.g. outfit_1)",
      "occasion": "string (matching the requested occasion, e.g. party)",
      "total_price": number (the sum of the exact prices of selected items in the catalog)",
      "budget": number (matching the budget constraint, e.g. 6500)",
      "currency": "INR",
      "color_story": {
        "relationship": "analogous | complementary | monochromatic | triadic | neutral-anchored",
        "colors": ["string", "string", "string"]
      },
      "items": [
        {
          "item_id": "string (exactly matches the catalog item_id, e.g. item_12)",
          "category": "top | bottom | footwear | accessory"
        }
      ],
      "why_this_works": "string (under 20 words, styling reason)",
      "styling_notes": "string (optional styling or fit tip)",
      "formality_tier": "low | medium | high",
      "score": number (styling rank score from 0.0 to 1.0)"
    }
  ]
}`;

  let stylingMethodology = skillMain;
  let colorTheory = skillColor;
  let occasionRules = skillOccasions;

  if (modelConfig.useCompressedPrompt) {
    stylingMethodology = `
- Pick 3-5 distinct outfit combinations.
- Choose a clear topwear anchor and build the outfit.
- Ensure the total outfit cost fits within the budget ceiling and utilizes 65% to 100% of the budget.
- For high budgets, select premium brands (Tommy Hilfiger, Levi's, Puma, Fastrack); select value brands (Roadster, Highlander) for low budgets.
- Avoid duplicate selections: do not reuse any items across the generated options.
`;
    colorTheory = `
- spring: vibrant, warm tones (coral, peach, light teal, golden yellow, camel, gold, beige).
- summer: soft, cool tones (lavender, sky blue, pastel pink, soft grey, slate, silver, lilac, white).
- autumn: warm, rich earthy tones (terracotta, mustard, olive green, tan, deep burgundy, brown, maroon, gold).
- winter: cool, high-contrast jewel tones (navy blue, emerald green, royal purple, ruby red, stark black & white, rose_gold).
- Fit Silhouettes: hourglass (belted/waist definition), pear (patterned tops, solid bottoms), inverted triangle (relaxed bottoms), trapezoid (structured cuts).
`;
    occasionRules = `
- Casual/Daily: T-shirts, jeans, sneakers, simple accessories.
- Festive/Wedding (Ethnic): Kurtas, churidars, pajamas, sandals, accessories.
- Party: Statement pieces, polished look, stylish accessories.
`;
  }

  // 5. Stylist Call with merged filters
  const prompt = `You are a professional fashion stylist AI. You must follow the styling methodology, color theory, occasion rules, budget allocation logic, and output schema defined below.

=== STYLING METHODOLOGY ===
${stylingMethodology}

=== COLOR THEORY & SILHOUETTE REFERENCE ===
${colorTheory}

=== OCCASION & ETHNIC WEAR RULES ===
${occasionRules}

=== OUTPUT SCHEMA ===
${cleanOutputSchema}

=== USER REQUEST ===
Gender: ${gender}
Occasion: ${occasion}
Style preference: ${style}
Aesthetic Moodboard Theme: ${mood}
Topwear Color Preference: ${topColor || 'None'}
Bottomwear Color Preference: ${bottomColor || 'None'}
Hard budget ceiling: ₹${budget} INR
${colorConstraintPrompt}${shapeConstraintPrompt}${fabricConstraintPrompt}

=== PRODUCT CATALOG ===
Each line: item_id | Details of candidate product
${catalogText}

=== INSTRUCTIONS ===
Follow the styling pipeline:
1. Match the color preferences (topColor and bottomColor) if specified.
2. Select individual items using item_ids from above.
3. Assemble exactly 3 complete outfits matching the occasion, style, and budget.
4. Enforce budget constraints strictly:
   - For each selected item, read its exact price from the "price:" field in the catalog.
   - You MUST sum these exact prices to calculate the total price of each outfit.
   - The total price of the outfit MUST be close to the budget (utilizing 65% to 100% of the budget), and MUST NOT exceed the budget ceiling of ₹${budget}.
   - Do NOT select cheap items if the budget is high; select premium brands from the catalog (like Tommy Hilfiger, Levi's, Nike, Fossil) to properly utilize the budget.
5. Enforce diversity constraints:
   - Avoid duplicate selections: An item should not be reused in multiple outfits. Keep outfits distinct.
   - For casual or streetwear looks, ensure at least one outfit utilizes a T-Shirt (or graphic tee/polo) as the topwear anchor.
6. The "items" array in the JSON must contain ONLY the "item_id" and "category" fields. Do NOT output "name", "price", "color", "pattern", "fabric", "product_url", or "image_url" inside the "items" array.
7. Return a JSON object matching the Output Schema: { "outfits": [ ... ] }. Keep 'why_this_works' and 'styling_notes' fields extremely short (max 8 words each). Output the response as a single-line, compact minified JSON with no newlines or indentation. No preamble, no explanation, no markdown formatting.`;

  const text = await callAIEngine(prompt);
  console.log("🤖 Raw Stylist Response:\n", text);
  
  let result;
  try {
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1 || firstBrace >= lastBrace) {
      throw new Error("No JSON object bounds found in the response.");
    }
    const cleanJSONString = text.substring(firstBrace, lastBrace + 1);
    result = JSON.parse(cleanJSONString);
  } catch (err) {
    console.error("Failed to parse styling response:", err.message, text.substring(0, 300));
    throw new Error("Stylist AI returned malformed JSON.");
  }

  if (!result.outfits || !Array.isArray(result.outfits)) {
    throw new Error("Invalid outfit structure from Stylist AI.");
  }

  // 6. Hydrate back to clean frontend structure
  const hydrated = hydrateOutfits(result.outfits, idMap);

  // 7. Budget enforcement post-filter
  const withinBudget = hydrated.filter(o => o.totalPrice <= budget);
  
  if (withinBudget.length === 0) {
    console.warn("⚠️ All generated outfits exceeded budget. Returning them sorted by price anyway.");
    return hydrated.sort((a, b) => a.totalPrice - b.totalPrice);
  }
  
  return withinBudget;
}

/**
 * Auto-Complete an outfit based on locked items on the dressing rack
 */
async function completeOutfitWithAI(
  lockedItems,
  budget,
  gender,
  colorSeason = null,
  prioritizeSeasonColors = false
) {
  // 1. Calculate locked items sum
  const lockedPriceSum = Object.keys(lockedItems).reduce((sum, key) => {
    const item = lockedItems[key];
    return sum + (item ? item.price : 0);
  }, 0);
  
  const remainingBudget = budget - lockedPriceSum;
  if (remainingBudget <= 0) {
    throw new Error(`Your locked items cost ₹${lockedPriceSum}, which already exceeds the budget of ₹${budget}.`);
  }

  // 2. Identify empty slots and map to categories
  const emptyCategories = [];
  if (!lockedItems.top) emptyCategories.push({ key: 'top', category: 'shirt', label: 'topwear' });
  if (!lockedItems.bottom) emptyCategories.push({ key: 'bottom', category: 'trouser', label: 'bottomwear' });
  if (!lockedItems.shoes) emptyCategories.push({ key: 'shoes', category: 'shoes', label: 'footwear' });
  if (!lockedItems.accessories) emptyCategories.push({ key: 'accessories', category: 'watch', label: 'accessory' });

  if (emptyCategories.length === 0) {
    throw new Error("All slots are already filled. Clear some slots first to style with AI!");
  }

  // 3. Fetch candidates from Myntra for empty categories in parallel
  const allCandidates = [];
  const fetchPromises = emptyCategories.map(async (slot) => {
    let colorTag = '';
    if (prioritizeSeasonColors && colorSeason) {
      const seasonPalette = {
        spring: 'yellow',
        summer: 'blue',
        autumn: 'mustard',
        winter: 'black'
      }[colorSeason.toLowerCase()];
      if (seasonPalette) colorTag = seasonPalette + '-';
    }
    
    const query = `${colorTag}${slot.category}`;
    
    // Tier 1: Live scrape from Myntra
    let scraped = await fetchMyntraLive(query, 15);
    
    if (scraped && scraped.length > 0) {
      console.log(`✅ Live scrape got ${scraped.length} items for "${query}" (locked-slot fill).`);
      autoCacheProducts(scraped, query, gender, slot.category).catch(() => {});
    } else {
      // Tier 2: Slug-based DB lookup
      console.log(`⚠️ Live fetch failed for "${query}". Trying slug DB cache...`);
      scraped = await getProductsBySlug(query, gender, 15);
      
      if (!scraped || scraped.length === 0) {
        // Tier 3: Generic text-search fallback
        console.log(`   ⚠️ No slug cache for "${query}". Falling back to text search...`);
        const localProducts = await getLocalProducts();
        scraped = searchLocalFallback(localProducts, slot.category, query);
      }
    }
    
    scraped = (scraped || []).slice(0, 15);
    scraped.forEach(p => {
      p.category = slot.category;
      allCandidates.push(p);
    });
  });

  await Promise.all(fetchPromises);

  // 4. Deduplicate brands and merge with locked items
  const diverseCandidates = deduplicateBrands(allCandidates, 3);
  const finalCandidates = [...diverseCandidates];
  const lockedKeys = Object.keys(lockedItems).filter(key => lockedItems[key] !== null);
  
  lockedKeys.forEach(key => {
    const item = lockedItems[key];
    const specialId = `locked_${key}`;
    finalCandidates.push({
      ...item,
      id: specialId,
      productId: specialId,
      productUrl: item.productUrl || '',
      category: key === 'top' ? 'shirt' : key === 'bottom' ? 'trouser' : key === 'shoes' ? 'shoes' : 'watch'
    });
  });

  // 5. Build Candidate Catalog text
  const { idMap, catalogText } = buildCandidateCatalog(finalCandidates);

  // 6. Construct prompt
  const lockedDescriptions = lockedKeys.map(key => {
    const item = lockedItems[key];
    return `- ${key.toUpperCase()}: ${item.brand} ${item.title} (Price: ₹${item.price})`;
  }).join('\n');

  const emptyDescriptions = emptyCategories.map(slot => `- ${slot.key.toUpperCase()} (${slot.label})`).join('\n');

  const prompt = `You are a professional fashion stylist AI.
The user is building an outfit on their dressing rack and has locked these pieces:
${lockedDescriptions}

You MUST complete this outfit by selecting matching items from the catalog for these empty slots:
${emptyDescriptions}

=== INSTRUCTIONS ===
1. Select exactly one complementary item from the catalog for each of the empty slots.
2. You MUST include all the locked items in the outfit:
   - If topwear is locked, use the exact locked topwear item_id (which starts with "locked_top").
   - If bottomwear is locked, use the exact locked bottomwear item_id (which starts with "locked_bottom").
   - If footwear is locked, use the exact locked footwear item_id (which starts with "locked_shoes").
   - If accessories are locked, use the exact locked accessory item_id (which starts with "locked_accessories").
3. The total price of the complete outfit (including locked pieces and newly selected pieces) MUST be close to the budget of ₹${budget} and MUST NOT exceed this budget ceiling.
4. Ensure the colors, style, and brand tier of the new items coordinate beautifully with the locked items.

=== CATALOG ===
${catalogText}

=== OUTPUT SCHEMA ===
Return a single minified JSON object containing exactly one outfit matching this structure:
{
  "outfit": {
    "total_price": number (sum of exact prices of selected items),
    "why_this_works": "string (under 15 words explaining why the matches complement the locked pieces)",
    "items": [
      { "item_id": "string (matching item_id from catalog)", "category": "top | bottom | footwear | accessory" }
    ]
  }
}
Output only the raw JSON. No preamble, no explain, no markdown block.`;

  const text = await callAIEngine(prompt);
  console.log("🤖 Complete Outfit AI Response:\n", text);

  let result;
  try {
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1 || firstBrace >= lastBrace) {
      throw new Error("No JSON object bounds found.");
    }
    result = JSON.parse(text.substring(firstBrace, lastBrace + 1));
  } catch (err) {
    console.error("Malformed autocomplete response:", err.message, text);
    throw new Error("Stylist AI failed to return a valid combination.");
  }

  const outfit = result.outfit;
  if (!outfit || !outfit.items) {
    throw new Error("Stylist AI returned empty outfit recommendations.");
  }

  // Hydrate outfit items from our idMap
  const hydratedItems = outfit.items.map(oItem => {
    const matched = idMap.get(oItem.item_id);
    if (!matched) return null;

    // Normalize raw scraped or local keys
    const image_url = matched.image_url || matched.searchImage || (matched.images && matched.images[0]?.src) || matched.localImagePath || '';
    const productUrl = matched.productUrl || (matched.landingPageUrl ? `https://www.myntra.com/${matched.landingPageUrl}` : '');
    const title = matched.productName || matched.title || '';

    return {
      title: title,
      brand: matched.brand || 'Myntra',
      price: matched.price,
      localImagePath: matched.localImagePath || image_url,
      productUrl: productUrl,
      category: matched.category
    };
  }).filter(Boolean);

  return {
    success: true,
    totalPrice: outfit.total_price,
    whyThisWorks: outfit.why_this_works,
    items: hydratedItems
  };
}

module.exports = { 
  generateOutfits, 
  fetchMyntraLive, 
  getLocalProducts, 
  searchLocalFallback,
  generateAISearchQueries,
  deduplicateBrands,
  buildCandidateCatalog,
  hydrateOutfits,
  completeOutfitWithAI,
  callAIEngine,
  autoCacheProducts,
  getProductsBySlug
};
