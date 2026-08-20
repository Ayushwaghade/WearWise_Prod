import 'package:flutter/material.dart';
import '../models/outfit.dart';
import '../services/api_service.dart';

class OutfitProvider with ChangeNotifier {
  List<Outfit> _recommendations = [];
  final List<Outfit> _savedOutfits = [];
  bool _isLoading = false;
  String? _errorMessage;

  List<Outfit> get recommendations => _recommendations;
  List<Outfit> get savedOutfits => _savedOutfits;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchRecommendations({
    required int budget,
    required String gender,
    required String occasion,
    required String style,
    String? topColor,
    String? bottomColor,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    _recommendations = [];
    notifyListeners();

    try {
      final results = await ApiService.fetchRecommendations(
        budget: budget,
        gender: gender,
        occasion: occasion,
        style: style,
        topColor: topColor,
        bottomColor: bottomColor,
      );
      _recommendations = results;
      if (_recommendations.isEmpty) {
        _errorMessage = 'No outfits found under the budget ceiling. Try increasing budget or changing styles!';
      }
    } catch (e) {
      _errorMessage = e.toString().replaceAll('Exception: ', '');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  void toggleSaveOutfit(Outfit outfit) {
    final index = _savedOutfits.indexWhere((o) => o.outfitId == outfit.outfitId);
    if (index >= 0) {
      _savedOutfits.removeAt(index);
    } else {
      _savedOutfits.add(outfit);
    }
    notifyListeners();
  }

  bool isSaved(Outfit outfit) {
    return _savedOutfits.any((o) => o.outfitId == outfit.outfitId);
  }
}
