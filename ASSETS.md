# Journey: Style Guide & Asset Credits

The approved look is the style tile: https://claude.ai/artifact/Px6DrKsJbdJea2fKks4V16 (v0.1, approved 2026-12-07).
Source research and licence tiers: [docs/asset-sources.md](docs/asset-sources.md).

---

## 1. Style guide

### Colours
| Token | Hex | Use |
|---|---|---|
| `sunshine` | `#F6C744` | Sun, flower centres, highlights |
| `leaf` | `#6FAE5B` | Vines, leaves, gingham tape |
| `meadow` | `#3F7D3A` | Logo, headings, positive accents, focus ring |
| `sky` | `#A9D8F0` | Sky, ruled paper lines (55% alpha) |
| `felt-rose` | `#E58C8A` | Mood flowers, Today ribbon, polka tape |
| `oak` | `#A86B3C` | Wooden buttons, scroll thumb |
| `walnut` | `#6B4226` | Wood shading, borders (`#5A361D` for button rims and shadows) |
| `paper` | `#FFFBF0` | Panels, cards (`#FFFDF6` journal pages, `#F7F0DD` desk background) |
| `ink` | `#4A3527` | All text and outlines. **Never pure black** |
| `ink-soft` | `#6B5444` | Captions and labels (passes 4.5:1 on paper) |

The four season palettes are in [plan.md §4.2](plan.md#42-four-seasons--gradual-transition). Rule: seasons are **bright and cheerful**, with snowy white winters, cherry-blossom springs and orange/yellow/green autumns. Never grey or gloomy.

### Typography
| Font | Use | Notes |
|---|---|---|
| Caveat 700 | Logo, headings, dates, button labels | 44–96 px |
| Patrick Hand | Everything the user writes | 19–22 px, line-height 1.35–1.5 |
| Gochi Hand | Sticker labels, notes, reminders | Accents only |
| Nunito 400–800 | UI, captions, settings | Section labels: 13 px, 800, uppercase, 0.14em tracking |

### Line & shape
- Outlines: `ink`, 2–2.2 px, round caps and joins.
- Hand-drawn wobble: SVG `feTurbulence` (baseFrequency 0.03) + `feDisplacementMap` (scale 2.5) on illustrations. **Not** on small precise shapes such as the logo sun or icons, where it looks broken.
- Panels: 2 px ink border with uneven radii (e.g. `18px 26px 16px 24px / 24px 16px 26px 18px`) and a flat offset shadow `4px 5px 0 rgba(74,53,39,.12)`.
- Cards: slight rotation (−1° to +1°) and a soft shadow `2px 4px 10px rgba(74,53,39,.14)`.

### Characters & stickers
- Round, oversized heads; simple dot eyes with a white highlight; pink blush cheeks at 45% opacity; small triangle nose.
- Die-cut sticker: 5 px white dilate border + 3 px offset soft shadow (the `diecut` SVG filter).
- Palette per animal: orange tabby `#F0A04B`/`#C26A22`, Siamese `#F4E8D4`/`#6B4A3A` with blue eyes `#5B9BD5`, corgi `#E39B4F`/`#FFF8EC`, squirrel `#D0844A`/`#C7743A`, hedgehog `#8A6A4F`/`#F2DEC2`.

### Components
- **Wooden button:** oak radial gradient + grain stripes, 3 px walnut rim, `0 6px 0` walnut drop. Presses down 4 px on click. Cream (`#FFF4DC`) icon or label.
- **Felted flowers:** 5 petals + yellow centre, felt filter (fractal noise, scale 2.4); unrated `#E6DCC6`.
- **Washi tape:** semi-transparent pattern with zig-zag torn ends (`clip-path`), rotated −4° to +1°.
- **Wooden scroll:** 16 px scrollbar, striped oak thumb on a `#EFE3C8` track.

### Textures & sound (phase 3)
- **Paper grain and wood streaks are procedural** SVG turbulence noise (`--tex-paper`, `--tex-wood` in `webapp/src/app/globals.css`), tinted ink-brown. No image files; real CC0 scans (docs/asset-sources.md §7) can replace them later.
- **UI and typing sounds are synthesised** in the browser (`webapp/src/lib/sound/engine.ts`): wood clonk, paper tick, flower pop, page swish, pencil scratch, eraser rub, keyboard thock, typewriter clack and bell. No audio files yet, so nothing to credit.

### Meadow background: pixel art (phase 4)
- The background is **original pixel art**, painted in code at **360×225** and shown 4× with square pixels (`webapp/src/lib/pixel/`): a forest clearing with a log cabin, a winding path, a pond reflecting a snow-capped mountain, layered pines and framing trees. It was inspired by reference screenshots the user shared, but **no pixels were copied** from them (they aren't ours to use).
- Style rules: banded skies dithered only where bands meet (4×4 Bayer), light from the upper left, 3-tone shading per material, ink-brown `#3A2A1E` sprite outlines, no anti-aliasing.
- Seasons are **palette swaps** (`palettes.ts`, about 40 colours each); seasonal props and animals **dissolve in with a Bayer dither**.
- Animals are hand-made sprites written as character grids (`sprites.ts`); the Siamese and the fox are recolours of the cat.
- The calendar, journal and buttons keep the hand-drawn paper look.

### Logo
"Journey" in Caveat 700, `meadow`, with a soft `#D7EBC4` 3 px offset shadow. A clean (no wobble) sun with eight rays sits up and to the right, clear of the letters. A leafy vine underline in two greens ends in a felt-rose flower. No sprout on the letters.

---

## 2. Credits (third-party assets)

| File / folder | Source | Author | Licence | Date added | Changes |
|---|---|---|---|---|---|
| *(none yet; to be filled in as assets are added)* | | | | | |

Original art by Journey (drawn with Claude) lives in `public/assets/original/` and needs no entry here.
