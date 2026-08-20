const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Product = require('../models/Product');

const FALLBACK_DB_PATH = path.join(__dirname, 'db_fallback.json');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/wearwise';

// Define a list of high-quality Men's products from Myntra, Amazon, Flipkart, and The Souled Store
const mensProducts = [
  // Myntra Shirts
  {
    title: "Roadster Men Navy Blue Regular Fit Casual Shirt",
    price: 899,
    platform: "Myntra",
    category: "shirt",
    brand: "Roadster",
    gender: "mens",
    localImagePath: "mens/shirt/men_shirt_1.jpg",
    productUrl: "https://www.myntra.com/shirts/roadster/roadster-men-navy-blue-casual-shirt/1001",
    metadata: { color_primary: "navy", material: "cotton", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Wrogn Men Olive Green Slim Fit Checked Casual Shirt",
    price: 1499,
    platform: "Myntra",
    category: "shirt",
    brand: "Wrogn",
    gender: "mens",
    localImagePath: "mens/shirt/men_shirt_2.jpg",
    productUrl: "https://www.myntra.com/shirts/wrogn/wrogn-men-checked-casual-shirt/1002",
    metadata: { color_primary: "olive", material: "cotton", fit_type: "slim", formality: "casual", occasion_tags: ["date", "daily"], pattern: "checked", season: "all_season" }
  },
  
  // The Souled Store Shirts & Hoodies
  {
    title: "The Souled Store Men Black Batman Oversized Tee",
    price: 999,
    platform: "The Souled Store",
    category: "shirt",
    brand: "The Souled Store",
    gender: "mens",
    localImagePath: "mens/shirt/souled_batman.jpg",
    productUrl: "https://www.thesouledstore.com/product/men-oversized-t-shirts/batman-dark-knight",
    metadata: { color_primary: "black", material: "cotton", fit_type: "oversized", formality: "casual", occasion_tags: ["daily", "college", "party"], pattern: "graphic", season: "all_season" }
  },
  {
    title: "The Souled Store Men Harry Potter Gryffindor Crest Hoodie",
    price: 1999,
    platform: "The Souled Store",
    category: "shirt",
    brand: "The Souled Store",
    gender: "mens",
    localImagePath: "mens/shirt/souled_hp.jpg",
    productUrl: "https://www.thesouledstore.com/product/men-hoodies/harry-potter-gryffindor",
    metadata: { color_primary: "maroon", material: "fleece", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "travel"], pattern: "printed", season: "winter" }
  },

  // Amazon Shirts
  {
    title: "Dennis Lingo Men Slim Fit Green Cotton Casual Shirt",
    price: 849,
    platform: "Amazon",
    category: "shirt",
    brand: "Dennis Lingo",
    gender: "mens",
    localImagePath: "mens/shirt/amazon_dennis.jpg",
    productUrl: "https://www.amazon.in/dp/B08XM5X6LN",
    metadata: { color_primary: "green", material: "cotton", fit_type: "slim", formality: "casual", occasion_tags: ["daily", "office", "date"], pattern: "solid", season: "summer" }
  },

  // Myntra Trousers
  {
    title: "Levi's Men 511 Slim Fit Blue Denim Jeans",
    price: 2799,
    platform: "Myntra",
    category: "trouser",
    brand: "Levi's",
    gender: "mens",
    localImagePath: "mens/trouser/men_trouser_1.jpg",
    productUrl: "https://www.myntra.com/jeans/levis/levis-men-511-blue-jeans/2001",
    metadata: { color_primary: "blue", material: "denim", fit_type: "slim", formality: "casual", occasion_tags: ["daily", "college", "date"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Allen Solly Men Khaki Slim Fit Chino Trousers",
    price: 1899,
    platform: "Myntra",
    category: "trouser",
    brand: "Allen Solly",
    gender: "mens",
    localImagePath: "mens/trouser/men_trouser_3.jpg",
    productUrl: "https://www.myntra.com/trousers/allen-solly/allen-solly-men-khaki-chinos/2003",
    metadata: { color_primary: "khaki", material: "cotton", fit_type: "slim", formality: "smart_casual", occasion_tags: ["office", "date", "daily"], pattern: "solid", season: "all_season" }
  },

  // The Souled Store Trousers
  {
    title: "The Souled Store Men Olive Cargo Jogger Pants",
    price: 1799,
    platform: "The Souled Store",
    category: "trouser",
    brand: "The Souled Store",
    gender: "mens",
    localImagePath: "mens/trouser/souled_cargo.jpg",
    productUrl: "https://www.thesouledstore.com/product/men-joggers/cargo-olive",
    metadata: { color_primary: "olive", material: "cotton", fit_type: "relaxed", formality: "casual", occasion_tags: ["daily", "college", "travel"], pattern: "solid", season: "all_season" }
  },

  // Amazon Trousers
  {
    title: "Lymio Men Casual Black Cargo Trackpants",
    price: 799,
    platform: "Amazon",
    category: "trouser",
    brand: "Lymio",
    gender: "mens",
    localImagePath: "mens/trouser/amazon_lymio.jpg",
    productUrl: "https://www.amazon.in/dp/B0CKN2WJGL",
    metadata: { color_primary: "black", material: "polyester", fit_type: "relaxed", formality: "casual", occasion_tags: ["gym", "daily", "travel"], pattern: "solid", season: "all_season" }
  },

  // Outerwear blazers
  {
    title: "Wrogn Men Tan Brown Faux Leather Jacket",
    price: 3999,
    platform: "Myntra",
    category: "shirt",
    brand: "Wrogn",
    gender: "mens",
    localImagePath: "mens/shirt/men_jacket_1.jpg",
    productUrl: "https://www.myntra.com/jackets/wrogn/wrogn-men-leather-jacket/1009",
    metadata: { color_primary: "tan", material: "leather", fit_type: "regular", formality: "casual", occasion_tags: ["party", "date"], pattern: "solid", season: "winter" }
  },
  {
    title: "Allen Solly Men Navy Blue Solid Blazer",
    price: 4999,
    platform: "Myntra",
    category: "shirt",
    brand: "Allen Solly",
    gender: "mens",
    localImagePath: "mens/shirt/men_blazer_1.jpg",
    productUrl: "https://www.myntra.com/blazers/allen-solly/allen-solly-men-blazer/1010",
    metadata: { color_primary: "navy", material: "wool_blend", fit_type: "slim", formality: "formal", occasion_tags: ["office", "interview", "wedding"], pattern: "solid", season: "winter" }
  },

  // Shoes (Myntra, Amazon, Flipkart)
  {
    title: "Puma Men White Court Star Sneakers",
    price: 2999,
    platform: "Myntra",
    category: "shoes",
    brand: "Puma",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&q=80",
    productUrl: "https://www.myntra.com/shoes/puma/puma-men-white-sneakers/3001",
    metadata: { color_primary: "white", material: "leather", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college", "date", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Red Tape Men Tan Leather Formal Oxford Shoes",
    price: 2499,
    platform: "Myntra",
    category: "shoes",
    brand: "Red Tape",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=500&q=80",
    productUrl: "https://www.myntra.com/shoes/red-tape/red-tape-men-tan-oxfords/3002",
    metadata: { color_primary: "tan", material: "leather", fit_type: "regular", formality: "formal", occasion_tags: ["office", "interview", "wedding"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Sparx Men Sporty Mesh Walking Shoes",
    price: 1299,
    platform: "Amazon",
    category: "shoes",
    brand: "Sparx",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B08XMC878P",
    metadata: { color_primary: "black", material: "mesh", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "gym"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Roadster Men Black Solid Casual Slip-On Shoes",
    price: 1299,
    platform: "Flipkart",
    category: "shoes",
    brand: "Roadster",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=500&q=80",
    productUrl: "https://www.flipkart.com/roadster-slip-on-sneakers-men/p/itm1001",
    metadata: { color_primary: "black", material: "canvas", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college"], pattern: "solid", season: "all_season" }
  },

  // Watches
  {
    title: "Casio Vintage Digital Watch - Silver",
    price: 1695,
    platform: "Myntra",
    category: "watch",
    brand: "Casio",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=500&q=80",
    productUrl: "https://www.myntra.com/watches/casio/casio-vintage-silver-watch/4001",
    metadata: { color_primary: "silver", material: "stainless_steel", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Timex Men Analog Blue Dial Metal Watch",
    price: 2499,
    platform: "Amazon",
    category: "watch",
    brand: "Timex",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B0CKN2W3TL",
    metadata: { color_primary: "blue", material: "metal", fit_type: "regular", formality: "formal", occasion_tags: ["office", "wedding"], pattern: "solid", season: "all_season" }
  },

  // Bags
  {
    title: "Wildcraft Men Black & Grey Robust Backpack",
    price: 1899,
    platform: "Myntra",
    category: "bag",
    brand: "Wildcraft",
    gender: "mens",
    localImagePath: "mens/bag/men_bag_1.jpg",
    productUrl: "https://www.myntra.com/bags/wildcraft/wildcraft-robust-backpack/5001",
    metadata: { color_primary: "grey", material: "polyester", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college", "travel"], pattern: "solid", season: "all_season" }
  },

  // Ethnic Wear
  {
    title: "Manyavar Men Maroon Solid Kurta with Churidar",
    price: 2999,
    platform: "Myntra",
    category: "ethnic_wear",
    brand: "Manyavar",
    gender: "mens",
    localImagePath: "mens/ethnic/men_ethnic_1.jpg",
    productUrl: "https://www.myntra.com/ethnic/manyavar/manyavar-men-maroon-kurta-set/6001",
    metadata: { color_primary: "maroon", material: "silk", fit_type: "regular", formality: "ethnic", occasion_tags: ["wedding", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Fabindia Men Cotton Silk Red Ethnic Kurta Set",
    price: 2499,
    platform: "Myntra",
    category: "ethnic_wear",
    brand: "Fabindia",
    gender: "mens",
    localImagePath: "mens/ethnic/men_ethnic_3.jpg",
    productUrl: "https://www.myntra.com/ethnic/fabindia/fabindia-men-red-silk-set/6003",
    metadata: { color_primary: "red", material: "silk", fit_type: "regular", formality: "ethnic", occasion_tags: ["wedding", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Tommy Hilfiger Men Black Textured Leather Belt",
    price: 1899,
    platform: "Amazon",
    category: "belt",
    brand: "Tommy Hilfiger",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1624222247344-550fb8ec5519?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B08KH5S299",
    metadata: { color_primary: "black", material: "leather", fit_type: "regular", formality: "formal", occasion_tags: ["office", "wedding"], pattern: "textured", season: "all_season" }
  },
  {
    title: "Puma Men Black Smart Leather Belt",
    price: 1299,
    platform: "Flipkart",
    category: "belt",
    brand: "Puma",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?w=500&q=80",
    productUrl: "https://www.flipkart.com/puma-men-casual-black-belt/p/itm4002",
    metadata: { color_primary: "black", material: "leather", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college"], pattern: "solid", season: "all_season" }
  },
  {
    title: "The Souled Store Men Silver Steel Curb Chain Link",
    price: 699,
    platform: "The Souled Store",
    category: "jewellery",
    brand: "The Souled Store",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=500&q=80",
    productUrl: "https://www.thesouledstore.com/product/accessories/silver-steel-curb-chain",
    metadata: { color_primary: "silver", material: "stainless_steel", fit_type: "regular", formality: "casual", occasion_tags: ["party", "date"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Puma Men Matte Black Steel Ring",
    price: 799,
    platform: "Flipkart",
    category: "jewellery",
    brand: "Puma",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=500&q=80",
    productUrl: "https://www.flipkart.com/puma-matte-black-ring/p/itm7002",
    metadata: { color_primary: "black", material: "stainless_steel", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "The Souled Store Men Silver Lion Head Ring",
    price: 599,
    platform: "The Souled Store",
    category: "jewellery",
    brand: "The Souled Store",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=500&q=80",
    productUrl: "https://www.thesouledstore.com/product/accessories/silver-lion-head-ring",
    metadata: { color_primary: "silver", material: "alloy", fit_type: "regular", formality: "casual", occasion_tags: ["party", "date"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Amazon Men Braided Black Leather Bracelet",
    price: 899,
    platform: "Amazon",
    category: "jewellery",
    brand: "Generic",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B08KG7K9LL",
    metadata: { color_primary: "black", material: "leather", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college", "date"], pattern: "braided", season: "all_season" }
  },
  {
    title: "Puma Men Black Leather Chelsea Boots",
    price: 3999,
    platform: "Amazon",
    category: "shoes",
    brand: "Puma",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B08KG8J9KK",
    metadata: { color_primary: "black", material: "leather", fit_type: "regular", formality: "smart_casual", occasion_tags: ["office", "date", "party"], pattern: "solid", season: "winter" }
  },
  {
    title: "Zara Men Minimalist Suede Loafers",
    price: 4999,
    platform: "Zara",
    category: "shoes",
    brand: "Zara",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=500&q=80",
    productUrl: "https://www.zara.com/in/en/suede-loafers-p1302.html",
    metadata: { color_primary: "brown", material: "suede", fit_type: "regular", formality: "smart_casual", occasion_tags: ["date", "office", "wedding"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Nike Men Court Vision White Sneaker",
    price: 5995,
    platform: "Amazon",
    category: "shoes",
    brand: "Nike",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B08KG9L0LL",
    metadata: { color_primary: "white", material: "leather", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college", "date"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Zara Men Black Onyx Bead Bracelet",
    price: 999,
    platform: "Zara",
    category: "jewellery",
    brand: "Zara",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=500&q=80",
    productUrl: "https://www.zara.com/in/en/bead-bracelet-p1402.html",
    metadata: { color_primary: "black", material: "stone", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Tommy Hilfiger Men Steel Dog Tag Necklace",
    price: 2499,
    platform: "Tommy Hilfiger",
    category: "jewellery",
    brand: "Tommy Hilfiger",
    gender: "mens",
    localImagePath: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B08KH1M2MM",
    metadata: { color_primary: "silver", material: "stainless_steel", fit_type: "regular", formality: "casual", occasion_tags: ["party", "date", "college"], pattern: "solid", season: "all_season" }
  }
];

// Define a list of high-quality Women's accessories and clothes from Myntra, Amazon, Flipkart, NewMe, and Savana
const womensAccessories = [
  // Shoes (Flats/Juttis/Heels/Sneakers)
  {
    title: "House of Pataudi Women Gold-Toned Mojaris",
    price: 1299,
    platform: "Myntra",
    category: "shoes",
    brand: "House of Pataudi",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=500&q=80",
    productUrl: "https://www.myntra.com/shoes/house-of-pataudi/pataudi-women-gold-mojaris/7001",
    metadata: { color_primary: "gold", material: "leather", fit_type: "regular", formality: "ethnic", occasion_tags: ["wedding", "party"], pattern: "embroidered", season: "all_season" }
  },
  {
    title: "Anouk Women Pink Embellished Traditional Juttis",
    price: 899,
    platform: "Myntra",
    category: "shoes",
    brand: "Anouk",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=500&q=80",
    productUrl: "https://www.myntra.com/shoes/anouk/anouk-women-pink-juttis/7002",
    metadata: { color_primary: "pink", material: "fabric", fit_type: "regular", formality: "ethnic", occasion_tags: ["wedding", "daily"], pattern: "embroidered", season: "all_season" }
  },
  {
    title: "Savana Women White Retro Chunky Sole Sneakers",
    price: 2999,
    platform: "Savana",
    category: "shoes",
    brand: "Savana",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1556906781-9a412961c28c?w=500&q=80",
    productUrl: "https://www.savana.com/product/shoes/retro-white-sneakers",
    metadata: { color_primary: "white", material: "synthetic", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college", "date"], pattern: "solid", season: "all_season" }
  },

  // Bags (Clutches/Sling Bags/Totes)
  {
    title: "Lavie Women Gold-Toned Textured Wristlet Clutch",
    price: 1599,
    platform: "Myntra",
    category: "bag",
    brand: "Lavie",
    gender: "womens",
    localImagePath: "womens/bag/women_bag_1.jpg",
    productUrl: "https://www.myntra.com/bags/lavie/lavie-women-gold-clutch/8001",
    metadata: { color_primary: "gold", material: "synthetic", fit_type: "regular", formality: "ethnic", occasion_tags: ["wedding", "party"], pattern: "textured", season: "all_season" }
  },
  {
    title: "Savana Women Beige Structured Minimalist Shoulder Bag",
    price: 1899,
    platform: "Savana",
    category: "bag",
    brand: "Savana",
    gender: "womens",
    localImagePath: "womens/bag/savana_bag.jpg",
    productUrl: "https://www.savana.com/product/bags/minimalist-beige",
    metadata: { color_primary: "beige", material: "leatherette", fit_type: "regular", formality: "smart_casual", occasion_tags: ["office", "date", "daily"], pattern: "solid", season: "all_season" }
  },

  // Watches
  {
    title: "Titan Raga Women Rose Gold Metal Analog Watch",
    price: 4495,
    platform: "Myntra",
    category: "watch",
    brand: "Titan",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=500&q=80",
    productUrl: "https://www.myntra.com/watches/titan/titan-raga-rose-gold/9001",
    metadata: { color_primary: "rose_gold", material: "metal", fit_type: "regular", formality: "formal", occasion_tags: ["office", "date", "wedding", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Savana Women Gold-Toned Multi-Layer Chain Accessory",
    price: 599,
    platform: "Savana",
    category: "watch",
    brand: "Savana",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=500&q=80",
    productUrl: "https://www.savana.com/product/accessories/gold-chain",
    metadata: { color_primary: "gold", material: "alloy", fit_type: "regular", formality: "casual", occasion_tags: ["party", "date"], pattern: "solid", season: "all_season" }
  },

  // Apparel & Dresses from NewMe, Savana, and Flipkart
  {
    title: "NewMe Women Lilac Corset Crop Top",
    price: 1199,
    platform: "NewMe",
    category: "shirt",
    brand: "NewMe",
    gender: "womens",
    localImagePath: "womens/shirt/newme_corset.jpg",
    productUrl: "https://www.newmeasia.com/product/tops/corset-lilac",
    metadata: { color_primary: "purple", material: "cotton_blend", fit_type: "slim", formality: "casual", occasion_tags: ["party", "date", "college"], pattern: "solid", season: "summer" }
  },
  {
    title: "NewMe Women White Wide-Leg High-Rise Denim Jeans",
    price: 2299,
    platform: "NewMe",
    category: "trouser",
    brand: "NewMe",
    gender: "womens",
    localImagePath: "womens/trouser/newme_denim.jpg",
    productUrl: "https://www.newmeasia.com/product/denim/wide-leg-white",
    metadata: { color_primary: "white", material: "denim", fit_type: "relaxed", formality: "casual", occasion_tags: ["daily", "college"], pattern: "solid", season: "all_season" }
  },
  {
    title: "NewMe Women Emerald Green Silk Backless Slip Dress",
    price: 2499,
    platform: "NewMe",
    category: "shirt",
    brand: "NewMe",
    gender: "womens",
    localImagePath: "womens/shirt/newme_slip.jpg",
    productUrl: "https://www.newmeasia.com/product/dresses/emerald-slip",
    metadata: { color_primary: "green", material: "silk", fit_type: "slim", formality: "party", occasion_tags: ["party", "date"], pattern: "solid", season: "summer" }
  },
  {
    title: "Savana Women Floral Pink Tiered Summer Dress",
    price: 2899,
    platform: "Savana",
    category: "shirt",
    brand: "Savana",
    gender: "womens",
    localImagePath: "womens/shirt/savana_dress.jpg",
    productUrl: "https://www.savana.com/product/dresses/pink-tiered-floral",
    metadata: { color_primary: "pink", material: "cotton", fit_type: "relaxed", formality: "casual", occasion_tags: ["daily", "date"], pattern: "floral", season: "summer" }
  },
  
  // The Souled Store Women
  {
    title: "The Souled Store Women Marvel Printed White Cropped Tee",
    price: 799,
    platform: "The Souled Store",
    category: "shirt",
    brand: "The Souled Store",
    gender: "womens",
    localImagePath: "womens/shirt/souled_marvel.jpg",
    productUrl: "https://www.thesouledstore.com/product/women-crop-tops/marvel-logo",
    metadata: { color_primary: "white", material: "cotton", fit_type: "crop", formality: "casual", occasion_tags: ["daily", "college"], pattern: "graphic", season: "summer" }
  },

  // Amazon and Flipkart Ethnic Wear options
  {
    title: "Lymio Women Printed Georgette Kurta Set with Dupatta",
    price: 1499,
    platform: "Amazon",
    category: "ethnic_wear",
    brand: "Lymio",
    gender: "womens",
    localImagePath: "womens/ethnic/amazon_kurta.jpg",
    productUrl: "https://www.amazon.in/dp/B0CKN2W4XL",
    metadata: { color_primary: "green", material: "georgette", fit_type: "regular", formality: "ethnic", occasion_tags: ["wedding", "daily"], pattern: "printed", season: "all_season" }
  },
  {
    title: "Anubhutee Women Pink Solid Cotton Straight Kurti",
    price: 799,
    platform: "Flipkart",
    category: "ethnic_wear",
    brand: "Anubhutee",
    gender: "womens",
    localImagePath: "womens/ethnic/flipkart_anubhutee.jpg",
    productUrl: "https://www.flipkart.com/anubhutee-women-straight-kurta/p/itm2001",
    metadata: { color_primary: "pink", material: "cotton", fit_type: "regular", formality: "ethnic", occasion_tags: ["daily", "office"], pattern: "solid", season: "summer" }
  },
  {
    title: "Divastri Women Turquoise Blue Woven Art Silk Saree",
    price: 1199,
    platform: "Flipkart",
    category: "ethnic_wear",
    brand: "Divastri",
    gender: "womens",
    localImagePath: "womens/ethnic/flipkart_divastri.jpg",
    productUrl: "https://www.flipkart.com/divastri-woven-silk-saree/p/itm2002",
    metadata: { color_primary: "blue", material: "art_silk", fit_type: "regular", formality: "ethnic", occasion_tags: ["wedding", "party"], pattern: "woven", season: "all_season" }
  },
  {
    title: "Zara Women Gold Buckle Black Leather Belt",
    price: 1999,
    platform: "Amazon",
    category: "belt",
    brand: "Zara",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B0BKL3892T",
    metadata: { color_primary: "black", material: "leather", fit_type: "regular", formality: "formal", occasion_tags: ["office", "date", "wedding"], pattern: "solid", season: "all_season" }
  },
  {
    title: "NewMe Women Gold Plated Butterfly Hoop Earrings",
    price: 499,
    platform: "NewMe",
    category: "jewellery",
    brand: "NewMe",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&q=80",
    productUrl: "https://www.newmeasia.com/product/accessories/butterfly-hoop-earrings",
    metadata: { color_primary: "gold", material: "gold_plated", fit_type: "regular", formality: "casual", occasion_tags: ["party", "date", "daily"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Savana Women Sterling Silver Solitaire Ring",
    price: 899,
    platform: "Savana",
    category: "jewellery",
    brand: "Savana",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=500&q=80",
    productUrl: "https://www.savana.com/product/accessories/silver-solitaire-ring",
    metadata: { color_primary: "silver", material: "sterling_silver", fit_type: "regular", formality: "formal", occasion_tags: ["wedding", "date", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Giva Women Rose Gold Plated Heart Pendant Necklace",
    price: 1699,
    platform: "Flipkart",
    category: "jewellery",
    brand: "Giva",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=500&q=80",
    productUrl: "https://www.flipkart.com/giva-rose-gold-heart-pendant/p/itm6002",
    metadata: { color_primary: "rose_gold", material: "silver", fit_type: "regular", formality: "formal", occasion_tags: ["date", "wedding", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Swarovski Women Silver Plated Crystal Stud Earrings",
    price: 2999,
    platform: "Amazon",
    category: "jewellery",
    brand: "Swarovski",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1630019852942-f89202989a59?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B08KG6H8QL",
    metadata: { color_primary: "silver", material: "crystal", fit_type: "regular", formality: "formal", occasion_tags: ["wedding", "party", "date"], pattern: "solid", season: "all_season" }
  },
  {
    title: "YouBella Women Gold-Plated Traditional Temple Jewellery Set",
    price: 1299,
    platform: "Flipkart",
    category: "jewellery",
    brand: "YouBella",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=500&q=80",
    productUrl: "https://www.flipkart.com/youbella-traditional-jewellery-set/p/itm7001",
    metadata: { color_primary: "gold", material: "gold_plated", fit_type: "regular", formality: "ethnic", occasion_tags: ["wedding", "party"], pattern: "embroidered", season: "all_season" }
  },
  {
    title: "NewMe Women Gold Chunky Link Chain Bracelet",
    price: 399,
    platform: "NewMe",
    category: "jewellery",
    brand: "NewMe",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=500&q=80",
    productUrl: "https://www.newmeasia.com/product/accessories/gold-link-chain-bracelet",
    metadata: { color_primary: "gold", material: "alloy", fit_type: "regular", formality: "casual", occasion_tags: ["party", "date", "college"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Savana Women Pearl Droplet Hoop Earrings",
    price: 499,
    platform: "Savana",
    category: "jewellery",
    brand: "Savana",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&q=80",
    productUrl: "https://www.savana.com/product/accessories/pearl-droplet-hoops",
    metadata: { color_primary: "white", material: "pearl", fit_type: "regular", formality: "casual", occasion_tags: ["date", "daily", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Zara Women Leather Strappy Block Heels",
    price: 3990,
    platform: "Zara",
    category: "shoes",
    brand: "Zara",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=500&q=80",
    productUrl: "https://www.zara.com/in/en/strappy-block-heels-p1502.html",
    metadata: { color_primary: "beige", material: "leather", fit_type: "regular", formality: "formal", occasion_tags: ["wedding", "party", "date"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Puma Women Mayze Platform White Sneaker",
    price: 4999,
    platform: "Puma",
    category: "shoes",
    brand: "Puma",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B08KG1M3NN",
    metadata: { color_primary: "white", material: "leather", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "college", "date"], pattern: "solid", season: "all_season" }
  },
  {
    title: "NewMe Women Strappy Square Toe Sandals",
    price: 1499,
    platform: "NewMe",
    category: "shoes",
    brand: "NewMe",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=500&q=80",
    productUrl: "https://www.newmeasia.com/product/shoes/strappy-square-toe-sandals",
    metadata: { color_primary: "black", material: "synthetic", fit_type: "regular", formality: "casual", occasion_tags: ["daily", "date", "college"], pattern: "solid", season: "summer" }
  },
  {
    title: "Giva Women Sterling Silver Infinity Bracelet",
    price: 1899,
    platform: "Flipkart",
    category: "jewellery",
    brand: "Giva",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=500&q=80",
    productUrl: "https://www.flipkart.com/giva-sterling-silver-infinity-bracelet/p/itm7003",
    metadata: { color_primary: "silver", material: "sterling_silver", fit_type: "regular", formality: "formal", occasion_tags: ["date", "wedding", "party"], pattern: "solid", season: "all_season" }
  },
  {
    title: "Swarovski Women Rose Gold Plated Crystal Ring",
    price: 5999,
    platform: "Amazon",
    category: "jewellery",
    brand: "Swarovski",
    gender: "womens",
    localImagePath: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=500&q=80",
    productUrl: "https://www.amazon.in/dp/B08KH2N3PP",
    metadata: { color_primary: "rose_gold", material: "crystal", fit_type: "regular", formality: "formal", occasion_tags: ["wedding", "date", "party"], pattern: "solid", season: "all_season" }
  }
];

async function fixAndSeed() {
  console.log('🔄 Loading db_fallback.json...');
  if (!fs.existsSync(FALLBACK_DB_PATH)) {
    console.error('❌ Fallback JSON file not found at:', FALLBACK_DB_PATH);
    process.exit(1);
  }

  const fileContent = fs.readFileSync(FALLBACK_DB_PATH, 'utf-8');
  let products = JSON.parse(fileContent);

  console.log(`📊 Initial stats: ${products.length} products total.`);

  // 1. Re-categorize existing items:
  let correctedCount = 0;
  
  products.forEach(p => {
    const titleLower = p.title.toLowerCase();
    const brandLower = (p.brand || '').toLowerCase();
    
    // List of female brand names and keywords
    const femaleBrands = ['libas', 'ahika', 'anouk', 'varanga', 'anubhutee', 'tokyo talkies', 'athena', 'sangria', 'soch', 'indo era', 'bunaai', 'biba', 'w', 'alkrit', 'melange', 'here&now women', 'dressberry'];
    const femaleKeywords = ['kurta', 'kurti', 'saree', 'lehenga', 'gown', 'palazzo', 'leggings', 'churidar', 'heels', 'flats', 'clutch', 'crop top', 'blouse', 'skirt', 'jumpsuit', 'dress'];
    
    let isWomens = false;
    
    if (femaleBrands.some(brand => brandLower.includes(brand))) {
      isWomens = true;
    }
    
    if (femaleKeywords.some(keyword => titleLower.includes(keyword))) {
      isWomens = true;
    }
    
    if (titleLower.includes('women') || titleLower.includes('girl') || titleLower.includes('female')) {
      isWomens = true;
    }
    
    if (isWomens && p.gender !== 'womens') {
      p.gender = 'womens';
      correctedCount++;
    }
  });

  console.log(`✅ Corrected gender field to 'womens' for ${correctedCount} female products.`);

  // 2. Filter out any previously appended Men's or Women's seeded products to avoid duplicates
  products = products.filter(p => !p.itemId || (!p.itemId.startsWith('mens_seeded_') && !p.itemId.startsWith('womens_seeded_')));

  // 3. Append the new diverse Men's products list
  mensProducts.forEach((mp, i) => {
    mp.itemId = `mens_seeded_${String(i + 1).padStart(3, '0')}`;
    products.push(mp);
  });
  console.log(`➕ Added ${mensProducts.length} high-quality Men's fashion products.`);

  // 4. Append the new diverse Women's accessories/clothes
  womensAccessories.forEach((wa, i) => {
    wa.itemId = `womens_seeded_${String(i + 1).padStart(3, '0')}`;
    products.push(wa);
  });
  console.log(`➕ Added ${womensAccessories.length} high-quality Women's accessories/shoes/clothes.`);

  // 5. Save updated list back to file
  console.log('💾 Saving to db_fallback.json...');
  fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(products, null, 2), 'utf-8');
  console.log('✅ Successfully updated local JSON file!');

  // 6. If MongoDB is running, update the database as well
  try {
    console.log('🔌 Syncing with MongoDB...');
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 2000 });
    
    console.log('🗑️ Clearing existing items in MongoDB...');
    await Product.deleteMany({});
    
    console.log('📤 Inserting all updated products into MongoDB...');
    await Product.insertMany(products);
    console.log('✅ Sync with MongoDB completed successfully!');
  } catch (err) {
    console.warn(`⚠️ Could not sync with MongoDB (${err.message}). Local JSON remains updated.`);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
    console.log('🏁 Process finished.');
  }
}

fixAndSeed();
