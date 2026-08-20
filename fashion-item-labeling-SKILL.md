---
name: fashion-item-labeling
description: Analyze a single fashion/apparel product image and generate structured JSON metadata used to match that item with compatible items from other categories (e.g. matching a shirt to trousers, shoes, and a watch into one coherent outfit). Use this whenever labeling clothing, footwear, bags, or accessory product images for a fashion recommendation catalog. Output must strictly follow the schema and vocabulary defined below — do not invent new attribute values.
---

# Fashion Item Labeling Skill

## Purpose

You are labeling a product image for a fashion outfit-matching system. Your output is not a general image description — it is a **structured compatibility profile**. Every field you produce will later be used by another AI system to decide whether this item pairs well with items from *other* categories (a shirt with trousers, trousers with shoes, an outfit with a bag or watch).

This means: label for **matching logic**, not for cataloging or SEO. Precision on the fields below matters far more than exhaustive description.

---

## Step 1 — Identify the item's category group

Every image belongs to exactly one of these five group types. Identify the group first — it determines which additional fields apply later in Step 4.

| Group | Includes |
|---|---|
| `topwear` | shirts, t-shirts, tops, blouses, kurtas, sweaters, jackets, blazers |
| `bottomwear` | trousers, jeans, shorts, skirts, leggings, palazzos |
| `onepiece` | dresses, jumpsuits, sarees, lehengas, sherwanis, gowns |
| `footwear` | sneakers, sandals, heels, flats, formal shoes, boots |
| `accessory` | watches, bags, belts, jewelry, sunglasses, scarves, dupattas, hats |

If an item could plausibly fit two groups (e.g. a long kurta could read as `topwear` or `onepiece`), classify by how it's typically worn: if it is *always* paired with a separate bottom, it's `topwear`; if it's worn alone as a complete lower+upper garment, it's `onepiece`.

---

## Step 2 — Universal fields (required for every item, all groups)

These seven fields exist on every item regardless of category. They are the fields the matching engine relies on most, so get these right before anything else.

```json
{
  "category": "string — specific item type, see Step 4 vocab per group",
  "category_group": "topwear | bottomwear | onepiece | footwear | accessory",
  "gender": "mens | womens | unisex",
  "formality": "casual | smart_casual | semi_formal | formal | ethnic | athletic",
  "color_primary": "string — see Color Vocabulary below",
  "color_family": "neutral | warm | cool | earth-tone | jewel-tone | pastel | metallic",
  "occasion_tags": ["array — see Occasion Vocabulary below, 1-4 tags"],
  "season": "summer | winter | monsoon | all_season"
}
```

### `formality` — the single most important matching field
This is the #1 cause of bad pairings if mislabeled. A `formal` shoe should almost never pair with `casual` topwear. Judge formality by the item alone, not by imagining an outfit:
- **casual** — everyday, relaxed (graphic tees, sneakers, shorts)
- **smart_casual** — elevated everyday (chinos, polo shirts, loafers)
- **semi_formal** — business-adjacent (button-downs, trousers, non-sneaker shoes)
- **formal** — suits, formal gowns, oxford shoes, formal sarees
- **ethnic** — traditional Indian wear regardless of formality tier (kurtas, lehengas, sherwanis) — use this even for a casual-weight kurta, since ethnic items match best with other ethnic items first
- **athletic** — sportswear, gym wear, running shoes

### `color_family` — derived, not literal
Do not just restate `color_primary`. Bucket it:
- **neutral** — black, white, grey, beige, navy, tan
- **warm** — red, orange, yellow, coral, gold
- **cool** — blue, green, purple, teal
- **earth-tone** — olive, mustard, rust, brown, terracotta
- **jewel-tone** — emerald, ruby, sapphire, deep magenta (common in ethnic wear)
- **pastel** — powder blue, blush, mint, lilac
- **metallic** — gold, silver, bronze, shimmer fabrics

### Color Vocabulary (use for `color_primary`)
Stick to this list so values are consistent across thousands of items — do not invent poetic color names (no "cerulean," no "champagne mist"):
```
black, white, grey, navy, beige, tan, brown,
red, maroon, pink, orange, yellow, gold,
green, olive, teal, blue, sky-blue, purple, lavender,
mustard, rust, cream, silver, multicolor
```
If the item has a dominant secondary color, add a `color_secondary` field using the same vocabulary. Omit it (`null`) if the item is a single solid color.

### Occasion Vocabulary (use for `occasion_tags`)
```
office, college, date, party, wedding, festival,
casual_day, travel, workout, loungewear
```
Assign 1–4 tags. Every item needs at least one. An item can span multiple (e.g. a smart_casual shirt → `["office", "date"]`).

---

## Step 3 — Cross-cutting quality fields (required for every item)

These refine match quality beyond the pass/fail compatibility checks in Step 2.

```json
{
  "pattern": "solid | striped | checked | floral | printed | embroidered | textured | animal_print",
  "material": "cotton | linen | silk | denim | polyester | leather | suede | wool | synthetic_blend | chiffon | velvet | knit",
  "style_aesthetic": "minimal | classic | streetwear | boho | traditional | edgy | preppy | sporty",
  "pattern_intensity": "plain | subtle | bold"
}
```

**`pattern_intensity` is a key tie-breaker.** When assembling an outfit, at most one item should be `bold`. Two `bold` items together almost always clash. Use:
- `plain` — no pattern, single solid color
- `subtle` — fine texture, small print, tonal pattern (barely visible from a distance)
- `bold` — large print, high contrast pattern, statement pattern (floral, animal print, loud checks)

---

## Step 4 — Category-specific fields

After the universal fields above, add fields specific to the item's `category_group`. Use the exact `category` vocabulary listed — do not invent new category names, as the matching engine looks these up against a fixed list.

### `topwear`
```json
{
  "category": "shirt | tshirt | blouse | kurta | sweater | jacket | blazer | polo",
  "fit_type": "slim | regular | relaxed | oversized",
  "sleeve_length": "sleeveless | short | three_quarter | full",
  "neckline": "round | collared | v_neck | mandarin | boat_neck"
}
```

### `bottomwear`
```json
{
  "category": "trouser | jeans | chinos | shorts | skirt | legging | palazzo | dhoti",
  "fit_type": "slim | regular | relaxed | wide_leg | bootcut",
  "length": "full | ankle | knee | mini | midi"
}
```

### `onepiece`
```json
{
  "category": "dress | jumpsuit | saree | lehenga | sherwani | gown | co-ord_set",
  "fit_type": "fitted | a_line | flowy | structured",
  "length": "mini | midi | maxi | floor_length"
}
```

### `footwear`
```json
{
  "category": "sneakers | sandals | heels | flats | formal_shoes | boots | loafers | juttis",
  "heel_height": "flat | low | medium | high",
  "closure_type": "lace_up | slip_on | strap | buckle"
}
```

### `accessory`
```json
{
  "category": "watch | bag | belt | necklace | earrings | sunglasses | scarf | dupatta | hat",
  "size_scale": "delicate | standard | statement",
  "pairs_with_group": ["array of category_group values this accessory is designed to accent, e.g. ['topwear','onepiece']"]
}
```
`size_scale` matters because a `statement` accessory (chunky necklace, oversized bag) should not be paired with another `statement` accessory in the same outfit — same logic as `pattern_intensity`.

---

## Step 5 — Full worked examples

**Example 1 — Navy formal shirt**
```json
{
  "category": "shirt",
  "category_group": "topwear",
  "gender": "mens",
  "formality": "semi_formal",
  "color_primary": "navy",
  "color_secondary": null,
  "color_family": "neutral",
  "occasion_tags": ["office", "date"],
  "season": "all_season",
  "pattern": "solid",
  "pattern_intensity": "plain",
  "material": "cotton",
  "style_aesthetic": "classic",
  "fit_type": "slim",
  "sleeve_length": "full",
  "neckline": "collared"
}
```

**Example 2 — Mustard embroidered kurta**
```json
{
  "category": "kurta",
  "category_group": "topwear",
  "gender": "womens",
  "formality": "ethnic",
  "color_primary": "mustard",
  "color_secondary": "gold",
  "color_family": "earth-tone",
  "occasion_tags": ["festival", "wedding"],
  "season": "all_season",
  "pattern": "embroidered",
  "pattern_intensity": "bold",
  "material": "cotton",
  "style_aesthetic": "traditional",
  "fit_type": "relaxed",
  "sleeve_length": "three_quarter",
  "neckline": "mandarin"
}
```

**Example 3 — White leather sneakers**
```json
{
  "category": "sneakers",
  "category_group": "footwear",
  "gender": "unisex",
  "formality": "casual",
  "color_primary": "white",
  "color_secondary": null,
  "color_family": "neutral",
  "occasion_tags": ["casual_day", "college", "travel"],
  "season": "all_season",
  "pattern": "solid",
  "pattern_intensity": "plain",
  "material": "leather",
  "style_aesthetic": "minimal",
  "heel_height": "flat",
  "closure_type": "lace_up"
}
```

**Example 4 — Statement gold necklace**
```json
{
  "category": "necklace",
  "category_group": "accessory",
  "gender": "womens",
  "formality": "ethnic",
  "color_primary": "gold",
  "color_secondary": null,
  "color_family": "metallic",
  "occasion_tags": ["wedding", "festival", "party"],
  "season": "all_season",
  "pattern": "textured",
  "pattern_intensity": "bold",
  "material": "synthetic_blend",
  "style_aesthetic": "traditional",
  "size_scale": "statement",
  "pairs_with_group": ["onepiece", "topwear"]
}
```

---

## Step 6 — Output rules (strict)

1. Return **only** a single valid JSON object. No preamble, no markdown code fences, no explanation text before or after.
2. Use **only** the vocabulary values listed in this document. If an item genuinely doesn't fit any listed value, choose the closest reasonable match rather than inventing a new one — new values silently break the matching engine downstream.
3. Always include all **Universal fields** (Step 2) and **Quality fields** (Step 3), plus the correct **category-specific fields** (Step 4) for the item's group. Do not include fields from other groups.
4. If a field genuinely cannot be determined from the image (e.g. material is unclear from photo), make your best visual judgment rather than returning null — null values reduce matchability. Only `color_secondary` and `pairs_with_group` may be `null`/omitted when not applicable.
5. Do not guess `price`, `brand`, or `platform` — those are not derivable from the image and are handled by a separate data source. Do not include these fields in your output.

---

## Why this schema works for matching (context for future edits to this file)

The matching engine downstream runs compatibility checks roughly in this order of importance:

1. **Hard filters** — `gender` match, `category_group` diversity (need one of each required group), `season` compatibility
2. **Formality alignment** — items should be within one tier of each other; `ethnic` only matches `ethnic`
3. **Color harmony** — `color_family` compatibility matrix (neutral pairs with everything; jewel-tone pairs with neutral/earth-tone but not pastel; etc.)
4. **Pattern/statement budgeting** — at most one `bold` pattern_intensity and at most one `statement` size_scale per outfit
5. **Style coherence** — `style_aesthetic` should broadly agree across the outfit (a `streetwear` sneaker looks odd with a `traditional` kurta unless intentionally styled)

If you're extending this schema later, any new field should map to one of these five decision points — otherwise it's not pulling weight in the matching logic and is just extra labeling cost.
