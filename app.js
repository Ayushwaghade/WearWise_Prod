require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const { getRecommendations, getPlaygroundCompletion } = require('./controllers/recommendController');
const { handleImageProxy } = require('./controllers/imageProxyController');
const { handleChatStylist } = require('./controllers/chatController');
const { fetchMyntraLive, getLocalProducts, searchLocalFallback, autoCacheProducts, getProductsBySlug } = require('./services/styleEngine');
const Product = require('./models/Product');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/wearwise';

// Middleware
app.use(cors());
app.use(express.json());

// Serve scraped product images statically at /images
// e.g. http://localhost:5000/images/womens/ethnic_wear/prod_024.jpg
app.use('/images', express.static(path.join(__dirname, 'dataset', 'raw')));

// Routes
app.post('/api/recommend', getRecommendations);
app.post('/api/recommend/complete', getPlaygroundCompletion);
app.post('/api/chat/style', handleChatStylist);
app.get('/api/image-proxy', handleImageProxy);

// Serve catalog products directly
app.get('/api/products', async (req, res) => {
  try {
    let products = [];
    if (mongoose.connection.readyState === 1) {
      products = await Product.find({}).lean();
    } else {
      const fallbackPath = path.join(__dirname, 'dataset', 'db_fallback.json');
      if (fs.existsSync(fallbackPath)) {
        products = JSON.parse(fs.readFileSync(fallbackPath, 'utf-8'));
      }
    }

    // Rewrite remote image paths to use local caching proxy
    const host = req.get('host');
    const protocol = req.protocol;
    const baseUrl = `${protocol}://${host}`;

    const processedProducts = products.map(product => {
      if (product.localImagePath && product.localImagePath.startsWith('http')) {
        return {
          ...product,
          localImagePath: `${baseUrl}/api/image-proxy?url=${encodeURIComponent(product.localImagePath)}`
        };
      }
      return product;
    });

    res.status(200).json({ success: true, count: processedProducts.length, products: processedProducts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Search catalog products from Myntra live scraper
app.get('/api/products/search', async (req, res) => {
  try {
    const { q, category, gender } = req.query;
    
    // 1. Build a search query slug for Myntra
    let searchTerms = [];
    
    // Add gender term
    if (gender === 'womens') searchTerms.push('women');
    else if (gender === 'mens') searchTerms.push('men');
    
    // Add raw query text if any
    if (q) {
      searchTerms.push(q.trim().toLowerCase());
    }
    
    // Add category term if any and if not already in query
    if (category && category !== 'all') {
      const catMap = {
        shirt: 'shirts',
        trouser: 'jeans',
        ethnic_wear: 'ethnic',
        shoes: 'shoes',
        bag: 'bags',
        watch: 'watches'
      };
      const term = catMap[category];
      if (term && (!q || !q.toLowerCase().includes(term))) {
        searchTerms.push(term);
      }
    }
    
    let slug = searchTerms.join(' ').replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    if (!slug) {
      slug = 'all-clothing'; // default fallback query if everything is empty
    }

    console.log(`📡 Catalog Search: Scraping Myntra live for "${slug}"...`);
    let products = await fetchMyntraLive(slug);

    // 2. Auto-cache successful scrapes for self-growing DB
    if (products && products.length > 0) {
      console.log(`✅ Live scrape got ${products.length} items for catalog search "${slug}".`);
      const catMap = { shirt: 'shirt', trouser: 'trouser', shoes: 'shoes', bag: 'bag', watch: 'watch', ethnic_wear: 'ethnic_wear' };
      const mappedCat = catMap[category] || 'shirt';
      const cacheGender = gender || 'unisex';
      autoCacheProducts(products, slug, cacheGender, mappedCat).catch(() => {});
    } else {
      // Tier 2: Slug-based DB lookup
      console.log(`⚠️ Live scrape empty for "${slug}". Trying slug-based DB cache...`);
      products = await getProductsBySlug(slug, gender || 'unisex', 50);
      
      if (!products || products.length === 0) {
        // Tier 3: Generic text-search fallback
        console.log(`   ⚠️ No slug cache. Falling back to generic text search...`);
        const localProducts = await getLocalProducts();
        products = searchLocalFallback(localProducts, category || 'all', slug);
      }
    }

    // 3. Rewrite remote image paths and normalize response object
    const host = req.get('host');
    const protocol = req.protocol;
    const baseUrl = `${protocol}://${host}`;

    const processedProducts = products.map(product => {
      const title = product.productName || product.title || '';
      const brand = product.brand || 'Myntra';
      const price = product.price || 0;
      const mrp = product.mrp || price;
      
      // Resolve image URL
      let image_url = product.image_url || product.searchImage || (product.images && product.images[0]?.src) || '';
      if (!image_url && product.localImagePath) {
        image_url = product.localImagePath;
      }

      // Use image proxy for remote images
      let finalImage = image_url;
      if (image_url && image_url.startsWith('http')) {
        finalImage = `${baseUrl}/api/image-proxy?url=${encodeURIComponent(image_url)}`;
      } else if (image_url) {
        finalImage = `${baseUrl}/images/${image_url}`;
      }

      // Resolve landing page URL
      let pUrl = product.productUrl || (product.landingPageUrl ? `https://www.myntra.com/${product.landingPageUrl}` : '');

      return {
        title,
        brand,
        price,
        mrp,
        category: product.category || category || 'shirt',
        gender: product.gender || gender || 'unisex',
        localImagePath: finalImage,
        productUrl: pUrl
      };
    });

    res.status(200).json({ success: true, count: processedProducts.length, products: processedProducts });
  } catch (err) {
    console.error("❌ Live Catalog Search failed:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Database stats endpoint — monitor the self-growing database
app.get('/api/db-stats', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ connected: false, message: 'MongoDB not connected' });
    }
    const totalProducts = await Product.countDocuments();
    const uniqueSlugs = await Product.distinct('searchSlugs');
    const byCategory = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    const byGender = await Product.aggregate([
      { $group: { _id: '$gender', count: { $sum: 1 } } }
    ]);
    
    res.json({
      connected: true,
      totalProducts,
      uniqueSlugs: uniqueSlugs.length,
      slugSamples: uniqueSlugs.slice(0, 20),
      byCategory,
      byGender
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Base route for health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'WearWise API Engine' });
});

// Database Connection
mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 2000 })
  .then(() => {
    console.log('✅ Connected successfully to MongoDB.');
  })
  .catch((err) => {
    console.warn(`⚠️ MongoDB connection failed (${err.message}).`);
    console.warn('📁 Backend will run in fallback mode querying dataset/db_fallback.json');
  });

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 WearWise Backend Server running on port ${PORT}`);
  console.log(`📂 Static assets served from: ${path.join(__dirname, 'dataset', 'raw')} at http://localhost:${PORT}/images/`);
});
