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
- **Page titles** (index and detail heroes) are display face too, sized with a clamp. A title
  that is one long token (`pphat.netlify.app`) breaks only after `.` `-` `_` `/` (`<wbr>`), never
  mid-word.
- **Khmer**: Bitcount and JetBrains Mono have no Khmer, so display text falls to Kdam Thmor Pro
  and mono/sans to Kantumruy Pro. A Khmer title gets `lang="km"` and taller leading (`1.4`, or
  `leading-normal` in a tile) for the stacked vowels and subscripts.
- **Write-ups** (`MarkdownRenderer`): h1/h2 in the display face (uppercase, ~22–26px), h3–h6 in
  mono uppercase, lists in mono, paragraphs in sans.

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

- **Square corners.** No rounded cards or buttons, no shadows or gradient washes;
  `rounded-full` only for status dots. The one wash is the index heroes' backdrop
  (`CoverBackdrop`): a faint accent glow behind the sheet, never on it.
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
| `Readouts` | Lettered title block (A, B, C…) with a value and a note. `size`: `lg` (display face, the default), `md` (compact mono, for a hero's side panel), `sm` (sans). |
| `Tag` | Small bordered mono tag. |
| `LABEL` | The label class string. |
| `SideRulers` | Numbered rulers on a section's edges (tick every 24px, labelled major every 96px): static, `scroll` (drifting tape; with `flip` the tape turns around while the page scrolls down), or `follow` (tied to page scroll, the labels reading the scroll position in px; left/right edges move up and top/bottom edges slide left as the page scrolls down). |
| `ContentRulers` | Sticky rulers either side of the 7xl content column, driven by scroll (`2xl` only, where the margin clears the rails). |
| `TitleColumn` | A sticky strip of names in vertical display type (`./ name`, bold mono, faint) strung on one hairline, looping up (or down with `reverse`) on `marquee-y`. Decorative. The `/about` FAQ rails (`FaqRails`) draw their question tapes in this look. |
| `TechField` | Hero backdrop: blueprint grid, pointer crosshair and readout, flashing cells, rulers. |
| `StackMarquee` | Scrolling rows of logo chips (the hero's stack rows); pause on hover. |

Home-page client helpers in `src/app/(home)/`, for motion that needs the DOM:

| Part | What it is |
| --- | --- |
| `Reveal` | Wraps a section's content and plays its `.reveal` children in (each at its `--at` step, `at(n)` from `reveal-at.ts`) the first time its top is 15% of the screen into view. Renders visible; hides only once mounted. Every home section below the hero uses it. |
| `DocksAway` | Empty marker inside a section: sets `html[data-docks="hidden"]` while that section fills the screen. |
| `ScrollTrack` | Holds a wide track at its start, then slides it left with page scroll (`lg`, the experience roadmap). |
| `CellParticles` | Hover particle field behind a grid cell; the cell needs `relative isolate`. |

Shared list cells in `src/shared/components/ui/`: `PostTile` / `PostGrid` with `PostFillers` (the
`/posts` index: every tile leads with its 16:9 cover, hatched when there is none; the `featured`
latest post spans the row with the cover beside the text) and `ProjectTile` (screenshot cell,
optional `featured` 2 × 2, optional `compact`: a row below `md` with a small screenshot on the
left, one tag, title and two lines, the card from `md`; both users pass it) with `ProjectFillers` (hatched cells that close the last row), used by
the home projects band and the `/projects` index.

Index-page parts, shared by `/projects` and `/posts` (`src/shared/components/ui/`, tag logic in
`src/shared/libs/tags.ts`):

| Part | What it is |
| --- | --- |
| `IndexSearch` | `$ find` box (client): writes `?q=` after 300ms, keeps the tag, drops the page. |
| `TagFilter` | Full-width band across the hero's foot: `// filter`, `all NN`, then every tag (logo or `#`, count) most used first, the selected one inverted. Links to `?tag=<key>`; selecting it again clears it. |
| `TagRail` | The band's scroller (client): touch and trackpad scroll natively; a mouse can drag it (a drag never fires the link), the wheel turns it sideways while it can move, ← → buttons step it; edges fade only where there is more; the selected tag scrolls into view. |
| `tallyTags` / `tagKey` | Tags counted over the whole catalogue, spellings merged (`TailwindCSS`, `Tailwind CSS` → `tailwindcss`), each shown in its most used spelling. The API ignores its own `tags` filter, so pages filter here. |
| `CoverBackdrop` | Index-hero backdrop: the covers in two full-bleed rows drifting opposite ways (~16s a cover; a short list repeats to 8 a row so it loops clean), grayscale at 12% (16% dark), fading out top and bottom, an accent glow, and a `SideRulers` tape along the top. Render it first in a `relative isolate` wrapper; the hero sheet on it stays solid. Decorative (`aria-hidden`). |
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
- **Logo cell**: trusted inline SVG with its faint badge hidden (`[&_[opacity='0.1']]:hidden`),
  a monogram square when there's no logo.

## 6. Layout

- **Shell:** `Header`, a left nav rail and `RightDock`. The rails dock on screens at least 42.5rem
  tall and 48rem wide (the `dock:` variant); elsewhere the nav is a top bar. Portrait phones are tall
  enough to dock but too narrow: two 3rem rails would take a quarter of the width, hence the width
  test. Below `md` the bar spans the screen (`left-3 right-3`) and folds the links into a menu
  button: two bars that cross into an ×, then the current page's number (accent) and label, or
  "Menu" off the index. It drops a sheet the bar's width, as tall as its contents (capped to the
  screen, scrolling past it; no filler): a dashed `// index · pphat.me/<path>` strip with the
  route count, then one row per page numbered as on the rails (01–05, big uppercase label, a
  one-word note), the current one marked `● here` with an accent bar on its left edge, rows
  playing in one after another; then a strip of three cells: theme, GitHub ↗, RSS. Following a
  link, Escape or a press outside closes it, and the page holds still while it is open. The
  account menu stays in the bar. From `md` up an undocked screen (short) has the
  full bar: five links, theme, GitHub, RSS, account.
  The footer carries a `SideRulers edges="top" scroll`.
- **Account menu** (`layouts/account-menu.tsx`): signed out, a "Sign in" link (`07 sign in` on
  the dock). Signed in, a square avatar in a hairline frame (photo, or mono initials on a
  primary tint) whose border turns accent on hover and while open; on the dock it carries the
  rail's `07` and is turned back upright (`rail`), and its menu opens beside the rail rather
  than below. The menu is a small sheet: square, `border-border`, a dashed `// reader` strip
  with the role as a square tag (accent for admin), the avatar, name and email, then mono
  uppercase rows on square hairline icon tiles (read posts, dashboard for admins, theme as a
  three-cell `gap-px` switch) and a destructive "Sign out" row across the foot.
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
  1. **Hero**: terminal, rotating words, stack marquees, over `TechField`.
  2. **Workflow** (`workflow.tsx`, `workflow-tree.tsx`, `workflow-stack.tsx`), in a full-width band with the content
     held to the 7xl column: the section header "From idea to production with agents." with a
     button out to my public agent skills on skills.pphat.me, then "Me & My Agent" as a
     draggable, zoomable tree of six stages and the agent's seven context folders, with no frame,
     background or title strip, just the agents row below. On first view the header plays in and
     the flow builds itself card by card; while the section fills the screen the docks step
     aside (see Motion). Below `lg` the canvas can't fit and a drag surface would trap the
     page's swipe-scroll, so the same flow is one static column (`WorkflowStack`): 01 → 02,
     the folders in a 2-column `gap-px` grid (skills spans both) under a "writes" link, a dashed
     primary "reads" link into 03, then 03 → 06 ✓ with `flow-dash` on the stems. Links sit on
     the cards' number boxes so the column reads as one spine; both views share the card faces
     (`StageFace`, `DocFace`).
  3. **Agents & stack** (`stack.tsx`): a six-column hairline grid (agents first, in primary, then
     design, frontend, backend, data, ship), logo + name rows, huge faint group number. At
     `2xl` (where the margin beside the 7xl column fits one) a column of the same logos runs down
     each edge of the band, drifting opposite ways, the section's full height (pause on hover, still under reduced motion).
  4. **About me** (`about.tsx`, `profile.tsx`): `SideRulers edges="top" follow`, a sticky intro
     column, and the author sheet (`DWG AUT-001`): particle portrait, name, socials, summary, the
     "more about me" / "get in touch" actions, and `// packages` (`packages.tsx`): the
     curated list in `packages-data.ts` (npm, GitHub containers, Docker Hub, GitHub actions, JSR), one
     group per registry under a hatched heading with its count, in two hairline columns: name,
     summary, version and date. A primary check
     marks a release whose registry reports signed provenance, never set by hand. Versions and
     checks are read live from npm, Docker Hub and JSR, refreshed twice a day and streamed in.
  5. **Journal** (`topics.tsx`), in a 7xl column with `ContentRulers`: the section header
     "Blogs from the build." with an "all posts" button, topic chips that search `/posts`, and
     the latest five posts as dated entries in one framed list: a big day and month/year on the
     left, then title, two-line summary, topic and reading time.
  6. **Projects** (`projects.tsx`), its own full-width band with a top ruler: the section header
     "Things I've shipped." with an "all projects" button, then a hairline grid of screenshot
     cards, greyscale and dimmed until hovered, the first one featured across 2 × 2 cells, each
     with tags, title, a two-line summary and a "case study" link. Below `md` the featured card
     stays a card and the rest are `compact` rows (no "case study" line: the row is the link), so
     nine projects are one short scroll on a phone instead of nine screen-tall cards.
     At `lg` (with motion and JS) `ProjectDeck` opens the section: one pinned sheet inside a ruler border
     (`SideRulers follow`, 8px outside each edge; the sides only with the rails), a 16:9
     cover in colour beside a panel (number, title, summary, case study, and an index of the five
     whose mark climbs to 01). The scroll wipes each cover up off the next, 05 → 01, behind a lit
     primary edge; then the panel fades and the cover shrinks onto the featured cell as the grid
     rises under it. Featured covers crop from the right, so their title stays whole.
  7. **Experience** (`experience.tsx`, also on `/about`, under the profile sheet), in a 7xl column without rulers: the
     header "The road so far.", then an unframed roadmap that breaks out past the column
     (`lg:-mx-6 2xl:-mx-20`, see Breakouts): each role a milestone on one track, oldest first and
     evenly spaced (order, not scale). A stop is one box (accent border while current) holding its
     start year (with `now` while current), a small node on the track (lit in the accent while
     current), then title, company, dates and duration, and its stack as a row of up to five logo
     tiles (name as tooltip and for screen readers) and `+N`. While `OPEN_TO_WORK` (in
     `profile.tsx`) is on, the track runs dashed to a last "next" stop (dashed accent box) linking
     to `/contact`. Below `lg` it is vertical: the node sits in the stop's 28px left gutter, level
     with the year, and one line runs from node to node (lit from current roles, dashed into
     "next"); the duration moves to the right end of the year row so it scans down the column.
     Node and line hang on the stop (`<li>`), never inside the box: the box's reveal animates
     `translate`, which would make it their containing block and cut the line at each box. At `lg` the stops are a fixed
     18rem, so the track is wider than the column, and `ScrollTrack` (`scroll-track.tsx`) slides
     it left as the page scrolls down; its edges fade it out (mask).

- **Contact** (`/contact`): breadcrumb, then one sheet (`dwg ctc-000 · get in touch · based phnom
  penh · utc+7`, open to work). Left: `// contact · inbox`, "Get in **touch.**", the intro, readouts
  (status, based, time, channels) and `// elsewhere`, the channels from `data/contact.json` as
  numbered rows (email first, `→`; profiles `↗`). Right: the `// message` panel
  (`contact-form.tsx`): numbered mono labels, square fields capped at the API's limits, a message
  counter, inline `✗` errors (focus goes to the first), an `error:` alert that takes focus, a
  primary "send message"; once sent, "Message **sent.**" and "send another".
- **Sign in / create account** (`/login`, `/register`, `auth/auth-sheet.tsx`): breadcrumb, then one
  sheet (`dwg acc-001 · sign in` / `acc-002 · new reader`, `access readers`, status `secure`, still).
  Left: `// account · reader`, "Sign **in.**" / "Join **in.**", the intro, then readouts and a
  numbered list, both per mode (`COPY` in `auth-sheet.tsx`). Sign in: readouts access, methods
  03, verify 6-digit code, cost free, and `// with an account`, what an account is for (react,
  comment). Create account: readouts steps 02, verify email code, oauth 1 step, cost free, and
  `// how it works`, the email route as an `ol` (01 details → 02 verify → 03 join in; GitHub and
  Google skip 02). Right: the auth panel (`auth-form.tsx`), framed like the
  contact form: `// sign in` with a `step 01 / 02` counter; GitHub and Google as secondary (wipe)
  buttons, a dashed "or with email" rule, numbered square fields (register adds `01 name` and a
  `min 8 chars` aside on the password). The password field carries a `show` / `hide` toggle cell
  on its right edge, split off by a hairline (`aria-pressed`, "show password" to screen readers).
  On register, once typing starts, a strength meter sits under it: four `h-1` hairline cells and
  `strength <label>`. Advisory only (the API's one rule is 8+): 8+ chars, 12+, mixed case, and a
  digit or symbol each add a cell, `weak` → `fair` → `good` → `strong`; under 8 it is `short`
  (one cell, `destructive`). Cells are `foreground/60` through fair and the accent from good; the
  label is `aria-live="polite"` and the field's `aria-describedby`. Then a full-width primary `sign in →` (busy: `signing in…`) and
  `new here? create one →` under a dashed rule. The code step (new accounts, or sign-ins not yet
  verified) swaps the panel: `✉ code sent`, "Check your **email.**", the notice, a large centred
  6-digit field with a `0 / 6` counter, "verify & continue" and `← back`. Errors are the contact
  form's `error:` alert and take focus. Source order is intro, panel, details, so on a phone the
  panel follows the intro; from `lg` it spans the right column (`lg:row-span-2`). Not indexed.
- **404** (`not-found.tsx`): one sheet (`dwg err-404 · page not found`, status `missing`, still).
  Left: `// error · 404`, "Page not **found.**", a line of copy, then a terminal on the code
  surface (`missing-path.tsx`): `$ open /path ✗ 404`, and `$ find --closest` with the nearest real
  page as a link (`→ did you mean /projects/maskify ✓ open`) or `no close match`. The match is the
  nav pages, published projects and public posts (fetched once through `/api/projects` and
  `/api/articles`) within a quarter of the path's length in edits (at least 2), so typos and old
  routes (`/blogs/x` → `/posts/x`) find their page; the result is announced politely. Then "back
  home" (primary) and "read the journal" (secondary). Right: a huge faint `404` in the display
  face, readouts (code, status, section, closest) and `// where to next`, the nav pages from
  `data/menu.json` as numbered rows, the section the visitor was in marked `you were here`.
- **Index pages** (`/projects`, `/posts`): a hero sheet on `CoverBackdrop`: title strip, then the
  title and intro on the left and a spec panel on the right at `lg` (`Readouts size="md"`:
  total, tags, showing, latest/updated; then `IndexSearch`), with `TagFilter` along the foot. Below
  it, the hairline grid of tiles (first featured on the unfiltered first sheet; on `/projects`
  the rest are `compact` rows below `md`, as on the home band), a dashed foot
  line (`01–12 of 15 · matching "x" · tagged #y`) and `← prev · sheet 01 / 02 · next →`.
- **About** (`/about`): breadcrumb, then one sheet: title strip (`dwg aut-000 · about me · based
  phnom penh`, status `open to work` while `OPEN_TO_WORK`), `// about · profile`, "About **me.**"
  (`me.` in the accent), the names in a mono line, a two-paragraph intro; a spec panel at `lg`
  (`Readouts size="md"`: role, at, based, since; role and since come from the work log in
  `experience-data`), then "get in touch" (primary) and "journal" (secondary, the wipe). Along the
  sheet's foot, three photos as a `gap-px` row of numbered figures (`fig 01 · place`), grayscale
  until hovered. Below the sheet, the experience roadmap (`SectionExperience`), then the FAQ
  (`SectionFaq`: its framed `<details>` list under a drifting top ruler, between the `FaqRails`
  rails on the page's edges from `lg`; see §5).
- **Detail pages** (`/projects/[slug]`, `/posts/[slug]`): breadcrumb, then one header sheet.
  - Project: title strip (`dwg · type · read NN min · status`), `// case study`, the title (last
    word or dotted segment in the accent), description and actions (live demo filled, source
    with the wipe, a dashed `n/a` when missing), readouts and "Built by" beside them; then the
    cover edge to edge and the stack band (stack, then tags; logo or `#`). Below, the
    `// contents` rail (scroll-spy, reading progress, back to top; `lg`), the write-up, and
    prev/next cards with the neighbours' covers.
  - Both: beside the rail (`lg`, when the write-up has sections), a `SideRulers edges="left"
    follow` fills the gap between the rail and the write-up (64px on projects, 56px on posts) for
    the write-up's full height, its ticks against the rail.
  - Post: title strip, the cover edge to edge, a band of `#` tag cells, then the title,
    description and credits on the left and readouts plus a full-width `edit post ↗` on the
    right; below, `// contents`, the write-up, reactions and comments.

## 7. Assets

- Brand logos live in `public/assets/brands/{stacks,design,deploy,ai,provider,office}/`:
  single-colour (`currentColor`) glyphs centred in a 48px viewBox on a faint `opacity="0.1"`
  badge, with a short pop-in animation.
- `scripts/generate-brands.mjs` packs them into one sprite, `public/assets/brand-sprite.svg`, indexed
  by `src/shared/data/brands.generated.json` (it runs before `dev` and `build`). Look them up with
  `getSkill(title, file?)` and draw them with `<BrandIcon icon={…} />`; never inline the markup,
  each copy ships twice (HTML and React payload). After adding a logo, rerun the script.
- New logos: Simple Icons (CC0) where available, fitted into the badge format above.

## 8. Motion

Motion is functional and quiet: things that measure (rulers, readouts) move with scroll; things
that are live pulse or light in sequence; nothing bounces.

| Kind | What |
| --- | --- |
| Page | `page-enter`: the sheet plots in top-down (clip, blur, settle) on route change; `scroll-smooth` on `<html>`. |
| Shell | `nav-enter`, `dock-enter-right`: the rails slide in. They step aside (`html[data-docks="hidden"]`, set by `DocksAway`) while the workflow section fills the whole screen (top at or above the viewport's top, bottom at or below its bottom), and edge rulers take their place. |
| Build | Every home section below the hero plays in on first view (`Reveal` + `.reveal`, `--at` steps of 110ms): the `GroupHeading` rule and headline lines are plotted left → right (`.reveal-wipe`), then the intro, button and topic chips rise in, then the section's items one after another: stack cells, the author sheet, journal rows, project cards, roadmap stops. In a `gap-px` grid the cell's content moves, never the cell, so the hairlines stay put. Hidden only once JS marks it pending, so nothing is lost without JS. The workflow's dot-grid background slides in from the left (`.reveal-slide`, 1.1s) behind its cards. The author sheet's package groups each play in on their own as they scroll into view: the registry name is plotted, then the cells' content slides in 64px from the left (`.reveal-left`, 0.7s). In the workflow, `wf-build` / `wf-build-line`: the first time the workflow canvas is a third in view (the stacked column below `lg`: a tenth, 90ms apart), the flow builds itself along the work: 01, its link, 02, the writes rail, each folder in turn, the reads rail, then 03 → 06 with their links, 120ms apart (cards slide in 64px from the left and fade in, links fade). Instant under reduced motion. |
| Ambient | `animate-pulse` status squares; `active-frame` (portrait frame breathes grey → accent while open to work); `node-light` / `flow-dash` on the workflow tree; `marquee`, `marquee-y` rows, including the `CoverBackdrop` cover rows and the `/about` FAQ's question tapes (up on the left, down on the right); the FAQ's top ruler drifts on its own (`SideRulers scroll flip`). |
| Scroll-driven | `ContentRulers`, `SideRulers follow`, the `/about` FAQ rails' rulers (left tape down, right tape up), the scroll-to-top progress; `ScrollTrack` holds the experience roadmap at its start until the whole roadmap is in view, then slides it left as its top rises to 12% of the viewport height (`lg` only; under reduced motion it holds still and scrolls by hand). `ProjectDeck` wipes through the first five projects at 55% of a screen each: the scroll picks the project and the cover glides there on a spring without bounce, its edge lifting a little towards the next as a hint, so it never stops halfway; the index jumps to a project, then, after a short rest on 01, the cover drops to meet the rising grid and docks on it. While the covers wipe the wheel is paced (`pace-wheel.ts`): a project takes at least 0.4s to go by, and the keyboard, scrollbar, touch and links stay free; without room or motion it isn't there. |
| Text | `scroll-line` (overlong terminal lines slide to their end and back); `word-in` / `word-out` and `hint-drop` in the hero. |
| Hover | Fills wipe in from the left with the text inverting; cells take `bg-muted/25`; list items go `muted-foreground` → `foreground`. The stack cells also light a particle field around the pointer (`cell-particles.tsx`): square dots on a 12px grid that drift out and twinkle, a few in the accent (more in the agents cell), and fade back as a trail; mouse and pen only, drawn only while something is lit. |
| Portrait | `particle-portrait.tsx`: a canvas over the photo. Hover runs a particle brush that uncovers a second photo in colour around the pointer, leaving a fading trail; click / Enter / Space ripples the whole portrait over from the click point and back. It is a toggle button (`aria-pressed`). |

**Reduced motion is required.** Every animation must stop or hold under
`prefers-reduced-motion: reduce`: CSS ones in the `@media (prefers-reduced-motion: reduce)` block
at the end of `globals.css`, JS ones by checking `matchMedia`. Rulers hold still, marquees and
scrolling lines become scrollable, the index heroes' cover rows hold still, the portrait frame holds on the accent, `TechField` goes static,
the portrait's particles change colour without flying, the stack cells' particles light without
drifting, the workflow header and flow show at once, and the experience roadmap scrolls by hand.

Run canvas / rAF loops only while on screen and the tab is visible (as `TechField` does). Easing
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

The previous design's components (gradient titles, rainbow and border-beam effects, sparkles,
flip words, blur fades, grid patterns, the magnetic area, the old experience and article cards)
were removed once every page became a sheet; build from the parts above instead.

`framer-motion` is left only in `icons/copy` (the code block's copy button); drop the dependency
once that is rewritten.
