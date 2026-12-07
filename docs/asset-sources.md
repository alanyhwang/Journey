# Journey: Asset Sources & Art Strategy

> Research notes (2026-12-07) on where Journey's art, textures, fonts, icons, sounds and animations can come from, plus a recommended mix.
> Companion to [plan.md §9](../plan.md#9-art--asset-plan). **Always re-check a licence on the asset's own page before adding it**, and record it in `ASSETS.md`.

---

## 1. Strategy in one paragraph

Journey's **identity art is original**: the meadow, the four seasons, the background animals and the cat/dog breed stickers. No library has a Siamese, a tabby and a calico in one consistent hand-drawn style, and mixing packs looks patchy. I draw these as SVG in a shared style guide. **Supporting assets come from libraries**, where reuse makes sense: textures, fonts, UI sounds, ambient recordings, hand-drawn icons and a few small animations. These come from **CC0 / MIT / OFL** sources first. A few **cheap paid packs** (e.g. watercolour flowers) are optional extras for a richer hand-painted feel. They are fine for a personal app, but must stay out of any public repo.

---

## 2. Licence tiers (how to read the tables below)

| Tier | Licences | What it means for Journey |
|---|---|---|
| 🟢 **Use freely** | CC0, public domain, MIT, Apache-2.0, SIL OFL (fonts) | Use, modify and commit. No attribution required (we credit anyway in `ASSETS.md`). |
| 🟡 **Use with credit** | CC BY 4.0, Mixkit / Pixabay-style site licences | Fine to use. Add an attribution line to `ASSETS.md` and an in-app "Credits" page. |
| 🟠 **Use, but don't redistribute** | Paid itch.io packs, Sonniss GDC bundle, other "royalty-free, no resale" licences | Fine in our app. **Never commit the raw files to a public repo.** Keep them in a git-ignored `assets-licensed/` folder (see §10). |
| 🔴 **Avoid** | CC BY-SA / CC BY-NC for art we modify, "free for personal use" with unclear terms, scraped images | Share-alike or non-commercial terms would complicate a future cloud release. |

---

## 3. Illustrations: scene, animals, stickers

| Source | Licence | What's there | Fit for Journey | Use for |
|---|---|---|---|---|
| **Original SVG (Claude)** | Ours | Meadow layers ×4 seasons, animals split into parts for animation, breed stickers, flowers, jar, wooden props | ⭐⭐⭐ The only way to get *every* breed and species in one consistent style | **Primary**: scene, animals, stickers |
| [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) | 🟢 MIT | Thousands of emoji in **3D, Color, Flat, High-contrast** styles, including many animals (cat, dog, rabbit, fox, hedgehog, chipmunk, owl, frog, bird…). An animated set also exists: [fluentui-emoji-animated](https://github.com/microsoft/fluentui-emoji-animated) | ⭐⭐ Polished and cute, but emoji-style rather than hand-drawn. No breeds | **Placeholders** during early phases. Possibly flower and nature stickers |
| [Noto Emoji Animation](https://googlefonts.github.io/noto-emoji-animation/) (Google) | 🟡 CC BY 4.0 | Animated emoji as **Lottie JSON**, SVG, WebP, GIF | ⭐⭐ Lively, easy to embed | Celebration moments (sticker unlock, recap) and placeholder animal reactions |
| [Kenney Animal Pack Redux](https://kenney.nl/assets/animal-pack-redux) | 🟢 CC0 | 30 animals × 8 styles (round/square, outline on/off) | ⭐ Game-style. Includes dog, rabbit, owl and frog, but **no cats/deer/squirrels** | Prototype only |
| [Open Doodles](https://opendoodles.com/about) / [Open Peeps](https://openpeeps.com) (Pablo Stanley) | 🟢 CC0 | Hand-drawn people illustrations | ⭐ Nice line style, but people-focused | Onboarding and empty-state art, and **as a line-style reference** |
| [Pretzel Art: Watercolor Animals](https://pretzelart.itch.io/watercolor-animals) | 🟠 Paid ($3+), commercial use OK, **no redistribution** | 9 hand-painted watercolour animals | ⭐⭐ Lovely hand-painted feel, small set | Optional accent stickers |
| [Pretzel Art: Watercolor Garden](https://pretzelart.itch.io/watercolor-garden-asset-pack) | 🟠 Paid ($5+), check the page for licence | Watercolour birds, trees, plants, flowers, insects | ⭐⭐⭐ Matches the meadow and garden theme well | Optional: garden flowers, washi motifs, scene details |
| [rawpixel public domain](https://www.rawpixel.com/search/botanical%20public%20domain) / Biodiversity Heritage Library | 🟢 Public domain / CC0 (check each image) | Vintage botanical and animal plates (Redouté, Gould…) | ⭐⭐ Beautiful, but a realistic vintage style | **Washi-tape patterns**, page-corner flourishes, recap decorations |

**Takeaway:** draw the core ourselves, use Fluent Emoji as stand-ins until the art lands, and optionally buy the watercolour garden pack for flowers and botanical texture.

---

## 4. Hand-drawn UI building blocks (code libraries)

| Library | Licence | What it gives us | Where in Journey |
|---|---|---|---|
| [Rough.js](https://roughjs.com) | 🟢 MIT | Sketchy lines, rectangles, circles, fills generated at runtime | Insights charts, recap mood line, hand-drawn borders |
| [rough-notation](https://roughnotation.com) | 🟢 MIT | Animated hand-drawn **underline / circle / highlight / box** on text | Recap highlights ("you wrote **9 times**"), search-match highlights, onboarding tips |
| [Wired Elements](https://github.com/rough-stuff/wired-elements) | 🟢 MIT | Sketchy web components (button, card, calendar, slider…) built on Rough.js | Mostly **inspiration**. Its monochrome wireframe look is a bit too "sketch". We may borrow `wired-lib` for card and slider outlines |
| [perfect-freehand](https://github.com/steveruizok/perfect-freehand) | 🟢 MIT | Pressure-like smooth strokes | Doodle pencil (already in plan) |
| SVG filters (`feTurbulence` + `feDisplacementMap`) | n/a (built-in) | "Boiling line" wobble, paper grain, felt fuzz, **with no image files** | Global hand-drawn wobble, procedural textures |

---

## 5. Icons

| Source | Licence | Notes | Use |
|---|---|---|---|
| [Doodle Icons by Khushmeen](https://community-en.eagle.cool/resource/doodle-icons-khushmeen) | 🟢 CC0 | **450+ hand-drawn icons**, SVG + PNG | ⭐ **Primary UI icon set**: search, settings, calendar, sound, garden, tags, close… |
| Doodlicons | ⚠️ "Free & open source", licence not confirmed | SVG hand-drawn icons | Backup. Verify the licence first |
| [Roundicons (Smashing freebie)](https://www.smashingmagazine.com/2014/11/free-hand-drawn-doodle-icon-set-100-icons-png-psd-svg/) | 🟡 CC BY 3.0 | 100 doodle icons (2014) | Fallback only |
| Original SVG | Ours | Journey-specific icons: felted flower, sunshine jar, toy basket, washi roll | Anything the sets above lack |

Icons are recoloured to our ink colour (dark brown, not black) so they sit naturally on paper.

---

## 6. Wooden UI

| Source | Licence | Notes |
|---|---|---|
| **Original SVG + wood texture overlay** | Ours + CC0 | ⭐ **Recommended.** A rounded wooden "+" button and the wooden-scroll dowel are only a few shapes. Draw the silhouette, then clip a real wood texture (Poly Haven) into it with a highlight and inner shadow. This gives us exact control over shape, press animation and colour. |
| [Wood theme game GUI](https://gamedeveloperstudio.itch.io/wood-theme-game-gui) (gamedeveloperstudio) | 🟠 Check the page | Wooden panels in 3 tones, long/short/round wooden buttons, 40+ hand-drawn icons, **PNG + SVG** | Reference or optional source for panels |
| [Enchanted Forest UI](https://random-features.itch.io/enchanted-forest) | 🟠 Check the page | Cheerful wooden windows, parchment panels, hand-drawn icons (Unity/Godot oriented, PNGs usable) | Style reference |

Most itch.io wooden kits are **pixel art** (e.g. Wooden Pixel UI, Pixel UI Kit), which doesn't fit our soft hand-drawn look, so skip those.

---

## 7. Textures

| Source | Licence | Notes | Use |
|---|---|---|---|
| [Poly Haven](https://polyhaven.com/license) | 🟢 CC0 (site-wide) | High-quality scanned textures. Categories include **wood**, **paper & card**, **textiles**. Use the colour/albedo map at 1K | Wood grain (button, scroll, picnic table), linen book cover |
| [ambientCG](https://ambientcg.com) | 🟢 CC0 | Large PBR texture library, paper, wood, fabric | Alternatives to Poly Haven, e.g. kraft paper, felt-like fabric |
| [Paper Textures (Screwy Lightbulb, itch.io)](https://screwylightbulb.itch.io/paper-textures) | 🟢 CC0 | 6 high-res paper photos | **Journal page paper** |
| Procedural SVG noise | n/a | `feTurbulence` grain | Subtle paper grain and felt fuzz without file weight |

Tip: only the **colour map** is needed (we're 2D). Compress to WebP, keep tiles around 512–1024 px, and blend with `mix-blend-mode: multiply` over our colours so textures pick up the season palette.

---

## 8. Fonts (all 🟢 SIL OFL via Google Fonts, self-hosted with `next/font`)

| Font | Role | Why |
|---|---|---|
| **Caveat** | Headings, dates, page titles | Natural felt-tip feel. Regular and Bold weights. *Caveat Brush* for big seasonal titles |
| **Patrick Hand** | **Entry text** (what the user writes) | Readable at small sizes, looks like neat handwriting, so entries feel handwritten but stay legible |
| **Gochi Hand** or **Gaegu** | Sticker labels, reminders, toy basket, little notes | Playful marker / childlike hand for accents only |
| **Nunito** | UI text, settings, long-form reading | Rounded, friendly, very readable. Accessibility fallback |

Offer a setting to switch entry text to Nunito for anyone who finds handwriting fonts tiring.

---

## 9. Sound

| Source | Licence | Notes | Use |
|---|---|---|---|
| [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) (100 files) | 🟢 CC0 | Clicks, pops, toggles, switches | ⭐ **UI clicks**, paper ticks, toggles |
| [Kenney UI Audio](https://www.kenney.nl/assets/ui-audio) (50 files) | 🟢 CC0 | Button and switch sounds | More click variations |
| [Freesound](https://freesound.org) (filter: **CC0** licence) | 🟢 CC0 (per file, verify) / others vary | Huge library of field recordings: birdsong loops, streams, rain, wind, cicadas, fire, pencil scratching, page turns, wood knocks | ⭐ **Ambient soundscapes**, pencil typing samples, page flip, wooden *clonk* |
| [Mixkit](https://mixkit.co/free-sound-effects/write/) | 🟡 Mixkit licence (free, check terms) | Short pencil-writing clips among others | Pencil-on-paper typing source |
| [BigSoundBank](https://bigsoundbank.com/pencil-s0221.html) | ⚠️ "Free for commercial or personal use", check exact terms | Pencil on paper, many foley sounds | Backup source for pencil and eraser |
| [Sonniss GDC Bundle](https://bedroomproducersblog.com/2026/03/16/sonniss-gdc-2026-bundle/) (2026: 347+ files, 7.47 GB) | 🟠 Royalty-free, custom licence, no raw republishing | Pro-quality nature ambiences and foley | High-quality ambient loops. Keep out of a public repo |
| Original foley | Ours | Record a pencil on paper, a wooden spoon tap, a jar lid. A phone mic in a quiet room is enough | Best for **typing sounds**, since we need 4–6 consistent variations per key type |

**Processing pipeline:** trim → normalise → short fades → export OGG/WebM (+ MP3 fallback) → pack into **Howler audio sprites** per channel (ui / typing / ambient-season).

---

## 10. Animation

| Source | Licence | Use |
|---|---|---|
| **Motion + our SVG parts** | Ours | ⭐ Main approach: animals rigged as SVG groups (head, tail, legs) animated with springs. Fully controllable for interactions (fetch, pounce, nibble) |
| [LottieFiles free animations](https://help.lottiefiles.com/animation-licensing-basics-) | 🟢/🟡 Lottie Simple License (free, commercial OK; check each animation's page) | Small accents: butterflies, falling leaves, sparkles, confetti for sticker unlocks. Played with `@lottiefiles/dotlottie-web` |
| [Noto animated emoji (Lottie)](https://googlefonts.github.io/noto-emoji-animation/) | 🟡 CC BY 4.0 | Animated reactions and celebrations as placeholders |
| [Rive community](https://rive.app/community) | ⚠️ Varies per file | Later option for richer, state-machine-driven characters (§13 in the plan) |

---

## 11. Repo hygiene

```
public/assets/
  original/            # our SVGs (scene, animals, stickers, ui)
  third-party/
    kenney/            # CC0
    polyhaven/         # CC0
    fluent-emoji/      # MIT (placeholders)
    doodle-icons/      # CC0
    freesound/         # CC0 only, one file per sound with its ID in the name
assets-licensed/       # 🟠 paid / no-redistribution packs, git-ignored
                       # copied into the image at build time or mounted as a volume
ASSETS.md              # every third-party file: source URL, author, licence, date, changes made
```

- The app shows a **Credits** page (in settings) generated from `ASSETS.md`, which covers CC BY attribution.
- Placeholders are tagged in the sticker/scene JSON catalogs (`"placeholder": true`) so we can list what still needs original art.

---

## 12. Recommended starting kit (phases 0–4)

| Need | Pick |
|---|---|
| Scene + animals + breed stickers | **Original SVG** (drawn per phase), with Fluent Emoji placeholders until each piece lands |
| Paper | Screwy Lightbulb CC0 paper + SVG grain |
| Wood | Poly Haven CC0 wood clipped into our own button/scroll shapes |
| Icons | Doodle Icons (Khushmeen, CC0), recoloured |
| Fonts | Caveat + Patrick Hand + Gochi Hand + Nunito |
| UI sounds | Kenney Interface Sounds + UI Audio (CC0) |
| Typing / pencil | Freesound CC0 pencil recordings, or our own recordings |
| Ambient | Freesound CC0 per season (birdsong, cicadas + stream, leaves + rain, wind + fire) |
| Hand-drawn accents | Rough.js + rough-notation + SVG wobble filter |
| Optional purchase | Pretzel Art *Watercolor Garden* pack ($5+) for flowers and botanical detail |

---

## Sources
- [microsoft/fluentui-emoji (GitHub)](https://github.com/microsoft/fluentui-emoji) · [fluentui-emoji-animated](https://github.com/microsoft/fluentui-emoji-animated) · [Designing in the open source (Microsoft Design)](https://microsoft.design/articles/designing-in-the-opensource/)
- [Noto Emoji animation](https://googlefonts.github.io/noto-emoji-animation/) · [Google Developers blog: emoji updates](https://developers.googleblog.com/en/updates-to-emoji-new-characters-new-animation-new-color-customization-and-more/)
- [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) · [Kenney UI Audio](https://www.kenney.nl/assets/ui-audio) · [Kenney Animal Pack Redux](https://kenney.nl/assets/animal-pack-redux)
- [Poly Haven licence](https://www.polyhaven.com/license) · [Poly Haven FAQ](https://polyhaven.com/faq) · [CC0 paper textures (OpenGameArt)](https://opengameart.org/content/cc0-pbr-paper-textures) · [Paper Textures (itch.io)](https://screwylightbulb.itch.io/paper-textures)
- [Doodle Icons by Khushmeen](https://community-en.eagle.cool/resource/doodle-icons-khushmeen) · [Smashing hand-drawn icons](https://www.smashingmagazine.com/2014/11/free-hand-drawn-doodle-icon-set-100-icons-png-psd-svg/)
- [Open Doodles: about](https://opendoodles.com/about) · [Open Peeps](https://openpeeps.com)
- [Wired Elements](https://github.com/rough-stuff/wired-elements) · [wired-elements (npm)](https://npmjs.com/package/wired-elements)
- [Watercolor Animals (Pretzel Art)](https://pretzelart.itch.io/watercolor-animals) · [Watercolor Garden (Pretzel Art)](https://pretzelart.itch.io/watercolor-garden-asset-pack)
- [Wood theme game GUI](https://gamedeveloperstudio.itch.io/wood-theme-game-gui) · [Enchanted Forest UI](https://random-features.itch.io/enchanted-forest)
- [rawpixel public domain botanical](https://www.rawpixel.com/search/botanical%20public%20domain?page=208)
- [LottieFiles licensing basics](https://help.lottiefiles.com/animation-licensing-basics-) · [LottieFiles commercial use guide](https://help.lottiefiles.com/commercial-use-guide)
- [Mixkit write sound effects](https://mixkit.co/free-sound-effects/write/) · [BigSoundBank pencil](https://bigsoundbank.com/pencil-s0221.html) · [Sonniss GDC 2026 bundle](https://bedroomproducersblog.com/2026/03/16/sonniss-gdc-2026-bundle/)
- Handwriting font round-ups: [Notebook & Penguin](https://www.notebookandpenguin.com/handwriting-google-fonts/) · [DesignRush](https://www.designrush.com/best-designs/logo/handwritten-fonts)
