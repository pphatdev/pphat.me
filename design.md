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
- Radix primitives for the account menu (`react-dropdown-menu`) and avatars (`react-avatar`).
  Icons: `@tabler/icons-react` (socials, service and package icons), `lucide-react` (account menu,
  comments, loaders) and brand logos from the build-time snapshot in `src/shared/libs/brands.ts`.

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
- **Page titles** (index and detail heroes) are display face too, sized with a clamp. A title
  that is one long token (`pphat.netlify.app`) breaks only after `.` `-` `_` `/` (`<wbr>`), never
  mid-word.
- **Khmer**: Bitcount and JetBrains Mono have no Khmer, so display text falls to Kdam Thmor Pro
  and mono/sans to Kantumruy Pro. A Khmer title gets `lang="km"` and taller leading (`1.4`, or
  `leading-normal` in a tile) for the stacked vowels and subscripts.
- **Write-ups** (`MarkdownRenderer`): h1/h2 in the display face (uppercase, ~22–26px), h3 and h6 in
  mono uppercase, h4/h5 in mono (not uppercase), lists in mono with square markers in the accent,
  paragraphs in sans.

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
- **Readable text is full strength**: `foreground` (down to `/70`), `muted-foreground` or `primary`
  with no opacity. Dimmed `muted-foreground` fails WCAG AA (4.5:1) in light mode below about `/90`.
  Rank labels by size, case and tracking instead.
- **Faint is for decoration only**: ruler numbers (`/30`), drifting names (`/35`), huge background
  numerals (`/10`). Set them as CSS content (`before:content-[attr(data-label)]`) in an
  `aria-hidden` element, not as text.
- Brand logos are the only other colour; portraits stay grayscale until interacted with.
- **Code / terminal surfaces** (`code`, `code-header`, `code-border`, `code-foreground`,
  `code-muted`, `code-accent`) stay dark in both themes.
- Selection is `primary / 0.2`; focus rings use `ring`.

## 4. Shape and surfaces

- **Square corners.** No rounded cards or buttons, no gradient washes; `rounded-full` only for
  status dots and avatars. Shadows only on floating chrome (the phone top bar and menu, the account
  menu, back to top). Two washes, both behind content and never on a sheet: the index heroes'
  backdrop (`CoverBackdrop`, a faint accent glow), and the page backdrop in `app/layout.tsx` (a
  fade to `background` over a `primary / 0.05` vignette).
- **Hairlines.** 1px `border-border` bounds a frame; dashed (`border-dashed`) for internal dividers
  and title strips. Grids of cells use `gap-px bg-border` on the parent with `bg-background` cells,
  so the gaps draw the lines. Close a short last row with a hatched filler cell, not a hole.
- **Surfaces.** `bg-background` on sections, `bg-background/70 backdrop-blur-sm` over the backdrop,
  `bg-card` for chips, inputs (`IndexSearch`), prev/next links and floating chrome,
  `hover:bg-muted/25` on cells.
- **Patterns** (`@utility` in `globals.css`): `bg-dot-grid` (20px dots) and `bg-hatch` (135°
  hatching) for quiet fills: filler cells, a highlighted aside.

## 5. Sheet parts

Building blocks in `src/shared/components/ui/tech.tsx` (server-safe; `Brackets` re-exported from
`components/tech/Brackets.tsx`) and `components/tech/` (`SideRulers`, `ContentRulers`, `TechField`,
`PostTicker` and `JetGame` are client components):

| Part | What it is |
| --- | --- |
| `TitleStrip` | Dashed strip across a sheet's top: `dwg prj-000 · title … · sheet …` cells, then a status square on the right (it pulses; `pulse={false}` holds it still). Scrolls sideways on narrow screens. |
| `Brackets` | Four corner brackets around a `relative` frame (`size`, `inset`, optional `color`, e.g. `hsl(var(--primary))`). |
| `GroupHeading` | Section heading: `// label ─────── 06`. |
| `Readouts` | Lettered title block (A, B, C…) with a value and a note. `columns` 2, 3 or 4 (4 drops to 2 × 2 below `sm`). `size`: `lg` (display face, the default), `md` (compact mono, for a hero's side panel), `sm` (sans). |
| `Tag` | Small bordered mono tag. |
| `LABEL` | The label class string. |
| `SideRulers` | Numbered rulers on a section's edges (tick every 24px, labelled major every 96px; labels hide below `md`). `edges`: `sides` (default), `ends`, or one of `top` / `bottom` / `left` / `right`. Static by default. `scroll` (on `right` or `top` only) is a drifting tape, 18px/s, up or right, the other way with `reverse`; with `flip` the tape turns around while the page scrolls down; it holds still under reduced motion. `follow` (on a single edge only) is tied to page scroll, the labels reading the scroll position in px: left/right edges move up and top/bottom edges slide left as the page scrolls down. |
| `ContentRulers` | Sticky, one-screen-tall rulers just outside a `relative` content column (`-left-14` / `-right-14`), driven by page scroll at half rate: the left tape runs down, the right one up, ticks facing the content. `2xl` only, where the margin clears the rails; still under reduced motion. The home journal. |
| `TitleColumn` | A sticky strip of names in vertical type (`./ name`: bold uppercase mono, `muted-foreground/35`, the `./` in `primary/50`) strung on one hairline, looping up (or down with `reverse`) on `marquee-y`. `size` `3xl` (default) or `7xl`. Decorative. Unused: the `/about` FAQ rails (`FaqRails`) copy its look in their own name tapes. |
| `TechField` | Hero backdrop: blueprint grid, pointer crosshair and readout, flashing cells, rulers. |
| `StackMarquee` | One or two rows of logo chips (a `getSkill` logo, else a monogram square) under a `// label · N` tag; the first row runs right → left, the second left → right a little slower. Pause on hover and on keyboard focus; the repeats are `aria-hidden`. The hero's agents and stack rows. |
| `PostTicker` | News-ticker strip of the latest posts: `// latest`, the links scrolling right → left on `marquee`, `all posts →` on the right. Pauses on hover; reduced motion lets it scroll by hand. Repeats `aria-hidden` and untabbable; with no posts, a static offline line. The hero. |
| `JetGame` | Hero canvas mini-game behind the content: a jet follows the pointer's x and fires at it, while shooting stars and accent-ringed logos fall (`hits` readout, combos). Decorative, `aria-hidden`, fine pointer only; runs only on screen with the tab visible, and draws nothing under reduced motion. |
| `BrandWordmark` / `BrandGlyph` | `BrandMark.tsx`: the dot-matrix ស glyph, and `ស./PPHAT` with `./PPHAT` in `font-display` and the period in the accent. The footer and the project cover fallback. |
| `EventLogoLink` | `EventLogo.tsx`: the header's home logo, swapped for a seasonal mark by the `Asia/Phnom_Penh` date (`?event=` overrides). |

Home-page client helpers in `src/app/(home)/`, for motion that needs the DOM:

| Part | What it is |
| --- | --- |
| `Reveal` | Wraps a section's content and plays its `.reveal` children in (each at its `--at` step, `at(n)` from `reveal-at.ts`) the first time its top is 15% of the screen into view. Renders visible; hides only once mounted. Every home section below the hero uses it. |
| `DocksAway` | Empty marker inside a section: sets `html[data-docks="hidden"]` while that section fills the screen. |
| `ScrollTrack` | Holds a wide track at its start, then slides it left with page scroll (`lg`, the experience roadmap). |
| `CellParticles` | Hover particle field behind a grid cell; the cell needs `relative isolate`. |
| `OffscreenPause` | Empty marker inside a section: sets `data-offscreen` on it while it is out of view, so main-thread animations in it (`flow-dash`, `active-frame`) pause. Used by the workflow and the `/about` profile. |
| `RotatingWords` | Cycles a headline phrase through its words every 2.8s, letter by letter (`word-in` / `word-out`, 45ms apart). All the words share one grid cell, so the line never shifts. Aria-hidden (the heading carries the text as sr-only). The server render and reduced motion show the first word, still. |
| `ServiceSlides` | Drives the services slides off the page scroll by setting `--p` (drawn), `--in` and `--out` on `[data-slide]`, and `--p` and `aria-current` on `[data-tab]`. Pinned in the `slides` variant (`lg`, ≥ 42.5rem tall, motion on), else stacked cards drawn as they cross the screen. `stacked` never pins (the `/services` page). Sets nothing under reduced motion. |
| `LogDrum` | A list wound on an upright drum, pinned to the window while its tall `relative` parent scrolls by. The page scroll turns it with a glide, plus 12px/s on its own; it holds under the pointer. The front line gets `data-front`. Still under reduced motion. Used by `ReleaseLogs`. |

Shared list cells in `src/shared/components/ui/`: `PostTile` / `PostGrid` with `PostFillers` (the
`/posts` index: every tile leads with its 16:9 cover, hatched when there is none; the `featured`
latest post spans the row with the cover beside the text) and `ProjectTile` (screenshot cell,
grey until hovered, optional `featured` 2 × 2, optional `compact`: a row below `md` with a small
screenshot on the left, one tag, title and two lines, the card from `md`) with `ProjectFillers`
(hatched cells that close the last row), used by the `/projects` index. The home projects band
and `/services` use their own `ProjectCard` (`src/app/(home)/project-card.tsx`).

Index-page parts, shared by `/projects` and `/posts` (`CoverBackdrop` also backs `/services`)
(`src/shared/components/ui/`, tag logic in `src/shared/libs/tags.ts`):

| Part | What it is |
| --- | --- |
| `IndexSearch` | `$ find` box (client): writes `?q=` after 300ms, keeps the tag, drops the page. |
| `TagFilter` | Full-width band across the hero's foot: `// filter`, `all NN`, then every tag (logo or `#`, count) most used first, the selected one inverted. Links to `?tag=<key>`; selecting it again clears it. |
| `TagRail` | The band's scroller (client): touch and trackpad scroll natively; a mouse can drag it (a drag never fires the link), the wheel turns it sideways while it can move, ← → buttons step it; edges fade only where there is more; the selected tag scrolls into view. |
| `tallyTags` / `tagKey` / `hasTag` | Tags counted over the whole catalogue, most used first, spellings merged (`TailwindCSS`, `Tailwind CSS` → `tailwindcss`), each shown in its most used spelling. The API ignores its own `tags` filter, so pages filter here (`hasTag`). |
| `CoverBackdrop` | Index-hero backdrop (`/projects`, `/posts`, `/services`): the covers in two full-bleed rows drifting opposite ways (~16s a cover; a short list repeats to 8 a row so it loops clean), grayscale at 12% (16% dark), fading out top and bottom, an accent glow, and a `SideRulers edges="top" scroll reverse flip` tape along the top. Render it first in a `relative isolate` wrapper; the hero sheet on it stays solid. Decorative (`aria-hidden`); still under reduced motion. |
| `GutterRuler` | `src/app/projects/`: a numbered ruler in the left gutter from the first (featured) tile's top to the foot of the index, pagination included; measured on the client, from `2xl` (where the margin beside the 7xl column clears the rail). |

The `/about` FAQ (`src/app/about/faq.tsx`) keeps its framed list of `<details>` rows, under a
drifting `SideRulers edges="top" scroll flip` ruler across the section's full width. From `lg`,
`FaqRails` (client) bleeds the section to the page's left and right edges (inside the docked
rails) and sets a rail on each, the heading and list centred between them. Each rail is sticky
(up to a screen tall, never taller than the section): the left one loops the questions up in
vertical display type (`TitleColumn`'s `./ name` look, the `marquee-y` loop) beside a
`ContentRulers`-style ruler whose tape runs down with page scroll; the right one mirrors it, its
ruler running up and the questions looping down. Ticks face the content. The rails are
decorative (`aria-hidden`) and hold still under reduced motion.

Write-ups (post and project bodies) render through `MarkdownRenderer`
(`src/shared/extension/markdown/`), with `@tailwindcss/typography` restyled to the sheet:

| Part | What it is |
| --- | --- |
| Section heads | The h2s, or the h1s in a body with no h2 (`#` write-ups), in the display face and numbered `[01]` in the accent, matching the page's `// contents` list and `sections` readout (`getMarkdownHeadings(markdown, level)`, falling back to h1). Each after the first opens with a dashed rule. |
| Code block | Dark code surface in both themes: a `// lang` header strip with a copy button, then the code. |
| Image | Square hairline frame, held to 70vh tall, centred. |
| Gallery | `<div class="blog-gallery">` (or `md-gallery`). `data-layout="snap"` (or `snap-x`): a framed strip with Brackets, a `// gallery 01–03 / 07` header with square ← → controls, hairline cells captioned `fig 01`, and a 1px scroll gauge in the accent. Otherwise a masonry of framed figures (`data-columns` 2–4). `data-captions="true"` prints each image's alt under it. Each figure is a button that opens the lightbox (portalled to `<body>`; ← → step, R rotates, `save` downloads, Esc closes and returns focus). |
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
  - accent (one per sheet, its main action, e.g. a case study's live demo): `bg-primary
    text-primary-foreground`, `h-11`; hover and focus turn it `foreground` / `background`, the `↗`
    nudges up-right;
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
- **Logo cell**: `<BrandIcon icon={getSkill(name).icon} />`, a `<use>` into the brand sprite (the
  badge already stripped at build) or, for a full-colour logo, its own file; a monogram square
  when there's no logo.

## 6. Layout

- **Shell** (`layout.tsx`): `Header`, a left nav rail and `RightDock`, then the page in
  `template.tsx` (`page-enter`), `Footer` and `ScrollToTop`, all inside `ProgressBarProvider`. The
  rails dock on screens at least 42.5rem tall and 48rem wide (the `dock:` variant); elsewhere the
  nav is a top bar and the page starts below it (`pt-20 md:pt-24`, `dock:pt-0`). Portrait phones
  are tall enough to dock but too narrow: two 3rem rails would take a quarter of the width, hence
  the width test. The bar opens with the seasonal logo (`EventLogoLink`, a home link), then six
  pages numbered 01–06: Home, Services, Posts, Projects, About, Contact. Below `md` the bar spans
  the screen (`left-3 right-3`) and folds the links into a menu button: two bars that cross into
  an ×, then the current page's number (accent) and label, or "Menu" off the index. It drops a
  sheet the bar's width over a dimmed, blurred page, as tall as its contents (capped to the
  screen, scrolling past it; no filler): a dashed `// index · pphat.me/<path>` strip with the
  route count, then one row per page numbered as on the rails (01–06, big uppercase label, a
  one-word note), the current one marked `● here` with an accent bar on its left edge, rows
  playing in one after another; then a strip of three cells: theme, GitHub ↗, RSS. Following a
  link, Escape or a press outside closes it, and the page holds still while it is open. The
  account menu stays in the bar. From `md` up an undocked screen (short) has the full bar: logo,
  six links (numbers from `lg`), theme, GitHub, RSS, account. Docked, the bar turns −90° into a
  rail 24px from the bottom-left corner, reading bottom → top: theme and GitHub upright at the
  foot, `01 Home`–`05 About` on one hairline that runs off both ends, the logo upright at the top.
  Contact moves to the right dock. The bar slides in from the left on load (`nav-enter`, off
  under reduced motion).
  - **Right dock** (`RightDock.tsx`, docked only): the same rail in the top-right corner (`top-6`,
    `sm:right-6`), turned 90° to read top → bottom and carrying the numbering on: `06 Contact`,
    `07 RSS`, `08 LLMs` (`/llms.txt`), then the account menu as `09`. It slides in from the right
    (`dock-enter-right`). Undocked, Contact and RSS are in the bar and llms.txt is in the footer.
- **Account menu** (`layouts/account-menu.tsx`): a hairline square while the session loads.
  Signed out, a "Sign in" link to `/login?next=<path>` (no `next` from `/login` or `/register`);
  on the dock it reads `09 sign in`, its number in the accent on the auth pages. Signed in, a square avatar in a hairline frame (photo, or mono initials on a
  primary tint) whose border turns accent on hover and while open; on the dock it carries the
  rail's `07` and is turned back upright (`rail`), and its menu opens beside the rail rather
  than below. The menu is a small sheet: square, `border-border`, a dashed `// reader` strip
  with the role as a square tag (accent for admin), the avatar, name and email, then mono
  uppercase rows on square hairline icon tiles (read posts, dashboard for admins, theme as a
  three-cell `gap-px` switch) and a destructive "Sign out" row across the foot (a spinner and
  "Signing out…" while it runs; the menu stays open).
- **Footer** (`layouts/footer.tsx`, `#footer`), in the 7xl column under a `SideRulers edges="top"
  scroll`: a closing line (`// eof`, "Have a project? Let's talk." in the display face, "Get in
  touch" primary and a bordered "GitHub"); a bracketed `gap-px` grid (1 → `sm` 2 → `lg` 3) of
  `[01] site` (the pages from `menu.json`), `[02] elsewhere` (GitHub, LinkedIn, X, RSS feed,
  LLMs, Skills; a mono note per link from `xl`, `↗` on external ones) and `[03] written by`
  (grayscale photo, "PPhat", the role, "about me"); a status strip (`pphat.me · rev v2.0 · based
  Phnom Penh · privacy · © <year> PPhat`); last, the `ស./PPHAT` wordmark (`BrandWordmark`, faint,
  `aria-hidden`) fitted to the column's width.
- **Back to top** (`tech/ScrollToTop.tsx`): from 400px down, an always-dark 48px glass block
  fixed `bottom-6 right-6`, with brackets, an ↑, a `NNN` / `top` readout of how far down the page
  is, and an accent bar filling its left edge with that share; it rises in, and a press scrolls
  smoothly to the top.
- **Route progress** (`extension/progress-bar-provider.tsx`): `next-nprogress-bar`, a 4px bar
  across the top on navigation, no spinner.
- **Full-width bands** bleed past the rails with `dock:-mx-12 sm:dock:-mx-18` and pad back in with
  `dock:px-12 sm:dock:px-18`. Their content sits in `mx-auto max-w-7xl px-4 sm:px-6` (the site column: 80rem); sections are
  `py-12 sm:py-16`, separated by `border-b border-border`, with `scroll-mt-24` for anchors.
- **Breakouts** (a block wider than the column, like the experience roadmap) bleed by at most
  the gutter at each breakpoint (`px-6`, so `-mx-6`). The 7xl column fills the space between the
  rails until ~1424px; from `2xl` there are 56px+ of centred margin, so `2xl:-mx-20` at most. The
  rails' padding only exists on docked screens; on a short or narrow one anything past the
  gutter spills off the screen and widens the page. Check a breakout undocked too (e.g.
  1024×600).
- **Home** (`src/app/(home)/page.tsx`), top to bottom:
  1. **Hero** (`hero.tsx`), one screen plus one stack row tall (`--stack-row`), running edge to
     edge under the rails over `TechField` (radial mask) and `JetGame`: a `PostTicker` strip of the
     latest ten posts (`// latest`, drifting right → left, `all posts →`), then at `lg` two columns
     (`1fr` / `1.3fr`). Left: `// leat sophat · front-end & ui/ux · phnom penh`, the display
     headline "Design it. / Develop it." (`RotatingWords`, `rotating-words.tsx`: the first line
     swaps every 2.8s, letter by letter, `word-in` / `word-out`; aria-hidden, with the whole line as
     sr-only text) "Build it. Ship it." ("Ship it." in primary), the intro (years counted from
     2020, stack keywords in the foreground colour), and "read the journal ↓" (to `#journal`) /
     "about me →". Right: fig. 1, `HeroTerminal` (`hero-terminal.tsx`), a small shell in the site
     tokens (muted panels in light, card in dark) with `Brackets`, a `// fig. 1 · terminal` title
     bar and a tmux-style status line (`insert` / `normal` in primary while focused, `posts 03/NN →`,
     the Phnom Penh clock in `ict`). It opens on `whoami` (name, role, based, a pinging "open to
     work" dot) and `posts 3`, rendered on the server so it needs no JS. A visitor can type `help`,
     `whoami`, `posts [n]` / `ls`, `open <n>`, `stack`, `projects`, `about`, `contact`,
     `theme [light|dark|system]`, `date`, `clear` (or Ctrl+L), `echo`, `sudo`, `exit`. A fish-style
     ghost completes the command (Tab, →, or the `tab ↹` button); an empty prompt cycles a hint
     (`hint-drop`); ↑/↓ walk the history. On a fine pointer the prompt takes focus on load unless
     something else has it. Lines too wide for the `whoami` cells slide to their end and back
     (`scroll-line`, paused on hover). At `lg` the terminal is as tall as the headline column and
     its screen scrolls; below that the screen is `h-60`. Along the foot, `StackMarquee`: the
     agents row, then the stack, the second just below the fold. Reduced motion: the first word
     stays, the ticker, marquee and scroll lines stop and scroll by hand, `TechField` is static and
     `JetGame` draws nothing.
  2. **Workflow** (`workflow.tsx`, `workflow-tree.tsx`, `workflow-stack.tsx`), in a full-width band with the content
     held to the 7xl column: `// workflow · me & my agent` and the section header "From idea to
     production with agents." with a "checkout my public skills ↗" button out to my agent skills on
     skills.pphat.me. Then "Me & My Agent" as a draggable tree of six stages and the agent's seven
     context folders. It zooms with its +/− / fit / reset controls or Ctrl/Cmd + wheel; a plain
     wheel always scrolls the page. It has no frame, background or title strip, just the agents row
     below. On first view the dot-grid background slides in, the header plays in and the flow
     builds itself card by card. While the section fills the screen the docks step aside
     (`DocksAway`, see Motion), and off screen its `flow-dash` is paused (`OffscreenPause`). Below
     `lg` the canvas can't fit and a drag surface would trap the page's swipe-scroll, so the same
     flow is one static column (`WorkflowStack`): 01 → 02, the folders in a 2-column `gap-px` grid
     (skills spans both) under a "writes" link, a dashed primary "reads" link into 03, then
     03 → 06 ✓ with `flow-dash` on the stems. Links sit on the cards' number boxes so the column
     reads as one spine; both views share the card faces (`StageFace`, `DocFace`).
  3. **Agents & stack** (`stack.tsx`): `// agents & stack` with the tool count, then a hairline grid
     of six cells (2 → `md` 3 → `lg` 6 across): agents first, in primary ("pair programmers"), then
     design, frontend, backend, data, ship, each with its note, logo + name rows and a huge faint
     group number. Hovering a cell lights `CellParticles` around the pointer, with more accent
     particles in the agents cell. At `2xl` (where the margin beside the 7xl column fits one) a
     column of the same logos runs down each edge of the band, drifting opposite ways, the
     section's full height (pause on hover, still under reduced motion).
  4. **Packages** (`packages.tsx`, `packages-data.ts`), a full-width band on plain paper with
     `SideRulers edges="top" follow`: `// packages` with its count, "Built for my work, shared with
     yours." and "Open-source tools on npm, jsr, github packages, docker hub and github actions.
     Versions are read live from each registry." (the registries listed from the data). Then one
     sheet with `Brackets` and a `TitleStrip` (`dwg pkg-001 · title parts list · parts NN ·
     registries NN`): a parts list, one row per package from the curated list. The columns are
     `no.` (primary), `package` (name and summary), `published on` (one link per registry: logo
     in its brand colour, registry name, the latest version or, where there is none to read, the
     kind of package, and `↗`) and `latest` (the newest release date). The hatched column header
     shows from `lg`; below it the cells stack beside the number. A primary check marks a release
     whose registry reports signed provenance, never set by hand. The list renders at once;
     versions, dates and checks are read live from npm, Docker Hub and JSR, refreshed twice a day
     and streamed in (`Suspense`). Rows slide in from the left (`.reveal-left`). From 1660px
     `ReleaseLogs` (`release-logs.tsx`) fills both margins with the real release history, newest
     first, as two logs on `LogDrum`s turning opposite ways: each drum is pinned to the window,
     turned by the page scroll and slowly on its own, and the line facing the reader is lit in
     primary. Decorative (aria-hidden).
  5. **Services** (`services.tsx`, `service-slides.tsx`), a full-width band: `// what i can do`
     and "Get it built, then get it found.", then one sheet per service ("Build website",
     "Improve SEO"). Each sheet has its number (primary) / count, title, summary and what the work
     covers as a ticked list, the "ask about this →" button (`/contact`) and a "details" link
     (`/services#id`), beside a sketch on a dot grid (`fig. NN`) in a macOS window. The website
     sketch is a wireframe the finished page sweeps over, then the page on a phone; the SEO sketch
     is a Google search where the bare result gains an icon, a title, a description and sitelinks
     and moves up past its neighbour. Scrolling draws the sketch and ticks the list off, `--p` set
     by `ServiceSlides`. In the `slides` variant (`lg`, at least 42.5rem tall, motion on) the
     section holds the screen, the sheets come in from the right over each other like slides, and
     tabs beside the headline (number and title, a primary progress bar) scroll to each one.
     Below that they are stacked cards, each drawn as it crosses the screen. Reduced motion: shown
     fully drawn and stacked.
  6. **Journal** (`topics.tsx`), in a 7xl column with `ContentRulers` (`#journal`): `// journal`
     with the total, the section header "Blogs from the build." with "What I learn designing and
     shipping interfaces, and a few stories from the road. Newest first." and an "all NN posts →"
     button. Then the latest four posts as cards in one framed hairline grid (1 → `md` 2 → `xl`
     4), each one link: a strip with its number (primary) and topic (first tag), the 16:9 cover
     with a day / month-year stamp over its lower edge, then title, three-line summary, two more
     tags, reading time and "read post ↗". Hover lights a primary bar across the top and scales
     the cover a little. Hatched cells close a short row; the foot reads "latest N of NN" and
     "read the archive →". When the API is down, a hatched offline panel shows instead.
  7. **Projects** (`projects.tsx`, `project-card.tsx`), its own full-width band with a top ruler:
     `// projects`, the section header "Things I've shipped." with "Products, tools and sites I've
     designed and built, from CLIs to client websites. Each one has a case study." and an "all NN
     projects →" button. Then nine projects as `ProjectCard`s in one framed hairline grid
     (1 → `md` 2 → `lg` 3 → `xl` 4), each one link, the journal card's sibling: a strip with its
     number and kind (`featured` in primary on the first), the cover, the main technology's logo
     stamped over its lower edge, then title, a two-line summary, tags and "case study ↗". Hover
     lights a primary bar across the top and scales the cover a little. The featured card spans
     two columns at `md`, 2 × 2 at `lg`, and at `xl` a row of its own, cover over three columns
     and text in the fourth; its cover crops from the right, so the title stays whole. Below `md`
     the featured card stays a card and the rest are compact rows (small screenshot, number, kind,
     title, two lines; no tags or "case study": the row is the link), so nine projects are one
     short scroll on a phone instead of nine screen-tall cards. The foot reads "N of NN" and "see
     every project →".
     At `lg` (with motion and JS, at least 36rem tall) `ProjectDeck` opens the section: one pinned
     sheet inside a ruler border (`SideRulers follow`, 8px outside each edge; the sides only with
     the rails), a 16:9 cover in colour beside a panel (number, kind, logo, title, summary, tags,
     case study and, at `xl`, an index of the five whose mark climbs to 01). Every project's cover
     drifts by around the sheet at 45% (a column each side from 1760px, else a row above and
     below), stopping under the pointer. The scroll wipes each cover up off the next, 05 → 01,
     behind a lit primary edge. Then the panel fades, the last title's and summary's letters drop
     away, and the cover shrinks onto the featured cell as the grid rises under it.
  8. **Experience** (`experience.tsx`, also on `/about`, under the profile sheet), in a 7xl column without rulers: the
     header "The road so far." with "From UI design and content to senior frontend, with Nintrea
     built alongside.", then an unframed roadmap that breaks out past the column
     (`lg:-mx-6 2xl:-mx-20`, see Breakouts): each role a milestone on one track, oldest first and
     evenly spaced (order, not scale). A stop is one box (accent border while current) holding its
     start year (with `now` while current), a small node on the track (lit in the accent while
     current), then title, company, dates and duration, and its stack as a row of up to five logo
     tiles (name as tooltip and for screen readers) and `+N`. While `OPEN_TO_WORK` (in
     `profile.ts`) is on, the track runs dashed to a last "next" stop (dashed accent box, "Your
     team, maybe?", "get in touch →") linking to `/contact`. Below `lg` it is vertical: the node
     sits in the stop's 28px left gutter, level with the year, and one line runs from node to node
     (lit from current roles, dashed into "next"); the duration moves to the right end of the year
     row so it scans down the column. Node and line hang on the stop (`<li>`), never inside the
     box: the box's reveal animates `translate`, which would make it their containing block and
     cut the line at each box. At `lg` the stops are a fixed 18rem, so the track is wider than the
     column, and `ScrollTrack` (`scroll-track.tsx`) slides it left as the page scrolls down; its
     edges fade it out (mask).

- **Services** (`/services`, `services/page.tsx`, `details.ts`; the services and their sketches
  come from `(home)/services.tsx`): breadcrumb, then a hero sheet on `CoverBackdrop` (project
  covers), title strip `dwg svc-000 · services · based phnom penh · utc+7`, status `open to work`
  while `OPEN_TO_WORK`. Left: `// services · what i can do`, "Get it built, **get it found.**" (the
  second line in the accent), the intro; right, at `lg`, `Readouts size="md"` (status, projects)
  and a primary "get in touch". Along the sheet's foot, the two services as `gap-px` tiles (two
  from `md`), each a link to its section: icon tile, name, one-line pitch, `↓`; hover draws an
  accent edge across the top, and from `xl` a huge faint number sits behind.
  - Then, in `ServiceSlides stacked` (never pinned; each sketch draws as it comes up the screen),
    one section per service, every other one mirrored: at `lg` a sticky 20rem column (an accent
    `01` tag with `service`, name, summary, `// pick this when` rows on accent squares, a primary
    "ask about this →"), beside a framed panel: the sketch on a dot grid over a dashed
    `fig. 01 · <note>` caption, a `gap-px` grid of the five parts (1 → `sm` 2 → `xl` 3; icon tile,
    `01.1`, name, text) closed by a hatched "Something else?" / "write to me →" cell, and a
    `with ·` row of tools (a logo where there is one).
  - `// how it goes` "From first message **to live.**": four steps (talk, plan, build, launch) on
    a line that fills in the accent as the page scrolls, each number box lighting as the line
    reaches it (across at `lg`, down the left below).
  - Last, `// work` "See it **before you ask.**" with "all NN projects →" and four `ProjectCard`s
    in a framed grid (`md` 2, `xl` 4). Blocks play in with `Reveal`; under reduced motion
    everything shows drawn.
- **Contact** (`/contact`): breadcrumb, then one sheet (`dwg ctc-000 · get in touch · based phnom
  penh · utc+7`, status `open to work` while `OPEN_TO_WORK`). Left: `// contact · inbox`, "Get in
  **touch.**", the intro, readouts (status, based, time, channels) and `// elsewhere`, the channels
  from `data/contact.json` as numbered rows (email first, `→`; profiles `↗`). Right: the
  `// message` panel (`contact-form.tsx`, `fields 04` in its strip): numbered mono labels, square
  fields capped at the API's limits, a `n / 5000` message counter, inline `✗` errors (focus goes to
  the first), an `error:` alert that takes focus, "or write to <email>" beside a primary "send
  message" (`sending…`). Once sent: `✓ delivered`, "Message **sent.**", where it went, and "send
  another" (secondary).
- **Sign in / create account** (`/login`, `/register`, `auth/auth-sheet.tsx`): breadcrumb, then one
  sheet (`dwg acc-001 · sign in` / `acc-002 · new reader`, `access readers`, status `secure`, still).
  Left: `// account · reader`, "Sign **in.**" / "Join **in.**", the intro, then readouts and a
  numbered list, both per mode (`COPY` in `auth-sheet.tsx`). Sign in: readouts access, methods
  03, verify 6-digit code, cost free, and `// with an account`, what an account is for (react,
  comment). Create account: readouts steps 02, verify email code, oauth 1 step, cost free, and
  `// how it works`, the email route as an `ol` (01 details → 02 verify → 03 join in; GitHub and
  Google skip 02). Right: the auth panel (`auth-form.tsx`), framed like the
  contact form: `// sign in` / `// create account` with a `step 01 / 02` counter; GitHub and Google as secondary (wipe)
  buttons, a dashed "or with email" rule, numbered square fields (register adds `01 name` and a
  `min 8 chars` aside on the password). The password field carries a `show` / `hide` toggle cell
  on its right edge, split off by a hairline (`aria-pressed`, "show password" to screen readers).
  On register, once typing starts, a strength meter sits under it: four `h-1` hairline cells and
  `strength <label>`. Advisory only (the API's one rule is 8+): 8+ chars, 12+, mixed case, and a
  digit or symbol each add a cell, `weak` → `fair` → `good` → `strong`; under 8 it is `short`
  (one cell, `destructive`). Cells are `foreground/60` through fair and the accent from good; the
  label is `aria-live="polite"` and the field's `aria-describedby`. Then a full-width primary `sign in →` / `create account →` (busy:
  `signing in…` / `creating…`) and `new here? create one →` / `have an account? sign in →` under a
  dashed rule; the switch keeps `?next=`. The code step (new accounts, or sign-ins not yet
  verified) swaps the panel (`// verify`, `step 02 / 02`): `✉ code sent`, "Check your **email.**",
  the notice, a large centred 6-digit field labelled `01 6-digit code` with a `0 / 6` counter in the
  label, "verify & continue" (`verifying…`) and `← back`. Errors are the contact
  form's `error:` alert and take focus. Source order is intro, panel, details, so on a phone the
  panel follows the intro; from `lg` it spans the right column (`lg:row-span-2`). Not indexed.
- **404** (`not-found.tsx`): one sheet (`dwg err-404 · page not found · sheet — / —`, status
  `missing`, still). Left: `// error · 404`, "Page not **found.**", a line of copy, then a terminal
  on the code surface (`missing-path.tsx`): `$ open /path ✗ 404`, and `$ find --closest` (a
  pulsing `searching…`, still under reduced motion) with the nearest real page as a link
  (`→ did you mean /projects/maskify ✓ open`) or `→ no close match; try the pages below`. The match
  is the nav pages, published projects and public posts (fetched once through `/api/projects` and
  `/api/articles`) within a quarter of the path's length in edits (at least 2), so typos and old
  routes (`/blogs/x` → `/posts/x`) find their page; the result is announced politely. Then "back
  home" (primary) and "read the journal" (secondary). Right: a huge faint `404` in the display
  face, readouts (code, status, section, closest) and `// where to next`, the nav pages from
  `data/menu.json` as numbered rows, the section the visitor was in marked `you were here` with an
  accent edge.
- **Index pages** (`/projects`, `/posts`): a hero sheet on `CoverBackdrop`, no breadcrumb. Title
  strip: `dwg prj-000 · project index · sheet 01 / 01`, status `shipped`, or `dwg pst-000 · journal
  index · sheet NN / NN`, status `NN published`. Left: `// work · index` "Projects" or
  `// writing · index` "Journal", then the intro. Right, at `lg`, a spec panel: `Readouts
  size="md"` (projects, tags, showing, updated / posts, topics, showing, latest), then
  `IndexSearch`. `TagFilter` runs along the foot. Below it, the framed hairline grid of tiles
  (1 → `md` 2 → `lg` 3), short rows closed with hatched fillers. Only the unfiltered first sheet
  leads with a featured tile: a project across 2 cells at `md` and 2 × 2 at `lg`, or the newest
  post across the whole row. On `/projects` the rest are `compact` rows below `md`. No match: a
  hatched `✗ 0 matches` "No projects found" / "No posts found" panel. Then a dashed foot line
  (`01–12 of 15 · matching "x" · tagged #y`) and the pager: `← prev · sheet 01 / 02 · next →` on
  `/projects`, `← newer · sheet 01 / 02 · older →` on `/posts`. From `2xl`, `/projects` hangs
  `GutterRuler` in the left gutter (see §5).
- **About** (`/about`, `about/page.tsx`, `about/profile.tsx`): breadcrumb, then the author profile
  sheet (`AboutProfile`, `#author`). Title strip: `dwg aut-001 · author profile · rev v2.0 · since
  <current role's start> · sheet 01 / 01`, status `open to work` while `OPEN_TO_WORK`. Fig. 1, the
  portrait (`ParticlePortrait`, see Motion), bracketed in a frame that breathes grey → accent while
  open to work (`active-frame`), captioned `fig. 1 · portrait`; it fills the first of four columns
  at `lg`. Beside it: `// about · profile`, "Sophat LEAT" (no accent), every social profile from
  `contact.json` as mono `icon handle` links, a two-paragraph bio, "get in touch" (primary) and
  "journal" (secondary, the wipe). Under both, a band of facts as a `dl` (stacked, `sm` 2 × 2, `lg`
  four across): now (role `@ company · since`), based in, career (`since <year>`, from
  `experience-data`), packages (`N published`, "see the list →" to `/#packages`). Along the sheet's
  foot, three photos as a `gap-px` row of numbered figures (`fig 02`–`fig 04 · place`, 4:5, 4:3
  from `sm`), grayscale until hovered. Below the sheet, the experience roadmap
  (`SectionExperience`), then the FAQ (`SectionFaq`: its framed `<details>` list under a drifting
  top ruler, between the `FaqRails` rails on the page's edges from `lg`; see §5).
- **Detail pages** (`/projects/[slug]`, `/posts/[slug]`): breadcrumb, then one header sheet.
  - Project: title strip (`dwg prj · type case study · read NN min`, status from the API, default
    `shipped`), `// case study`, the title (last word or dotted segment in the accent; it breaks at
    `.`, `-`, `_` and `/`), description and actions: live demo filled in the accent, source with
    the wipe, each a dashed `n/a` when missing. Beside them the readouts (status, sections,
    started, updated) and "Built by" (`CreditGroup`). Then the cover edge to edge (16:9, 21:9 from
    `md`) and the stack band: `stack · NN`, then stack and tags as chips that search `/projects`
    (logo, else `#`). Below, the `// contents` rail (scroll-spy, reading progress, back to top;
    `lg`), the write-up (or a hatched `// no write-up yet`), and prev/next cards with the
    neighbours' covers (`← previous` / `next →`, hatched when one is missing). A missing or broken
    cover falls back to `CoverFallback` (`cover.tsx`): a dot grid with accent corner ticks, the
    faint ស glyph (`BrandGlyph`) and `// <first tag>`.
  - Both: beside the rail (`lg`, when the write-up has sections), a `SideRulers edges="left"
    follow` fills the gap between the rail and the write-up (64px on projects, 56px on posts) for
    the write-up's full height, its ticks against the rail.
  - Post: title strip (`doc pst · journal entry · updated <date>`, status `published`), the cover
    edge to edge, a band of `#` tag cells (each a link to `/posts?tag=`), then the title (not
    accented; a Khmer title gets `lang="km"` and looser leading), description and credits
    (`credits.tsx`: Author(s), then Contributor(s) after a divider, as overlapping avatars with
    `+N`) on the left; on the right, readouts (published, updated, reading, sections) and a
    full-width secondary `edit post ↗` (the admin, new tab). Below, at `lg`, a `// contents` rail
    of numbered anchors only (no scroll-spy, progress or back to top), then the write-up,
    reactions and comments. The prev/next cards are mono slug cards without covers.
    `ViewTracker` records a read after 5s in view and draws nothing. Reactions (`rounded-full`
    emoji pills) and comments (`rounded-xl` cards, `rounded-full` buttons) still break §4's square
    corners; see Legacy (known drift).

## 7. Assets

- Brand logos live in `public/assets/brands/{stacks,design,deploy,ai,provider,office,ide,org}/`.
  `getSkill` looks only in `stacks`, `design`, `office`, `deploy`, `ai` and `provider`; the `org`
  PNGs are referenced by path (experience). Source SVGs are single-colour (`currentColor`) glyphs,
  48px wide, padded inside the viewBox on a faint `opacity="0.1"` badge with a pop-in `<style>`;
  the office logos are full colour (gradients).
- `scripts/generate-brands.mjs` packs every SVG without a gradient into one sprite,
  `public/assets/brand-sprite.svg?v=<hash>`, dropping the badge, the pop-in styles and `<title>`;
  gradient logos are served from their own file. The index is
  `src/shared/data/brands.generated.json` (the script runs before `dev` and `build`). Look them up
  with `getSkill(title, file?)` and draw them with `<BrandIcon icon={…} />` (`<svg><use>` for a
  sprite symbol, `<img>` for a file of its own); never inline the markup, each copy ships twice
  (HTML and React payload). After adding a logo, rerun the script.
- New logos: Simple Icons (CC0) where available, fitted into the badge format above.

## 8. Motion

Motion is functional and quiet: things that measure (rulers, readouts) move with scroll; things
that are live pulse or light in sequence; nothing bounces.

| Kind | What |
| --- | --- |
| Page | `page-enter`: the sheet plots in top-down (clip, blur, settle) on route change; `scroll-smooth` on `<html>`. |
| Shell | `nav-enter`, `dock-enter-right`: the rails slide in. They step aside (`html[data-docks="hidden"]`, set by `DocksAway`) while the workflow section fills the whole screen (top at or above the viewport's top, bottom at or below its bottom), and edge rulers take their place. |
| Build | Every home section below the hero plays in on first view (`Reveal` + `.reveal`, `--at` steps of 110ms): the `GroupHeading` rule and headline lines are plotted left → right (`.reveal-wipe`), then the intro and button rise in, then the section's items one after another: stack cells, package rows, service sheets, journal cards, project cards, roadmap stops. In a `gap-px` grid the cell's content moves, never the cell, so the hairlines stay put. Hidden only once JS marks it pending, so nothing is lost without JS. The workflow's dot-grid background slides in from the left (`.reveal-slide`, 1.1s) behind its cards. The packages' rows each play in on their own as they scroll into view, their content sliding in 64px from the left (`.reveal-left`, 0.7s). In the workflow, `wf-build` / `wf-build-line`: the first time the workflow canvas is a third in view (the stacked column below `lg`: a tenth, 90ms apart), the flow builds itself along the work: 01, its link, 02, the writes rail, each folder in turn, the reads rail, then 03 → 06 with their links, 120ms apart (cards slide in 64px from the left and fade in, links fade). Instant under reduced motion. |
| Ambient | `animate-pulse` status squares; `animate-ping` on the hero terminal's status dot; `active-frame` (portrait frame breathes grey → accent while open to work); `node-light` / `flow-dash` on the workflow tree; `marquee`, `marquee-y` rows, including the `CoverBackdrop` cover rows and the `/about` FAQ's question tapes (up on the left, down on the right); the FAQ's top ruler drifts on its own (`SideRulers scroll flip`); the hero's `StackMarquee` rows and `PostTicker`; the packages' `LogDrum`s; the hero's `JetGame` canvas (fine pointer only). |
| Scroll-driven | `ContentRulers`, `SideRulers follow`, the `/about` FAQ rails' rulers (left tape down, right tape up), the scroll-to-top progress; `ScrollTrack` holds the experience roadmap at its start until the whole roadmap is in view, then slides it left as its top rises to 12% of the viewport height (`lg` only; under reduced motion it holds still and scrolls by hand). `ProjectDeck` wipes through the first five projects at 55% of a screen each: the scroll picks the project and the cover glides there on a spring without bounce, its edge lifting a little towards the next as a hint, so it never stops halfway; the index jumps to a project, then, after a short rest on 01, the cover drops to meet the rising grid and docks on it. While the covers wipe the wheel is paced (`pace-wheel.ts`): a project takes at least 0.4s to go by, and the keyboard, scrollbar, touch and links stay free; without room or motion it isn't there. |
| Text | `scroll-line` (overlong terminal lines slide to their end and back); `word-in` / `word-out` and `hint-drop` in the hero. |
| Hover | Fills wipe in from the left with the text inverting; cells take `bg-muted/25`; list items go `muted-foreground` → `foreground`. The stack cells also light a particle field around the pointer (`cell-particles.tsx`): square dots on a 12px grid that drift out and twinkle, a few in the accent (more in the agents cell), and fade back as a trail; mouse and pen only, drawn only while something is lit. |
| Portrait | `particle-portrait.tsx`: a canvas over the photo. Hover runs a particle brush that uncovers a second photo in colour around the pointer, leaving a fading trail; click / Enter / Space ripples the whole portrait over from the click point and back. It is a toggle button (`aria-pressed`). |

**Reduced motion is required.** Every animation must stop or hold under
`prefers-reduced-motion: reduce`: CSS ones in the `@media (prefers-reduced-motion: reduce)` block
at the end of `globals.css` or with a `motion-reduce:` variant on the element (the rails'
`nav-enter` / `dock-enter-right`, pulses, hover wipes), JS ones by checking `matchMedia`. Drifting
rulers hold still; `SideRulers follow` still moves with the scroll, like the page under it.
Horizontal marquees and scrolling lines become scrollable; vertical tapes (`marquee-y`) hold
still. The index heroes' cover rows hold still, the portrait frame holds on the accent,
`TechField` goes static and `JetGame` draws nothing. The portrait's particles change colour
without flying, the stack cells' particles light without drifting, the workflow header and flow
show at once, and the experience roadmap scrolls by hand.

Run canvas / rAF loops only while on screen and the tab is visible, and leave the frames to the
page while it scrolls (`watchScrolling`, `tech/while-still.ts`), as `TechField` does. Easing
for entrances: `cubic-bezier(0.16, 1, 0.3, 1)`.

## 9. Accessibility

- Text meets 4.5:1 in both themes. Faint numerals and rulers are decorative and `aria-hidden`.
- Real links and buttons. External links get `target="_blank" rel="noopener noreferrer"`.
- Sections carry `aria-labelledby`; lists of logos and agents carry `aria-label`.
- Icon-only controls get an `aria-label`; decorative SVGs get `aria-hidden`.
- Disclosures (the phone menu) are a real `button` with `aria-expanded` / `aria-controls`; the
  panel's links leave the tab order while it is closed. The current page carries `aria-current`.

## 10. Adding something new

1. Build it from the sheet parts above before writing new chrome.
2. Mono uppercase labels, display face only for big headlines and values, sans for reading.
3. One accent, hairline borders, square corners.
4. New animation: make it mean something (measure, live state, feedback) and add its
   reduced-motion rule.
5. New external image, font or script host: add it to `images.remotePatterns` /
   `security-headers.mjs` (see `AGENTS.md`).

## 11. Legacy

The previous design's components (rainbow and border-beam effects, sparkles, flip words, blur
fades, grid patterns, the magnetic area, the old experience and article cards) were removed once
every page became a sheet; build from the parts above instead.

Still in the tree, unused, to delete: `ui/title.tsx` (the gradient title), `background/index.tsx`
and `background/gradient-line.tsx`, `ui/skills.tsx` + `ui/carousel.tsx` (the embla logo carousel,
the only user of the `icons/` stack logos), `icons/moon.tsx`, `icons/sun.tsx`,
`ui/avatar-circles.tsx`, `ui/card.tsx`, `ui/label.tsx`, `ui/table.tsx`, and `ui/sidebar.tsx` (the
only user of `ui/sheet`, `ui/tooltip`, `ui/skeleton`, `ui/separator`, `ui/input` and `ui/button`).
With them go `embla-carousel-*`, `@radix-ui/react-{dialog,tooltip,label,separator,slot}` and
`recharts` (imported nowhere), `src/shared/data/experience-data.ts` (a copy of
`app/(home)/experience-data.ts`) and the `@property --tw-gradient-from` rule in `globals.css`.

Known drift from the rules above, to fix in code:

- The route progress bar is a hard-coded `#fffd00` (`progress-bar-provider.tsx`), a second hue:
  it should be the accent.
- Post reactions are `rounded-full` emoji pills and comments use `rounded-xl` cards, notice and
  textarea with `rounded-full` buttons (`posts/[slug]/reactions.tsx`, `comments.tsx`,
  `ui/textarea.tsx`): square them.
- A few external links carry `rel="noreferrer"` without `noopener` (`footer.tsx`, `Header.tsx`).
- Not held under reduced motion: `ScrollToTop`'s smooth scroll and show / hide, the phone menu
  button's bars, and `Spinner` (`ui/loading.tsx`, `spinner-bars-animation` / `animate-spin`).
- The phone menu's strip counts `05 routes` over six rows (`Header.tsx`), and `/projects`' title
  strip always reads `sheet 01 / 01` (`projects/hero.tsx`).

`framer-motion` is left only in `icons/copy` (the code block's copy button); drop the dependency
once that is rewritten.
