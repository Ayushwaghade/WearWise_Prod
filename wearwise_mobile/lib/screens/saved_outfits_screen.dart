import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:lucide_icons/lucide_icons.dart';
import '../theme.dart';
import '../providers/outfit_provider.dart';
import 'results_screen.dart';

class SavedOutfitsScreen extends StatelessWidget {
  const SavedOutfitsScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final provider = Provider.of<OutfitProvider>(context);
    final textTheme = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(LucideIcons.arrowLeft, color: WearWiseTheme.indigo),
          onPressed: () => Navigator.pop(context),
        ),
        title: Text(
          'SAVED WARDROBE',
          style: textTheme.labelLarge?.copyWith(
            fontSize: 14,
            letterSpacing: 2,
            color: WearWiseTheme.indigo,
          ),
        ),
      ),
      body: provider.savedOutfits.isEmpty
          ? Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    LucideIcons.heart,
                    color: WearWiseTheme.ink.withOpacity(0.15),
                    size: 64,
                  ),
                  const SizedBox(height: 18),
                  Text(
                    'YOUR WARDROBE IS EMPTY',
                    style: textTheme.labelLarge?.copyWith(
                      color: WearWiseTheme.ink.withOpacity(0.4),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Heart outfits from the results slip to save them here.',
                    textAlign: TextAlign.center,
                    style: textTheme.bodyMedium?.copyWith(
                      color: WearWiseTheme.ink.withOpacity(0.5),
                    ),
                  ),
                ],
              ),
            )
          : ListView.builder(
              itemCount: provider.savedOutfits.length,
              padding: const EdgeInsets.all(16.0),
              itemBuilder: (context, index) {
                final outfit = provider.savedOutfits[index];
                return Padding(
                  key: ValueKey(outfit.outfitId),
                  padding: const EdgeInsets.only(bottom: 24.0),
                  child: ReceiptCard(outfit: outfit),
                );
              },
            ),
    );
  }
}
