import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class WearWiseTheme {
  // Color Palette
  static const Color paper = Color(0xFFF3EFE4);
  static const Color paperDim = Color(0xFFEAE4D4);
  static const Color ink = Color(0xFF201D1A);
  static const Color indigo = Color(0xFF232B4D);
  static const Color indigoLight = Color(0xFF2E3861);
  static const Color marigold = Color(0xFFE8A23D);
  static const Color coral = Color(0xFFE85C41);
  static const Color sage = Color(0xFF6F9A6B);
  static const Color line = Color(0x24201D1A);
  static const Color cardBg = Color(0xFFFFFDF8);

  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: paper,
      primaryColor: indigo,
      colorScheme: const ColorScheme.light(
        primary: indigo,
        secondary: coral,
        tertiary: sage,
        background: paper,
        surface: cardBg,
        onPrimary: Colors.white,
        onSecondary: Colors.white,
        onBackground: ink,
        onSurface: ink,
      ),
      textTheme: TextTheme(
        displayLarge: GoogleFonts.bricolageGrotesque(
          fontSize: 32,
          fontWeight: FontWeight.w800,
          color: ink,
          height: 1.1,
        ),
        displayMedium: GoogleFonts.bricolageGrotesque(
          fontSize: 24,
          fontWeight: FontWeight.bold,
          color: ink,
        ),
        titleLarge: GoogleFonts.bricolageGrotesque(
          fontSize: 20,
          fontWeight: FontWeight.bold,
          color: ink,
        ),
        bodyLarge: GoogleFonts.inter(
          fontSize: 16,
          fontWeight: FontWeight.normal,
          color: ink,
        ),
        bodyMedium: GoogleFonts.inter(
          fontSize: 14,
          fontWeight: FontWeight.normal,
          color: ink,
        ),
        labelLarge: GoogleFonts.spaceMono(
          fontSize: 12,
          fontWeight: FontWeight.bold,
          color: ink,
        ),
      ),
      sliderTheme: SliderThemeData(
        activeTrackColor: indigo,
        inactiveTrackColor: paperDim,
        thumbColor: indigo,
        overlayColor: indigo.withOpacity(0.12),
        valueIndicatorTextStyle: GoogleFonts.spaceMono(
          color: Colors.white,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }
}
