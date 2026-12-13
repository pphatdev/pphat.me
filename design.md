# pphat.me — Design System

`pphat.me` is drawn like a **technical drawing / blueprint sheet**, after skills.pphat.me's author
sheet: square hairline frames, corner brackets, dashed title strips of labelled cells, numbered
rulers, lettered readouts, mono labels and a dot-matrix display face, with one teal-green accent.
Dark is the primary theme; light mirrors it.

Read this before adding or restyling a page. Build from the sheet parts below instead of inventing
new chrome.

## 1. Stack

- **Next.js 16** (App Router), **React 19**, deployed on Cloudflare Workers (no `fs` at request
  time: brand logos are snapshotted at build, see §7).
- **Tailwind CSS v4** via `@tailwindcss/postcss`; tokens in `@theme inline` in
  `src/shared/styles/globals.css`, plus `@tailwindcss/typography` for post bodies.
- **next-themes**, `class` strategy (`.dark`), light + dark.
- Radix primitives for dialogs, menus, tooltips. Icons: `@tabler/icons-react` (socials, UI) and
  brand logos from the build-time snapshot in `src/shared/libs/brands.ts`.

## 2. Typography

Loaded with `next/font/google` in `src/shared/libs/fonts.ts`, set as variables on `<body>` and
mapped in `@theme inline`.

| Token | Face | Use |
| --- | --- | --- |
| `font-display` | **Bitcount Grid Double** (dot matrix) → Kdam Thmor Pro (Khmer) → JetBrains Mono | Large uppercase only: headlines (`text-4xl`+), readout values (`text-3xl`), huge faint index numbers |
| `font-mono` | **JetBrains Mono** → Kantumruy Pro | Labels, title strips, readouts, tags, lists, buttons, nav, code |
| `font-sans` | **Plus Jakarta Sans** → Kantumruy Pro | Body copy, paragraphs |

Kantumruy Pro is the Khmer fallback in both text stacks. Conventions:

- **Labels**: `LABEL` from `ui/tech.tsx` (`font-mono text-[11px] uppercase tracking-[0.2em]
  text-muted-foreground`). Section kickers read `// label`, the `//` in `text-primary`. Micro labels
  (title-strip cells, readout `dt`) are `text-[9px]`–`text-[10px] uppercase tracking-widest`.
- **Headlines**: `font-display uppercase leading-[1.05]`, usually
  `text-[clamp(1.75rem,4.5vw,3rem)]`, the last phrase in `text-primary`
  ("From idea to production **with agents.**").
- **Numbers**: `tabular-nums`, zero-padded to two digits (`01`, `09`).
- List items and names inside mono UI are lowercase (`claude code`, `next.js`).

## 3. Colour

HSL triplets in `globals.css` (`:root` / `.dark`), used as `hsl(var(--x))` through Tailwind tokens.

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `150 20% 99%` | `212 22% 6%` (blue-black) |
| `foreground` | `200 20% 10%` | `210 20% 96%` |
| `card` | `0 0% 100%` | `212 20% 9%` |
| `muted` / `muted-foreground` | `160 14% 95%` / `200 8% 36%` | `212 16% 13%` / `212 10% 66%` |
| `border` | `160 12% 88%` | `212 14% 18%` |
| `primary` (the accent) | `162 88% 26%` | `158 64% 52%` |
| `accent` (tint) | `156 55% 94%` | `160 40% 13%` |
| `destructive` | `0 72% 46%` | `0 72% 60%` |
| `success` / `warning` | `152 76% 36%` / `38 92% 40%` | `152 60% 50%` / `38 92% 56%` |

Rules:

- **One accent.** `primary` marks the live thing: the `//` kicker, the active step, the status
  square, the hover bar on a list row, the emphasised words of a headline. Don't add a second hue.
- **Hierarchy by opacity**, not new greys: `muted-foreground` and its opacities (`/60` labels,
  `/50`–`/30` indexes and ruler numbers, `/10` huge background numerals) on `border` hairlines.
- Brand logos are the only other colour; portraits stay grayscale until interacted with.
- **Code / terminal surfaces** (`code`, `code-header`, `code-border`, `code-foreground`,
  `code-muted`, `code-accent`) stay dark in both themes.
- Selection is `primary / 0.2`; focus rings use `ring`.

## 4. Shape and surfaces

- **Square corners.** No rounded cards or buttons, no shadows or gradient washes;
  `rounded-full` only for status dots.
- **Hairlines.** 1px `border-border` bounds a frame; dashed (`border-dashed`) for internal dividers
  and title strips. Grids of cells use `gap-px bg-border` on the parent with `bg-background` cells,
  so the gaps draw the lines. Close a short last row with a hatched filler cell, not a hole.
- **Surfaces.** `bg-background` on sections, `bg-background/70 backdrop-blur-sm` over the backdrop,
  `bg-card` for tags and chips, `hover:bg-muted/25` on cells.
- **Patterns** (`@utility` in `globals.css`): `bg-dot-grid` (20px dots) and `bg-hatch` (135°
  hatching) for quiet fills: filler cells, a highlighted aside.

## 5. Sheet parts

Server-safe building blocks in `src/shared/components/ui/tech.tsx` and `components/tech/`:

| Part | What it is |
| --- | --- |
| `TitleStrip` | Dashed strip across a sheet's top: `dwg agt-001 · title … · rev …`, status square on the right. Scrolls sideways on narrow screens. |
| `Brackets` | Four corner brackets around a `relative` frame (`size`, `inset`, optional `color`, e.g. `hsl(var(--primary))`). |
| `GroupHeading` | Section heading: `// label ─────── 06`. |
| `Readouts` | Lettered title block (A, B, C…) with a large display value and a note. |
| `Tag` | Small bordered mono tag. |
| `LABEL` | The label class string. |
| `SideRulers` | Numbered rulers on a section's edges (tick every 24px, labelled major every 96px): static, `scroll` (drifting tape), or `follow` (tied to page scroll; top/bottom edges slide left as the page scrolls down). |
| `ContentRulers` | Sticky rulers either side of the 6xl content column, driven by scroll (`xl` only). |
| `TechField` | Hero backdrop: blueprint grid, pointer crosshair and readout, flashing cells, rulers. |
| `StackMarquee` | Scrolling rows of logo chips (the hero's stack rows); pause on hover. |

Home-page client helpers in `src/app/(home)/`, for motion that needs the DOM:

| Part | What it is |
| --- | --- |
| `Reveal` | Wraps a section's content and plays its `.reveal` children in (each at its `--at` step, `at(n)` from `reveal-at.ts`) the first time its top is 15% of the screen into view. Renders visible; hides only once mounted. Every home section below the hero uses it. |
| `DocksAway` | Empty marker inside a section: sets `html[data-docks="hidden"]` while that section fills the screen. |
| `ScrollTrack` | Holds a wide track at its start, then slides it left with page scroll (`lg`, the experience roadmap). |
| `CellParticles` | Hover particle field behind a grid cell; the cell needs `relative isolate`. |

Shared list cells in `src/shared/components/ui/`: `PostTile` / `PostGrid` (the `/posts` index) and
`ProjectTile` (screenshot cell, optional `featured` 2 × 2) with `ProjectFillers` (hatched cells that
close the last row), used by the home projects band and the `/projects` index.

Write-ups (post and project bodies) render through `MarkdownRenderer`
(`src/shared/extension/markdown/`), with `@tailwindcss/typography` restyled to the sheet:

| Part | What it is |
| --- | --- |
| Section heads | The h2s, or the h1s in a body with no h2 (project write-ups), numbered `[01]` in the accent, matching the page's `// contents` list (`getMarkdownHeadings(markdown, level)`). |
| Code block | Dark code surface in both themes: a `// lang` header strip with a copy button, then the code. |
| Image | Square hairline frame, held to 70vh tall, centred. |
| Gallery | `<div class="blog-gallery">`. `data-layout="snap"`: a framed strip with Brackets, a `// gallery 01–03 / 07` header with square ← → controls, hairline cells captioned `fig 01`, and a 1px scroll gauge in the accent. Otherwise a masonry of framed figures (`data-columns` 2–4). Each figure is a button that opens the lightbox (portalled to `<body>`; ← → step, R rotates, Esc closes and returns focus). |
| Tables | In a square frame that scrolls sideways; mono uppercase heads on a muted band. |

A typical sheet: `relative border border-border bg-background` + `<Brackets />` + `<TitleStrip />`
+ content, with readouts or actions in a strip along the foot. A drawing that sits in a band
(the workflow graph) drops the frame, the background and the title strip instead: keep a dashed
strip below, and let it sit on the page's own backdrop.

**Recurring patterns**

- **Index box**: a `size-7` bordered square with a zero-padded number; the active one in
  `border-primary text-primary`.
- **Buttons** (mono, uppercase, `tracking-widest`, `h-9`):
  - primary: `bg-foreground text-background`, hover dims (`hover:opacity-85`);
  - secondary: bordered, `group relative overflow-hidden`. On hover and keyboard focus, an
    absolutely placed `bg-foreground` span wipes in from the left (`origin-left scale-x-0 →
    scale-x-100`, 300ms), the border and text invert to `foreground` / `background` (the label
    and arrow are `relative` so they sit over the fill), and the arrow nudges: `→` right for an
    internal link, `↗` up-right for an external one. Under reduced motion the fill appears
    without the wipe. Used for "get in touch", "all posts", "all projects" and "checkout my public skills".
- **Section header**: `GroupHeading`, then a display headline (last phrase in `text-primary`)
  with a one-line intro on the left and a secondary button on the right, wrapping below on
  narrow screens. The workflow, journal and projects sections use it; experience uses it
  without the button.
- **Logo cell**: trusted inline SVG with its faint badge hidden (`[&_[opacity='0.1']]:hidden`),
  a monogram square when there's no logo.

## 6. Layout

- **Shell:** `Header`, a left nav rail and `RightDock`. The rails dock on screens at least 42.5rem
  tall (the `dock:` variant). The footer carries a `SideRulers edges="top" scroll`.
- **Full-width bands** bleed past the rails with `dock:-mx-12 sm:dock:-mx-18` and pad back in with
  `dock:px-12 sm:dock:px-18`. Their content sits in `mx-auto max-w-6xl px-4 sm:px-6`; sections are
  `py-12 sm:py-16`, separated by `border-b border-border`, with `scroll-mt-24` for anchors.
- **Home** (`src/app/(home)/page.tsx`), top to bottom:
  1. **Hero**: terminal, rotating words, stack marquees, over `TechField`.
  2. **Workflow** (`workflow.tsx`, `workflow-tree.tsx`), in a full-width band with the content
     held to the 6xl column: the section header "From idea to production with agents." with a
     button out to my public agent skills on skills.pphat.me, then "Me & My Agent" as a
     draggable, zoomable tree of six stages and the agent's seven context folders, with no frame,
     background or title strip, just the agents row below. On first view the header plays in and
     the flow builds itself card by card; while the section fills the screen the docks step
     aside (see Motion).
  3. **Agents & stack** (`stack.tsx`): a six-column hairline grid (agents first, in primary, then
     design, frontend, backend, data, ship), logo + name rows, huge faint group number. At
     `2xl` two columns of the same logos drift up and down along the band's right edge, the
     section's full height (pause on hover, still under reduced motion).
  4. **About me** (`about.tsx`, `profile.tsx`): `SideRulers edges="top" follow`, a sticky intro
     column, and the author sheet (`DWG AUT-001`): particle portrait, name, socials, summary, the
     "more about me" / "get in touch" actions, and a grid of tool logos linking to their sites.
  5. **Journal** (`topics.tsx`), in a 6xl column with `ContentRulers`: the section header
     "Blogs from the build." with an "all posts" button, topic chips that search `/posts`, and
     the latest five posts as dated entries in one framed list: a big day and month/year on the
     left, then title, two-line summary, topic and reading time.
  6. **Projects** (`projects.tsx`), its own full-width band with a top ruler: the section header
     "Things I've shipped." with an "all projects" button, then a hairline grid of screenshot
     cards, greyscale and dimmed until hovered, the first one featured across 2 × 2 cells, each
     with tags, title, a two-line summary and a "case study" link.
  7. **Experience** (`experience.tsx`, also on `/about`), in a 6xl column without rulers: the
     header "The road so far.", then an unframed roadmap that breaks out past the column
     (`lg:-mx-8 xl:-mx-16 2xl:-mx-32`): each role a milestone on one track, oldest first and
     evenly spaced (order, not scale). A stop is one box (accent border while current) holding its
     start year (with `now` while current), a small node on the track (lit in the accent while
     current), then title, company, dates and duration, and its stack as a row of up to five logo
     tiles (name as tooltip and for screen readers) and `+N`. While `OPEN_TO_WORK` (in
     `profile.tsx`) is on, the track runs dashed to a last "next" stop (dashed accent box) linking
     to `/contact`. Vertical (track down the left) below `lg`. At `lg` the stops are a fixed
     18rem, so the track is wider than the column, and `ScrollTrack` (`scroll-track.tsx`) slides
     it left as the page scrolls down; its edges fade it out (mask).

## 7. Assets

- Brand logos live in `public/assets/brands/{stacks,design,deploy,ai,provider,office}/`:
  single-colour (`currentColor`) glyphs centred in a 48px viewBox on a faint `opacity="0.1"`
  badge, with a short pop-in animation.
- `scripts/generate-brands.mjs` snapshots them into `src/shared/data/brands.generated.json` (it
  runs before `dev` and `build`). Look them up with `getSkill(title, file?)`. After adding a logo,
  rerun the script.
- New logos: Simple Icons (CC0) where available, fitted into the badge format above.

## 8. Motion

Motion is functional and quiet: things that measure (rulers, readouts) move with scroll; things
that are live pulse or light in sequence; nothing bounces.

| Kind | What |
| --- | --- |
| Page | `page-enter`: the sheet plots in top-down (clip, blur, settle) on route change; `scroll-smooth` on `<html>`. |
| Shell | `nav-enter`, `dock-enter-right`: the rails slide in. They step aside (`html[data-docks="hidden"]`, set by `DocksAway`) while the workflow section fills the whole screen (top at or above the viewport's top, bottom at or below its bottom), and edge rulers take their place. |
| Build | Every home section below the hero plays in on first view (`Reveal` + `.reveal`, `--at` steps of 110ms): the `GroupHeading` rule and headline lines are plotted left → right (`.reveal-wipe`), then the intro, button and topic chips rise in, then the section's items one after another: stack cells, the author sheet, journal rows, project cards, roadmap stops. In a `gap-px` grid the cell's content moves, never the cell, so the hairlines stay put. Hidden only once JS marks it pending, so nothing is lost without JS. In the workflow, `wf-build` / `wf-build-line`: the first time the workflow canvas is a third in view, the flow builds itself along the work: 01, its link, 02, the writes rail, each folder in turn, the reads rail, then 03 → 06 with their links, 120ms apart (cards rise 12px and fade in, links fade). Instant under reduced motion. |
| Ambient | `animate-pulse` status squares; `active-frame` (portrait frame breathes grey → accent while open to work); `node-light` / `flow-dash` on the workflow tree; `marquee`, `marquee-y` rows. |
| Scroll-driven | `ContentRulers`, `SideRulers follow`, the scroll-to-top progress; `ScrollTrack` holds the experience roadmap at its start until the whole roadmap is in view, then slides it left as its top rises to 12% of the viewport height (`lg` only; under reduced motion it holds still and scrolls by hand). |
| Text | `scroll-line` (overlong terminal lines slide to their end and back); `word-in` / `word-out` and `hint-drop` in the hero. |
| Hover | Fills wipe in from the left with the text inverting; cells take `bg-muted/25`; list items go `muted-foreground` → `foreground`. The stack cells also light a particle field around the pointer (`cell-particles.tsx`): square dots on a 12px grid that drift out and twinkle, a few in the accent (more in the agents cell), and fade back as a trail; mouse and pen only, drawn only while something is lit. |
| Portrait | `particle-portrait.tsx`: a canvas over the photo. Hover runs a particle brush that uncovers a second photo in colour around the pointer, leaving a fading trail; click / Enter / Space ripples the whole portrait over from the click point and back. It is a toggle button (`aria-pressed`). |

**Reduced motion is required.** Every animation must stop or hold under
`prefers-reduced-motion: reduce`: CSS ones in the `@media (prefers-reduced-motion: reduce)` block
at the end of `globals.css`, JS ones by checking `matchMedia`. Rulers hold still, marquees and
scrolling lines become scrollable, the portrait frame holds on the accent, `TechField` goes static,
the portrait's particles change colour without flying, the stack cells' particles light without
drifting, the workflow header and flow show at once, and the experience roadmap scrolls by hand.

Run canvas / rAF loops only while on screen and the tab is visible (as `TechField` does). Easing
for entrances: `cubic-bezier(0.16, 1, 0.3, 1)`.

## 9. Accessibility

- Text meets 4.5:1 in both themes. Faint numerals and rulers are decorative and `aria-hidden`.
- Real links and buttons. External links get `target="_blank" rel="noopener noreferrer"`.
- Sections carry `aria-labelledby`; lists of logos and agents carry `aria-label`.
- Icon-only controls get an `aria-label`; decorative SVGs get `aria-hidden`.

## 10. Adding something new

1. Build it from the sheet parts above before writing new chrome.
2. Mono uppercase labels, display face only for big headlines and values, sans for reading.
3. One accent, hairline borders, square corners.
4. New animation: make it mean something (measure, live state, feedback) and add its
   reduced-motion rule.
5. New external image, font or script host: add it to `images.remotePatterns` /
   `security-headers.mjs` (see `AGENTS.md`).

## 11. Legacy

These come from the previous design. Don't use them in new sheet-style work.

**Unused, safe to delete:** `ui/experience-card` (the old experience list; the roadmap replaced it),
`ui/gradient-text` (the old project detail title).

**Still used on secondary pages**, until those pages are restyled:

- `framer-motion`: the about hero, `background/blur-fade`, `background/beams-with-collision`
  and a few UI pieces (no longer the markdown gallery);
- `ui/flip-words` and `ui/magnetic-area` on the 404 page;
- `ui/cover` → `ui/sparkles` → `@tsparticles/*`, on the about hero;
- `background/grid-pattern` on the 404 and contact pages;
- the `border-beam` and `ripple` animations (`background/border-beam.tsx`,
  `background/ripple.tsx`) and the `--color-1` … `--color-5` rainbow variables
  (`background/rainbow-effects.tsx`).
