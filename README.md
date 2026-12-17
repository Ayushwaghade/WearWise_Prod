# WearWise — Budget-Aware AI Outfit Stylist

Full-stack outfit recommendation platform that assembles complete multi-piece outfits (topwear, bottomwear, footwear, accessories) within a user's INR budget ceiling using real catalog data and a two-pass Google Gemini workflow.

## Tech Stack

- **Frontend (`wearwise-web/`):** React 19, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query
- **Backend (`app.js`, `controllers/`, `services/`, `models/`):** Node.js, Express, MongoDB, Mongoose, Google Gemini (`@google/genai`)

## Key Features

- **3-Tier Product Lookup:** Checks slug-indexed MongoDB catalog first, falls back to live catalog fetch with upsert caching, and degrades to local dataset fallback.
- **Two-Pass Gemini Styling:** Converts mood, occasion, and budget into targeted category queries, then picks grounded outfits with brand diversity and budget filtering.
- **Conversational Refinement & Image Proxy:** Supports interactive follow-up styling chat and backend `/api/image-proxy` handling.

## Setup

```bash
# Backend
npm install
node app.js

# Frontend
cd wearwise-web
npm install
npm run dev
```
