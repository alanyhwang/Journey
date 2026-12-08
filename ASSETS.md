# Journey: Style Guide & Asset Credits

The original look was the hand-drawn style tile (https://claude.ai/artifact/Px6DrKsJbdJea2fKks4V16, v0.1, approved 2026-12-07). Since phase 4 the whole app is **pixel style**, matching the pixel-art meadow; colours carried over, shapes, fonts and textures below are the pixel versions.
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
| `paper` | `#FFF8E7` | Panels, cards (`#FFFCF2` journal pages, `#F7F0DD` desk background) |
| `ink` | `#3A2A1E` | All text, pixel frames and sprite outlines. **Never pure black** |
| `ink-soft` | `#6B5444` | Captions and labels (passes 4.5:1 on paper) |

The four season palettes are in [plan.md §4.2](plan.md#42-four-seasons--gradual-transition). Rule: seasons are **bright and cheerful**, with snowy white winters, cherry-blossom springs and orange/yellow/green autumns. Never grey or gloomy.

### Typography
| Font | Use | Notes |
|---|---|---|
| Tiny5 (variable 100–900) | Logo, headings, dates, buttons, UI labels and **all interface numbers** (calendar days, moods, counts) (`font-display`, `font-sans`) | Chosen over Pixelify Sans for clearer digits (open 4, straight 7, distinct 5). Section labels: 12 px bold, uppercase, 0.12em tracking; calendar days 16 px |
| VT323 | Everything the user writes, and longer reading text (`font-hand`) | 22–24 px on a 28 px line grid, so it sits on the ruled lines |

Both are Google Fonts (OFL), loaded through `next/font`.

### Line & shape (pixel)
- **No rounded corners, no rotation, no blur.** Everything sits on a square grid.
- **Pixel frame** (`.px-frame` in `globals.css`): a 4 px ink border drawn with box-shadows *outside* the box, which leaves the corners notched like a classic pixel-art window, plus a 1-unit inner bevel (light top-left, dark bottom-right) and a blocky drop shadow. `.px-frame-sm` is the 3 px version for cards and chips; `.px-flat` drops bevel and shadow. Framed elements need a little margin (`m-1`), because the frame sits outside.
- Animations move in **steps** (`steps(n)`), like the art: page turns, the calendar's month slide, button presses.
- Icons and small art are drawn as character grids (`components/ui/pixel-art.tsx`) and rendered with `shape-rendering: crispEdges`.

### Characters & stickers
- Round, oversized heads; simple dot eyes with a white highlight; pink blush cheeks at 45% opacity; small triangle nose.
- Die-cut sticker: a 2-pixel white border grown around the pixel art (straight out, then once more with the diagonals, which rounds the corners: `dieCut` in `webapp/src/lib/decor/art.ts`) and a hard 2×3 px ink drop shadow.
- Palette per animal: orange tabby `#F0A04B`/`#C26A22`, Siamese `#F4E8D4`/`#6B4A3A` with blue eyes `#5B9BD5`, corgi `#E39B4F`/`#FFF8EC`, squirrel `#D0844A`/`#C7743A`, hedgehog `#8A6A4F`/`#F2DEC2`.

### Stickers, washi & pencil (phase 6)
All original pixel art, drawn as character grids (`webapp/src/data/stickers.ts`, `washi.ts`):
- **31 stickers** (the firefly jar joined in phase 7). Cats (orange, tabby, Siamese, black, calico, tuxedo, sleepy loaf), dogs (Shiba, corgi, golden retriever, dachshund), woodland (bunny, squirrel, deer, hedgehog, fox, owl, bird, frog) and nature (sun, cloud, rainbow, tulip, daisy, leaf, mushroom, acorn, heart, star, snowflake, firefly jar). The animals reuse the meadow's sprite shapes, recoloured; one art pixel is 1.15 % of the page width at scale 1.
- **8 washi tapes**, 10-pixel-tall repeating tiles: gingham, polka dots, stripes, leaves, blossoms, hearts, starry night, snow. Drawn at 85 % opacity with zigzag torn ends; thickness 6.5 % of the page width.
- **Pencil colours:** graphite `#4A4040`, rose `#D9617A`, sunshine `#E0A82E`, leaf `#4F9A47`, sky `#4A8CC4`, lilac `#9B7BC8`. Fine = one 3 px pixel, bold = two.

### Components
- **Wooden button** (`.px-wood`): planked oak (`#B5773F` with darker plank lines), pixel frame with a warm bevel, cream label with a hard 2 px walnut text shadow. Presses down 3 px and loses its drop shadow.
- **Paper button / chip** (`.px-btn`): paper fill in a pixel frame; `.px-leaf` is the green "go back" variant.
- **Text field** (`.px-field`): inset shadow, ink frame that turns `meadow` green on focus.
- **Mood flowers:** a 9×7 pixel flower (petals in the mood colour, yellow centre, ink outline); unrated `#E6DCC6`.
- **Tape** on the happy reminder: a rose strip with pixel stripes.
- **Scrollbar:** 14 px, striped oak thumb on a `#EFE3C8` track.
- **The book:** a walnut pixel cover holding two paper pages, with a stepped (two-band) shadow at the spine. The cover's top band carries the date on a paper bookplate between the page arrows, a rose "Today" bookmark, and a six-dot grip; the band is the drag handle.

### Layout (the desk)
One screen: a **300 px sidebar** on the left (logo, month calendar with mood flowers, welcome note, happy reminder) and the **journal** on the right, at most 860 px wide and about 600 px tall, so the sky shows above it and the meadow's foreground and animals below it. The journal can be **dragged** anywhere by its top band (or nudged with arrow keys on its grip; double-click / Home puts it back); the spot is remembered per browser. "Enjoy the meadow" puts both away.

### Reflection (phase 8)
- **Desk panels** (search, insights) share the journal's size and frame in their own wood tone: sky `#4F7DA3` for search, plum `#7A5A8C` for insights; the mood garden is leaf `#5B7F3A`. The month in review uses the journal's walnut cover.
- **Pixel icons:** magnifying glass (search), bar chart (insights), scroll (month in review), drawn like the other 9×9 icons.
- **Tag chips:** `#tag` on a pale leaf `#E6F0DC` with leaf-dark text `#3E6B33`. Search highlights use soft sunshine `#FDE68A`.
- **Insights chart:** stepped bars, one 10 px block per unit with a 2 px gap, in plum.

### Delight (phase 7)
All original pixel art (`webapp/src/lib/pixel/props.ts`, `components/delight/mood-garden.tsx`):
- **Sunshine jar:** a 13×13 mason jar with a gold lid, a warm `#FFF4C2` glow and blinking fireflies; it sits on the fallen log and glows gently in the sidebar.
- **Toy basket** (woven `#C98A55`/`#A86B3C` with a ball peeking out) and 5×5 toys: ball, snowball, acorn, carrot, feather wand, bird seed.
- **Garden flowers** (7×10): sunflower, daisy (petals in the calendar's mood colour, white when unrated), sprout and its bloom. Beds: snow-dusted, blossoming, sunny or golden soil strips.
- **Locked stickers** are drawn as their own shape in one soft tone (`#CDBFA4`), without the die-cut border.

### Sound (phase 3)
- **UI and typing sounds are synthesised** in the browser (`webapp/src/lib/sound/engine.ts`): soft wooden tok, soft felt tap (calendar days, cards, small buttons), flower pop, sticker peel and *thup*, washi tape tear, jar lid twist, page swish, pencil scratch, eraser rub, keyboard thock, typewriter clack and bell. No audio files yet, so nothing to credit.
- **Cozy ambient music is generated live** (`webapp/src/lib/sound/ambient.ts`), an original piece: warm detuned-triangle pads on Fmaj7 → Em7 → Dm7 → Cmaj7 / Am7 → Dm7 → G7sus4 → Cmaj7 at 66 BPM, a soft sine bass, a music-box melody wandering the C-major pentatonic, and a generated reverb. It never loops identically. Off by default (D22): the ♪ button next to the wind chime, or the comfort panel, with its own volume.
- **Nature sounds are generated live too** (`webapp/src/lib/sound/nature.ts`, phase 7): looping filtered-noise beds (breeze, cicadas pulsing at 38 Hz, a stream, a rain hiss, wind with a sweeping filter, the fire's rumble) plus scheduled events (bird phrases, raindrops, fire crackles, leaf gusts), crossfaded by the meadow's season weights. No recordings, so nothing to credit.

### Meadow background: pixel art (phase 4)
- The background is **original pixel art**, painted in code at **360×225** and shown 4× with square pixels (`webapp/src/lib/pixel/`): a forest clearing with a log cabin, a winding path, a pond reflecting a snow-capped mountain, layered pines and framing trees. It was inspired by reference screenshots the user shared, but **no pixels were copied** from them (they aren't ours to use).
- Style rules: banded skies dithered only where bands meet (4×4 Bayer), light from the upper left, 3-tone shading per material, ink-brown `#3A2A1E` sprite outlines, no anti-aliasing.
- Seasons are **palette swaps** (`palettes.ts`, about 40 colours each), using calendar seasons (winter = Dec–Feb …); colours blend only in the few days around a change of season. Seasonal props and animals belong to the season in charge and are **always drawn whole**, never faded.
- Animals are hand-made sprites written as character grids (`sprites.ts`); the Siamese and the fox are recolours of the cat.

### Logo
"Journey" in Tiny5 bold at 64 px, `meadow`, with a hard 4 px ink drop shadow, centred over the sidebar calendar with its grass strip sitting on the calendar's top edge. A pixel sun sits up and to the right, clear of the letters, and a strip of pixel grass with little rose and sunshine flowers runs underneath. No sprout on the letters.

---

## 2. Credits (third-party assets)

| File / folder | Source | Author | Licence | Date added | Changes |
|---|---|---|---|---|---|
| *(none yet; to be filled in as assets are added)* | | | | | |

Original art by Journey (drawn with Claude) lives in `public/assets/original/` and needs no entry here.
