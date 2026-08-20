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

module.exports = mongoose.model('Product', ProductSchema);
