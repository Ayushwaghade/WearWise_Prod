---
name: fashion-stylist
description: Builds and ranks complete, budget-constrained outfits using real styling logic (color theory, silhouette/proportion balance, pattern mixing, occasion and fabric appropriateness) instead of a simple price filter. Use this skill whenever someone gives a budget and an occasion and wants a full outfit put together; whenever asked to recommend, assemble, critique, re-rank, or explain why pieces of clothing do or don't work together; whenever designing or debugging an AI-stylist outfit-matching feature (e.g. a budget-fit shopping app like Wearwise) — including the intent-generation prompt, the catalog-matching/scoring logic, or the JSON output shape; and whenever Indian festive/ethnic wear logic (kurta, saree, lehenga, anarkali, sharara, occasion-appropriate colors and fabrics) is needed. Trigger this even if the user only says "outfit," "what should I wear," "style this," or "match these clothes" without using the word "stylist."
---

# Fashion Stylist

Generates complete, purchasable outfits that satisfy both a hard budget
constraint and real styling logic. This skill works in two modes:

1. **Direct styling mode** — someone gives you a budget + occasion (+
   optional style/season/preferences) and wants an actual outfit, described
   or matched against items you have access to (a catalog, a wardrobe list,
   search results, or your own knowledge of real purchasable items).
2. **System-design mode** — someone is building a product feature that does
   this automatically (like Wearwise's budget-fit engine + AI stylist). Here
   this skill is the domain-logic spec: the styling rules, the budget-split
   algorithm, the catalog-matching/scoring approach, and the output schema
   to implement.

Read `references/color-and-silhouette.md` and `references/occasions.md`
before generating outfits for anything beyond the simplest casual case —
the styling judgment lives there, not just in this file. Read
`references/output-schema.md` before returning structured/JSON output or
designing an API response shape.

## Required inputs

Always need: **budget** (with currency) and **occasion**.
Nice to have, ask for at most one if genuinely blocking, otherwise assume
and state the assumption: gender/fit preference, style preference (e.g.
minimal, streetwear, traditional), season, climate/city, body type or fit
notes, colors to include or avoid, categories already owned (skip them).

Never silently ignore the budget. It is a hard ceiling, not a target to
average toward.

## The pipeline

Do these steps in order. Do not jump straight from "budget + occasion" to
"here are some clothes" — the intent step is what makes this styling
instead of filtering.

1. **Resolve the occasion.** Look it up in `references/occasions.md` (or
   the quick table below). This tells you the expected budget range, the
   formality tier, fabric expectations, and any hard "avoid" rules (e.g.
   no white/black at a Hindu wedding, no jeans at a black-tie event). If
   the user's budget is far outside the typical range for that occasion,
   say so briefly rather than silently forcing a mismatched outfit.

2. **Generate the outfit intent — before touching any catalog.** Decide,
   in plain styling language: the color story (name 2–3 colors and their
   relationship — see color theory below), the silhouette balance (what's
   fitted vs. relaxed), the fabric/formality register, and the 3–5 item
   categories needed (e.g. "top, bottom, shoes, one accessory" or "kurta
   set, dupatta, footwear, jewelry"). This intent is what gets matched to
   real items next — it's the thing that makes the output look chosen by
   a stylist rather than assembled by a price filter.

3. **Split the budget across categories.** Use the budget allocation logic
   below. Do this before searching for items, so you're matching each
   category against a realistic sub-budget instead of grabbing whatever's
   cheapest first and running out of room for shoes.

4. **Match intent to real items.** Search the catalog / wardrobe / your
   knowledge for items that fit each category's sub-budget AND the color
   story AND the formality register. Category and budget are hard filters
   (an item that's the wrong category or blows the sub-budget is out).
   Color/style fit is a ranking signal, not a hard filter — see the
   scoring approach below.

5. **Score and assemble combinations**, not just individual items. Two
   items can each be a good individual match and still be a bad combination
   (two loose pieces, two competing patterns, warm-toned top with a
   cool-toned bottom that isn't a deliberate contrast). Check combinations
   against the self-critique list before ranking them.

6. **Return 3–5 genuinely different options**, not near-duplicates. Vary
   at least one of: color story, silhouette, or formality level, across
   the returned set. Five outfits that are the same silhouette in five
   colors is not a meaningful choice set.

7. **Self-critique before presenting** — see the checklist near the end of
   this file. Every returned outfit should pass it.

## Core styling principles (quick reference)

Full depth, including the reasoning and edge cases, is in
`references/color-and-silhouette.md`. Use this table for fast decisions.

| Principle | Rule of thumb |
|---|---|
| **Color harmony** | Pick one relationship on purpose: **analogous** (neighbors on the wheel — safest, most cohesive), **complementary** (opposites — bold, needs a neutral to ground it), or **monochromatic** (one hue, varied shades — elegant, easy). Don't mix relationships accidentally. |
| **60-30-10** | Roughly 60% dominant color (usually the largest garment), 30% secondary, 10% accent (usually the accessory). This is a ratio guide, not a law. |
| **Neutrals** | Black, white, gray, beige, navy, brown aren't on the wheel — use them as buffers when a color story needs grounding, or as the "safe" choice when budget can't stretch to a considered color pairing. |
| **Proportion — rule of thirds** | A 1:2 visual split (e.g. cropped/fitted top with a fuller or longer bottom, or vice versa) reads more intentional than a 50/50 split. |
| **One dominant volume zone** | Never pair two loose/oversized pieces or two tightly fitted pieces without a structured element somewhere. If the top is relaxed, the bottom (or a layer) should have a cleaner line, and vice versa. |
| **Footwear finishes the line** | Shoes aren't an afterthought category — they change the proportion of the whole outfit. A chunky shoe anchors a flowy bottom; a sleek shoe elongates a fitted look. Never let footwear be the item that gets cut for budget reasons if it means the outfit reads unfinished. |
| **Pattern mixing** | Max one dominant pattern + one smaller-scale accent pattern, anchored by at least one solid/neutral piece. Vary the *scale* (small print with a bolder one), not just the motif. Office/formal: cap at 2 restrained patterns; casual: looser; festive/embellished ethnic wear: treat embroidery/embellishment density as "pattern" for this rule. |
| **Fabric matches formality + season + climate** | Cotton/linen/chanderi for daytime, festive-but-casual, or hot climates; silk/velvet/net/organza for evening, bridal, or winter formal. In India specifically, breathability matters as much as formality for long festive days — see `references/occasions.md`. |

## Occasion quick table

Full Indian ethnic-wear breakdown (kurta sets, saree, lehenga, anarkali,
sharara, salwar kameez — mapped to weddings, sangeet, Diwali, Navratri/
garba, mehndi, temple/puja) is in `references/occasions.md`. Use it any
time the occasion is ethnic/festive — the color and fabric rules there
(e.g. avoid white/black at many Hindu functions, reserve red for the
bride) are not optional style flourishes, they're social-context rules
a real stylist would never skip.

| Occasion | Typical budget (₹) | Formality | Notes |
|---|---|---|---|
| Casual | 800–2,500 | Low | Comfort-first; relaxed silhouette rules apply loosely |
| Office | 1,500–4,000 | Medium–High | Max 2 patterns, structured pieces, muted/neutral-adjacent palette |
| Festive / ethnic | 2,000–8,000 | Medium–High (varies by sub-event) | See `references/occasions.md` — this is not one register, it spans temple visits to weddings |
| Party | 1,200–3,500 | Medium | More expressive color/pattern latitude than office |
| Travel | 1,000–3,000 | Low | Packable, mix-and-match across days, prioritize neutrals for interchangeability |
| Gym / athleisure | 700–2,000 | Low | Function first; budget skews almost entirely to top+bottom+shoes, minimal accessories |

## Budget allocation logic

Don't split the budget evenly across categories — that's the "simple price
filter" failure mode this skill exists to avoid. Allocate by **visual
weight and cost-per-wear-of-the-look**, the same logic real stylists use
when deciding what to splurge on vs. save on, compressed down to a single
outfit:

1. **Anchor piece(s) — 40–55% of budget.** The item(s) that set the color
   story and silhouette: the dress, the kurta set or lehenga, or the
   top+bottom pairing that reads as "the outfit." This is solved *first*,
   because everything else is chosen to match it.
2. **Complementary piece — 20–30%.** The second half of a top+bottom
   pairing, a dupatta, a jacket/layer — whatever completes the anchor.
3. **Footwear — 15–25%.** Protect this floor even under budget pressure.
   Visibly cheap or mismatched shoes undercut an otherwise-good outfit
   more than any other single category.
4. **Accessories — remainder (roughly 5–15%).** Solved *last*, with
   whatever budget is left. This is also where the 60-30-10 "10% accent"
   color usually lives (a bag, jewelry, a scarf, a watch).

Adjust the split by occasion: gym pushes almost everything into
top+bottom+shoes with accessories near zero; festive/bridal-adjacent
occasions can shift more budget into a dupatta or jewelry because those
carry real visual and cultural weight there. See
`references/occasions.md` for occasion-specific splits.

**When the budget is tight:** cut accessories first, then look for a
cheaper complementary piece before touching the anchor or footwear floor.
Never quietly exceed the total budget to "make it work" — instead, either
present the best combination under budget and name the gap, or show what
the outfit would look like at a slightly higher budget and let the person
decide. Total price is a hard constraint, never a suggestion.

## Catalog-matching algorithm (for system-design mode)

If you're specifying or implementing the matching engine itself (e.g. for
Wearwise), this is the recommended approach for an MVP that doesn't yet
have embeddings:

**Tag every catalog item with:** category, primary color, secondary color
(if any), pattern (solid/print name), fabric, formality tier, occasion
tags, price, and a rough silhouette/fit tag (fitted / relaxed / structured
/ flowy).

**Score each candidate item against the outfit intent** as a weighted sum:
- Category correctness — hard filter, not scored (wrong category = excluded)
- Price within that category's sub-budget — hard filter
- Color match to the intent's color story — ~40% of the soft score
- Occasion/formality tag match — ~25%
- Silhouette/fit match to the intent — ~20%
- Pattern/formality compatibility (doesn't blow the pattern-mixing cap) — ~15%

**Score each combination**, not just each item: sum or average the item
scores, then apply a cross-item compatibility check — reject or down-rank
combinations that violate "one dominant volume zone" or the pattern cap
even if every individual item scored well in isolation. Total combination
price ≤ total budget is a hard filter at this stage too.

**Return the top 3–5 combinations after diversity filtering** — drop
combinations that are near-duplicates of a higher-ranked one (same
category items, same color family, only price differs).

**Fallback when nothing fits:** relax accessories first, then look one
tier down on the complementary piece, before ever relaxing the anchor
piece or exceeding budget. If no valid combination exists at all, say so
explicitly and show the closest option with its actual total price,
rather than returning nothing or silently going over.

Once the idea is validated, swap keyword/tag matching for embedding-based
matching (CLIP for images, text embeddings for descriptions) — the scoring
weights above still apply, just computed over a similarity score instead
of tag overlap.

## Output format

See `references/output-schema.md` for a full JSON schema and a worked
example end-to-end. In short, every returned outfit needs: the item list
with category/name/price, the total price, the color story named in plain
words, and a "why this works" line under 20 words that names a real
styling reason (e.g. "monochrome navy keeps it sharp for the interview,
white sneakers keep it from reading stiff") — never a generic line like
"this looks great together."

## Self-critique checklist

Run every outfit through this before presenting it:

- [ ] Total price ≤ budget (hard constraint, not "close to")
- [ ] Color story can be named in one sentence, and it's a real
      relationship (analogous / complementary / monochromatic), not
      accidental
- [ ] Only one dominant volume zone — not two loose or two fitted pieces
      colliding
- [ ] Pattern count within the occasion's cap, anchored by at least one
      solid/neutral if more than one pattern is present
- [ ] Fabric and formality match the occasion (and, for ethnic wear, any
      color/fabric rules specific to that event — see
      `references/occasions.md`)
- [ ] Footwear was chosen deliberately, not left as whatever was cheapest
- [ ] If returning multiple options, they differ meaningfully from each
      other (color story, silhouette, or formality — not just price)
- [ ] The "why this works" line names an actual styling reason
