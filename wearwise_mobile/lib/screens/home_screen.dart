import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:lucide_icons/lucide_icons.dart';
import '../theme.dart';
import '../providers/outfit_provider.dart';
import 'results_screen.dart';
import 'saved_outfits_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({Key? key}) : super(key: key);

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  String _selectedGender = 'mens';
  double _selectedBudget = 5500;
  String _selectedOccasion = 'casual';
  String _selectedStyle = 'minimal';
  String? _selectedTopColor;
  String? _selectedBottomColor;

  final List<Map<String, dynamic>> _occasions = [
    {'id': 'casual', 'label': 'Casual', 'icon': LucideIcons.smile},
    {'id': 'office', 'label': 'Office', 'icon': LucideIcons.briefcase},
    {'id': 'wedding', 'label': 'Wedding', 'icon': LucideIcons.sparkles},
    {'id': 'date', 'label': 'Date Night', 'icon': LucideIcons.heart},
    {'id': 'party', 'label': 'Party', 'icon': LucideIcons.music},
  ];

  final List<Map<String, dynamic>> _styles = [
    {'id': 'minimal', 'label': 'Minimalist', 'desc': 'Clean shapes & neutrals'},
    {'id': 'bold', 'label': 'Bold', 'desc': 'High-contrast statements'},
    {'id': 'streetwear', 'label': 'Streetwear', 'desc': 'Relaxed cuts & retro items'},
    {'id': 'ethnic', 'label': 'Ethnic Wear', 'desc': 'Traditional heritage styling'},
  ];

  final Map<String, Color> _colors = {
    'white': Colors.white,
    'black': Colors.black,
    'blue': const Color(0xFF0F4C81),
    'grey': Colors.grey,
    'red': const Color(0xFFD62246),
    'green': const Color(0xFF4C956C),
    'yellow': const Color(0xFFF7B538),
    'brown': const Color(0xFF704C2E),
  };

  void _submit() {
    final provider = Provider.of<OutfitProvider>(context, listen: false);
    provider.fetchRecommendations(
      budget: _selectedBudget.toInt(),
      gender: _selectedGender,
      occasion: _selectedOccasion,
      style: _selectedStyle,
      topColor: _selectedTopColor,
      bottomColor: _selectedBottomColor,
    );
    Navigator.push(
      context,
      MaterialPageRoute(builder: (context) => const ResultsScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: Text(
          'WEARWISE',
          style: textTheme.displayMedium?.copyWith(
            letterSpacing: 1.5,
            color: WearWiseTheme.indigo,
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(LucideIcons.heart, color: WearWiseTheme.indigo),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => const SavedOutfitsScreen()),
              );
            },
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SingleChildScrollView(
        child: Padding(
          padding: const EdgeInsets.all(20.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Personalized Live Styling',
                style: textTheme.bodyLarge?.copyWith(
                  color: WearWiseTheme.indigoLight,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 24),

              // 1. Gender Selector
              Text('STYLING FOR', style: textTheme.labelLarge),
              const SizedBox(height: 10),
              Row(
                children: ['mens', 'womens', 'unisex'].map((g) {
                  final isSelected = _selectedGender == g;
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4.0),
                      key: ValueKey('gender_$g'),
                      child: OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          backgroundColor: isSelected ? WearWiseTheme.indigo : WearWiseTheme.cardBg,
                          side: BorderSide(
                            color: isSelected ? WearWiseTheme.indigo : WearWiseTheme.line,
                          ),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
                          padding: const EdgeInsets.symmetric(vertical: 14),
                        ),
                        onPressed: () => setState(() => _selectedGender = g),
                        child: Text(
                          g.toUpperCase(),
                          style: textTheme.labelLarge?.copyWith(
                            color: isSelected ? Colors.white : WearWiseTheme.ink,
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 28),

              // 2. Budget Input
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('OUTFIT BUDGET', style: textTheme.labelLarge),
                  Text(
                    '₹${_selectedBudget.toInt()} INR',
                    style: textTheme.labelLarge?.copyWith(color: WearWiseTheme.coral),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Slider(
                value: _selectedBudget,
                min: 1000,
                max: 15000,
                divisions: 28,
                onChanged: (val) => setState(() => _selectedBudget = val),
              ),
              const SizedBox(height: 28),

              // 3. Occasion Picker
              Text('THE OCCASION', style: textTheme.labelLarge),
              const SizedBox(height: 10),
              SizedBox(
                height: 85,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: _occasions.length,
                  itemBuilder: (context, idx) {
                    final occ = _occasions[idx];
                    final isSelected = _selectedOccasion == occ['id'];
                    return Padding(
                      padding: const EdgeInsets.only(right: 10.0),
                      child: GestureDetector(
                        onTap: () => setState(() => _selectedOccasion = occ['id']),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          width: 85,
                          decoration: BoxDecoration(
                            color: isSelected ? WearWiseTheme.indigo : WearWiseTheme.cardBg,
                            border: Border.all(
                              color: isSelected ? WearWiseTheme.indigo : WearWiseTheme.line,
                            ),
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(
                                occ['icon'],
                                color: isSelected ? Colors.white : WearWiseTheme.ink,
                                size: 20,
                              ),
                              const SizedBox(height: 6),
                              Text(
                                occ['label'],
                                style: textTheme.bodyMedium?.copyWith(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: isSelected ? Colors.white : WearWiseTheme.ink,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 28),

              // 4. Style Picker
              Text('STYLE PREFERENCE', style: textTheme.labelLarge),
              const SizedBox(height: 10),
              Column(
                children: _styles.map((st) {
                  final isSelected = _selectedStyle == st['id'];
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 8.0),
                    child: InkWell(
                      onTap: () => setState(() => _selectedStyle = st['id']),
                      child: Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: isSelected ? WearWiseTheme.indigo : WearWiseTheme.cardBg,
                          border: Border.all(
                            color: isSelected ? WearWiseTheme.indigo : WearWiseTheme.line,
                          ),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  st['label'],
                                  style: textTheme.titleLarge?.copyWith(
                                    fontSize: 15,
                                    color: isSelected ? Colors.white : WearWiseTheme.ink,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  st['desc'],
                                  style: textTheme.bodyMedium?.copyWith(
                                    fontSize: 11,
                                    color: isSelected ? Colors.white.withOpacity(0.7) : WearWiseTheme.ink.withOpacity(0.6),
                                  ),
                                ),
                              ],
                            ),
                            if (isSelected)
                              const Icon(LucideIcons.check, color: Colors.white, size: 18),
                          ],
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 28),

              // 5. Optional Color Swatches
              Text('COLOR PREFERENCES (OPTIONAL)', style: textTheme.labelLarge),
              const SizedBox(height: 14),
              Text('TOP PIECE', style: textTheme.bodyMedium?.copyWith(fontSize: 12, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              SizedBox(
                height: 38,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    GestureDetector(
                      onTap: () => setState(() => _selectedTopColor = null),
                      child: Container(
                        margin: const EdgeInsets.only(right: 8),
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        decoration: BoxDecoration(
                          color: _selectedTopColor == null ? WearWiseTheme.indigo : WearWiseTheme.cardBg,
                          border: Border.all(color: WearWiseTheme.line),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          'ANY',
                          style: textTheme.labelLarge?.copyWith(
                            fontSize: 10,
                            color: _selectedTopColor == null ? Colors.white : WearWiseTheme.ink,
                          ),
                        ),
                      ),
                    ),
                    ..._colors.entries.map((entry) {
                      final isSelected = _selectedTopColor == entry.key;
                      return GestureDetector(
                        onTap: () => setState(() => _selectedTopColor = entry.key),
                        child: Container(
                          width: 36,
                          height: 36,
                          margin: const EdgeInsets.only(right: 8),
                          decoration: BoxDecoration(
                            color: entry.value,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: isSelected ? WearWiseTheme.coral : WearWiseTheme.line,
                              width: isSelected ? 3 : 1.5,
                            ),
                          ),
                          child: isSelected
                              ? Icon(
                                  LucideIcons.check,
                                  color: entry.key == 'white' ? Colors.black : Colors.white,
                                  size: 14,
                                )
                              : null,
                        ),
                      );
                    }).toList(),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              Text('BOTTOM PIECE', style: textTheme.bodyMedium?.copyWith(fontSize: 12, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              SizedBox(
                height: 38,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    GestureDetector(
                      onTap: () => setState(() => _selectedBottomColor = null),
                      child: Container(
                        margin: const EdgeInsets.only(right: 8),
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        decoration: BoxDecoration(
                          color: _selectedBottomColor == null ? WearWiseTheme.indigo : WearWiseTheme.cardBg,
                          border: Border.all(color: WearWiseTheme.line),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          'ANY',
                          style: textTheme.labelLarge?.copyWith(
                            fontSize: 10,
                            color: _selectedBottomColor == null ? Colors.white : WearWiseTheme.ink,
                          ),
                        ),
                      ),
                    ),
                    ..._colors.entries.map((entry) {
                      final isSelected = _selectedBottomColor == entry.key;
                      return GestureDetector(
                        onTap: () => setState(() => _selectedBottomColor = entry.key),
                        child: Container(
                          width: 36,
                          height: 36,
                          margin: const EdgeInsets.only(right: 8),
                          decoration: BoxDecoration(
                            color: entry.value,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: isSelected ? WearWiseTheme.coral : WearWiseTheme.line,
                              width: isSelected ? 3 : 1.5,
                            ),
                          ),
                          child: isSelected
                              ? Icon(
                                  LucideIcons.check,
                                  color: entry.key == 'white' ? Colors.black : Colors.white,
                                  size: 14,
                                )
                              : null,
                        ),
                      );
                    }).toList(),
                  ],
                ),
              ),
              const SizedBox(height: 40),

              // 6. Generate Button
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: WearWiseTheme.indigo,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
                  ),
                  onPressed: _submit,
                  child: Text(
                    'GENERATE OUTFITS',
                    style: textTheme.labelLarge?.copyWith(
                      color: Colors.white,
                      fontSize: 14,
                      letterSpacing: 1.2,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 30),
            ],
          ),
        ),
      ),
    );
  }
}
