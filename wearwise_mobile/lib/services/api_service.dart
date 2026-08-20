import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import '../models/outfit.dart';

class ApiService {
  static String get baseUrl {
    if (kIsWeb) {
      return 'http://localhost:5000/api';
    }
    try {
      if (Platform.isAndroid) {
        return 'http://127.0.0.1:5000/api';
      }
    } catch (_) {
      // Platform is not available on web, fallback
    }
    return 'http://localhost:5000/api';
  }

  static Future<List<Outfit>> fetchRecommendations({
    required int budget,
    required String gender,
    required String occasion,
    required String style,
    String? topColor,
    String? bottomColor,
  }) async {
    final url = Uri.parse('$baseUrl/recommend');
    
    final Map<String, dynamic> body = {
      'budget': budget,
      'gender': gender,
      'occasion': occasion,
      'style': style,
    };

    if (topColor != null && topColor.isNotEmpty) {
      body['topColor'] = topColor;
    }
    if (bottomColor != null && bottomColor.isNotEmpty) {
      body['bottomColor'] = bottomColor;
    }

    try {
      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(body),
      ).timeout(const Duration(seconds: 45));

      if (response.statusCode == 200) {
        final Map<String, dynamic> data = jsonDecode(response.body);
        if (data.containsKey('outfits') && data['outfits'] is List) {
          final List<dynamic> outfitsJson = data['outfits'];
          return outfitsJson.map((o) => Outfit.fromJson(o)).toList();
        }
        return [];
      } else {
        throw HttpException('Server error: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Failed to get recommendations: $e');
    }
  }
}
