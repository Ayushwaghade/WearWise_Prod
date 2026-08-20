# Output Schema & Worked Example — Reference

## JSON schema for a single outfit result

Use this shape whether you're returning one outfit conversationally or
designing the API response for a product like Wearwise. `items` should
list every category actually included — don't pad with a category the
budget couldn't cover; omit it and note that in `notes` instead.

```json
{
  "outfit_id": "string",
  "occasion": "string",
  "total_price": 0,
  "budget": 0,
  "currency": "INR",
  "color_story": {
    "relationship": "analogous | complementary | monochromatic | triadic | neutral-anchored",
    "colors": ["string", "string", "string"]
  },
  "items": [
    {
      "category": "top | bottom | dress | kurta_set | saree | lehenga | dupatta | footwear | accessory | outerwear",
      "name": "string",
      "price": 0,
      "color": "string",
      "pattern": "solid | print_name",
      "fabric": "string",
      "product_url": "string | null",
      "image_url": "string | null"
    }
  ],
  "why_this_works": "string, under 20 words, names a real styling reason",
  "styling_notes": "string | null — optional fit/tuck/layering tip",
  "formality_tier": "low | medium | high",
  "score": 0.0
}
```

For a ranked result set, wrap several of these in an array and sort by
`score` descending, after the diversity filter described in the main
skill file has already removed near-duplicates.

## Worked example, end to end

**Input:** Budget ₹3,000, occasion = Diwali (festive), no other
preferences given.

**Step 1 — resolve occasion:** Diwali sits in the "festive/ethnic" band.
Typical range is ₹2,000–8,000, so ₹3,000 is on the lower end but workable
— that's worth naming rather than pretending it's a generous festive
budget. Jewel tones or traditional red/orange/yellow are appropriate;
avoid all-white or all-black as the dominant color per
`references/occasions.md`. Fabric should lean cotton-silk blend or
chanderi for daytime comfort given Diwali functions often run long.

**Step 2 — outfit intent:** A kurta set rather than a full lehenga, since
a lehenga at heavy festive quality is hard to source well under ₹3,000 —
better to nail a kurta set than half-deliver a lehenga. Color story:
analogous warm palette — mustard kurta, rust dupatta, with gold-toned
accessories as the accent. Silhouette: straight-cut kurta (fitted through
the shoulder, relaxed below) with slim churidar — a 1:2 rule-of-thirds
split if the kurta is knee-length or longer over slim bottoms.

**Step 3 — budget split (kurta set, not top+bottom separates, so the
allocation collapses to three categories):**
- Kurta + churidar set (anchor): 55% → ₹1,650
- Dupatta (complementary piece): 20% → ₹600
- Footwear (juttis or block heels): 20% → ₹600
- Accessories (small jewelry set): 5% → ₹150

**Step 4 — match:** search/catalog-match each category against mustard/
rust/gold, cotton-silk or chanderi fabric, festive-but-not-bridal
formality tier, within each sub-budget.

**Step 5–6 — score, assemble, diversify:** return this as one option;
generate 2–3 more with a genuinely different color story (e.g. a
teal-and-silver analogous option, or a monochrome ivory-and-gold option —
noting ivory is acceptable for Diwali even though white is discouraged at
weddings, since the avoid-rule is wedding-specific) so the person is
choosing between real alternatives, not near-duplicates.

**Step 7 — self-critique:** total ₹3,000 (at budget, not over); color
story is analogous and nameable; only one dominant volume zone (fitted
kurta shoulder, relaxed churidar, so no clash); fabric matches the
occasion's comfort needs; footwear was budgeted deliberately, not
defaulted to whatever's cheapest; the three returned options differ in
color story, not just price.

**Output:**

```json
{
  "outfit_id": "diwali_mustard_01",
  "occasion": "Diwali",
  "total_price": 3000,
  "budget": 3000,
  "currency": "INR",
  "color_story": {
    "relationship": "analogous",
    "colors": ["mustard", "rust", "gold"]
  },
  "items": [
    {
      "category": "kurta_set",
      "name": "Mustard cotton-silk straight kurta with churidar",
      "price": 1650,
      "color": "mustard",
      "pattern": "solid with woven border",
      "fabric": "cotton-silk blend",
      "product_url": null,
      "image_url": null
    },
    {
      "category": "dupatta",
      "name": "Rust chanderi dupatta with gold zari border",
      "price": 600,
      "color": "rust",
      "pattern": "solid with border",
      "fabric": "chanderi",
      "product_url": null,
      "image_url": null
    },
    {
      "category": "footwear",
      "name": "Gold block-heel juttis",
      "price": 600,
      "color": "gold",
      "pattern": "solid",
      "fabric": "synthetic leather",
      "product_url": null,
      "image_url": null
    },
    {
      "category": "accessory",
      "name": "Small gold-toned jhumka earrings",
      "price": 150,
      "color": "gold",
      "pattern": "solid",
      "fabric": "metal alloy",
      "product_url": null,
      "image_url": null
    }
  ],
  "why_this_works": "Warm analogous mustard-to-rust reads festive without needing heavy embellishment to earn it.",
  "styling_notes": "Let the dupatta drape loosely over one shoulder rather than pinning it flat — adds movement without adding cost.",
  "formality_tier": "medium",
  "score": 0.91
}
```

Notice the `styling_notes` field carries a free tailoring/draping tip
(from the proportion/silhouette guidance in
`references/color-and-silhouette.md`) — this is low-cost, high-value
advice that a pure price-filter tool could never generate, and it's worth
including whenever there's a genuine one.
