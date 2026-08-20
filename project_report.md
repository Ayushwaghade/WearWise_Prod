# WearWise — Comprehensive Project Report

**Generated:** $(date)
**Project Root:** `E:\WearWise`

---

## 1. Executive Summary

WearWise is a **cross-platform AI-powered fashion outfit recommender** that assembles complete, budget-constrained outfits by pulling real-time inventory from multiple Indian fashion platforms (Myntra, Ajio, Amazon Fashion, Nykaa Fashion, Flipkart, Meesho). Unlike single-platform apps, WearWise creates the best outfit combination **across all retailers simultaneously** — a key differentiator since each platform only shows its own catalog.

**Core Value Proposition:** One outfit. Multiple platforms. Hard budget ceiling. AI-assembled.

**Tech Stack Overview:**
- **Backend:** Node.js + Express + MongoDB Atlas (with vector search)
- **Frontend Web:** React 19 + Vite + TypeScript + Tailwind CSS v4
- **Mobile:** Flutter (Dart) with Provider state management
- **AI/ML:** Google Gemini Vision (labeling) + Gemini 3.1 Flash (styling engine)
- **Data Pipeline:** Puppeteer + Cheerio scrapers, CSV ingestion, Gemini Vision auto-labeling

---

## 2. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER INTERFACES                          │
├──────────────────────┬──────────────────────┬──────────────────┤
│   React Web (Vite)   │   Flutter Mobile     │   API Clients    │
│   (wearwise-web)     │   (wearwise_mobile)  │   (Postman/cURL) │
└──────────┬───────────┴──────────┬───────────┴────────┬─────────┘
           │                      │                    │
           ▼                      ▼                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API GATEWAY (Express)                      │
│  POST /api/recommend  •  GET /api/products  •  GET /health     │
└──────────────────────────┬──────────────────────────────────────┘
                           │
           ┌───────────────┼───────────────┐
           ▼               ▼               ▼
┌──────────────────┐ ┌──────────────┐ ┌────────────────┐
│  Style Engine    │ │  Product DB  │ │  Live Scrapers │
│  (Gemini AI)     │ │  (MongoDB)   │ │  (Myntra/Meesho)│
└────────┬─────────┘ └──────┬───────┘ └───────┬────────┘
         │                  │                 │
         ▼                  ▼                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DATA PIPELINE (Offline)                      │
│  Scrapers → HTML Ingestor → Gemini Vision Labeler → MongoDB    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Project Structure

```
E:\WearWise
├── app.js                          # Express server entry point
├── package.json                    # Root dependencies
├── .env                            # API keys (6 Gemini keys)
├── WearWise_Implementation_Plan.md # Full 20-week roadmap
├── fashion-item-labeling-SKILL.md  # Gemini labeling schema
├── controllers/
│   └── recommendController.js      # API request handler
├── models/
│   └── Product.js                  # Mongoose schema
├── services/
│   └── styleEngine.js              # Core AI styling pipeline
├── dataset/                        # Scraping & ingestion toolkit
│   ├── master_scraper.js           # Myntra bulk scraper (125 queries)
│   ├── meesho_scraper.js           # Puppeteer-based Meesho scraper
│   ├── html_ingester.js            # Offline HTML → DB parser
│   ├── labeler.js                  # Gemini Vision auto-labeling
│   ├── sync_to_mongo.js            # JSON ↔ MongoDB sync
│   ├── backup_and_clear.js         # DB maintenance
│   ├── fix_dataset.js              # Data quality fixes
│   ├── scan_full_csv.js            # CSV analysis
│   └── test_*.js                   # Platform probe scripts
├── wearwise-web/                   # React + Vite frontend
│   ├── src/
│   │   ├── components/             # UI components
│   │   ├── pages/                  # Route pages
│   │   ├── hooks/                  # Custom hooks
│   │   ├── store/                  # Zustand state
│   │   ├── api/                    # Axios client
│   │   └── types/                  # TypeScript types
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── wearwise_mobile/                # Flutter mobile app
│   ├── lib/
│   │   ├── main.dart
│   │   ├── models/
│   │   ├── providers/
│   │   ├── screens/
│   │   ├── services/
│   │   └── widgets/
│   ├── pubspec.yaml
│   └── android/ios/linux/macos/web/
└── Skill/Fashion_Stylist_Skill/    # AI styling domain knowledge
    ├── SKILL.md                    # Main styling methodology
    ├── color-and-silhouette.md     # Color theory reference
    ├── occasions.md                # Indian festive/ethnic rules
    └── output-schema.md            # JSON output specification
```

---

## 4. Core Modules Deep Dive

### 4.1 Backend API (`app.js`)

**Endpoints:**
- `POST /api/recommend` — Main outfit generation endpoint
- `GET /api/products` — Catalog browsing (MongoDB or fallback JSON)
- `GET /health` — Health check

**Static Assets:** Serves scraped images at `/images/*` from `dataset/raw/`

**Database:** MongoDB Atlas with fallback to `dataset/db_fallback.json`

### 4.2 Style Engine (`services/styleEngine.js`)

The **core AI pipeline** that transforms user intent into purchasable outfits:

```
User Request (budget, occasion, gender, style, colors)
         │
         ▼
┌────────────────────────────────────────┐
│ 1. QUERY BLUEPRINT GENERATION          │
│    - Maps occasion/style/budget to     │
│      5-6 targeted Myntra search queries│
│    - Budget-aware brand routing:       │
│      High (₹7k+) → Tommy Hilfiger,     │
│      Levi's, Puma, Fossil              │
│      Medium → Wrogn, Roadster,         │
│      Red Tape, Fastrack                │
│      Low → Highlander, Asian,          │
│      Roadster basics                   │
└────────────────────┬───────────────────┘
                     │
                     ▼
┌────────────────────────────────────────┐
│ 2. LIVE PARALLEL FETCHING              │
│    - 5-6 concurrent Myntra scrapes     │
│    - 15 items each → ~75 candidates    │
│    - Graceful fallback to local DB     │
│      if scraping fails/blocked         │
└────────────────────┬───────────────────┘
                     │
                     ▼
┌────────────────────────────────────────┐
│ 3. CANDIDATE CATALOG FORMATTING        │
│    - Rich text lines with:             │
│      item_id | price | brand | color  │
│      | sizes | rating | title          │
└────────────────────┬───────────────────┘
                     │
                     ▼
┌────────────────────────────────────────┐
│ 4. GEMINI STYLIST PROMPT               │
│    - Injects full Fashion Stylist      │
│      Skill (4 markdown files)          │
│    - Enforces budget as HARD ceiling   │
│    - Requires 65-100% budget utilization│
│    - Outputs ONLY item_id + category   │
└────────────────────┬───────────────────┘
                     │
                     ▼
┌────────────────────────────────────────┐
│ 5. HYDRATION & VALIDATION              │
│    - Maps item_ids back to full        │
│      product objects                   │
│    - Filters outfits over budget       │
│    - Returns 3-5 complete outfits      │
└────────────────────────────────────────┘
```

**Key Features:**
- **Budget-aware brand routing** — prevents suggesting ₹2000 items for ₹8000 budget
- **Color preference injection** — topColor/bottomColor flow through to queries
- **Ethnic wear specialization** — separate query paths for wedding/festival
- **Diversity enforcement** — no duplicate items across outfits
- **T-shirt guarantee** — at least one casual outfit uses tee/polo as anchor

### 4.3 Fashion Stylist Skill System (`Skill/Fashion_Stylist_Skill/`)

Domain knowledge encoded as markdown for Gemini:

| File | Purpose |
|------|---------|
| `SKILL.md` | Main methodology: 7-step pipeline, budget allocation (40-55% anchor, 20-30% complementary, 15-25% footwear, 5-15% accessories), scoring weights |
| `color-and-silhouette.md` | Color theory (analogous/complementary/monochromatic/triadic), 60-30-10 rule, proportion rules, pattern mixing |
| `occasions.md` | **Indian festive deep-dive**: 9 sub-occasions (Diwali, Navratri, Mehndi, Sangeet, Wedding guest, Reception, Temple, Holi) with garment vocab, color rules, fabric guidance |
| `output-schema.md` | Strict JSON schema + worked Diwali example |

**Critical Indian Context Rules:**
- Red reserved for bride at Hindu weddings
- White/black avoided at most Hindu functions
- Fabric = comfort decision (chanderi/cotton-silk for long daytime events)
- Accessories shift formality without changing garment

### 4.4 Data Pipeline (`dataset/`)

#### 4.4.1 Master Scraper (`master_scraper.js`)
- **125 targeted Myntra queries** across 10 slots
- **Slot targets:** 600 men's shirts, 450 men's bottoms, 450 men's shoes, 300 men's accessories, 600 women's tops, 450 women's bottoms, 450 women's shoes, 400 women's bags, 350 men's ethnic, 500 women's ethnic
- **Session rotation** every 50 requests (5 user agents)
- **Image validation** — rejects <5KB placeholders
- **Checkpoint resume** via `progress.csv` + `db_fallback.json`
- **Dry-run mode** (`--dry-run`) for testing

#### 4.4.2 Meesho Scraper (`meesho_scraper.js`)
- **Puppeteer-based** (Meesho is JS-heavy)
- Extracts from `__NEXT_DATA__` or DOM fallback
- Covers ethnic women, accessories, men's ethnic, tops, bottoms, footwear

#### 4.4.3 HTML Ingester (`html_ingester.js`)
- **Offline parser** for saved search pages
- Supports: Amazon, Myntra, Meesho, Flipkart, Shopify
- Filename convention: `platform_gender_category_query.html`
- Archives processed files

#### 4.4.4 Gemini Vision Labeler (`labeler.js`)
- **6 concurrent workers** (6 API keys)
- 4s delay/worker → ~15 RPM/key (within free tier)
- Loads `fashion-item-labeling-SKILL.md` as prompt context
- Outputs structured metadata per schema:
  ```json
  {
    "category": "shirt",
    "category_group": "topwear",
    "gender": "mens",
    "formality": "casual",
    "color_primary": "navy",
    "color_family": "neutral",
    "occasion_tags": ["office", "date"],
    "season": "all_season",
    "pattern": "solid",
    "pattern_intensity": "plain",
    "material": "cotton",
    "style_aesthetic": "classic",
    "fit_type": "slim",
    "sleeve_length": "full",
    "neckline": "collared"
  }
  ```
- Resumable — skips already-labeled items

### 4.5 Frontend Web (`wearwise-web/`)

**Stack:** React 19 + TypeScript + Vite 8 + Tailwind v4 + TanStack Query + Zustand + React Router 7

**Pages:**
- `/` — Home: Budget slider, occasion picker, gender toggle, style tags
- `/results` — Outfit grid with skeleton loaders
- `/outfit/:id` — Detail view with buy links
- `/saved` — Bookmarked outfits (localStorage)

**Key Components:**
- `BudgetSlider` — ₹500–₹10,000
- `OccasionPicker` — Office, Date, Wedding, Festival, Party, College
- `OutfitCard` — Collage image, total price vs budget, platform badges, AI styling note
- `PlatformBadge` — Myntra/Ajio/Amazon colored chips

**Design System:** Custom fonts (Bricolage Grotesque, Inter, Space Mono), paper/ink color palette, receipt-style cards with jagged bottom edge

### 4.6 Mobile App (`wearwise_mobile/`)

**Flutter 3.38 + Dart 3.10**

**Dependencies:**
- `provider` — State management
- `google_fonts` — Typography
- `http` — API calls
- `lucide_icons` — Icon set
- `url_launcher` — Deep links to product pages

**Platforms:** Android, iOS, Web, Linux, macOS, Windows

---

## 5. Data Models

### 5.1 Product (MongoDB)
```javascript
{
  title: String,
  price: Number,
  platform: Enum['Amazon','Myntra','Ajio','Nykaa Fashion','MockStore'],
  category: Enum['shirt','trouser','shoes','watch','bag','ethnic_wear'],
  gender: Enum['mens','womens','unisex'],
  originalImageUrl: String,
  localImagePath: String,      // Relative to dataset/raw/
  productUrl: String,          // Deep link
  brand: String,
  metadata: {
    color_primary: String,
    color_secondary: String,
    material: String,
    fit_type: String,
    formality: Enum['casual','smart_casual','semi_formal','formal','ethnic','athletic'],
    occasion_tags: [String],
    pattern: String,
    season: Enum['summer','winter','monsoon','all_season']
  },
  vector_embeddings: [Number]  // For future vector search
}
```

### 5.2 Outfit Response
```json
{
  "success": true,
  "outfits": [
    {
      "title": "Diwali Mustard Kurta Set",
      "stylingNote": "Warm analogous mustard-to-rust reads festive without heavy embellishment.",
      "totalPrice": 2849,
      "items": [
        {
          "category": "topwear",
          "title": "Manyavar Men Maroon Solid Kurta",
          "price": 1650,
          "brand": "Manyavar",
          "image_url": "http://localhost:5000/images/mens/ethnic/...",
          "productUrl": "https://www.myntra.com/...",
          "platform": "Myntra"
        }
      ]
    }
  ]
}
```

---

## 6. Key Algorithms & Logic

### 6.1 Budget Allocation (from SKILL.md)
| Category | % of Budget | Notes |
|----------|-------------|-------|
| Anchor (top+bottom or dress/kurta set) | 40–55% | Solved first, sets color story |
| Complementary (bottom/dupatta/jacket) | 20–30% | Completes anchor |
| Footwear | 15–25% | **Protected floor** — never cut for budget |
| Accessories | 5–15% | Solved last, carries 10% accent color |

**Tight budget protocol:** Cut accessories → cheaper complementary → never touch anchor/footwear floor.

### 6.2 Scoring Weights (Catalog Matching)
- Color match to intent: **40%**
- Occasion/formality tag match: **25%**
- Silhouette/fit match: **20%**
- Pattern/formality compatibility: **15%**
- Category/price: Hard filters

### 6.3 Diversity Filter
- No item reused across outfits
- At least one outfit uses T-shirt/polo as topwear anchor (casual)
- Color story must differ (analogous vs complementary vs monochromatic)

### 6.4 Query Blueprint Logic
```javascript
// Example: budget=8000, occasion=wedding, gender=mens, style=ethnic
// → High budget ethnic route
[
  {category: 'topwear_1', query: 'men-manyavar-kurta'},
  {category: 'topwear_2', query: 'men-fabindia-kurta-sets'},
  {category: 'bottomwear', query: 'men-churidar'},
  {category: 'footwear', query: 'men-mojaris'},
  {category: 'accessory', query: 'men-watches'}
]
```

---

## 7. Environment & Configuration

### 7.1 Required Environment Variables (`.env`)
```bash
# Gemini API (6 keys for concurrent labeling)
GEMINI_API_KEY_1=...
GEMINI_API_KEY_2=...
GEMINI_API_KEY_3=...
GEMINI_API_KEY_4=...
GEMINI_API_KEY_5=...
GEMINI_API_KEY_6=...
GEMINI_API_KEY=...           # Fallback

# Database
MONGODB_URI=mongodb://localhost:27017/wearwise
# Or MongoDB Atlas URI

# Optional
PORT=5000
GEMINI_MODEL=gemini-3.1-flash-lite-preview
```

### 7.2 Session Data Folder
- Configured at `E:\KLAUSE\clause`
- All downloads, generated files, screenshots stored here
- Rule: **Never write outside session folder without permission**

---

## 8. Development Workflows

### 8.1 Start Backend
```bash
cd E:\WearWise
npm install
node app.js
# → Server on http://localhost:5000
```

### 8.2 Start Frontend
```bash
cd wearwise-web
npm install
npm run dev
# → Vite dev server (typically http://localhost:5173)
```

### 8.3 Run Scrapers
```bash
cd dataset
npm install

# Full Myntra scrape (resumable)
node master_scraper.js

# Dry run (5 items/slot)
node master_scraper.js --dry-run

# Meesho (Puppeteer)
node meesho_scraper.js

# Ingest saved HTML pages
node html_ingester.js
```

### 8.4 Label Images with Gemini Vision
```bash
cd dataset
node labeler.js
# Uses 6 workers, 4s delay each
# Resumes from checkpoint automatically
```

### 8.5 Sync Local JSON ↔ MongoDB
```bash
cd dataset
node sync_to_mongo.js
```

### 8.6 Test API
```bash
node test_api.js
# POSTs to /api/recommend with sample payload
```

---

## 9. Current Status & Known Gaps

### ✅ Completed
- [x] Backend API with MongoDB + fallback
- [x] Style Engine with Gemini + Fashion Stylist Skill
- [x] Myntra bulk scraper (125 queries, checkpoint resume)
- [x] Meesho Puppeteer scraper
- [x] HTML ingester (5 platforms)
- [x] Gemini Vision auto-labeler (6 workers)
- [x] React web app (Home, Results, Detail, Saved)
- [x] Flutter mobile scaffold
- [x] Fashion Stylist Skill knowledge base (4 files)
- [x] Budget-aware query routing
- [x] Ethnic wear specialization

### 🚧 In Progress / Partial
- [ ] Ajio/Amazon/Flipkart live API integration (only Myntra + Meesho live)
- [ ] Vector embeddings + MongoDB Atlas Vector Search
- [ ] User authentication (Firebase Auth)
- [ ] Saved outfits backend sync (currently localStorage only)
- [ ] Affiliate link tracking
- [ ] Analytics (Mixpanel/PostHog)

### 📋 Planned (Per Implementation Plan)
- Phase 2 (Week 7-10): Live API integrations, AI pipeline hardening
- Phase 3 (Week 11-14): Frontend polish, festive mode deep-dive
- Phase 4 (Week 15-16): Beta launch (20 users)
- Phase 5 (Week 17-20): Monetization, catalog scaling to 5000 items

---

## 10. File Inventory (Key Files)

| Path | Lines | Purpose |
|------|-------|---------|
| `app.js` | ~80 | Express server, routes, static assets |
| `services/styleEngine.js` | ~550 | Core AI styling pipeline |
| `controllers/recommendController.js` | ~60 | Request validation, error handling |
| `models/Product.js` | ~50 | Mongoose schema |
| `dataset/master_scraper.js` | ~600 | Myntra bulk scraper |
| `dataset/meesho_scraper.js` | ~400 | Puppeteer Meesho scraper |
| `dataset/html_ingester.js` | ~350 | Multi-platform HTML parser |
| `dataset/labeler.js` | ~200 | Gemini Vision labeling |
| `dataset/fix_dataset.js` | ~300 | Data quality corrections |
| `Skill/Fashion_Stylist_Skill/SKILL.md` | ~400 | Styling methodology |
| `Skill/Fashion_Stylist_Skill/occasions.md` | ~350 | Indian festive rules |
| `wearwise-web/src/store/useAppStore.ts` | ~80 | Zustand state (budget, occasion, saved outfits) |
| `wearwise-web/src/pages/Results.tsx` | ~150 | Outfit grid with TanStack Query |
| `wearwise-web/src/components/OutfitCard.tsx` | ~120 | Receipt-style outfit card |

---

## 11. API Reference

### POST `/api/recommend`
**Request:**
```json
{
  "budget": 5000,
  "occasion": "wedding",
  "gender": "mens",
  "style": "ethnic",
  "topColor": "maroon",
  "bottomColor": "cream"
}
```

**Response:**
```json
{
  "success": true,
  "outfits": [
    {
      "title": "Wedding Maroon Kurta Set",
      "stylingNote": "Maroon kurta with cream churidar — classic wedding guest palette.",
      "totalPrice": 4850,
      "items": [
        {
          "category": "topwear",
          "title": "Manyavar Men Maroon Solid Kurta",
          "price": 2999,
          "brand": "Manyavar",
          "image_url": "http://localhost:5000/images/mens/ethnic/...",
          "productUrl": "https://www.myntra.com/...",
          "platform": "Myntra"
        }
      ]
    }
  ]
}
```

### GET `/api/products`
Returns all catalog items with metadata.

### GET `/health`
```json
{ "status": "ok", "service": "WearWise API Engine" }
```

---

## 12. Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| `window.__myx` missing | Myntra blocked request / bot detection | Rotate user agent, add delay, use session rotation |
| Gemini 429 / quota exceeded | Free tier RPM limit | 6 keys + 4s delay = ~90 RPM total |
| Images <5KB | Placeholder/lazy-load images | Downloader validates size, rejects |
| MongoDB connection failed | Atlas IP whitelist / URI wrong | Check `.env`, fallback to `db_fallback.json` |
| Meesho `__NEXT_DATA__` empty | Page structure changed | Update Puppeteer selectors, check `meesho_raw_response.html` |
| Labeler skips items | Already has `metadata.formality` | Delete `metadata` field or use `--force` |

---

## 13. Extending the System

### Add New Platform
1. Add scraper in `dataset/` (follow `master_scraper.js` pattern)
2. Add parser in `html_ingester.js`
3. Add platform enum in `models/Product.js`
4. Add query blueprint in `styleEngine.js` → `generateDiverseQueryBlueprint`
5. Test with `test_<platform>.js`

### Add New Occasion
1. Edit `Skill/Fashion_Stylist_Skill/occasions.md`
2. Add sub-occasion rules (garment, color, fabric, avoid)
3. Update `generateDiverseQueryBlueprint` for query routing
4. Test with `occasion: "new_occasion"`

### Modify Budget Allocation
Edit `Skill/Fashion_Stylist_Skill/SKILL.md` → Budget allocation logic section.

---

## 14. License & Credits

**Internal Project** — WearWise v1.0

**External Dependencies:**
- Google Gemini API (Vision + Text)
- Myntra, Meesho, Ajio, Amazon, Flipkart (data sources)
- Unsplash (demo images in gallery)
- Open source libraries per `package.json` files

---

*Report generated from live codebase analysis. For questions, refer to implementation plan: `WearWise_Implementation_Plan.md`*