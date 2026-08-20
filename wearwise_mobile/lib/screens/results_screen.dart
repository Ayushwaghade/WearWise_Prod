import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:google_fonts/google_fonts.dart';
import '../theme.dart';
import '../providers/outfit_provider.dart';
import '../models/outfit.dart';

class ResultsScreen extends StatelessWidget {
  const ResultsScreen({Key? key}) : super(key: key);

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
          'YOUR SLIPS',
          style: textTheme.labelLarge?.copyWith(
            fontSize: 14,
            letterSpacing: 2,
            color: WearWiseTheme.indigo,
          ),
        ),
      ),
      body: Builder(
        builder: (context) {
          if (provider.isLoading) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const CircularProgressIndicator(color: WearWiseTheme.indigo),
                  const SizedBox(height: 24),
                  Text(
                    'WEAVING OUT FITS...',
                    style: textTheme.labelLarge?.copyWith(letterSpacing: 1.5),
                  ),
                  const SizedBox(height: 8),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 40.0),
                    child: Text(
                      'Querying live catalog and calculating combinations...',
                      textAlign: TextAlign.center,
                      style: textTheme.bodyMedium?.copyWith(
                        color: WearWiseTheme.ink.withOpacity(0.6),
                      ),
                    ),
                  ),
                ],
              ),
            );
          }

          if (provider.errorMessage != null) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24.0),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(LucideIcons.alertTriangle, color: WearWiseTheme.coral, size: 48),
                    const SizedBox(height: 18),
                    Text(
                      'STYLING FAILED',
                      style: textTheme.labelLarge?.copyWith(color: WearWiseTheme.coral, fontSize: 16),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      provider.errorMessage!,
                      textAlign: TextAlign.center,
                      style: textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 24),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(backgroundColor: WearWiseTheme.indigo),
                      onPressed: () => Navigator.pop(context),
                      child: const Text('GO BACK', style: TextStyle(color: Colors.white)),
                    ),
                  ],
                ),
              ),
            );
          }

          if (provider.recommendations.isEmpty) {
            return Center(
              child: Text(
                'NO OUT FITS GENERATED',
                style: textTheme.labelLarge,
              ),
            );
          }

          return PageView.builder(
            itemCount: provider.recommendations.length,
            controller: PageController(viewportFraction: 0.9),
            itemBuilder: (context, index) {
              final outfit = provider.recommendations[index];
              return Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8.0, vertical: 16.0),
                child: SingleChildScrollView(
                  child: ReceiptCard(outfit: outfit),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

class ReceiptCard extends StatelessWidget {
  final Outfit outfit;
  const ReceiptCard({Key? key, required this.outfit}) : super(key: key);

  Future<void> _launchUrl(String? urlString) async {
    if (urlString == null || urlString.isEmpty) return;
    final Uri url = Uri.parse(urlString);
    if (!await launchUrl(url, mode: LaunchMode.externalApplication)) {
      throw Exception('Could not launch $urlString');
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = Provider.of<OutfitProvider>(context);
    final textTheme = Theme.of(context).textTheme;
    final isSaved = provider.isSaved(outfit);

    return ClipPath(
      clipper: ReceiptClipper(),
      child: Container(
        decoration: BoxDecoration(
          color: WearWiseTheme.cardBg,
          border: Border.all(color: WearWiseTheme.line),
        ),
        padding: const EdgeInsets.only(left: 20, right: 20, top: 24, bottom: 40),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Receipt Header
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'WEARWISE STYLING',
                      style: textTheme.labelLarge?.copyWith(fontSize: 13, letterSpacing: 1),
                    ),
                    Text(
                      'SLIP #${outfit.outfitId.toUpperCase().replaceAll('_', '')}',
                      style: textTheme.labelLarge?.copyWith(
                        fontSize: 10,
                        color: WearWiseTheme.ink.withOpacity(0.5),
                      ),
                    ),
                  ],
                ),
                IconButton(
                  icon: Icon(
                    isSaved ? LucideIcons.heart : LucideIcons.heart,
                    color: isSaved ? WearWiseTheme.coral : WearWiseTheme.ink.withOpacity(0.3),
                  ),
                  onPressed: () => provider.toggleSaveOutfit(outfit),
                ),
              ],
            ),
            const SizedBox(height: 18),
            DottedLine(),
            const SizedBox(height: 14),

            // Visual Collage
            OutfitCollage(items: outfit.items),
            const SizedBox(height: 18),
            DottedLine(),
            const SizedBox(height: 14),

            // Item Details list
            Text('ITEMS LISTED', style: textTheme.labelLarge?.copyWith(fontSize: 11)),
            const SizedBox(height: 10),
            Column(
              children: outfit.items.map((item) {
                return InkWell(
                  onTap: () => _launchUrl(item.productUrl),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8.0),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 45,
                          height: 55,
                          decoration: BoxDecoration(
                            border: Border.all(color: WearWiseTheme.line),
                            borderRadius: BorderRadius.circular(2),
                          ),
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(1.5),
                            child: Image.network(
                              item.imageUrl,
                              fit: BoxFit.cover,
                              errorBuilder: (_, __, ___) => const Center(
                                child: Icon(LucideIcons.image, size: 16),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item.brand.toUpperCase(),
                                style: textTheme.labelLarge?.copyWith(
                                  fontSize: 10,
                                  color: WearWiseTheme.indigo,
                                ),
                              ),
                              Text(
                                item.title,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: textTheme.bodyMedium?.copyWith(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                'Size: ${item.sizes ?? "Free"} | Platform: ${item.platform}',
                                style: textTheme.bodyMedium?.copyWith(
                                  fontSize: 10,
                                  color: WearWiseTheme.ink.withOpacity(0.5),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          '₹${item.price}',
                          style: textTheme.labelLarge?.copyWith(fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
            ),
            const SizedBox(height: 14),
            DottedLine(),
            const SizedBox(height: 14),

            // Totals
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'TOTAL AMOUNT',
                  style: textTheme.labelLarge?.copyWith(fontSize: 12),
                ),
                Text(
                  '₹${outfit.totalPrice}',
                  style: textTheme.labelLarge?.copyWith(
                    fontSize: 15,
                    color: WearWiseTheme.indigo,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),
            DottedLine(),
            const SizedBox(height: 18),

            // Why This Works & Notes
            Text('STYLING NOTES', style: textTheme.labelLarge?.copyWith(fontSize: 11)),
            const SizedBox(height: 6),
            Text(
              outfit.whyThisWorks,
              style: textTheme.bodyMedium?.copyWith(
                fontSize: 12,
                height: 1.4,
              ),
            ),
            const SizedBox(height: 10),
            Text(
              'Style Tip: ${outfit.stylingNotes}',
              style: textTheme.bodyMedium?.copyWith(
                fontSize: 11,
                color: WearWiseTheme.ink.withOpacity(0.7),
                fontStyle: FontStyle.italic,
              ),
            ),
            const SizedBox(height: 24),

            // Approved Stamp Badge
            Center(
              child: Transform.rotate(
                angle: 0.12, // 7 degrees
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                  decoration: BoxDecoration(
                    border: Border.all(color: WearWiseTheme.sage, width: 2),
                    borderRadius: BorderRadius.circular(4),
                    color: WearWiseTheme.sage.withOpacity(0.06),
                  ),
                  child: Text(
                    'APPROVED - UNDER BUDGET',
                    style: GoogleFonts.spaceMono(
                      fontWeight: FontWeight.bold,
                      fontSize: 11,
                      color: WearWiseTheme.sage,
                      letterSpacing: 1,
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 10),
          ],
        ),
      ),
    );
  }
}

class OutfitCollage extends StatelessWidget {
  final List<OutfitItem> items;
  const OutfitCollage({Key? key, required this.items}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) return const SizedBox();

    return AspectRatio(
      aspectRatio: 1.4,
      child: GridView.builder(
        physics: const NeverScrollableScrollPhysics(),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          crossAxisSpacing: 8,
          mainAxisSpacing: 8,
          childAspectRatio: 1.4,
        ),
        itemCount: items.length > 4 ? 4 : items.length,
        itemBuilder: (context, idx) {
          final item = items[idx];
          return Container(
            decoration: BoxDecoration(
              border: Border.all(color: WearWiseTheme.line),
              borderRadius: BorderRadius.circular(2),
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(1.5),
              child: Image.network(
                item.imageUrl,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => const Center(
                  child: Icon(LucideIcons.shirt, size: 24, color: WearWiseTheme.indigo),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class DottedLine extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final boxWidth = constraints.constrainWidth();
        const dashWidth = 4.0;
        const dashSpace = 4.0;
        final dashCount = (boxWidth / (dashWidth + dashSpace)).floor();
        return Flex(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          direction: Axis.horizontal,
          children: List.generate(dashCount, (_) {
            return const SizedBox(
              width: dashWidth,
              height: 1.0,
              child: DecoratedBox(
                decoration: BoxDecoration(color: WearWiseTheme.line),
              ),
            );
          }),
        );
      },
    );
  }
}

class ReceiptClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size size) {
    var path = Path();
    path.lineTo(0.0, size.height - 10.0);
    double x = 0.0;
    double radius = 6.0;
    while (x < size.width) {
      path.relativeArcToPoint(
        Offset(radius * 2, 0),
        radius: Radius.circular(radius),
        clockwise: false,
      );
      x += radius * 2;
    }
    path.lineTo(size.width, 0.0);
    path.close();
    return path;
  }

  @override
  bool shouldReclip(CustomClipper<Path> oldClipper) => false;
}
