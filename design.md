# Design

`pphat.me` is drawn like a **technical drawing / blueprint sheet**: square hairline frames, corner brackets,
dashed title strips of labelled cells, numbered rulers, lettered readouts and mono labels, with one teal accent.
This file is the reference for adding or restyling a page so it stays in that system.

## Stack

Next.js 16 (App Router) · React 19 · Tailwind v4 (`@tailwindcss/postcss`, tokens in `@theme inline` in
`src/shared/styles/globals.css`) · `next-themes` (`class` strategy, light + dark) · Framer Motion · Radix.
Icons: `@tabler/icons-react` (social, UI) and brand logos from the build-time snapshot in `src/shared/libs/brands.ts`.

## Typography

Loaded with `next/font` in `src/shared/libs/fonts.ts`, set as variables on `<body>` and mapped in `@theme inline`.

| Token | Face | Use |
| --- | --- | --- |
| `font-sans` | Plus Jakarta Sans → Kantumruy Pro | Body copy, paragraphs |
| `font-mono` | JetBrains Mono → Kantumruy Pro | Labels, readouts, tags, code, nav |
| `font-display` | Bitcount Grid Double (dot matrix) → JetBrains Mono | Large uppercase headlines only (`text-4xl`+) |

Kantumruy Pro is the Khmer fallback in both stacks. Conventions:

- **Labels** are mono, 9–11px, uppercase, wide tracking: use `LABEL` from `ui/tech.tsx`
  (`font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground`). Prefix section labels with a
  primary `//`.
- **Headlines** are `font-display uppercase leading-[1.05]`, usually `text-[clamp(1.75rem,4.5vw,3rem)]`, with
  the last phrase in `text-primary` ("From idea to production **with agents.**").
- **Numbers** are `tabular-nums`, zero-padded to two digits (`01`, `09`).

## Colour

HSL triplets in `globals.css` (`:root` / `.dark`), used as `hsl(var(--x))` through Tailwind tokens.

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `150 20% 99%` | `212 22% 6%` (blue-black) |
| `foreground` | `200 20% 10%` | `210 20% 96%` |
| `card` | `0 0% 100%` | `212 20% 9%` |
| `muted` / `muted-foreground` | `160 14% 95%` / `200 8% 36%` | `212 16% 13%` / `212 10% 66%` |
| `border` | `160 12% 88%` | `212 14% 18%` |
| `primary` (the accent) | `162 88% 26%` | `158 64% 52%` |
| `accent` | `156 55% 94%` | `160 40% 13%` |
| `destructive` | `0 72% 46%` | `0 72% 60%` |

Rules: one accent (primary teal-green) for the active item, live status and the emphasised words of a
headline; everything else is foreground, `muted-foreground` and its opacities (`/60`, `/50`, `/10`) on
`border` hairlines. Brand logos are the only other colour, and portraits stay grayscale until interacted with.

## Shape and surfaces

- **Square corners.** No rounded cards or buttons; `rounded-full` only for status dots.
- **Hairlines.** 1px `border-border`; dashed (`border-dashed`) for internal dividers and title strips.
  Grids of cells use `gap-px bg-border` on the parent so the gaps draw the lines.
- **Surfaces.** `bg-background` on sections, `bg-background/70 backdrop-blur-sm` over the backdrop,
  `bg-card` for tags and chips, `hover:bg-muted/25` on cells.
- **Patterns** (`@utility` in `globals.css`): `bg-dot-grid` (20px dot grid) and `bg-hatch` (135° hatching) for
  quiet fills such as a highlighted aside.

## Sheet parts

Server-safe building blocks in `src/shared/components/ui/tech.tsx` and `components/tech/`:

| Part | What it is |
| --- | --- |
| `TitleStrip` | Dashed strip across a sheet's top: `dwg agt-001 · title … · rev …`, status square on the right. Scrolls sideways on narrow screens. |
| `Brackets` | Four corner brackets around a frame (`size`, `inset`, optional `color`, e.g. `hsl(var(--primary))`). |
| `GroupHeading` | Section heading: `// label ─────── 06`. |
| `Readouts` | Lettered title block (A, B, C…) with a large display value and a note. |
| `Tag` | Small bordered mono tag. |
| `SideRulers` | Numbered rulers on a section's edges: static, `scroll` (drifting tape), or `follow` (tied to page scroll; top/bottom edges slide left as the page scrolls down). |
| `ContentRulers` | Sticky rulers either side of the 6xl content column, driven by scroll (`xl` only). |
| `TechField` | Hero backdrop: blueprint grid, pointer crosshair and readout, flashing cells, rulers. |
| `StackMarquee` | Scrolling rows of logos (the hero's stack rows). |

A typical sheet: `relative border border-border bg-background` + `<Brackets />` + `<TitleStrip />` + content,
with readouts or actions in a strip along the foot.

## Layout

- **Shell:** `Header`, a left nav rail and `RightDock` (the rails dock on screens at least 42.5rem tall, the
  `dock:` variant), footer with a `SideRulers edges="top" scroll`.
- **Full-width bands** bleed past the rails with `dock:-mx-12 sm:dock:-mx-18` and pad back in with
  `dock:px-12 sm:dock:px-18`; their content sits in `mx-auto max-w-6xl px-4 sm:px-6`, sections in
  `py-12 sm:py-16`, separated by `border-b border-border`.
- **Home** (`src/app/(home)/page.tsx`), top to bottom: hero (terminal, rotating words, stack marquee) →
  workflow (draggable agent flow tree) → agents & stack (six-column grid, agents first in primary) →
  about me (sticky intro column + author profile sheet, `SideRulers edges="top" follow`) → the 6xl article
  column with `ContentRulers`: journal (stats + topics), projects, experience.

## Motion

Motion is functional and quiet: things that measure (rulers, readouts) move with scroll; things that are live
pulse; nothing bounces.

- **Ambient:** `animate-pulse` status squares, `active-frame` (portrait frame breathing grey → accent while
  open to work), `node-light` / `flow-dash` on the workflow tree, `marquee` rows.
- **Scroll-driven:** `ContentRulers`, `SideRulers follow`, the scroll-to-top progress.
- **Hover:** fills wipe in from the left (`origin-left scale-x-0 → scale-x-100`) with the text inverting;
  cells take `bg-muted/25`; list items go `muted-foreground` → `foreground`.
- **Portrait** (`particle-portrait.tsx`): a canvas over the photo. Hover runs a particle brush that uncovers a
  second photo in colour around the pointer, leaving a fading trail; click / Enter / Space ripples the whole
  portrait over to it from the click point and back. It is a toggle button (`aria-pressed`).
- **Page:** `page-enter` on route change; `scroll-smooth` on `<html>`.

**Reduced motion is required.** Every animation must stop or hold under `prefers-reduced-motion: reduce`: CSS
ones in the `@media (prefers-reduced-motion: reduce)` block at the end of `globals.css`, JS ones by checking
`matchMedia` (rulers hold still, the portrait changes colour without particles flying, marquees stop).

## Adding something new

1. Build it from the sheet parts above before writing new chrome.
2. Mono uppercase labels, display face only for big headlines, sans for reading.
3. One accent, hairline borders, square corners.
4. New animation: make it mean something (measure, live state, feedback) and add its reduced-motion rule.
5. New external image, font or script host: add it to `images.remotePatterns` / `security-headers.mjs`
   (see `AGENTS.md`).
