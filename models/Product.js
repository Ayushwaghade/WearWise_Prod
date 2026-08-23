const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  price: {
    type: Number,
    required: true
  },
  platform: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  gender: {
    type: String,
    required: true,
    enum: ['mens', 'womens', 'unisex']
  },
  brand: {
    type: String,
    default: ''
  },
  primaryColour: {
    type: String,
    default: ''
  },
  originalImageUrl: {
    type: String
  },
  localImagePath: {
    type: String
  },
  productUrl: {
    type: String,
    required: true
  },
  // Search slugs that returned this product (self-growing index)
  searchSlugs: {
    type: [String],
    default: []
  },
  // Raw scraped fields preserved for rich LLM catalog input
  searchImage: {
    type: String,
    default: ''
  },
  rating: {
    type: Number,
    default: null
  },
  mrp: {
    type: Number,
    default: null
  },
  sizes: {
    type: String,
    default: ''
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  vector_embeddings: {
    type: [Number],
    default: []
  }
}, {
  timestamps: true
});

// Index for text search and quick catalog lookups
ProductSchema.index({ category: 1, gender: 1, price: 1 });
// Index for slug-based cache lookups
ProductSchema.index({ searchSlugs: 1 });
// Unique constraint on productUrl to prevent duplicates
ProductSchema.index({ productUrl: 1 }, { unique: true });

module.exports = mongoose.model('Product', ProductSchema);
