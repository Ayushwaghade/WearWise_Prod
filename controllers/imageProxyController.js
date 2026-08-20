const fs = require('fs');
const path = require('path');
const axios = require('axios');
const crypto = require('crypto');

const CACHE_DIR = path.join(__dirname, '..', 'dataset', 'image_cache');
const MAX_CACHE_SIZE = 50;

// Ensure cache directory exists
if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

// In-memory array of filenames, ordered from least recently used (index 0) to most recently used (end)
let lruQueue = [];

// Initialize LRU queue from disk stats on startup
try {
  const files = fs.readdirSync(CACHE_DIR)
    .filter(f => f.endsWith('.jpg'))
    .map(f => {
      const filePath = path.join(CACHE_DIR, f);
      const stat = fs.statSync(filePath);
      return { filename: f, mtime: stat.mtimeMs };
    });
  
  // Sort by mtimeMs ascending (oldest first)
  files.sort((a, b) => a.mtime - b.mtime);
  
  // Populate queue
  lruQueue = files.map(f => f.filename);
  
  console.log(`💾 Image cache initialized. Found ${lruQueue.length} files in cache.`);
  
  // Enforce size limit immediately on startup
  while (lruQueue.length > MAX_CACHE_SIZE) {
    const oldest = lruQueue.shift();
    const oldestPath = path.join(CACHE_DIR, oldest);
    try {
      if (fs.existsSync(oldestPath)) {
        fs.unlinkSync(oldestPath);
        console.log(`🧹 LRU Startup: Evicted oldest cache file: ${oldest}`);
      }
    } catch (err) {
      console.warn('⚠️ Failed to evict startup cache file:', err.message);
    }
  }
} catch (err) {
  console.error('Failed to initialize image cache queue:', err.message);
}

// Helper to record file access (move to end of queue and touch mtime)
function recordAccess(filename, filePath) {
  const idx = lruQueue.indexOf(filename);
  if (idx !== -1) {
    lruQueue.splice(idx, 1);
  }
  lruQueue.push(filename);
  
  // Update file modification time on disk asynchronously
  const now = new Date();
  fs.utimes(filePath, now, now, (err) => {
    if (err) console.warn(`⚠️ Failed to update mtime for ${filename}:`, err.message);
  });
}

// Helper to handle new file additions and prune oldest if limit exceeded
function addFileToCache(filename, filePath) {
  const idx = lruQueue.indexOf(filename);
  if (idx !== -1) {
    lruQueue.splice(idx, 1);
  }
  lruQueue.push(filename);
  
  // Evict oldest if limit is exceeded
  while (lruQueue.length > MAX_CACHE_SIZE) {
    const oldest = lruQueue.shift();
    const oldestPath = path.join(CACHE_DIR, oldest);
    try {
      if (fs.existsSync(oldestPath)) {
        fs.unlinkSync(oldestPath);
        console.log(`🧹 LRU Cache: Evicted oldest image: ${oldest}`);
      }
    } catch (err) {
      console.warn('⚠️ Failed to evict cache file:', err.message);
    }
  }
}

/**
 * Image Caching Proxy Handler
 * GET /api/image-proxy?url=<image_url>
 */
async function handleImageProxy(req, res) {
  try {
    const imageUrl = req.query.url;

    if (!imageUrl) {
      return res.status(400).send('Missing url parameter.');
    }

    // 1. Generate cached filename using MD5 hash of target URL
    const hash = crypto.createHash('md5').update(imageUrl).digest('hex');
    const cachedFilename = `${hash}.jpg`;
    const cachedFilePath = path.join(CACHE_DIR, cachedFilename);

    // 2. Serve from cache if it exists
    if (fs.existsSync(cachedFilePath)) {
      recordAccess(cachedFilename, cachedFilePath);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.sendFile(cachedFilePath);
    }

    // 3. If not cached, fetch from remote source
    console.log(`📥 Caching proxy mismatch. Fetching remote image: ${imageUrl}`);
    
    const response = await axios({
      method: 'get',
      url: imageUrl,
      responseType: 'stream',
      timeout: 10000 // 10s timeout
    });

    // 4. Write to temp file first, then rename on success
    const tmpFilePath = cachedFilePath + '.tmp';
    const writeStream = fs.createWriteStream(tmpFilePath);
    
    // Set caching headers on the client response
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Content-Type', response.headers['content-type'] || 'image/jpeg');

    response.data.pipe(writeStream);
    response.data.pipe(res);

    writeStream.on('finish', () => {
      fs.rename(tmpFilePath, cachedFilePath, (err) => {
        if (err) {
          console.warn('⚠️ Failed to rename cached image:', err.message);
        } else {
          addFileToCache(cachedFilename, cachedFilePath);
        }
      });
    });

    writeStream.on('error', () => {
      fs.unlink(tmpFilePath, () => {}); // Clean up partial file
    });

  } catch (error) {
    console.error('❌ Image Proxy Error:', error.message);
    
    // Redirect to remote image directly as a fallback to prevent rendering broken assets
    if (req.query.url) {
      return res.redirect(req.query.url);
    }
    
    res.status(500).send('Failed to fetch image.');
  }
}

module.exports = {
  handleImageProxy
};
