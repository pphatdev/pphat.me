"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { PostCoverImage } from "@/app/projects/[slug]/cover";
import { Brackets } from "@/shared/components/tech/Brackets";
import { SideRulers } from "@/shared/components/tech/SideRulers";
import { LABEL } from "@/shared/components/ui/tech";
import { paceWheel } from "./pace-wheel";

/** Scroll (share of the viewport height) spent on each project before the next one is uncovered. */
const STEP = 0.55;
/** The last project rests for less, in steps after it is picked: the grid is what comes next. */
const LAST_REST = 0.2;
/** The cover meets the rising grid this far (share) along its way up, rather than waiting for it. */
const LAND = 0.65;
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
const PANEL = 288;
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
/**
 * The trip to the grid, 0 → 1: it sets off holding still on screen (moving at the scroll's own
 * pace), speeds up towards the cell and comes to rest on it, with no jolt at either end.
 */
const landing = (t: number) => LAND * (t ** 3 - 2 * t ** 2 + t) + 3 * t ** 2 - 2 * t ** 3;
/** Scroll, in steps, from the sheet pinning until it lets go, for `count` projects. */
const pinned = (count: number) => count - 1.5 + LAST_REST;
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

export interface DeckProject {
    slug: string;
    title: string;
    description?: string;
    thumbnail?: string | null;
}

/**
 * The projects' opening (`.project-deck`, globals.css, decides when it shows: `lg`, with motion).
 * A sheet is pinned, the cover on the left and a panel about it on the right, while the page's scroll wipes each screenshot up off the next, last project
 * first, behind a lit edge. The scroll picks the project and the cover glides there by itself, so
 * it never stops halfway; the index jumps to a project. Once only the first is left, the panel fades and the cover drops to
 * meet the grid rising under it, shrinks and crops to the featured cell's shape, and lands exactly on that cell's cover (`[data-dock-target]` in the same section),
 * which takes over. Decorative: the grid below holds the same projects, so it is hidden from
 * assistive tech and the tab order. Styles are written straight to the DOM, once per frame.
 */
export function ProjectDeck({ projects }: { projects: DeckProject[] }) {
    const root = useRef<HTMLDivElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLDivElement>(null);
    const sheet = useRef<HTMLDivElement>(null);
    const seam = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const track = root.current;
        const section = track?.closest("section");
        const target = section?.querySelector<HTMLElement>("[data-dock-target]");
        if (!track || !section || !target || !stage.current || !frame.current || !sheet.current || !seam.current) return;
        const [stageEl, frameEl, sheetEl, seamEl] = [stage.current, frame.current, sheet.current, seam.current];
        const layers = [...frameEl.querySelectorAll<HTMLElement>("[data-layer]")];
        const notes = [...sheetEl.querySelectorAll<HTMLElement>("[data-note]")];
        const rows = [...sheetEl.querySelectorAll<HTMLElement>("[data-row]")];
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
                delete section.dataset.deck;
                return;
            }
            const w = Math.min(stageEl.clientWidth - PANEL - 2 * LINE, (height - ROOM) * RATIO);
            const h = w / RATIO;
            // landed, the frame covers the cell the way its image does (`object-cover object-left-top`):
            // scaled to fill it, the overflow cropped off the right or the bottom
            const scale = Math.max(target.offsetWidth / w, target.offsetHeight / h);
            const cropX = w - target.offsetWidth / scale;
            const cropY = h - target.offsetHeight / scale;
            const y = Math.round((height - h) / 2);
            frameEl.style.width = `${w}px`;
            frameEl.style.height = `${h}px`;
            sheetEl.style.top = `${y - LINE}px`;
            sheetEl.style.height = `${h + 2 * LINE}px`;
            sheetEl.style.paddingLeft = `${w}px`;
            const from = pageOffset(track);
            const to = pageOffset(target);
            const step = height * STEP;
            const wipes = step * pinned(layers.length);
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
                layer.style.visibility = wiped === 1 || uncovered === 0 ? "hidden" : "visible";
                layer.style.setProperty("--zoom", String(lerp(1.08, 1, uncovered)));
                layer.style.setProperty("--shade", String(0.6 * (1 - uncovered)));
                layer.style.setProperty("--lift", `${-10 * wiped}%`);
                if (wiped > 0 && wiped < 1) edge = 1 - wiped;
            });
            notes.forEach((note, i) => note.toggleAttribute("data-active", i === shown));
            rows.forEach((row, i) => {
                row.toggleAttribute("data-active", i === shown);
                row.style.setProperty("--done", String(ramp(scrolled, Math.max(0, i - 0.5) * step, (i + 0.5) * step)));
            });
            seamEl.style.visibility = edge ? "visible" : "hidden";
            seamEl.style.transform = `translate3d(0, ${edge * h}px, 0)`;

            const trip = clamp((scrolled - wipes) / (dy * LAND));
            const shrink = landing(trip);
            frameEl.style.transform = `translate3d(${LINE + dx * shrink}px, ${y + dy * shrink}px, 0) scale(${lerp(1, scale, shrink)})`;
            frameEl.style.clipPath = shrink ? `inset(0 ${cropX * shrink}px ${cropY * shrink}px 0)` : "";
            sheetEl.style.opacity = String(1 - ramp(trip, 0, 0.18));
            sheetEl.style.visibility = trip > 0.18 ? "hidden" : "visible";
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
            cancelAnimationFrame(raf);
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
        <div ref={root} aria-hidden="true" className="project-deck relative z-20" style={{ height: `${100 + pinned(layers.length) * STEP * 100}vh` }}>
            <div ref={stage} className="sticky top-0 h-screen">
                {/* the sheet: its left is the frame's place, the panel fills the rest */}
                <div ref={sheet} className="absolute inset-x-0 border border-border bg-background">
                    <Brackets size={10} inset={-1} />
                    {/* a ruler border, 8px clear of the hairline: ticks point away from it, numbers read off the page's scroll (sides only where the rails leave a margin) */}
                    <div className="absolute inset-x-0 bottom-full mb-2 h-8"><SideRulers edges="bottom" follow /></div>
                    <div className="absolute inset-x-0 top-full mt-2 h-8"><SideRulers edges="top" follow /></div>
                    <div className="absolute inset-y-0 right-full mr-2 hidden w-12 dock:block"><SideRulers edges="right" follow /></div>
                    <div className="absolute inset-y-0 left-full ml-2 hidden w-12 dock:block"><SideRulers edges="left" follow /></div>
                    <div className="flex h-full flex-col border-l border-border">
                        <p className={`${LABEL} flex items-center justify-between border-b border-border bg-hatch px-5 py-2.5`}>
                            <span><span className="text-primary">{"//"}</span> selected</span>
                            <span className="tabular-nums">{pad2(layers.length)}</span>
                        </p>
                        <div className="relative min-h-0 flex-1 overflow-hidden">
                            {layers.map(({ slug, title, description, n }) => (
                                <div
                                    key={slug}
                                    data-note
                                    className="invisible absolute inset-0 flex translate-y-4 flex-col gap-2 p-5 opacity-0 transition-[opacity,translate,visibility] duration-300 ease-out data-active:visible data-active:translate-y-0 data-active:opacity-100"
                                >
                                    <span className="font-display text-5xl leading-none text-primary xl:text-6xl">{n}</span>
                                    <span className="mt-1 text-lg font-bold leading-snug text-foreground xl:text-xl">{title}</span>
                                    <span className="line-clamp-3 text-sm leading-relaxed text-muted-foreground xl:line-clamp-4">{description}</span>
                                    <Link
                                        href={`/projects/${encodeURIComponent(slug)}`}
                                        tabIndex={-1}
                                        className="group mt-1 self-start font-mono text-[11px] uppercase tracking-widest text-foreground transition-colors hover:text-primary"
                                    >
                                        case study <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
                                    </Link>
                                </div>
                            ))}
                        </div>
                        {/* the index (xl, where the sheet is tall enough), in the grid's order: the mark climbs to 01 as the covers wipe up */}
                        <ol className="hidden flex-col-reverse border-t border-border font-mono text-[11px] xl:flex">
                            {layers.map(({ slug, title, n }) => (
                                <li
                                    key={slug}
                                    data-row
                                    className="relative flex cursor-pointer items-center gap-3 border-b border-border px-5 py-1.5 text-muted-foreground transition-colors duration-300 hover:text-foreground first:border-b-0 data-active:bg-muted/40 data-active:text-foreground"
                                >
                                    <span className="absolute inset-x-0 -bottom-px h-px origin-left scale-x-(--done) bg-primary" />
                                    <span className="tabular-nums text-primary">{n}</span>
                                    <span className="truncate">{title}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
                <div ref={frame} className="absolute left-0 top-0 origin-top-left overflow-hidden bg-muted will-change-transform">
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
                                <PostCoverImage src={thumbnail} alt="" sizes="(min-width: 1280px) 990px, 70vw" fallbackLabel={title} className="object-left-top" />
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
