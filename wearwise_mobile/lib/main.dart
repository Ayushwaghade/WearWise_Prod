import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'theme.dart';
import 'providers/outfit_provider.dart';
import 'screens/home_screen.dart';

void main() {
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => OutfitProvider()),
      ],
      child: const WearWiseApp(),
    ),
  );
}

class WearWiseApp extends StatelessWidget {
  const WearWiseApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'WearWise',
      debugShowCheckedModeBanner: false,
      theme: WearWiseTheme.lightTheme,
      home: const HomeScreen(),
    );
  }
}
