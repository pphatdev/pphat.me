# pphat.me — Design System

The site is drawn as a **technical drawing / blueprint HUD**, after skills.pphat.me's author
sheet: square hairline frames, corner brackets, dashed title strips, lettered readouts,
numbered rulers, mono labels and a dot-matrix display face. One green accent on a neutral
ground; dark is the primary theme, light mirrors it.

Read this before adding or restyling UI. Match the primitives below instead of inventing new
ones.

## 1. Stack

- **Next.js** (App Router), **React 19**, deployed on Cloudflare Workers (no `fs` at request
  time: brand logos are snapshotted at build, see §7).
- **Tailwind CSS v4** via `@tailwindcss/postcss`; tokens in `src/shared/styles/globals.css`
  (`@theme inline`), plus `@tailwindcss/typography` for post bodies.
- **next-themes**, `class` strategy (`.dark`).
- Icons: `@tabler/icons-react` (socials, UI) and inline brand SVGs. Radix primitives for
  dialogs, menus, tooltips.

## 2. Typography

Fonts load with `next/font/google` (`src/shared/libs/fonts.ts`) as CSS variables on `<body>`.

| Role | Token / class | Face | Use |
| --- | --- | --- | --- |
| Display | `font-display` | **Bitcount Grid Double** (dot matrix), falls back to JetBrains Mono | Large uppercase only (`text-3xl`+): headlines, readout values, huge faint index numbers |
| Mono | `font-mono` | **JetBrains Mono** (+ Kantumruy Pro for Khmer) | Labels, title strips, readouts, tags, lists, buttons, code |
| Sans | `font-sans` | **Plus Jakarta Sans** (+ Kantumruy Pro) | Body copy and summaries |

Conventions:

- **Label**: `LABEL` from `ui/tech.tsx`, `font-mono text-[11px] uppercase tracking-[0.2em]
  text-muted-foreground`. Section kickers read `// label`, with the `//` in `text-primary`.
- Micro labels (title-strip cells, readout `dt`): `text-[9px]`–`text-[10px] uppercase
  tracking-widest`.
- Headlines: `font-display uppercase leading-[1.05]`, the last phrase in `text-primary`
  ("From idea / to production **with agents.**").
- Numbers are zero-padded (`01`, `06`) and `tabular-nums`.
- List items and names inside mono UI are lowercase (`claude code`, `next.js`).

## 3. Color

HSL channels in `globals.css` (`:root` / `.dark`), used as `hsl(var(--x))` and exposed as
Tailwind colors.

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `150 20% 99%` | `212 22% 6%` |
| `foreground` | `200 20% 10%` | `210 20% 96%` |
| `card` | `0 0% 100%` | `212 20% 9%` |
| `muted` | `160 14% 95%` | `212 16% 13%` |
| `muted-foreground` | `200 8% 36%` | `212 10% 66%` |
| `border` | `160 12% 88%` | `212 14% 18%` |
| `primary` (accent) | `162 88% 26%` | `158 64% 52%` |
| `accent` (tint) | `156 55% 94%` | `160 40% 13%` |
| `destructive` | `0 72% 46%` | `0 72% 60%` |
| `success` / `warning` | `152 76% 36%` / `38 92% 40%` | `152 60% 50%` / `38 92% 56%` |

- **One accent.** `primary` marks the live thing: the `//` kicker, the active step, the status
  square, lit meter cells, the highlighted headline phrase. Don't add a second hue.
- **Hierarchy by opacity**, not new greys: `text-muted-foreground/60` for labels,
  `/50`–`/30` for indexes and ruler numbers, `/10` for huge background numerals.
- **Code / terminal surfaces** (`code`, `code-header`, `code-border`, `code-foreground`,
  `code-muted`, `code-accent`) stay dark in both themes.
- Selection is `primary / 0.2`; focus rings use `ring`.

## 4. Surfaces & layout

- **Frames are square**, 1px `border-border`. No rounded corners, shadows or gradient washes.
- **Hairline grids**: `gap-px` on a `bg-border` parent with `bg-background` cells draws the
  1px dividers (stack grid, topic groups, profile logo grid). Close a short last row with a
  hatched filler cell rather than leaving a hole.
- **Dashed** borders (`border-dashed`) separate parts *within* a frame (title strip, footer
  bar, portrait column); solid borders bound the frame itself.
- Fills: `bg-hatch` (diagonal hatching, for empty/filler/"now" cells) and `bg-dot-grid`
  (20px dots). Frames over the backdrop use `bg-background/70 backdrop-blur-sm`.
- Content column: `mx-auto max-w-6xl px-4 sm:px-6`. Full-bleed sections cancel the dock
  padding with `dock:-mx-12 sm:dock:-mx-18`, then restore it inside.
- Sections: `py-12 sm:py-16`, `border-b border-border`, `scroll-mt-24` for anchor links.
- `dock` variant = `@media (min-height: 42.5rem)`: the side rails only appear on screens tall
  enough for them.

## 5. Primitives

Use these before writing new markup.

**`src/shared/components/ui/tech.tsx`** (server-safe)

- `TitleStrip` — the dashed strip across a sheet's top: labelled cells
  (`dwg AGT-001 · title … · rev …`) and a pulsing status square on the right. Scrolls
  sideways on narrow screens.
- `Readouts` — lettered (A, B, C…) title-block cells with a display value and a small note.
- `GroupHeading` — `// label ─────── 03`.
- `Tag` — small bordered mono chip.
- `LABEL` — the label class string.

**`src/shared/components/tech/`**

- `Brackets` — corner brackets for any `relative` frame (`size`, `inset`, optional `color`).
- `SideRulers` — numbered rulers (tick every 24px, labelled major every 96px) on any edge;
  `scroll` runs it like a tape, `follow` ties it to page scroll.
- `ContentRulers` — rulers just outside the content column.
- `TechField` — the hero's blueprint-grid backdrop (pointer crosshair, flashing cells, rulers).
- `StackMarquee` — scrolling logo chips; pauses on hover.
- `ThemeToggle`, `RightDock`, `Header`, `PostTicker`, `BrandMark`.

**Recurring patterns**

- Index boxes: a `size-7` bordered square with a zero-padded number; the active one in
  `border-primary text-primary`.
- Tick meter: a row of 20 `h-1.5` cells, the first *n* in `bg-primary/80`, the rest `bg-border`.
- Buttons (mono, uppercase, `tracking-widest`, `h-9`):
  - primary: `bg-foreground text-background`, hover dims;
  - secondary: bordered; on hover a foreground fill wipes in from the left and the text
    inverts.
- Logo cells: trusted inline SVG with its faint badge hidden
  (`[&_[opacity='0.1']]:hidden`), monogram square when there's no logo.

## 6. Home page

In order (`src/app/(home)/page.tsx`):

1. **Hero**: headline with rotating words, a terminal, stack marquees, over `TechField`.
2. **Workflow** (`workflow.tsx`, `workflow-tree.tsx`): "Me & My Agent" as a drawing
   (`DWG AGT-001`), six stages and the agent's seven context folders.
3. **Agents & stack** (`stack.tsx`): six hairline cells (agents, design, frontend, backend,
   data, ship), logo + name rows, huge faint group number.
4. **About me** (`about.tsx`, `profile.tsx`): top ruler; sticky heading on the left; the
   author card (`DWG AUT-001`) with the particle portrait, name, socials, summary, and a grid
   of tool logos linking to their sites.
5. **Journal** (`journal-stats.tsx`, `topics.tsx`): A–D readouts with tick meters and the
   about/contact actions, then the by-topic index bar and posts grouped by topic.
6. **Projects**, then **Experience**.

## 7. Assets

- Brand logos live in `public/assets/brands/{stacks,design,deploy,ai,provider,office}/`.
  They're single-colour (`currentColor`) glyphs centred in a 48px viewBox on a faint
  `opacity="0.1"` badge, with a short pop-in animation.
- `scripts/generate-brands.mjs` snapshots them into `src/shared/data/brands.generated.json`
  (it runs before `dev` and `build`). Look them up with `getSkill(title, file?)` from
  `src/shared/libs/brands.ts`. After adding a logo, rerun the script.
- New logos: Simple Icons (CC0) where available, fitted into the badge format above.

## 8. Motion

Motion is quiet and mechanical: things plot in, slide along rails, or light in sequence.

| Name | Where |
| --- | --- |
| `page-enter` | Page load: the sheet plots in top-down (clip, blur, settle). |
| `nav-enter`, `dock-enter-right` | Side rails slide in; they step aside (`html[data-docks="hidden"]`) for full-screen slides and rulers take their place. |
| `marquee`, `marquee-y` | Logo rows; pause on hover. |
| `scroll-line` | Overlong terminal lines slide to their end and back. |
| `word-in` / `word-out`, `hint-drop` | Hero rotating words and the terminal prompt hint. |
| `active-frame` | Portrait frame breathes grey → accent while "open to work". |
| `node-light`, `flow-dash` | Workflow tree: nodes light in turn; dots run along the edges. |
| Particle portrait | `particle-portrait.tsx`: the pointer breaks the grey photo into square particles that settle as a second, colour image; a click (or Enter / Space) ripples the whole portrait over. Under reduced motion the particles change colour in place. |

Rules:

- **Every animation needs a `prefers-reduced-motion` fallback.** Marquees and scrolling lines
  become scrollable, the frame holds on the accent, `TechField` goes static, the portrait's
  particles stop flying.
- Run canvas / rAF loops only while on screen and the tab is visible (as `TechField` does).
- Easing: `cubic-bezier(0.16, 1, 0.3, 1)` for entrances.

## 9. Accessibility

- Text meets 4.5:1 in both themes. Faint numerals and rulers are decorative and
  `aria-hidden`.
- Use real links and buttons. External links get `target="_blank" rel="noopener noreferrer"`.
- Sections carry `aria-labelledby`; lists of logos and agents carry `aria-label`.
- Icon-only controls get an `aria-label`. Decorative SVGs get `aria-hidden`.

## 10. Legacy

These come from the previous design. Don't use them in new sheet-style work.

**Still used on secondary pages**, until those pages are restyled:

- `framer-motion`: the about hero, `background/blur-fade`, `background/beams-with-collision`
  and a few UI pieces;
- `ui/gradient-text` on project detail, `ui/flip-words` on the 404 page, `ui/magnetic-area`
  on the 404 page and in `experience-card`;
- `ui/cover` → `ui/sparkles` → `@tsparticles/*`, on the about hero and project detail;
- `background/grid-pattern` on the 404, contact and projects pages;
- the `border-beam` and `ripple` animations (`background/border-beam.tsx`,
  `background/ripple.tsx`) and the `--color-1` … `--color-5` rainbow variables
  (`background/rainbow-effects.tsx`).

**Unused** and safe to remove: `ui/grid-pattern`, and the `animate-orbit`, `animate-meteor`
and `animate-background-position-spin` utilities with their keyframes.
