# Luxury Engine: Cover Slide Rulebook

## 1. Canvas
- `1080x1350` px, rendered at `2x` PNG (`2160x2700`). Photo is full-bleed.

## 2. Safe zone
- Left `96` px, right `96` px, bottom `48` px. Max text width = `888` px.
- Every text element stays inside it: tag, headline, subtext, brand, swipe cue.
- Tag, headline, subtext and brand share the same left edge, `x = 96`.
- Swipe cue is right-aligned to `x = 984`.
- Constants: `SAFE_LEFT`, `SAFE_RIGHT`, `SAFE_BOTTOM`. The Studio "Safe Zone" toggle must show this exact zone.

## 3. Image
- Subject must be sharp and clearly visible in the top ~60% of the slide.
- Reject or warn on: blurry, under `1080` px wide, tight crops with no focal point, crops that cut off a brand name or sign, faces under the text block.
- Optional: one small circular inset photo (top-right, white `6` px border).

## 4. Category tag
- Above the headline, left edge `x = 96`, `24` px gap above the headline.
- White `3` px outline, no fill, bold uppercase sans-serif, `~34` px, padding `~14` px vertical / `26` px horizontal. Width follows the label length.
- These are the DEFAULT values on every new cover.
- The existing tag size editor (length / width / height) stays. Manual edits apply to THAT SLIDE ONLY. The next new cover starts from the defaults again.
- Add a "Reset tag" button and minimum limits (`font >= 34` px, `border >= 3` px).
- The tag can be moved freely but snaps back inside the safe zone.
- Preview and render must both use the edited value.

## 5. Headline
- Bold white sans-serif, tight letter-spacing, `~80` px, line-height `~1.05`.
- Max `3` lines. Max width `888` px; never crosses `x = 984`.
- SENTENCE CASE enforced in code ("Redefining luxury with minimalist mastery"), keeping proper nouns and acronyms (`Perona`, `SiriusXM`, `DAMAC`, `F1`).
- Convert straight apostrophes and quotes to curly (`’ “ ”`) in all cover text.
- Auto-fit: if over `3` lines, reduce the font in `2` px steps down to `68` px. If it still does not fit, shorten the headline (max `~65` characters).
- Line-break check: line 1 and the last line must never be a single word, and names must not be split across lines. If a colon causes this ("Perona:" alone), re-balance the text or drop the "Name:" prefix.

## 6. Subtext
- One grey line (`#D0D0D0`), regular weight, `~34` px, directly under the headline.
- Left edge `x = 96`, inside the safe zone, max width `888` px, one line only.
- If too long, shorten it. Never wrap it to a second line.
- Do not remove, move or restyle it when applying these rules.
- It must show in BOTH the preview and the render.

## 7. Brand name
- Bottom-left, `x = 96`, bottom edge at `y = 1350 - 48`.
- Bold uppercase, letter-spacing `~0.3em`, `~26` px, white, one line.
- If longer than `~14` characters, use a short brand mark or logo (the brand name is a Settings field).

## 8. Swipe cue
- `"SWIPE LEFT"` + arrow (`→`), `~26` px, white, same baseline as the brand, right edge at `x = 984`.

## 9. Vertical stacking (bottom to top)
Brand/swipe row -> `40` px gap -> subtext -> `20` px gap -> headline -> `24` px gap -> tag. Nothing else in this block.

## 10. Bottom gradient
- Pure black (`#000`). "Auto tint gradient" is OFF by default (still available as a per-slide override).
- Transparent at `55%` of slide height (`y = 740` px), about `85%` black at the top of the tag, `100%` black at the bottom edge. Use a smooth, eased multi-stop curve, not a linear fade.
- Default gradient opacity = `100%`. Same values in preview and render.
- Contrast check: if the area behind the headline is still bright, raise the gradient opacity. Never weaken the gradient to suit the image.

## 11. Pre-render validation checklist
Fail the cover and auto-fix (then log what was changed) if any of these is true:
- [ ] Any text is outside the safe zone
- [ ] Tag, headline, subtext and brand do not share the same left edge
- [ ] Headline is over 3 lines, or its right edge is past `984` px
- [ ] Headline has a one-word first/last line, or a split name
- [ ] Headline is not in sentence case
- [ ] Straight apostrophes or quotes are present
- [ ] Subtext is missing or wraps to 2 lines
- [ ] Tag is below the minimum size (unless manually overridden on this slide)
- [ ] Gaps differ from `24 / 20 / 40` px
- [ ] Brand wraps or looks cramped
- [ ] Swipe cue is below `26` px
- [ ] Gradient is missing, or contrast behind the headline is low
- [ ] Image is blurry, low-res, or cuts off a brand name
