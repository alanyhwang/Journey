# Journey: Gratitude & Reframing Journal, Project Plan

> Status: **Draft v0.4** (2026-12-07). Decisions from all review rounds are in §0. There are no open questions ([§12](#12-open-questions)), and deferred features are in [§13](#13-future-scope-not-in-v1). Ready for phase 0.

---

## 0. Decisions Log

| # | Topic | Decision |
|---|---|---|
| D1 | Users | **Personal, single-user.** No login: the app opens straight into the user's journal. The data model and code keep a clear path to multi-user later (§7.3). |
| D2 | Devices | **Desktop-first.** Mobile can come later. |
| D3 | Hosting | **Self-hosted / local** now (Docker Compose). Cloud-ready architecture for later. |
| D4 | Buttons | Wooden style is used where it feels right, mainly the **"add entry"** button. Other controls use other hand-drawn styles (paper tabs, leaf icons, ribbon bookmarks). |
| D5 | Mood rating | **Per entry** (0–5 felted flowers). The day-level mood is derived from its entries (§3.4). |
| D6 | Page layout | One spread per date: **gratitude on the left, reframes on the right**. Long pages scroll inside a **wooden-scroll** frame. The reframing conversation opens in a **pop-out panel**. |
| D7 | Dates | **No future dates.** The journal defaults to **today**. Past dates can be backfilled by clicking them in the calendar, and an empty date opens a blank spread. |
| D8 | Delight | **All delight features are in scope:** mood garden, sunshine jar, sticker rewards, ambient sound, washi tape & doodles, seasonal scenery. |
| D9 | Seasons | **Four seasons.** The scenery changes gradually toward the season of the month being viewed (§4.2). |
| D10 | Scene | The journal and calendar can be **opened and closed** to enjoy the background, where **animals play** (§4.3). |
| D11 | Insights | **All reflection & insight features are in scope:** monthly recap, thinking-trap insights, tags & search. |
| D12 | AI | **Provider-agnostic, chosen by the user:** a local LLM or a cloud provider (Anthropic, OpenAI). Defaults to **small, fast, cheap models**. AI can be turned off entirely. |
| D13 | Language | **English only.** |
| D14 | Art | **I (Claude) create original hand-drawn-style SVG art** as the starting asset set, supplemented by CC0-licensed textures and sounds. You refine from there (§9). |
| D15 | Hemisphere | **Northern hemisphere** seasons by default (still a setting). |
| D16 | Local LLM | The local LLM is **just another HTTP API**, like the cloud ones. The user runs their own local server (Ollama, LM Studio, llama.cpp, vLLM…) that exposes an **OpenAI-compatible endpoint**, and Journey calls it by base URL. Journey does not bundle or manage a model. |
| D17 | AI & gratitude | **No AI on gratitude entries.** Instead, **"happy reminders"** (no AI) resurface past gratitude: "Hey, btw, this made you happy on Oct 12! 🌻" (§3.8). |
| D18 | Reframing | The guided multi-step flow (§5.2) as planned. No separate one-shot mode. |
| D19 | Entries | **Unlimited, free-form** entries per day. |
| D20 | Animals | **Mini-interactions** beyond click reactions (throw a ball for the dog, feed the squirrel…), see §4.3. |
| D21 | Recap | **Live "so far" recap** for the current month; it becomes the final recap once the month ends. |
| D22 | Sound | Ambient sound **off** by default (cozy generated music added 2026-12-07: ♪ button next to the wind chime). **Satisfying UI sounds on** by default: button clicks, **typing sounds**, page flips. Each has its own toggle. |
| D23 | Doodles | **Pencil + eraser** only for v1, drawn as a **pixel pencil** (chunky 3 px pixels, to match the pixel UI) rather than smooth vector strokes. |
| D24 | Photos | **Not in v1** (§13). |
| D25 | Happy reminders | Shown **only when the app is opened**: at most one, in the sidebar, and it stays the same (or dismissed) until the app is opened again. Nowhere else. |
| D26 | Interactions while writing | All animal interactions (toys and click reactions) are **disabled while you write** (a text box has focus); the meadow softens and slows then. Otherwise the animals around the journal stay clickable. |
| D28 | Layout & style | **One "desk" screen** (2026-12-07): a tall sidebar on the left (logo, month calendar, welcome note, happy reminder) and a smaller journal on the right, with the meadow visible around both. The whole UI is **pixel style** to match the pixel-art meadow (ASSETS.md §1). |
| D27 | Typing sound | Default style: **pencil on paper**. |
| D32 | Your data & production | (2026-12-08) The **PDF** is made by the browser's own *Save as PDF* from a print-styled page (`/print`), not by a server-side Playwright render, so the production image stays small and needs no Chromium. **Import merges** (same ids are skipped, so it's idempotent) rather than replacing the journal; a full replace is `pnpm restore` of a `pg_dump`. The production compose file shares the dev project name and data volume, so it takes over from dev with the journal intact. |
| D31 | Reflection on the desk | (2026-12-07) **Search** (`/search`, filters in the URL) and **Insights** (`/insights`) open in the journal's place, like the garden; the sidebar shelf is a 2×2 grid (Mood garden, Sunshine jar, Search, Insights). The **Month in review** (`/recap/YYYY-MM`) is a spread in the journal's own cover: the book's next arrow on a month's last written day turns to it, and the calendar has a "📜 December so far… / November in review" link. Thinking traps can be **ticked by hand** in the reframe panel (Journey's suggestions are added to the same list), so Insights work without AI. |
| D30 | Delight on the desk | (2026-12-07) The **mood garden** opens in the journal's place on the desk (`/garden`, from a garden-gate button under the calendar); the **sunshine jar** sits on the log in the meadow *and* on the desk's shelf. **Toys** (the basket) are offered in scene mode only, and not with calm motion; petting/stroking the cats and shaking the big tree work whenever the animals are clickable. New-sticker celebrations appear as a small strip above the journal, never over the page. |
| D29 | Decorating | (2026-12-07) An explicit **decorate mode**: "Decorate" on the journal's cover band locks the pages (no typing or flipping) and the **decorate drawer takes the calendar's place** in the sidebar. Only pages that hold entries can be decorated (a blank page isn't part of the book yet). Decorations sit on the page *sheet*, not the scrolling text. Outside decorate mode they're see-through to the pointer. |

---

## 1. Vision

**Journey** is a warm, hand-drawn journal web app for two habits:

1. **Gratitude journalling**: writing down the good things.
2. **Cognitive reframing**: writing down hard or negative experiences, then working through them with an AI companion that helps you find a more balanced, kinder way to see them.

It should feel like opening a real scrapbook in a sunny meadow. Think trees and grass that change with the seasons, wooden details, paper textures, felted flowers, and cute animals playing in the background. Journalling every day is welcome but never expected. Entries are organised **by date**, and empty days are fine.

### Design principles
- **Cozy, not clinical.** Every screen should feel handmade.
- **No guilt mechanics.** No streaks that "break" and no shaming reminders. "Welcome back" is the tone.
- **The user owns the reframe.** The AI guides and suggests, but the user writes or picks the final reframe.
- **Balanced, not toxic positivity.** Reframing aims for *realistic and compassionate*. It does not force everything to be positive.
- **Private by default.** Data lives on the user's machine. When a cloud AI provider is used, the UI always makes that visible.

---

## 2. Core User Flow

```
Open app (no login)
  └─► The desk over the meadow (current season, animals playing):
        sidebar on the left, today's journal page open on the right
        • Sidebar: "Welcome back! Your last entry was 4 days ago (Tue, Dec 3) 🌼"
        • Sidebar: a happy reminder (only on opening): "Hey, btw, this made you happy on Oct 12! 🌻"
  └─► Calendar (in the sidebar)
        • Opens on the current month with today highlighted and the open day marked
        • Written days show a small flower (colour = that day's mood)
        • Future dates are greyed out and can't be clicked
        • Flip months ◄ ► (stepped slide), and the scenery shifts toward that month's season
        • Click a date ─► the journal beside it turns to that date
             ├─ date has entries ─► show the spread
             └─ date is empty    ─► blank spread: "Write about Tuesday, Dec 3?"
  └─► Journal
        • Opens on TODAY by default
        • Left page: gratitude entries · Right page: reframe entries
        • Wooden "+" button ─► new entry; the page flips / scrolls to it
        • Reframe ─► pop-out conversation panel
        • Stickers, washi tape, doodles anywhere on the page
  └─► "Enjoy the meadow" ─► sidebar and journal put away; the calendar hangs on the tree,
        the book waits on the picnic blanket (click either to come back)
```

---

## 3. Feature Specification

### 3.1 Home / Meadow Scene
| Feature | Details |
|---|---|
| Last-journal reminder | "Your last entry was *N days ago* (date)", with friendly copy that changes with the gap. Based on **when you last wrote** (`created_at`/`updated_at`), not the date an entry is filed under, so backfilling counts as journalling today. First launch shows an onboarding message instead. |
| Calendar & journal as objects | In scene mode both live *in* the scene (calendar on a tree branch, journal on a picnic blanket). Click either to bring the desk back. |
| Scene mode | With both closed, the meadow fills the screen so you can just watch the animals and listen to the ambient sound. A small "leaf" toggle hides all UI. |
| Jump to today | A "Today" bookmark on the journal's cover band, beside the date. |
| Move the journal | Drag the journal by its cover band anywhere on screen (arrow keys on its grip; double-click or Home returns it). Remembered per browser. |

### 3.2 Calendar
| Feature | Details |
|---|---|
| Month grid | Compact pixel calendar in the sidebar: today highlighted, the open day marked, future dates greyed out and disabled. |
| Entry markers | A small flower per written day. Its colour or size reflects the **day mood** (§3.4). |
| Month flipping | Arrows, mouse wheel or keyboard, with a stepped slide. It also follows the journal into other months. |
| Season link | Each flip moves the background scenery toward that month's season (§4.2). |
| Date click | The journal beside it **turns to that date** in the right direction. Empty past dates open a blank spread. |
| Month recap link | A small "📜 Month in review" tag on the calendar opens that month's recap (§3.9). |

### 3.3 Journal (book view)
| Feature | Details |
|---|---|
| Book metaphor | Two-page spread with a realistic **page-curl flip**. |
| One spread per written date | The book holds only days with content, so flipping skips straight from one written day to the next. A blank backfill spread only becomes a real page once the first entry is saved, so no empty pages are created. |
| Default date | Opens on **today**. If today has no entries, it shows a blank spread ready to write. |
| Navigation | Drag a page corner, click the page edges, use the arrow keys, or pick a date in the calendar. |
| Overflow | Each page has a fixed size. If its content is longer, the page scrolls inside a **wooden-scroll frame**: a custom scrollbar styled as a wooden dowel, with a paper-roll shadow at the top and bottom. |
| Add entry | A **wooden "+" button** on each page (left = gratitude, right = reframe). A new card slides in with a gentle paper animation, and the page scrolls to it. |
| Edit / delete | Inline editing. Delete asks for confirmation and shows an undo toast. |
| Month-end page | Each month in the book ends with a **"Month in review"** spread (§3.9). |

### 3.4 Entries & Mood
Each **day** holds any number of entries of two types. **Each entry has its own optional mood rating** of 0–5 felted flowers, because entries on the same day can feel very different.

**Gratitude entry (left page)**
- Free text with an optional daily prompt ("Something small that made you smile today…").
- Tags (§3.10). Optional mood rating.

**Reframe entry (right page)**
- On the page it appears as a compact card: *Situation → Thought → Reframe*, drawn as a raincloud turning to sunshine.
- Clicking it opens the **reframing pop-out panel** (§5) with the full conversation.
- Mood can be rated *before* and *after* the reframe, which shows how much the exercise helped.
- Can be saved without the AI: the user writes their own reframe or leaves it unfinished.

**Day mood (derived)**
- Day mood = the average of that day's entry ratings, ignoring unrated entries. For reframe entries the *after* rating is used, falling back to *before*.
- Feeds the calendar markers, the mood garden and the monthly recap.

**Flower rating UI**
- Click-to-rate. Each flower "blooms" in with a felted-texture pop. Click the same count again to clear the rating.

### 3.5 Stickers
| Feature | Details |
|---|---|
| Library | Hand-drawn animals. **Cats:** Siamese, tabby, orange, black, calico, tuxedo. **Dogs:** Shiba, corgi, golden retriever, dachshund. **Woodland:** squirrel, deer, rabbit, hedgehog, fox, owl, bird, frog. **Nature:** sun, cloud, flowers, leaves, mushroom, rainbow. Seasonal extras unlock over time (§3.8). |
| Drawer | Opened with **"Decorate"** on the journal's cover band; it takes the calendar's place in the sidebar (D29), with category tabs. *Phase 7:* locked stickers appear as soft silhouettes with a hint ("Write your first reframe to meet this friend"); for now all 30 are available. |
| Placement | Drag from the drawer onto either page (or click to stick it on the chosen page). Then move (also across the spine), turn, resize, bring to front / send back, or remove, with handles, drawer buttons or the keyboard (arrows, `[` `]`, `-` `+`, Delete, PageUp/PageDown). |
| Persistence | Position is stored relative to the page (percent x/y, rotation, scale, z-index). |
| Rendering | Stickers belong to the page, so they **appear as you flip to that page** and turn with it. |
| Feel | Peel-and-stick animation, white die-cut border, soft shadow. |

### 3.6 Washi Tape & Doodles
- **Washi tape:** a decoration you place like a sticker, but it can be **stretched** to any length and rotated. Patterns include gingham, floral, leaves, polka dots and seasonal designs. Rendered semi-transparent with torn ends.
- **Doodles (v1 = pencil + eraser):**
  - **Pencil:** freehand drawing in six colour-pencil colours and two sizes (fine / bold). Strokes are stored as point arrays in page percentages and drawn as **chunky pixels** joined with pixel lines (D23), so they stay crisp at any size.
  - **Eraser:** erases the parts of strokes it passes over (strokes are split where they're cut), so it feels like a real eraser rather than deleting whole strokes.
  - Undo/redo while drawing. Soft pencil-scratch sound (§3.12).
- Doodles and tape sit on the same decoration layer as stickers, with shared z-ordering.

### 3.7 Mood Garden
- A garden view, opened from the meadow, a garden-gate icon, or the recap, where **every written day plants a flower**.
  - Flower *type* follows the dominant entry type (gratitude = sunflower/daisy, reframe = a sprout that blooms once reframed).
  - Flower *size/vibrancy* follows the day mood.
- One garden bed per month, drawn in that month's season (snow-dusted in winter, blossoms in spring).
- Hover a flower to see the date and the first line of the entry. Click it to open that day in the journal.
- It replaces streaks: the garden only ever **grows** and nothing wilts.

### 3.8 Sunshine Jar, Happy Reminders & Sticker Rewards
**Sunshine jar**
- A glowing mason jar in the scene. Tap it to pull out a random past gratitude entry or finished reframe, shown as a folded paper note that unfolds.
- Weighted toward entries with higher mood ratings. Recently shown notes are skipped.
- Offered gently after a low-mood entry: "Want a little sunshine from your past self?"

**Happy reminders (no AI)**
Short, friendly notes that resurface past gratitude entries **without any LLM**. They are picked from the user's own entries and phrased with templates.
- **Where they appear: only when the app is opened**, as part of the welcome message, e.g. *"Hey, btw, this made you happy on Oct 12! 🌻 'Grandma's soup and the rain outside.'"* There is one reminder per app open, and none appear anywhere else.
- **How they're chosen:**
  1. **On this day** first: an entry from exactly 1 month, 6 months or 1 year ago, phrased as *"One year ago today, you were grateful for…"*
  2. Otherwise a gratitude entry rated 4–5 flowers, then any gratitude entry.
  3. Skip entries shown in the last ~30 days. If nothing qualifies (e.g. a brand-new journal), show no reminder.
- A reload within a few minutes keeps the same reminder instead of picking a new one.
- **Phrasing:** a small set of rotating templates ("Hey, btw…", "Remember this? 🌼", "Past you says hi!") for variety without AI.
- Clicking a reminder flips the journal to that day. They can be turned off in settings.

**Sticker rewards**
- Some stickers start unlocked. Others unlock through gentle, never-revoked milestones. Examples:

| Milestone | Unlocks |
|---|---|
| First entry ever | Orange cat |
| First reframe completed | Brave hedgehog |
| 10 gratitude entries | Corgi |
| First entry in each season | A seasonal animal (spring bunny, summer frog, autumn squirrel, winter fox) |
| Backfill a past day | Owl ("never too late") |
| 25 flowers in the garden | Deer |
| Use the sunshine jar | Firefly jar sticker |

- Unlocking shows a small celebratory pop-up ("A new friend wandered into your journal!"). The rules are data-driven (a JSON file), so they are easy to tune.

### 3.9 Monthly Recap
- A **"Month in review"** spread at the end of each month in the journal, also reachable from the calendar.
- **Live "so far" recap for the current month:** titled *"December so far…"* and always up to date, since stats are computed on request. When the month ends, it becomes *"December in review"*.
- Contents:
  - Days written, entries by type, the month's mini mood garden.
  - Average mood and a hand-drawn mood line across the month.
  - Top tags and gratitude themes.
  - Reframes completed and the average mood lift (after − before).
  - Most common thinking traps that month.
  - **Optional AI-written summary:** a short, warm paragraph about the month's themes. It is generated on demand, cached, and can be regenerated. For the current month, the cached summary records how many entries it covered. When new entries are added, a small "✨ Refresh summary" link appears; it never regenerates on its own, so no tokens are spent without the user asking.
- The stats are computed locally and don't need AI. Only the narrative summary uses the LLM.

### 3.10 Thinking-Trap Insights
- Each reframe stores the thinking traps identified during the conversation (catastrophising, mind-reading, all-or-nothing, "should" statements, overgeneralising, labelling, emotional reasoning, personalisation, mental filter, discounting the positive).
- An **Insights page** shows:
  - The traps you notice most often (hand-drawn bar chart).
  - Trends over time ("You've caught *mind-reading* less often this season 🌱").
  - Gentle explanations of each trap with a short example.
  - Your own best reframes for each trap, as a personal reference.

### 3.11 Tags & Search
- **Tags:** typing `#family` in an entry turns it into a tag automatically, and tags can also be added as chips. Tag names are case-insensitive.
- **Search:** a magnifying-glass button opens a search drawer.
  - Full-text search across all entries (Postgres full-text search).
  - Filters: entry type, tag, mood range, date range, season.
  - Results appear as small paper cards. Clicking one flips the journal to that date.

### 3.12 Sound
Three independent channels, each with a toggle and volume, under a wind-chime icon:

**Ambient (off by default)**
- Season-aware soundscapes that crossfade with the season blend: birdsong and light breeze (spring), cicadas and a stream (summer), rustling leaves and light rain (autumn), soft wind and crackling fire (winter).

**UI sounds (on by default, gentle volume)**
The goal is **satisfying, tactile feedback**:
- Wooden "+" button: a hollow wooden *clonk*. Other buttons and tabs: a soft paper *tick* or *pop*.
- Page flip (paper swish, speed-matched to the drag), calendar flip, sticker peel and *thup*, washi tape tear, flower bloom *pop*, jar lid twist, pencil scratch while doodling.
- Animal reactions: purr, tiny bark, chirp (§4.3).

**Typing sounds (on by default, own toggle)**
- A soft sound per keystroke while writing entries. Selectable styles: **pencil on paper** (default, fits the journal), **soft keyboard thock**, **typewriter** (with a *ding* on Enter).
- Each style has 4–6 sample variations with slight random pitch and volume changes, so it never sounds robotic. Throttled during very fast typing.
- Backspace has its own sound (an eraser rub for the pencil style).

**Implementation (phase 3):** UI and typing sounds are **synthesised with the Web Audio API** (`webapp/src/lib/sound/engine.ts`): filtered noise for pencil, eraser and paper, damped partials for wood, so there are no audio files to load or license, playback is instant and every keystroke varies slightly. Components opt in declaratively with `data-sound="wood|tick|pop|…"`. Audio starts after the first user interaction, as browsers require. Recorded samples (e.g. Howler.js sprites) can replace any recipe later without touching callers; the ambient soundscapes in phase 7 will need recordings. Sound is controlled by its own toggles, independent of reduced motion.

### 3.13 Settings (single-user)
- Display name and timezone (auto-detected and editable).
- **Hemisphere** (northern by default / southern), which decides which months map to which season.
- AI provider, model, endpoint, and AI on/off (§5).
- Sound: ambient / UI / typing toggles and volumes, typing-sound style (§3.12).
- Happy reminders on/off, reduced motion, "hide background animals" (focus mode).
- Data: export to **JSON** (full backup) and **PDF** (printable journal), and import from JSON.

---

## 4. Visual & Art Direction

### 4.1 Style
- **Palette:** sunshine yellow, grass and leaf greens, sky blue, warm wood browns, cream paper. Each season shifts the palette (§4.2).
- **Textures:** paper grain on pages, wood grain on the add button and scroll frame, felt on flowers.
- **Typography:** handwritten display font (*Caveat* / *Patrick Hand* / *Gaegu*) plus a readable rounded body font (*Nunito*). All are open-licensed Google Fonts.
- **Hand-drawn feel:** SVG strokes with slight irregularity, plus an SVG turbulence/displacement filter for a subtle "boiling line" wobble on idle elements.
- **Motion:** soft, springy, playful. Respects `prefers-reduced-motion`, which turns flips into cross-fades and stops ambient animation.

### 4.2 Four Seasons & Gradual Transition
**Seasons** (northern hemisphere default; southern flips them via settings):

| Season | Months | Look |
|---|---|---|
| Winter | Dec–Feb | **Bright, snowy white** (never grey or gloomy): white hills, snow-laden tree, pale bright-blue sky, plenty of snowfall, red berries for cheer, a snowman |
| Spring | Mar–May | Fresh light green plus a **cherry-blossom palette** (pale, mid and deep sakura pinks with white), falling petals, tulips, birds |
| Summer | Jun–Aug | Lush deep green, bright sun, sunflowers, butterflies, fireflies at dusk |
| Autumn | Sep–Nov | **Bright, cheerful fall**: vivid orange leaves mixed with golden yellow and green, clear blue sky, golden hills, falling leaves in all three colours, acorns, mushrooms |

**Season palettes** (validated in the style tile; each season uses three leaf tones so trees look mixed rather than flat):

| Key | Winter | Spring | Summer | Autumn |
|---|---|---|---|---|
| Sky | `#EAF5FC` | `#D2EEFB` | `#A6D8F4` | `#C6E6F7` |
| Far hills | `#F4F9FD` | `#BFE6A0` | `#86C95F` | `#F4CF6A` |
| Near hills | `#FFFFFF` | `#9ED67A` | `#62B24A` | `#B9D86A` |
| Leaf tones | `#FFFFFF` `#F2F8FD` `#E6F1F9` | `#F9C6D3` `#FCDCE5` `#F4A3BB` | `#4FA041` `#63B54C` `#3F8C37` | `#FF9A3C` `#FFC93C` `#8CC152` |
| Leaf speckle | `#D6E8F5` | `#FFFFFF` | `#8FD06A` | `#FFE680` |
| Ground blooms | `#E8505B` (berries) | `#F48FB1` | `#F6C744` | `#FF7A45` |
| Sun | `#FFF1BF` | `#FFD966` | `#F9CC3D` | `#FFC93C` |

**How the gradual transition works**
- Each month maps to a **continuous season position**, using **calendar seasons**: winter = Dec–Feb, spring = Mar–May, summer = Jun–Aug, autumn = Sep–Nov. *Every month shows its own season in full* (revised 2026-12-07: the earlier peak-and-blend model left Nov and Feb as washed-out 50/50 mixes). Colours blend only within ~3 days of a change of season (Dec 1, Mar 1, Jun 1, Sep 1).
- The pixel scene's colours are a **palette swap** between the two seasons in that short blend. Seasonal **animals and props belong to the season in charge** and are always drawn whole, never faded; they swap when the season changes.
- When the viewed month changes (calendar flip or opening a journal date), the scene **animates from the current blend to the target blend** over ~1.5 s with easing. Flipping several months quickly makes the scenery travel smoothly *through* the seasons in between instead of jumping.
- Viewing a journal date refines the position to day-level precision (it matters only in the days around a change of season).
- Closing the calendar and journal drifts the scene back to **today's** season.

### 4.3 Background Animals
Animals live in the meadow and play, with season-specific activities:

| Season | Scenes |
|---|---|
| Spring | Bunnies hopping between tulips, birds building a nest, a cat watching petals fall |
| Summer | Orange cat napping in a sunbeam, corgi chasing a ball, kittens batting at butterflies, frog on a lily pad |
| Autumn | Squirrels gathering acorns, deer grazing under red trees, a dog jumping into a leaf pile |
| Winter | Fox pouncing in snow, cats by a snowman, birds on bare branches, a hedgehog curled up asleep |

- Each animal has an **idle loop** (breathing, tail swish, blinking) plus occasional **random events** (a cat pounces, a squirrel races up a tree) so the scene never feels like a fixed loop.
- **Click reactions:** clicking an animal triggers a small reaction with a sound (the cat purrs and rolls over, the dog wags, the squirrel drops an acorn, the bird chirps and hops).
- **Interactions are disabled while journalling.** While the journal (or the reframe panel) is open, animals keep their dimmed, slowed idle animation but can't be clicked, and the toy basket is hidden. Everything comes back when the journal closes.
- **Mini-interactions** (meadow only, with the journal closed):

| Interaction | What happens | Season |
|---|---|---|
| **Throw the ball** | Drag and fling a ball. The dog chases it, brings it back and drops it at your cursor. | Spring–Autumn (a snowball in winter) |
| **Feed the squirrel** | Drag an acorn toward the squirrel. It nibbles, then stashes extras by the tree. | Autumn especially |
| **Pet the cat** | Hover-stroke the cat back and forth. It purrs, leans in, and after a while falls asleep in a loaf. | All |
| **Feather wand** | Drag a feather toy. Kittens bat and pounce at it. | Spring/Summer |
| **Bird seed** | Click the ground to scatter seeds. Birds flutter down to peck. | All |
| **Carrot for the bunny** | Drag a carrot. The bunny hops over and munches. | Spring |
| **Shake the tree** | Click the tree. Petals, leaves or snow shower down, and a startled squirrel peeks out. | All (particles follow the season) |
| **Catch fireflies** | At summer dusk, click fireflies to drop them into the sunshine jar for a moment. | Summer |
| **Build the snowman** | Click the snowman to add a scarf, hat or carrot nose. | Winter |

- Toys appear in a small **toy basket** in the corner of the meadow, visible only when the journal is closed. Animals return to their idle play when left alone.
- Interactions are light and optional: no scores, no needs or hunger meters, nothing to maintain.
- A few interactions count toward gentle sticker unlocks (e.g. pet the cat 10 times → "sleepy loaf cat" sticker).
- **Behaviour while writing:** when the journal is open, the background dims and blurs slightly and animation slows, so it doesn't distract.
- **Performance:** all animation pauses when the tab is hidden, and the number of animated elements is capped. "Hide background animals" in settings provides a focus mode.

---

## 5. AI Cognitive Reframing

### 5.1 Pop-out conversation panel
Reframing conversations can be long, so they open in a **pop-out panel**: a large paper card or letter that slides over the journal, with the book still visible and dimmed behind it. The journal page only shows the compact result card. The panel can be minimised and reopened, and drafts autosave.

### 5.2 Guided flow (CBT-inspired)
1. **What happened?** The situation (facts).
2. **How do you feel?** Emotion chips (sad, anxious, angry, ashamed, lonely…) plus a mood rating *before*.
3. **What went through your mind?** The automatic thought.
4. **AI reflection:** the AI gently names possible **thinking traps** and asks one or two Socratic questions ("What would you tell a friend in this situation?").
5. **Reframe:** the AI offers two or three balanced alternatives. The user picks one, edits one, or writes their own.
6. **How do you feel now?** Mood rating *after*.

The user can skip the AI at any step and finish by hand.

### 5.3 Other AI touchpoints
- Optional monthly recap summary (§3.9).
- Optional thinking-trap explanations personalised with the user's own examples (§3.10).
- **No AI on gratitude entries** (D17). Gratitude gets non-AI happy reminders instead (§3.8).

### 5.4 Provider-agnostic design
The user chooses where their journal text goes. **Every provider is an HTTP API**, local ones included (D16). Journey never runs a model itself; it calls an endpoint. One `LLMProvider` interface with three adapters:

| Provider | Adapter / SDK | Default model | Notes |
|---|---|---|---|
| **Local (OpenAI-compatible API)** | Official `openai` SDK with a custom `baseURL` | Whatever the local server is serving; the model name is read from its `/v1/models` list | Works with any local server that speaks the OpenAI API: Ollama, LM Studio, llama.cpp server, vLLM, LocalAI… **Data stays on the user's machine.** |
| **Anthropic (cloud)** | Official `@anthropic-ai/sdk` | `claude-haiku-5-5` (fastest and cheapest Claude), effort `low` | Streaming, structured outputs. Handle `stop_reason: "refusal"` with a gentle message (Haiku has no server-side fallback). |
| **OpenAI (cloud)** | Official `openai` SDK | User-selected small/fast ("mini"-tier) model | Streaming, JSON-schema structured outputs. |
| **Off** | n/a | n/a | All AI features hidden. Reframing becomes a guided form with no AI. |

The local and OpenAI adapters share the same code path (OpenAI-compatible) and differ only in base URL, key and capability flags. For example, `supportsJsonSchema` is off for local servers that don't support structured output, which switches on the fallback below.

**Reaching a local server from Docker:** Journey runs in a container, so a local LLM server on the host is reached at `http://host.docker.internal:<port>/v1` (e.g. `:11434` for Ollama, `:1234` for LM Studio). The default `.env.example` sets this up. The local server itself is **not** part of Journey's Docker Compose.

**Interface sketch**
```ts
interface LLMProvider {
  id: 'local' | 'anthropic' | 'openai';
  isLocal: boolean;
  supportsJsonSchema: boolean;
  streamChat(messages, opts): AsyncIterable<string>;            // conversation turns
  generateStructured<T>(messages, zodSchema: ZodType<T>): Promise<T>; // reframes, traps
}
```

**Design details**
- **Structured output fallback:** cloud models use native JSON-schema output. Local models get JSON mode or "respond only with JSON" prompting, plus **Zod validation and one automatic retry**. If both fail, the reply is shown as plain text and the user picks a reframe by hand.
- **Prompts live in one place** (`backend/src/ai/prompts.ts`) and are written to work on small models: short, explicit, with one example.
- **Configuration:** API keys come **only from `.env`**, never the database or the browser. The settings UI picks the provider, model and base URL from what `.env` has configured, and has a **"Test connection"** button.
- **Visibility:** the reframing panel always shows a badge: 🏠 *Local (model-name)* or ☁️ *Sending to Anthropic / OpenAI*. "Local" is decided by the base URL (`localhost`, `host.docker.internal`, or a private-network address); any other URL counts as cloud and needs the consent step.
- **Cloud cost awareness:** a token-usage counter per month in settings, with an optional soft monthly cap for cloud providers.
- **Latency:** stream everything, keep prompts short, use small models, keep conversation history trimmed to the current reframe.

### 5.5 Prompting guidelines (system prompt)
- Warm, gentle, concise. Never preachy.
- Validate feelings first, then explore.
- Never diagnose or claim to be a therapist.
- Don't invalidate real problems. The goal is a *balanced and compassionate* view, not pretending things are fine.
- Ask before suggesting, and keep the user in control.

### 5.6 Safety (must-have, model-independent)
- **Crisis check that doesn't rely on the LLM:** small local models may be weak at safety, so a **keyword/phrase check runs in the app** before any AI call. If self-harm, suicidal thoughts or abuse are indicated, the reframing exercise pauses, a caring message appears, and **crisis resources** are shown (region-aware hotline list, configurable). The system prompt also instructs the model to do the same.
- **Disclaimer** during onboarding and in the reframe panel: "Journey is a self-reflection tool, not a substitute for professional help."
- **Explicit consent** the first time a *cloud* provider is selected, stating that entry text will be sent to that provider.

---

## 6. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript** end-to-end | Shared types for entries, decorations, AI schemas |
| Framework | **Next.js (App Router)**, full-stack | UI and API in one container. Server-side routes keep API keys off the browser. Deploys to any Node host or container later. |
| Styling | **Tailwind CSS** + CSS custom properties | Theme and season palettes driven by CSS variables |
| Animation | **Motion** (formerly Framer Motion) | Springs, drag gestures, bloom, peel, calendar flip, season blending |
| Book page flip | **react-pageflip** (StPageFlip) | Realistic page curl. Fallback: custom CSS 3D flip if the decoration layer needs more control |
| Decorations | Custom pointer handling (pointer capture, container-query units) — *built in phase 6 instead of react-moveable* | Stickers and washi tape, with rotate/scale/stretch handles |
| Doodles | Custom **pixel pencil** on a canvas (Bresenham lines on a 3 px grid) — *instead of perfect-freehand, to match the pixel UI* | Strokes stored as point arrays |
| Scene animation | Layered **SVG + Motion**; consider **Rive** later for richer character animation | Lightweight, scalable, easy to restyle |
| Charts (insights) | **Rough.js** + small custom SVG charts | Hand-drawn look instead of corporate charts |
| Audio | **Web Audio API** synthesis (phase 3); Howler.js for recorded ambient loops later | Instant, asset-free UI and typing sounds; seasonal ambient crossfades in phase 7 |
| Validation | **Zod** (+ React Hook Form) | Shared client/server validation and LLM output validation |
| Database | **PostgreSQL** | Relational data, JSONB for flexible fields, **built-in full-text search** for §3.11, straightforward path to cloud and multi-user |
| ORM | **Drizzle ORM** | Type-safe queries and SQL migrations |
| LLM | `@anthropic-ai/sdk` and `openai` (the latter also serves local OpenAI-compatible servers), behind one `LLMProvider` interface | See §5.4 |
| PDF export | Server-side render with **Playwright** (print-to-PDF of a print stylesheet) | Keeps the hand-drawn look in the PDF |
| Testing | **Vitest** (unit), **Playwright** (E2E) | |
| Lint/format | ESLint + Prettier | |
| Package manager | **pnpm** | |

### 6.1 Docker (development & self-hosting)
`docker-compose.yml`:

| Service | Image / build | Notes |
|---|---|---|
| `web` | `docker/Dockerfile.dev` (Node LTS, pnpm) | Source bind-mounted for hot reload. Port `3000`, **bound to `127.0.0.1` only** (there is no login, so the app must not be reachable from the network) |
| `db` | `postgres` (current stable) | Named volume, healthcheck |
| `adminer` *(profile `tools`)* | `adminer` | Optional DB browser |

- The local LLM server is **not** a Compose service. The user runs it separately and Journey calls it over HTTP (D16). `web` has `extra_hosts: ["host.docker.internal:host-gateway"]` so this also works on Linux hosts.
- `.env.example` lists `DATABASE_URL`, `LLM_PROVIDER` (`local` | `anthropic` | `openai` | `off`), `LOCAL_LLM_BASE_URL` (default `http://host.docker.internal:11434/v1`), `LOCAL_LLM_API_KEY` (optional), `LOCAL_LLM_MODEL`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` (default `claude-haiku-5-5`), `OPENAI_API_KEY` and `OPENAI_MODEL`. The real `.env` is git-ignored.
- `docker compose up` starts everything, and migrations plus seed data (default user, sticker catalog) run on startup.
- **Backups:** a `pnpm backup` script (`pg_dump` → timestamped file) alongside the in-app JSON export.
- **Later (cloud):** a multi-stage production `Dockerfile` (Next.js `standalone`), a managed Postgres, auth turned on (§7.3), and S3-compatible storage if photos are added.

### 6.2 Folder structure
A **pnpm workspace** with two packages. `webapp/` holds everything UI; `backend/` holds data, business logic, AI and anything touching secrets, exposed only through `backend/src/index.ts`. Both run inside the one Next.js server (the backend is imported as a package, not run as a separate service), so a split into its own API service later stays possible.

```
journey/
├─ webapp/                         # @journey/webapp — Next.js
│  ├─ src/
│  │  ├─ app/
│  │  │  ├─ page.tsx               # meadow scene + calendar + journal
│  │  │  ├─ garden/  insights/  settings/
│  │  │  └─ api/                   # thin route handlers → @journey/backend
│  │  ├─ components/
│  │  │  ├─ scene/                 # SeasonScene, layers, Animal, Particles, SunshineJar
│  │  │  ├─ calendar/
│  │  │  ├─ journal/               # Book, Page, WoodenScroll, EntryCard, FlowerRating
│  │  │  ├─ reframe/               # ReframePanel (pop-out), steps
│  │  │  ├─ decorations/           # StickerDrawer, PlacedSticker, WashiTape, DoodleCanvas
│  │  │  ├─ garden/  insights/  search/
│  │  │  └─ ui/                    # Logo, WoodenButton, PaperCard, RibbonTab …
│  │  ├─ lib/
│  │  │  ├─ season.ts              # month/day → season blend weights
│  │  │  └─ sound.ts …             # client-side helpers
│  │  └─ data/                     # stickers.json, washi.json (asset catalogs)
│  ├─ public/assets/
│  │  ├─ scene/{spring,summer,autumn,winter}/
│  │  └─ animals/  stickers/<category>/  washi/  ui/  textures/  sounds/
│  └─ tests/                        # unit/, component/ (later), e2e/ (Playwright)
├─ backend/                        # @journey/backend — server-side package
│  ├─ src/
│  │  ├─ index.ts                  # public API (the only import path for webapp)
│  │  ├─ env.ts                    # validated environment (API keys live only here)
│  │  ├─ db/                       # Drizzle schema, client, migrate, seed, health
│  │  ├─ auth/                     # getCurrentUser() — single-user now (§7.3)
│  │  ├─ journal/                  # entries, days, tags, search, recap services
│  │  ├─ ai/                       # LLMProvider, adapters/, prompts/, schemas, safety
│  │  ├─ rewards.ts                # sticker unlock rules engine
│  │  ├─ dates.ts                  # timezone-aware helpers
│  │  └─ data/                     # rewards.json, prompts.json, traps.json
│  ├─ drizzle/                     # SQL migrations
│  ├─ scripts/                     # backup.ts
│  └─ tests/                       # unit/, integration/ (journey_test DB), support/
├─ docker/                         # Dockerfile.dev, dev-entrypoint.sh
├─ docs/                           # plan.md, ASSETS.md, research notes, README images
├─ docker-compose.yml · .env.example · package.json · pnpm-workspace.yaml
└─ README.md
```

---

## 7. Data Model (draft)

### 7.1 Tables
```
User                         -- exactly one row for now (seeded)
  id, name, timezone, timezone_auto (follows the browser until set by hand), hemisphere,
  created_at

Settings                     -- 1:1 with User
  user_id, ai_provider, ai_model, ai_base_url, ai_enabled, cloud_ai_consented_at,
  ambient_sound_enabled, ambient_volume, ui_sound_enabled, ui_volume,
  typing_sound_enabled, typing_sound_style ('pencil' | 'keyboard' | 'typewriter'),
  happy_reminders_enabled, reduced_motion, hide_animals, monthly_token_cap

JournalDay                   -- created when the first entry for that date is saved
  id, user_id, date (DATE, user-local), created_at, updated_at
  UNIQUE(user_id, date)
  CHECK: date <= today (enforced in the API, using the user's timezone)

Entry                        -- ✅ phase 1
  id, journal_day_id, type ('gratitude' | 'reframe'),
  body (text: gratitude text, or the reframe's situation),
  mood_rating (0–5, nullable; gratitude only, reframes use mood_before/after),
  position, search_vector (tsvector, generated from body — ✅ phase 8, GIN index;
            reframe thought/reframe are matched at query time),
  created_at, updated_at

ReframeDetail                -- ✅ phase 1 — 1:1 with Entry where type = 'reframe'
  entry_id, emotions (text[] of fixed chips; intensity lives in mood_before),
  automatic_thought, thinking_traps (text[]), final_reframe, mood_before, mood_after,
  status ('draft' | 'complete' — complete once a reframe is written),
  ai_provider, ai_model, ai_transcript (jsonb, nullable — phase 5)

Tag            id, user_id, name (unique per user, lowercased)          -- ✅ phase 8
EntryTag       entry_id, tag_id                                          -- ✅ phase 8

Decoration                   -- ✅ phase 6 — stickers, washi tape, doodles share one layer
  id, journal_day_id, page_side ('left' | 'right'),
  kind ('sticker' | 'washi' | 'doodle'),
  asset_slug (sticker/washi pattern; null for doodle),
  x_pct, y_pct, rotation_deg, scale, length_pct (washi), z_index,
  stroke_data (jsonb: [{ color, size, points: [x, y, …] }] — doodle only;
               one doodle row per page side holds all its strokes),
  created_at, updated_at

StickerUnlock  user_id, sticker_slug, unlocked_at, reason, seen_at   -- ✅ phase 7 (seen_at: celebrated)
Resurfaced     user_id, entry_id, source ('jar' | 'reminder' | 'on_this_day'), shown_at
                                                   -- avoids repeating recent notes
InteractionCount user_id, kind ('pet_cat' | 'throw_ball' | …), count   -- ✅ phase 7, for sticker unlocks
MonthlyRecap   user_id, year_month, ai_summary, ai_provider, ai_model,
               entry_count_at_generation, generated_at                   -- ✅ phase 8
AiUsage        user_id, year_month, provider, input_tokens, output_tokens
```

Catalogs (stickers, washi patterns, reward rules, prompts, thinking traps) are **static data files**, so new art means adding a line. Phase 6: the decoration ids live in `backend/src/decorations/catalog.ts` (so the server can reject unknown ones) and their pixel art in `webapp/src/data/stickers.ts` / `washi.ts`, typed so every id must have art.

### 7.2 Derived values
- **Day mood** = average of the day's entry moods (reframes use `mood_after`, falling back to `mood_before`). Computed in a query or view, not stored.
- **Last journal time** = latest `Entry.updated_at` for the user.
- **Monthly stats** are computed on the fly. Only the AI narrative is cached in `MonthlyRecap`.

### 7.3 Path to multi-user
- Every row is already scoped by `user_id`.
- All server code gets the user through **one function**, `getCurrentUser()`, which for now returns the seeded user.
- To go multi-user later: add Auth.js or Better Auth, have `getCurrentUser()` read the session, add a sign-in page, and remove the localhost-only binding. No schema rewrite needed.

---

## 8. Reflection on Privacy & Security (local-first)
- The app has **no login**, so it listens on **localhost only** by default. Exposing it on a LAN or the internet requires turning auth on first; the docs will say so clearly.
- With a **local LLM**, journal text never leaves the machine. With a **cloud LLM**, it is sent to the chosen provider only during AI actions, and the UI always shows which.
- Entry text is never written to logs.
- Backups: JSON export plus `pg_dump`. Encryption at rest is left to the OS disk encryption for now; revisit before any cloud deployment.

---

## 9. Art & Asset Plan

**Approach:** I'll **draw original SVG art** in a consistent hand-drawn style as the starting asset set, and pull in only **CC0 / openly licensed** textures, fonts and sounds where drawing isn't practical. You can then redraw or tweak anything.

📚 **Detailed source research, licence tiers and the recommended starting kit: [asset-sources.md](asset-sources.md).**

| Asset group | Source | Notes |
|---|---|---|
| Season scene layers (sky, hills, trees, ground ×4 seasons) | Original SVG | Layered so seasons blend (§4.2) |
| Background animals + idle/event animations | Original SVG, split into parts (head, tail, legs) for animation | Cats, dogs, bunnies, squirrels, deer, fox, hedgehog, birds, frog |
| Stickers (~30 to start) | Original SVG | Same characters as the scene, in sticker form with a die-cut border |
| Felted flowers, wooden button, wooden scroll, ribbon tabs, mason jar | Original SVG + texture overlays | |
| Paper, wood grain, felt textures | CC0 texture sources, or generated SVG noise filters | |
| Washi tape patterns | Original SVG patterns | |
| Fonts | Google Fonts (OFL) | Caveat / Patrick Hand / Gaegu + Nunito |
| Ambient sounds & sound effects | CC0 sources (e.g. Freesound CC0-only filter) | Each file's licence checked and recorded |

- **`ASSETS.md`** records the source and licence of every non-original asset.
- **Style guide** (in `ASSETS.md`): palette, stroke widths, corner roundness, eye style for animals, die-cut border width, so new art (yours or mine) stays consistent.
- Assets are referenced through the JSON catalogs, so swapping art never needs a code change.
- Expectation: my SVG art will be charming and consistent but simple. A pass by you or an illustrator later will lift it further, which the catalog setup makes easy.

---

## 10. Milestones

| Phase | Scope |
|---|---|
| **0. Setup** | Repo, Docker Compose (web + Postgres, optional Adminer profile), Next.js + Tailwind + Drizzle, seed user, lint/test tooling, `.env.example` |
| **1. Core journal** | Data model, entries CRUD (gratitude + reframe without AI), per-entry mood, journal by date, today default, backfill blank spread, no future dates |
| **2. Calendar & navigation** ✅ | Big wall calendar with felted-flower mood markers and month-flip animation (arrows, keyboard, wheel), date → journal page, last-entry reminder, **happy reminders** (moved up from phase 7), journal ↔ calendar links. *Page-flip into the book is phase 3; open/close in the meadow is phase 4.* |
| **3. Look & feel + art pass 1** ✅ | Book page-turn over the spine (custom 3D, remembers the last spread so calendar → day turns too), wooden add button, wooden-scroll overflow, paper/felt/wood styling, fonts, flower rating, reduced motion, **UI click and typing sounds** (they make the core experience feel good early) |
| **4. Seasons & meadow** ✅ | 4-season **pixel-art** meadow behind every page (cabin, pond, mountain, pines; seasons as palette swaps — see ASSETS.md) (colours blend the short way round the year, leaning to the dominant season), particles, 11 animals with idle loops, random events and click reactions with sounds, scene mode (calendar on the tree, book on the blanket), meadow softens while you write, “Hide meadow animals”. **Then: the desk redesign** (D28): sidebar calendar + journal on one screen, pixel-style UI (Tiny5 / VT323, pixel frames, wooden pixel buttons, pixel icons and flowers). *Animal mini-interactions + toy basket stay in phase 7.* |
| **5. AI reframing** ✅ | `LLMProvider` + local (OpenAI-compatible) / Anthropic / OpenAI adapters (`backend/src/ai/`), "Ask Journey" in the reframe panel (streamed reflection → 2–3 suggested reframes to use/edit/ignore), structured output + Zod validation + one retry + plain-text fallback, in-app crisis check with regional support lines, provider badge, per-provider cloud consent, settings page with "Test connection", monthly cloud token counter + soft cap, AI help saved with the reframe (traps, provider, model, transcript). *Not yet: minimising the panel and draft autosave (§5.1).* |
| **6. Decorations** ✅ | Decorate mode (D29) with the drawer in the sidebar; 30 original pixel stickers with die-cut borders (cats, dogs, woodland, nature) — drag/click to place, move across pages, turn, resize, restack, remove (handles, buttons, keyboard); 8 washi tape patterns, stretchable, torn ends; pixel-pencil doodles in six colours and two sizes with an eraser that cuts strokes, undo/redo; peel / tape / pencil sounds; saved per page (percent positions), shown on the turning pages; restored with the page when deleting its last entry is undone. *Sticker unlocks are phase 7.* |
| **7. Delight** ✅ | **Sticker rewards**: 12 starter stickers + 19 milestone unlocks as data (`backend/src/rewards/rules.ts`), checked whenever the desk loads, never revoked, a celebration strip once per unlock, locked stickers as silhouettes with hints in the drawer, locked ones refused by the server. **Sunshine jar** (on the meadow log and the desk shelf): a past gratitude or finished reframe, weighted toward happier days, skipping notes shown in the last 2 weeks, unfolding note, lid-twist sound; offered gently after a low-mood (0–2) entry. **Mood garden** (D30): one bed per month in its season, a flower per written day (sunflower / daisy in the mood colour / sprout → bloom), taller when happier, hover for the first line, click to open the day. **Meadow play** (`webapp/src/lib/scene/play.ts`): toy basket in scene mode with ball (snowball in winter, fetched back), acorn, carrot, feather wand and bird seed for whichever animal is out that season; stroke a cat until it naps in a loaf; shake the big tree for a shower of the season's leaves/petals/snow and a peeking squirrel; counted toward stickers. **Nature sounds**: synthesised seasonal soundscapes (breeze + birdsong, cicadas + stream, rain + rustling gusts, wind + crackling fire) that follow the meadow's season blend, with their own toggle and volume. *Not yet: catching fireflies at summer dusk and dressing the snowman (§4.3).* |
| **8. Reflection & insight** ✅ | **Tags**: `#hashtags` in any entry field plus chips in the forms, lowercased, shown on cards and linking to a search, kept through undo. **Search** (D31): Postgres full-text search over all entries with prefix matching as you type, highlighted excerpts, filters for type, tag, mood, season and dates; the latest entries when nothing is asked. **Insights**: a pixel bar chart of the traps you notice most, gentle trends (last 90 days vs the 90 before), each trap's explanation and example, and your own best reframes for it (by mood lift); traps can now be ticked by hand. **Month in review**: live "December so far…" / "November in review" spread at the end of each month in the book and from the calendar: days written, entries by type, the month's mini garden, average mood and a mood line, gratitude themes, top tags, reframes finished and average mood lift, traps noticed, and an **optional AI note** written only on request, cached, with "✨ Refresh summary" once new entries arrive (same switch, consent and cap as reframing). |
| **9. Polish** ✅ | **JSON backup** (`/api/export`) and **merge import** (`/api/import`, same-origin, 25 MB cap, validated, all-or-nothing, idempotent) in Settings → *Your data*; **printable journal** (`/print`: cover, months, days, gratitude and reframes, date range, print stylesheet → *Save as PDF*); `pnpm restore` next to `pnpm backup`; **production image** (`docker/Dockerfile`: deps → build → slim non-root runtime with the standalone server and a bundled migrate-and-seed start-up, ~300 MB) and `docker-compose.prod.yml`; a read-only **smoke test** for running instances. **Performance pass** (production build, demo journal): pages render in 30–40 ms inside the container (`/print` ~100 ms), first load ~195 KB of compressed JS, LCP ~0.2 s, idle main thread ~2–3 % with the meadow animating. The one real slowdown found was environmental: `localhost` on Windows costs ~0.2 s per new connection (IPv6 first), so the docs now say `127.0.0.1`. |

---

## 11. Risks & Considerations
- **Animation load:** page curl, season layers, particles, animals and decorations together are heavy. Mitigations: cap particles, pause offscreen/hidden animation, dim and slow the scene while writing, and profile early (phase 4).
- **Small local models:** less reliable at JSON output and nuanced empathy. Mitigations: tight prompts, Zod validation with retry, a plain-text fallback, and safety checks that don't depend on the model.
- **Page flip + interactive layers:** react-pageflip renders pages as DOM, but dragging stickers while the book also listens for corner drags can conflict. Plan: an explicit "decorate mode" that locks page flipping while placing items.
- **Timezones:** "today", the no-future-dates rule and "N days ago" all use the user's timezone.
- **Art volume:** 4 seasons × layers + ~12 animated animals + ~30 stickers is a lot of art. Build with placeholders first, then an art pass per phase.

---

## 12. Open Questions

None at the moment. All earlier questions are resolved in §0 (D15–D27). New questions will be added here as they come up during the build.

---

## 13. Future Scope (not in v1)

| Feature | Notes for later |
|---|---|
| **Photo attachments** | Polaroid-style photos on gratitude entries. Needs file storage (local volume → S3-compatible) and a `Photo` table. Nothing in v1 blocks it. |
| Multi-user & auth | Auth.js / Better Auth through `getCurrentUser()` (§7.3) |
| Cloud hosting | Production Dockerfile, managed Postgres, auth required, encryption-at-rest review |
| Mobile layout / PWA | Single-page journal view, touch gestures |
| More doodle tools | Highlighter, shapes, stamps |
| Gentle reminders | Opt-in notifications ("The meadow misses you 🌼") |
| Voice-to-text | Dictate entries |
| Richer animation | Rive-based characters for the meadow animals |
| Other languages | UI and AI prompts |
