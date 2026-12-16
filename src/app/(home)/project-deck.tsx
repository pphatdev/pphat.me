"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { PostCoverImage } from "@/app/projects/[slug]/cover";
import { Brackets } from "@/shared/components/tech/Brackets";
import { SideRulers } from "@/shared/components/tech/SideRulers";
import { BrandIcon } from "@/shared/components/ui/brand-icon";
import { paceWheel } from "./pace-wheel";

/** Scroll (share of the viewport height) spent on each project before the next one is uncovered. */
const STEP = 0.55;
/** The last project rests for less, in steps after it is picked: the grid is what comes next. */
const LAST_REST = 0.2;
/** The grid waits this far (px) under the sheet, clear of its ruler, when the trip to it starts. */
const BELOW = 56;
/** How briskly a cover glides to its place: a spring without bounce, settled in about half a second. */
const SPRING = 12;
/** Scrolling towards the next project lifts the cover's edge by up to this share, as a hint. */
const PEEK = 0.07;
/** The least time (s) a project takes to go by under the wheel, however hard it is spun. */
const MIN_SECONDS = 0.4;
/** Room (px) kept in the stage above and below the sheet. */
const ROOM = 128;
/** The sheet's hairline: the frame sits just inside it. */
const LINE = 1;
/** Least width (px) of the panel beside the frame. */
const PANEL = 320;
/** The last project's letters are all down this far (share) along the trip to the grid. */
const FALLEN = 0.75;
/** How much of the fall goes by before the last letter lets go: the rest is each letter's own drop. */
const STAGGER = 0.5;
/** How far a letter drops, as a share of the viewport height. */
const DROP = 0.55;
/** The grid's first cells settle over this stretch (shares) of the trip, from this far (px): the featured one from above, the others from below. */
const SETTLE = [0.35, 1] as const;
const SETTLE_FROM = 48;
/** A cell part further down the page settles as it rises through this share of the viewport instead. */
const SETTLE_IN = 0.25;
/** The frame is cropped to the cell's shape by this point (share) of the trip, clear of the cells beside it. */
const CROPPED = 0.7;
/** The covers' own shape, so the frame shows them whole. */
const RATIO = 16 / 9;

const pad2 = (n: number) => String(n).padStart(2, "0");
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ramp = (n: number, from: number, to: number) => clamp((n - from) / (to - from));
/**
 * Where the deck should rest for a scroll position, both counted in projects: on the nearest
 * one, its edge lifting once the scroll is well on its way to the next.
 */
function restAt(position: number) {
    const nearest = Math.round(position);
    return nearest + PEEK * ramp(position - nearest, 0.15, 0.5);
}
/** Scroll, in steps, from the sheet pinning until it lets go, for `count` projects. */
const pinned = (count: number) => count - 1.5 + LAST_REST;
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Layout position in the page, ignoring transforms (the grid may still be playing in). */
function pageOffset(el: HTMLElement) {
    let x = 0;
    let y = 0;
    for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) {
        x += node.offsetLeft + (node === el ? 0 : node.clientLeft);
        y += node.offsetTop + (node === el ? 0 : node.clientTop);
    }
    return { x, y };
}

/** The characters of a text as they are read; Khmer stays in whole words, its letters stack. */
function characters(text: string) {
    const granularity = /[\u1780-\u17ff]/.test(text) ? "word" : "grapheme";
    return [...new Intl.Segmenter(undefined, { granularity }).segment(text)];
}

/**
 * Copies of every visible character of `texts`, each laid over its original in `layer`, so they
 * can move on their own (the originals sit in clipped boxes). `data-fall` names the copy's colour.
 */
function spell(layer: HTMLElement, note: HTMLElement, texts: HTMLElement[]) {
    const noteBox = note.getBoundingClientRect();
    const at = pageOffset(note);
    const origin = pageOffset(layer);
    const range = document.createRange();
    const letters: HTMLElement[] = [];
    for (const text of texts) {
        const node = text.firstChild;
        if (!(node instanceof Text)) continue;
        const bounds = text.getBoundingClientRect();
        const { font, letterSpacing } = getComputedStyle(text);
        for (const { segment, index } of characters(node.data)) {
            if (!segment.trim()) continue;
            range.setStart(node, index);
            range.setEnd(node, index + segment.length);
            const rect = range.getBoundingClientRect();
            // past the last line shown (`line-clamp`)
            if (!rect.width || rect.bottom > bounds.bottom + 4 || rect.right > bounds.right + 1) continue;
            const letter = document.createElement("span");
            letter.textContent = segment;
            letter.className = `absolute whitespace-pre ${text.dataset.fall}`;
            Object.assign(letter.style, {
                font,
                letterSpacing,
                lineHeight: `${rect.height}px`,
                left: `${rect.left - noteBox.left + at.x - origin.x}px`,
                top: `${rect.top - noteBox.top + at.y - origin.y}px`,
            });
            letters.push(letter);
        }
    }
    layer.replaceChildren(...letters);
    // the order they fall in: the bottom line first, so no line drops through the one under it
    return letters.sort((a, b) => parseFloat(b.style.top) - parseFloat(a.style.top) || parseFloat(a.style.left) - parseFloat(b.style.left));
}

export interface DeckProject {
    slug: string;
    title: string;
    description?: string;
    thumbnail?: string | null;
    /** What kind of project it is, its main technology's logo and its other tags (`describeProject`). */
    kind: string;
    icon?: string;
    chips: string[];
}

type Cover = Pick<DeckProject, "slug" | "title" | "thumbnail">;

/** From this width (px) the page's margins have room for the covers; narrower, they run above and below. */
const WIDE = 1760;
/** Room (px) the rows above and below ask for, as long as the sheet stays this tall. */
const ROOM_ROWS = 240;
const SHEET_MIN = 420;
/** Between a row and the sheet: its ruler (40px) and some air. Under `ROW_MIN` a row is left out. */
const ROW_GAP = 56;
const ROW_MIN = 48;

/**
 * Covers drifting by around the sheet; they stop under the pointer, so one can be picked. On wide
 * screens (`WIDE`) a column on each side, up on the left and down on the right, between the sheet's
 * ruler (64px) and the docked rail (72px, and some air). Narrower, a row above (leftwards) and one
 * below (rightwards), as tall as the room the sheet leaves (`--row`, set by the deck).
 */
function Drift({ covers, side }: { covers: Cover[]; side: "left" | "right" | "top" | "bottom" }) {
    const first = side === "left" || side === "top";
    const column = side === "left" || side === "right";
    // the second one starts halfway down the list, so the two don't show the same covers
    const from = first ? 0 : Math.ceil(covers.length / 2);
    const list = [...covers.slice(from), ...covers.slice(0, from)];
    // twice over to outgrow a large screen, and that twice again for the loop
    const loop = [...list, ...list, ...list, ...list];
    const place = {
        left: "right-full mr-18",
        right: "left-full ml-18",
        top: "top-0",
        bottom: "bottom-0",
    }[side];

    return (
        <div
            className={`marquee-row pointer-events-auto absolute overflow-hidden ${place} ${column
                ? "inset-y-0 hidden w-[min(12.5rem,calc((100vw-77rem)/2-10rem))] [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)] min-[1760px]:block"
                : "inset-x-0 flex h-(--row) items-center [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)] min-[1760px]:hidden"}`}
        >
            <div
                className={`marquee-track flex ${column ? "flex-col" : "h-[min(100%-0.75rem,8rem)] w-max"}`}
                style={{ animation: `${column ? "marquee-y" : "marquee"} ${list.length * 2 * 7}s linear infinite${first ? "" : " reverse"}` }}
            >
                {loop.map(({ slug, title, thumbnail }, i) => (
                    <Link key={i} href={`/projects/${encodeURIComponent(slug)}`} tabIndex={-1} className={`group/cover block shrink-0 ${column ? "pb-3" : "h-full pr-3"}`}>
                        <span className={`relative block aspect-video overflow-hidden border border-border bg-muted opacity-45 transition-[opacity,border-color] duration-300 group-hover/cover:border-primary group-hover/cover:opacity-100 ${column ? "" : "h-full"}`}>
                            <PostCoverImage src={thumbnail} alt="" sizes="200px" compactFallback fallbackLabel={title} className="object-top" />
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
}

/**
 * The projects' opening (`.project-deck`, globals.css, decides when it shows: `lg`, with motion).
 * A sheet is pinned, the cover on the left and a panel about it on the right, while the page's scroll wipes each screenshot up off the next, last project
 * first, behind a lit edge. The scroll picks the project and the cover glides there by itself, so
 * it never stops halfway; the index jumps to a project. Once only the first is left, the panel fades, the letters of its title and summary drop one by one, and the cover holds
 * still while the grid, pulled up to just under the sheet, rises and docks around it: it takes on the featured cell's shape and ends exactly on that cell's cover (`[data-dock-target]` in the same section),
 * which takes over. The first cells' parts (`[data-land]`) settle along with it. Every project's cover drifts by around the sheet (`Drift`). Decorative: the grid below holds the same projects, so it is hidden from
 * assistive tech and the tab order. Styles are written straight to the DOM, once per frame.
 */
export function ProjectDeck({ projects, all }: { projects: DeckProject[]; all: Cover[] }) {
    const root = useRef<HTMLDivElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLDivElement>(null);
    const sheet = useRef<HTMLDivElement>(null);
    const sides = useRef<HTMLDivElement>(null);
    const fall = useRef<HTMLDivElement>(null);
    const seam = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const track = root.current;
        const section = track?.closest("section");
        const target = section?.querySelector<HTMLElement>("[data-dock-target]");
        if (!track || !section || !target || !stage.current || !frame.current || !sheet.current || !sides.current || !fall.current || !seam.current) return;
        const [stageEl, frameEl, sheetEl, sidesEl, fallEl, seamEl] = [stage.current, frame.current, sheet.current, sides.current, fall.current, seam.current];
        const layers = [...frameEl.querySelectorAll<HTMLElement>("[data-layer]")];
        const notes = [...sheetEl.querySelectorAll<HTMLElement>("[data-note]")];
        const rows = [...sheetEl.querySelectorAll<HTMLElement>("[data-row]")];
        // the last project's texts, and the letters that fall from them
        const lastNote = notes.find((note) => Number(note.dataset.note) === layers.length - 1 && note.querySelector("[data-fall]"));
        const texts = lastNote ? [...lastNote.querySelectorAll<HTMLElement>("[data-fall]")] : [];
        let letters: HTMLElement[] = [];
        // the parts of the featured cell and the four beside it (two at lg), and how far down the page each sits
        const cells = [...(target.closest("ul")?.children ?? [])].slice(0, 5);
        const parts = cells.flatMap((cell, i) => [...cell.querySelectorAll<HTMLElement>("[data-land]")].map((el) => ({ el, y: 0, offset: i ? SETTLE_FROM : -SETTLE_FROM })));
        const settle = () => parts.forEach(({ el }) => {
            el.style.transform = "";
            el.style.opacity = "";
        });
        let gone = false;
        // how far the grid is pulled up (px), over the room the stage leaves when it scrolls away
        let pulled = 0;
        let raf = 0;
        let visible = true;
        // the deck's own position, in projects wiped: it chases the scroll's
        let head = 0;
        let velocity = 0;
        let last = 0;
        // the frame at rest, its trip to the cell, and the scroll spent wiping; a resize changes them
        let box: { y: number; h: number; dx: number; dy: number; scale: number; cropX: number; cropY: number; step: number; wipes: number } | null = null;

        const measure = () => {
            const height = stageEl.clientHeight;
            if (!height || !target.offsetWidth || !target.offsetHeight) {
                box = null;
                pulled = 0;
                track.style.marginBottom = "";
                settle();
                delete section.dataset.deck;
                return;
            }
            const rows = window.innerWidth < WIDE;
            const room = rows ? Math.max(ROOM, Math.min(ROOM_ROWS, height - SHEET_MIN)) : ROOM;
            const w = Math.min(stageEl.clientWidth - PANEL - 2 * LINE, (height - room) * RATIO);
            const h = w / RATIO;
            // landed, the frame covers the cell the way its image does (`object-cover object-left-top`):
            // scaled to fill it, the overflow cropped off the right or the bottom
            const scale = Math.max(target.clientWidth / w, target.clientHeight / h);
            const cropX = w - target.clientWidth / scale;
            const cropY = h - target.clientHeight / scale;
            const y = Math.round((height - h) / 2);
            const row = y - ROW_GAP;
            sidesEl.style.setProperty("--row", `${row < ROW_MIN ? 0 : row}px`);
            frameEl.style.width = `${w}px`;
            frameEl.style.height = `${h}px`;
            sheetEl.style.top = `${y - LINE}px`;
            sheetEl.style.height = `${h + 2 * LINE}px`;
            sheetEl.style.paddingLeft = `${w}px`;
            if (lastNote) letters = spell(fallEl, lastNote, texts);
            const from = pageOffset(track);
            const step = height * STEP;
            const wipes = step * pinned(layers.length);
            const strip = pageOffset(target).y - pageOffset(target.closest("ul") ?? target).y;
            const apart = pageOffset(target).y + pulled - from.y - wipes - y;
            pulled = Math.max(0, Math.round(apart - (h + strip + BELOW)));
            track.style.marginBottom = `${-pulled}px`;
            const to = pageOffset(target);
            // inside the cell's hairlines, where its image is
            to.x += target.clientLeft;
            to.y += target.clientTop;
            for (const part of parts) part.y = pageOffset(part.el).y - from.y;
            box = { y, h, dx: to.x - from.x - LINE, dy: to.y - from.y - wipes - y, scale, cropX, cropY, step, wipes };
            schedule();
        };

        const chase = (goal: number, now: number) => {
            const gap = now - last;
            last = now;
            // fresh in view: start in place rather than playing through the projects
            if (gap > 1000 && !velocity && Math.abs(goal - head) > 1) head = goal;
            // small fixed steps keep the spring steady whatever the frame rate
            for (let left = Math.min(gap, 100) / 1000; left > 0; left -= 1 / 240) {
                const dt = Math.min(left, 1 / 240);
                velocity += (SPRING * SPRING * (goal - head) - 2 * SPRING * velocity) * dt;
                head += velocity * dt;
            }
            if (Math.abs(goal - head) < 0.001 && Math.abs(velocity) < 0.01) {
                head = goal;
                velocity = 0;
            }
        };

        const update = (now: number) => {
            raf = 0;
            if (!box) return;
            const { y, h, dx, dy, scale, cropX, cropY, step, wipes } = box;
            const scrolled = -track.getBoundingClientRect().top;

            const end = layers.length - 1;
            chase(restAt(Math.min(end, Math.max(0, scrolled / step))), now);
            const shown = Math.min(end, Math.max(0, Math.round(head)));
            let edge = 0;
            layers.forEach((layer, i) => {
                const wiped = i < end ? ramp(head, i, i + 1) : 0;
                const uncovered = i ? ramp(head, i - 1, i) : 1;
                layer.style.clipPath = `inset(0 0 ${wiped * 100}% 0)`;
                // never "visible": that would show it through the landed, hidden frame
                layer.style.visibility = wiped === 1 || uncovered === 0 ? "hidden" : "";
                layer.style.setProperty("--zoom", String(lerp(1.08, 1, uncovered)));
                layer.style.setProperty("--shade", String(0.6 * (1 - uncovered)));
                layer.style.setProperty("--lift", `${-10 * wiped}%`);
                if (wiped > 0 && wiped < 1) edge = 1 - wiped;
            });
            notes.forEach((note) => note.toggleAttribute("data-active", Number(note.dataset.note) === shown));
            rows.forEach((row, i) => {
                row.toggleAttribute("data-active", i === shown);
                row.style.setProperty("--done", String(ramp(scrolled, Math.max(0, i - 0.5) * step, (i + 0.5) * step)));
            });
            seamEl.style.visibility = edge ? "visible" : "hidden";
            seamEl.style.transform = `translate3d(0, ${edge * h}px, 0)`;

            // going down the page at the scroll's own pace keeps the cover still on screen
            const trip = clamp((scrolled - wipes) / dy);
            const shrink = smooth(trip);
            frameEl.style.transform = `translate3d(${LINE + dx * shrink}px, ${y + dy * trip}px, 0) scale(${lerp(1, scale, shrink)})`;
            const crop = smooth(ramp(trip, 0, CROPPED));
            frameEl.style.clipPath = crop ? `inset(0 ${cropX * crop}px ${cropY * crop}px 0)` : "";
            const screen = stageEl.clientHeight;
            for (const { el, y: top, offset } of parts) {
                const t = smooth(Math.min(ramp(trip, ...SETTLE), ramp(screen - (top - scrolled), 0, screen * SETTLE_IN)));
                el.style.transform = t < 1 ? `translate3d(0, ${(1 - t) * offset}px, 0)` : "";
                el.style.opacity = t < 1 ? String(t) : "";
            }
            // these too hold still on screen while they go
            for (const el of [sheetEl, sidesEl, fallEl]) el.style.transform = trip ? `translate3d(0, ${dy * trip}px, 0)` : "";
            for (const el of [sheetEl, sidesEl]) {
                el.style.opacity = String(1 - ramp(trip, 0, 0.18));
                el.style.visibility = trip > 0.18 ? "hidden" : "visible";
            }
            // the active note is `visible` in its own right: without this it would catch the grid's clicks
            sheetEl.style.pointerEvents = trip > 0.18 ? "none" : "";
            // the letters let go one after another, each picking up speed and fading on its way down
            const falling = trip > 0 && trip < FALLEN && shown === end;
            fallEl.style.visibility = falling ? "visible" : "hidden";
            for (const text of texts) text.style.visibility = trip > 0 && shown === end ? "hidden" : "";
            if (falling) {
                const drop = stageEl.clientHeight * DROP;
                letters.forEach((letter, i) => {
                    const start = (i / letters.length) * STAGGER;
                    const t = ramp(trip / FALLEN, start, start + 1 - STAGGER);
                    letter.style.transform = `translate3d(0, ${t * t * drop}px, 0)`;
                    letter.style.opacity = String(1 - ramp(t, 0.5, 1));
                });
            }
            // after a hard flick the last cover may still be gliding in: it rides on the cell until done
            const landed = trip === 1 && head === end;
            frameEl.style.visibility = landed ? "hidden" : "visible";
            section.dataset.deck = landed ? "landed" : "flying";
            if (velocity || head !== restAt(Math.min(end, Math.max(0, scrolled / step)))) schedule();
        };
        const schedule = () => {
            if (!raf && visible) raf = requestAnimationFrame(update);
        };

        measure();
        // the letters are placed by the text's own layout, which the web fonts change
        document.fonts.ready.then(() => {
            if (!gone) measure();
        });
        const ro = new ResizeObserver(measure);
        ro.observe(section);
        ro.observe(stageEl);
        ro.observe(target);
        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            schedule();
        });
        io.observe(section);
        window.addEventListener("scroll", schedule, { passive: true });
        const onPick = (event: MouseEvent) => {
            const row = rows.findIndex((el) => el.contains(event.target as Node));
            if (row < 0 || !box) return;
            window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top + Math.min(row * box.step, box.wipes), behavior: "smooth" });
        };
        sheetEl.addEventListener("click", onPick);
        // a hard flick can't skip projects; once the last is picked, the page scrolls freely
        const unpace = paceWheel(section, () => {
            if (!box) return null;
            const from = window.scrollY + track.getBoundingClientRect().top;
            return { from, to: from + (layers.length - 1.5) * box.step, speed: box.step / MIN_SECONDS, lead: box.step * 0.6 };
        });
        return () => {
            gone = true;
            cancelAnimationFrame(raf);
            fallEl.replaceChildren();
            settle();
            track.style.marginBottom = "";
            for (const text of texts) text.style.visibility = "";
            unpace();
            sheetEl.removeEventListener("click", onPick);
            ro.disconnect();
            io.disconnect();
            window.removeEventListener("scroll", schedule);
            delete section.dataset.deck;
        };
    }, []);

    // last project first, so the one left at the end is the grid's featured cell
    const layers = projects.map((project, i) => ({ ...project, n: pad2(i + 1) })).reverse();

    return (
        <div ref={root} aria-hidden="true" className="project-deck pointer-events-none relative z-20" style={{ height: `${100 + pinned(layers.length) * STEP * 100}vh` }}>
            <div ref={stage} className="sticky top-0 h-screen">
                <div ref={sides} className="absolute inset-0">
                    <Drift covers={all} side="left" />
                    <Drift covers={all} side="right" />
                    <Drift covers={all} side="top" />
                    <Drift covers={all} side="bottom" />
                </div>
                {/* the sheet: its left is the frame's place, the panel fills the rest */}
                <div ref={sheet} className="pointer-events-auto absolute inset-x-0 border border-border bg-background">
                    <Brackets size={10} inset={-1} />
                    {/* a ruler border, 8px clear of the hairline: ticks point away from it, numbers read off the page's scroll (sides only where the rails leave a margin) */}
                    <div className="absolute inset-x-0 bottom-full mb-2 h-8"><SideRulers edges="bottom" follow /></div>
                    <div className="absolute inset-x-0 top-full mt-2 h-8"><SideRulers edges="top" follow /></div>
                    <div className="absolute inset-y-0 right-full mr-2 hidden w-12 dock:block"><SideRulers edges="right" follow /></div>
                    <div className="absolute inset-y-0 left-full ml-2 hidden w-12 dock:block"><SideRulers edges="left" follow /></div>
                    <div className="flex h-full flex-col border-l border-border">
                        {/* the cards' strip (project-card.tsx): number and kind */}
                        <div className="relative h-12 shrink-0 border-b border-border font-mono text-[11px] uppercase tracking-widest">
                            {layers.map(({ slug, kind, n }, i) => (
                                <div key={slug} data-note={i} className="invisible absolute inset-0 flex items-center justify-between gap-4 px-5 opacity-0 transition-[opacity,visibility] duration-300 data-active:visible data-active:opacity-100">
                                    <span className="flex items-center gap-3">
                                        <span className="inline-flex h-6 items-center bg-primary px-2 tabular-nums text-primary-foreground">{n}</span>
                                        <span className="tabular-nums text-muted-foreground">/ {pad2(layers.length)}</span>
                                    </span>
                                    <span className="truncate text-muted-foreground">{kind}</span>
                                </div>
                            ))}
                        </div>
                        <div className="relative min-h-0 flex-1 overflow-hidden">
                            {layers.map(({ slug, title, description, icon, chips }, i) => (
                                <div
                                    key={slug}
                                    data-note={i}
                                    className="invisible absolute inset-0 flex translate-y-4 flex-col p-5 opacity-0 transition-[opacity,translate,visibility] duration-300 ease-out data-active:visible data-active:translate-y-0 data-active:opacity-100"
                                >
                                    <span className="flex shrink-0 items-center gap-3">
                                        {icon && (
                                            <span className="flex size-10 shrink-0 items-center justify-center border border-border text-foreground">
                                                <BrandIcon icon={icon} className="size-6" />
                                            </span>
                                        )}
                                        <span data-fall="text-foreground" className="line-clamp-1 min-w-0 text-lg font-bold leading-snug text-foreground">{title}</span>
                                    </span>
                                    <span data-fall="text-muted-foreground" className="mt-2 line-clamp-2 shrink-0 text-sm leading-relaxed text-muted-foreground min-[1400px]:line-clamp-3">{description}</span>
                                    {/* one line of chips: the ones that don't fit wrap out of sight */}
                                    <span className="mt-3 flex h-5 shrink-0 flex-wrap gap-1.5 overflow-hidden font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                        {chips.map((chip) => <span key={chip} className="flex h-5 items-center border border-border px-1.5">{chip}</span>)}
                                    </span>
                                </div>
                            ))}
                        </div>
                        {/* the index (xl, where the sheet is tall enough), in the grid's order: the mark climbs to 01 as the covers wipe up */}
                        <ol className="hidden shrink-0 flex-col-reverse border-t border-border font-mono text-[11px] xl:flex">
                            {layers.map(({ slug, title, n }) => (
                                <li
                                    key={slug}
                                    data-row
                                    className="group/row relative flex h-8 cursor-pointer items-center gap-3 px-5 text-muted-foreground transition-colors duration-300 hover:text-foreground data-active:bg-muted/40 data-active:text-foreground"
                                >
                                    {/* only the project in view shows how far the scroll is through it */}
                                    <span className="absolute inset-y-0 left-0 w-0.5 origin-bottom scale-y-(--done) bg-primary opacity-0 transition-opacity duration-300 group-data-active/row:opacity-100" />
                                    <span className="tabular-nums transition-colors duration-300 group-data-active/row:text-primary">{n}</span>
                                    <span className="truncate">{title}</span>
                                </li>
                            ))}
                        </ol>
                        <div className="relative h-11 shrink-0 border-t border-border">
                            {layers.map(({ slug }, i) => (
                                <Link
                                    key={slug}
                                    data-note={i}
                                    href={`/projects/${encodeURIComponent(slug)}`}
                                    tabIndex={-1}
                                    className="group invisible absolute inset-0 flex items-center justify-between overflow-hidden px-5 font-mono text-[11px] uppercase tracking-widest text-foreground transition-colors duration-300 hover:text-background data-active:visible"
                                >
                                    <span className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100" />
                                    <span className="relative">case study</span>
                                    <span className="relative transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
                {/* the last project's letters, on their way down (`spell`) */}
                <div ref={fall} className="pointer-events-none invisible absolute inset-0" />
                <div ref={frame} className="pointer-events-auto absolute left-0 top-0 origin-top-left overflow-hidden bg-muted will-change-transform">
                    {layers.map(({ slug, title, thumbnail }, i) => (
                        <Link
                            key={slug}
                            data-layer
                            href={`/projects/${encodeURIComponent(slug)}`}
                            tabIndex={-1}
                            style={{ zIndex: layers.length - i }}
                            className="absolute inset-0 overflow-hidden bg-muted"
                        >
                            <span className="absolute inset-0 origin-[50%_35%] translate-y-(--lift) scale-(--zoom)">
                                <PostCoverImage src={thumbnail} alt="" sizes="(min-width: 1280px) 910px, 70vw" fallbackLabel={title} className="object-left-top" />
                            </span>
                            <span className="absolute inset-0 bg-black opacity-(--shade)" />
                        </Link>
                    ))}
                    {/* the wipe's edge: a lit line, and its shadow on the cover below */}
                    <span ref={seam} className="pointer-events-none invisible absolute inset-x-0 top-0 z-10 block">
                        <span className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-black/80 to-transparent" />
                        <span className="absolute inset-x-0 -top-px h-0.5 bg-primary shadow-[0_0_16px_hsl(var(--primary)/0.7)]" />
                    </span>
                </div>
            </div>
        </div>
    );
}
