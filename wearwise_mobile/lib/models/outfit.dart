class OutfitItem {
  final String itemId;
  final String category;
  final String title;
  final int price;
  final int mrp;
  final String brand;
  final String? color;
  final String? sizes;
  final String? rating;
  final String platform;
  final String imageUrl;
  final String localImagePath;
  final String? productUrl;

  OutfitItem({
    required this.itemId,
    required this.category,
    required this.title,
    required this.price,
    required this.mrp,
    required this.brand,
    this.color,
    this.sizes,
    this.rating,
    required this.platform,
    required this.imageUrl,
    required this.localImagePath,
    this.productUrl,
  });

  factory OutfitItem.fromJson(Map<String, dynamic> json) {
    return OutfitItem(
      itemId: json['item_id'] ?? '',
      category: json['category'] ?? '',
      title: json['title'] ?? '',
      price: (json['price'] as num?)?.toInt() ?? 0,
      mrp: (json['mrp'] as num?)?.toInt() ?? 0,
      brand: json['brand'] ?? '',
      color: json['color'],
      sizes: json['sizes'],
      rating: json['rating']?.toString(),
      platform: json['platform'] ?? 'Myntra',
      imageUrl: json['image_url'] ?? '',
      localImagePath: json['localImagePath'] ?? json['image_url'] ?? '',
      productUrl: json['productUrl'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'item_id': itemId,
      'category': category,
      'title': title,
      'price': price,
      'mrp': mrp,
      'brand': brand,
      'color': color,
      'sizes': sizes,
      'rating': rating,
      'platform': platform,
      'image_url': imageUrl,
      'localImagePath': localImagePath,
      'productUrl': productUrl,
    };
  }
}

class Outfit {
  final String outfitId;
  final String occasion;
  final int totalPrice;
  final int budget;
  final String currency;
  final String whyThisWorks;
  final String stylingNotes;
  final String formalityTier;
  final double score;
  final List<OutfitItem> items;

  Outfit({
    required this.outfitId,
    required this.occasion,
    required this.totalPrice,
    required this.budget,
    required this.currency,
    required this.whyThisWorks,
    required this.stylingNotes,
    required this.formalityTier,
    required this.score,
    required this.items,
  });

  factory Outfit.fromJson(Map<String, dynamic> json) {
    var list = json['items'] as List? ?? [];
    List<OutfitItem> outfitItems = list.map((i) => OutfitItem.fromJson(i)).toList();

    return Outfit(
      outfitId: json['outfit_id'] ?? '',
      occasion: json['occasion'] ?? '',
      totalPrice: (json['total_price'] as num?)?.toInt() ?? 0,
      budget: (json['budget'] as num?)?.toInt() ?? 0,
      currency: json['currency'] ?? 'INR',
      whyThisWorks: json['why_this_works'] ?? '',
      stylingNotes: json['styling_notes'] ?? '',
      formalityTier: json['formality_tier'] ?? '',
      score: (json['score'] as num?)?.toDouble() ?? 0.0,
      items: outfitItems,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'outfit_id': outfitId,
      'occasion': occasion,
      'total_price': totalPrice,
      'budget': budget,
      'currency': currency,
      'why_this_works': whyThisWorks,
      'styling_notes': stylingNotes,
      'formality_tier': formalityTier,
      'score': score,
      'items': items.map((i) => i.toJson()).toList(),
    };
  }
}
