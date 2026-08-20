# Color, Silhouette & Pattern — Reference

Read this before generating an outfit intent for anything beyond a plain
casual look, and before implementing the color/silhouette portion of a
matching-score function.

## Color theory

### The core relationships

The color wheel runs red → orange → yellow → green → blue → violet → back
to red. Everything in outfit color-matching comes down to how the colors
you pick sit relative to each other on that wheel.

- **Analogous** — colors next to each other on the wheel (e.g. rust,
  terracotta, burnt orange; or sage, olive, forest green). They share an
  undertone, so they blend without any risk of clashing. This is the
  safest relationship to default to, especially for budget-constrained
  outfits where you can't fully control exact shades across items from
  different sources.
- **Complementary** — colors opposite each other on the wheel (blue/
  orange, red/green, yellow/purple). High contrast, makes a real
  statement, reads as a deliberate choice rather than an accident. Needs
  a neutral somewhere in the outfit to keep it from feeling like a "power
  clash" unless that's the explicit goal (party/festive occasions can
  carry it; office cannot).
- **Monochromatic** — one hue, varied in shade/tint/saturation (e.g. ice
  blue shirt, medium blue trousers, navy shoes). Reads as elegant and
  deliberate with very little risk. Excellent default for office/formal
  occasions, and useful when the catalog has limited color variety within
  a budget tier.
- **Triadic** — three colors evenly spaced on the wheel (e.g. red/yellow/
  blue, or orange/green/violet). Dynamic and bold; usually needs one of
  the three to dominate (60%+) with the other two in smaller doses,
  otherwise it reads chaotic. Best for party/festive, not office.

### Neutrals

Black, white, gray, beige, navy, and brown aren't on the color wheel — they
function as buffers. A confident color pairing (even a bold complementary
one) becomes wearable once a neutral is introduced somewhere in the
outfit — commonly the largest piece (a neutral bottom) or the smallest
(neutral shoes/bag), which lets a bolder top or accessory carry the color
story without the whole outfit competing for attention.

### The 60-30-10 guide

A useful default ratio for how much of the outfit's visible area each
color should occupy: roughly 60% a dominant color, 30% a secondary color,
10% an accent. In practice: the largest garment (often the bottom, or a
dress) carries the dominant color, the next-largest piece carries the
secondary, and an accessory (bag, jewelry, scarf, watch) carries the
accent. This maps directly onto the budget-allocation order in the main
skill file — solve the dominant piece first, accent last.

### Warm vs. cool

Red, orange, and yellow-leaning colors read warm; blue, green, and violet-
leaning colors read cool. Mixing warm and cool isn't forbidden, but it's
worth being deliberate about it — an otherwise-analogous or monochromatic
outfit can be quietly undercut by one item with the wrong undertone (e.g.
a cool-toned gray next to a warm-toned beige can look like a mismatch even
though "gray and beige" sounds safe on paper). When matching real catalog
items rather than working from a single designer's line, undertone
mismatches like this are one of the most common ways an outfit that looks
fine on paper looks off assembled.

## Proportion & silhouette

### The rule of thirds

Instead of a 50/50 visual split between top and bottom, outfits generally
read as more intentional with a 1:2 ratio — either a shorter/fitted top
with a longer or fuller bottom, or the reverse (a longer top/tunic over
slim-fitting bottoms). A perfectly even split isn't wrong, it's just the
proportion most likely to read as accidental rather than styled.

### One dominant volume zone

The single most common way a combination of individually-fine items fails
as an outfit: pairing two loose/relaxed pieces (drowns the frame) or two
tightly fitted pieces with no structure anywhere (reads restrictive/flat).
The fix is always the same — pick one zone to carry volume or relaxation,
and give the other zone a cleaner, more structured line. This applies at
the combination-scoring stage, not just when generating the intent: two
items can each individually be tagged "on-trend" or "good quality" and
still be a bad pairing for this reason.

### Footwear is part of the silhouette, not an accessory afterthought

Shoes change the proportional read of the whole outfit, not just the feet:
a chunky/heavy shoe anchors and grounds a voluminous bottom (a wide-leg
trouser or a full skirt); a sleek, minimal, or pointed shoe elongates the
leg line and suits a fitted or tailored look. Shoes that match the color
of the bottom (or are a neutral close to skin tone) extend the leg line
visually; a contrasting shoe color draws the eye and can either add
interest or break the line depending on intent. This is why footwear has
a protected minimum share of the budget in the main skill file — cutting
it to save money changes the proportion of the entire outfit, not just
the shoe quality.

### Tailoring/fit as a lever

Even without changing which items are chosen, small fit adjustments change
proportion: tucking a top shifts the visual waistline and can turn a 50/50
split into something closer to the rule of thirds; cropping or rolling a
sleeve changes arm-to-torso proportion; a hem adjustment on trousers
changes leg line. When working with real catalog items where exact fit
isn't controllable, note in the "why this works" explanation when a small
styling adjustment (tucking, rolling, belting) would improve the
proportion — this is genuinely useful, low-cost advice.

## Pattern & texture mixing

### Vary the scale, not just the motif

The single rule that covers most successful pattern combinations: pair a
large-scale pattern with a smaller-scale one (a bold floral with a narrow
stripe or a fine polka dot), not two patterns of similar scale, which
compete for attention instead of layering. This holds whether the two
patterns share a motif (two florals of different sizes) or not (stripe +
floral, plaid + polka dot).

### Anchor with a solid/neutral

At least one solid, neutral-leaning piece in the outfit (a blazer, an
overshirt, a bag, the shoes) gives the eye somewhere to rest and keeps a
pattern-mixed outfit from tipping into visual noise. This is especially
important once more than one pattern is present.

### Texture adds richness even in an all-solid outfit

Combining different textures — a smooth silk or satin with a chunkier
knit, a matte fabric against something with sheen, denim against leather —
adds visual depth without needing any pattern or color risk at all. This
is a useful lever specifically for budget-constrained outfits: texture
contrast is "free" styling value that doesn't depend on finding the
exact right print or color at the right price point.

### Pattern ceiling by occasion formality

- **Office/formal:** cap at two patterns, restrained scale, colors staying
  close to neutral-adjacent (e.g. a subtle stripe with a small check in a
  muted palette). Structured silhouettes only.
- **Casual/weekend:** looser — up to three patterns, brighter colors,
  relaxed fits can carry more visual noise because the overall context is
  already informal.
- **Party/evening:** patterns can be bolder and paired with texture (silk
  florals with velvet geometrics), often finished with a metallic
  accessory as the accent.
- **Festive/ethnic (embellishment as pattern):** for embroidered,
  sequined, or heavily worked fabric, treat embellishment density itself
  as a "pattern" for the purposes of this rule — a heavily embroidered
  kurta or blouse should be paired with a comparatively plainer dupatta
  or bottom, not two heavily worked pieces at once, unless the occasion
  is explicitly bridal/high-formality where more layered embellishment is
  expected (see `occasions.md`).
