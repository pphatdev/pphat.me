"use client";

import React, { useEffect, useRef, useState } from "react";

const GAP = 24; // minor tick every 24px (same grid as the hero's TechField)
const MAJOR = GAP * 4; // major tick + label every 96px
const INK = "hsl(var(--muted-foreground) / 0.3)";

/** Repeating 1px ticks of `len` px, every `period` px, running along `dir`. */
const ticks = (dir: "down" | "right", len: number, period: number): React.CSSProperties =>
    dir === "down"
        ? { width: len, backgroundImage: `repeating-linear-gradient(to bottom, ${INK} 0 1px, transparent 1px ${period}px)` }
        : { height: len, backgroundImage: `repeating-linear-gradient(to right, ${INK} 0 1px, transparent 1px ${period}px)` };

/* The number is set from `data-label` by CSS: it is decoration, kept faint on purpose, not text to read. */
const LABEL = "hidden md:block absolute font-mono text-[9px] leading-none text-muted-foreground/30 tabular-nums before:content-[attr(data-label)]";

/**
 * Numbered rulers on the edges of a `relative` section, matching the rulers on
 * the hero backdrop: a tick every 24px, a longer tick with a 4-digit pixel label
 * every 96px. Labels hide below `md` to keep clear of content.
 *  - edges="sides" (default): down the left and right edges, measuring top → bottom.
 *  - edges="ends": along the top and bottom edges, measuring left → right.
 *  - edges="top" / "bottom": along that one edge only.
 *  - edges="left" / "right": down that one edge only.
 * `scroll` runs the ruler like a tape, its numbers counting on: the right edge drifts
 * upward (like the right ruler on the hero backdrop), or downward with `reverse`; the top
 * edge drifts left → right, or right → left with `reverse`.
 * `flip` (with `scroll`) turns the drift around while the page scrolls down, and back again when
 * it scrolls up, as if the page dragged the tape the other way; the numbers stay on the tape.
 * It holds still under reduced motion.
 * `follow` ties the ruler to the page instead, its labels reading the page's scroll position
 * in px: a left/right ruler moves up as the page scrolls down, a top/bottom one moves left.
 * With `target` (a scroll box), `follow` reads that box's scroll position instead of the page's.
 */
export function SideRulers({
    edges = "sides",
    scroll = false,
    reverse = false,
    follow = false,
    flip = false,
    target,
}: {
    edges?: "sides" | "ends" | "top" | "bottom" | "left" | "right";
    scroll?: boolean;
    reverse?: boolean;
    follow?: boolean;
    flip?: boolean;
    target?: React.RefObject<HTMLElement | null>;
}) {
    if (follow && edges !== "sides" && edges !== "ends") return <PageRuler side={edges} target={target} />;
    if (scroll && edges === "right") return <ScrollingRuler reverse={reverse} flip={flip} />;
    if (scroll && edges === "top") return <ScrollingRuler horizontal reverse={reverse} flip={flip} />;
    return <StaticRulers edges={edges} />;
}

/**
 * A ruler that moves with the page, each label the page offset (px) of its tick: down a
 * left/right edge it slides up as the page scrolls down; along a top/bottom edge it slides
 * left. Only the tape moves (a transform per frame); the labels re-render once per major
 * tick passed.
 */
function PageRuler({ side, target }: { side: "left" | "right" | "top" | "bottom"; target?: React.RefObject<HTMLElement | null> }) {
    const horizontal = side === "top" || side === "bottom";
    const ref = useRef<HTMLDivElement>(null);
    const tape = useRef<HTMLDivElement>(null);
    const [length, setLength] = useState(0);
    const [base, setBase] = useState(0); // page offset of the tape's top, in whole majors

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setLength(horizontal ? el.offsetWidth : el.offsetHeight));
        ro.observe(el);
        const box = target?.current ?? null;
        const source: HTMLElement | Window = box ?? window;
        let frame = 0;
        const update = () => {
            frame = 0;
            const y = box ? (horizontal ? box.scrollLeft : box.scrollTop) : window.scrollY;
            const b = Math.floor(y / MAJOR) * MAJOR;
            setBase(b);
            if (tape.current) tape.current.style.transform = `${horizontal ? "translateX" : "translateY"}(${-(y - b)}px)`;
        };
        let visible = true;
        const onScroll = () => {
            if (!frame && visible) frame = requestAnimationFrame(update);
        };
        update();
        // out of view it holds still, then catches up as it comes back
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            onScroll();
        });
        io.observe(el);
        source.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            ro.disconnect();
            io.disconnect();
            source.removeEventListener("scroll", onScroll);
        };
    }, [horizontal, target]);

    // the tape is one major longer than the edge, so it never runs out as it slides
    const marks: number[] = [];
    for (let p = 0; p < length + MAJOR; p += MAJOR) marks.push(p);

    if (horizontal) {
        const edge = side === "top" ? "top-0" : "bottom-0";
        const at = side === "top" ? "top-3.5" : "bottom-3.5";
        return (
            <div ref={ref} aria-hidden className="absolute inset-0 pointer-events-none select-none">
                <div className="absolute inset-0 contain-strict overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_40px,black_calc(100%-40px),transparent)]">
                    <div ref={tape} className="absolute inset-y-0 left-0 will-change-transform" style={{ width: length + MAJOR }}>
                        <span className={`absolute ${edge} inset-x-0`} style={ticks("right", 5, GAP)} />
                        <span className={`absolute ${edge} inset-x-0`} style={ticks("right", 10, MAJOR)} />
                        {marks.map((x) => (
                            <span key={x} className={`${LABEL} ${at} -translate-x-1/2`} style={{ left: x }} data-label={String(base + x).padStart(4, "0")} />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    const edge = side === "left" ? "left-0" : "right-0";
    const at = side === "left" ? "left-3.5" : "right-3.5";

    return (
        <div ref={ref} aria-hidden className="absolute inset-0 pointer-events-none select-none">
            <div className="absolute inset-0 contain-strict overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_40px,black_calc(100%-40px),transparent)]">
                <div ref={tape} className="absolute inset-x-0 top-0 will-change-transform" style={{ height: length + MAJOR }}>
                    <span className={`absolute ${edge} inset-y-0`} style={ticks("down", 5, GAP)} />
                    <span className={`absolute ${edge} inset-y-0`} style={ticks("down", 10, MAJOR)} />
                    {marks.map((y) => (
                        <span key={y} className={`${LABEL} ${at} -translate-y-1/2`} style={{ top: y }} data-label={String(base + y).padStart(4, "0")} />
                    ))}
                </div>
            </div>
        </div>
    );
}

/** Px per second the scrolling ruler moves up (same as the hero's right ruler). */
const SPEED = 18;

/** A tape label: 4 digits, wrapped so a tape that runs backwards past 0 reads 9984, never -16. */
const tapeLabel = (n: number) => String(((n % 10000) + 10000) % 10000).padStart(4, "0");

/**
 * A ruler that drifts forever; labels count on as each major tick passes.
 * Vertical: down the right edge, moving up (or down, with `reverse`). Horizontal: along
 * the top edge, moving right (or left, with `reverse`).
 */
function ScrollingRuler({ horizontal = false, reverse = false, flip = false }: { horizontal?: boolean; reverse?: boolean; flip?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const tape = useRef<HTMLDivElement>(null);
    const [length, setLength] = useState(0);
    const [base, setBase] = useState(0); // whole majors scrolled so far, in px

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setLength(horizontal ? el.offsetWidth : el.offsetHeight));
        ro.observe(el);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => ro.disconnect();

        let raf = 0;
        let visible = true;
        let shift = 0;
        // 1: the usual way; -1: turned around (`flip`, while the page last scrolled down)
        let dir = 1;
        let lastY = window.scrollY;
        const onScroll = () => {
            const y = window.scrollY;
            if (y !== lastY) dir = y > lastY ? -1 : 1;
            lastY = y;
        };
        if (flip) window.addEventListener("scroll", onScroll, { passive: true });
        let last = performance.now();
        let lastBase = 0;
        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);
            shift += (dir * SPEED * Math.min(now - last, 100)) / 1000;
            last = now;
            const b = Math.floor(shift / MAJOR) * MAJOR;
            if (b !== lastBase) {
                lastBase = b;
                setBase(b);
            }
            if (tape.current) tape.current.style.transform = horizontal ? `translateX(${reverse ? -(shift - b) : shift - b}px)` : `translateY(${reverse ? shift - b : -(shift - b)}px)`;
        };
        const start = () => {
            if (raf || !visible || document.hidden) return;
            last = performance.now();
            raf = requestAnimationFrame(loop);
        };
        const stop = () => {
            cancelAnimationFrame(raf);
            raf = 0;
        };
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            if (visible) start();
            else stop();
        });
        io.observe(el);
        const onVis = () => (document.hidden ? stop() : start());
        document.addEventListener("visibilitychange", onVis);
        start();
        return () => {
            stop();
            ro.disconnect();
            io.disconnect();
            document.removeEventListener("visibilitychange", onVis);
            window.removeEventListener("scroll", onScroll);
        };
    }, [horizontal, reverse, flip]);

    // one extra major past the edge, so the tape never runs out as it slides
    const marks: number[] = [];
    for (let p = MAJOR; p < length + MAJOR; p += MAJOR) marks.push(p);

    if (horizontal) {
        // each mark keeps its number as it travels and new, higher numbers enter at the
        // trailing edge. Rightward: the tape starts one major left of the edge, numbers fall to
        // the right. Leftward (reverse): it starts at the edge, numbers rise to the right.
        const top = Math.ceil(length / MAJOR) * MAJOR + MAJOR;
        return (
            <div ref={ref} aria-hidden className="absolute inset-0 pointer-events-none select-none">
                <div className="absolute top-0 inset-x-0 h-12 contain-strict overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_40px,black_calc(100%-40px),transparent)]">
                    <div ref={tape} className="absolute inset-y-0 will-change-transform" style={{ left: reverse ? 0 : -MAJOR, width: length + MAJOR }}>
                        <span className="absolute top-0 inset-x-0" style={ticks("right", 5, GAP)} />
                        <span className="absolute top-0 inset-x-0" style={ticks("right", 10, MAJOR)} />
                        {marks.map(x => (
                            <span key={x} className={`${LABEL} top-3.5 -translate-x-1/2`} style={{ left: x }} data-label={tapeLabel(reverse ? x + base : top - x + base)} />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    // Upward: the tape starts at the edge and numbers rise downward, new ones entering at
    // the bottom. Downward (reverse): it starts one major above the edge, numbers fall
    // downward and new, higher ones enter at the top.
    const bottom = Math.ceil(length / MAJOR) * MAJOR + MAJOR;
    return (
        <div ref={ref} aria-hidden className="absolute inset-0 pointer-events-none select-none">
            <div className="absolute right-0 inset-y-0 w-12 contain-strict overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_40px,black_calc(100%-40px),transparent)]">
                <div ref={tape} className="absolute inset-x-0 will-change-transform" style={{ top: reverse ? -MAJOR : 0, height: length + MAJOR }}>
                    <span className="absolute right-0 inset-y-0" style={ticks("down", 5, GAP)} />
                    <span className="absolute right-0 inset-y-0" style={ticks("down", 10, MAJOR)} />
                    {marks.map(y => (
                        <span key={y} className={`${LABEL} right-3.5 -translate-y-1/2`} style={{ top: y }} data-label={tapeLabel(reverse ? bottom - y + base : y + base)} />
                    ))}
                </div>
            </div>
        </div>
    );
}

function StaticRulers({ edges }: { edges: "sides" | "ends" | "top" | "bottom" | "left" | "right" }) {
    const ref = useRef<HTMLDivElement>(null);
    const [length, setLength] = useState(0);
    const vertical = edges === "sides" || edges === "left" || edges === "right";

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setLength(vertical ? el.offsetHeight : el.offsetWidth));
        ro.observe(el);
        return () => ro.disconnect();
    }, [vertical]);

    const marks: number[] = [];
    for (let p = MAJOR; p < length - 20; p += MAJOR) marks.push(p);

    if (vertical) {
        const left = edges !== "right";
        const right = edges !== "left";
        return (
            <div ref={ref} aria-hidden className="absolute inset-0 pointer-events-none select-none">
                {left && <span className="absolute left-0 inset-y-0" style={ticks("down", 5, GAP)} />}
                {left && <span className="absolute left-0 inset-y-0" style={ticks("down", 10, MAJOR)} />}
                {right && <span className="absolute right-0 inset-y-0" style={ticks("down", 5, GAP)} />}
                {right && <span className="absolute right-0 inset-y-0" style={ticks("down", 10, MAJOR)} />}
                {marks.map(y => {
                    const label = String(y).padStart(4, "0");
                    return (
                        <React.Fragment key={y}>
                            {left && <span className={`${LABEL} left-3.5 -translate-y-1/2`} style={{ top: y }} data-label={label} />}
                            {right && <span className={`${LABEL} right-3.5 -translate-y-1/2`} style={{ top: y }} data-label={label} />}
                        </React.Fragment>
                    );
                })}
            </div>
        );
    }

    const top = edges !== "bottom";
    const bottom = edges !== "top";
    return (
        <div ref={ref} aria-hidden className="absolute inset-0 pointer-events-none select-none">
            {top && (
                <>
                    <span className="absolute top-0 inset-x-0" style={ticks("right", 5, GAP)} />
                    <span className="absolute top-0 inset-x-0" style={ticks("right", 10, MAJOR)} />
                </>
            )}
            {bottom && (
                <>
                    <span className="absolute bottom-0 inset-x-0" style={ticks("right", 5, GAP)} />
                    <span className="absolute bottom-0 inset-x-0" style={ticks("right", 10, MAJOR)} />
                </>
            )}
            {marks.map(x => {
                const label = String(x).padStart(4, "0");
                return (
                    <React.Fragment key={x}>
                        {top && <span className={`${LABEL} top-3.5 -translate-x-1/2`} style={{ left: x }} data-label={label} />}
                        {bottom && <span className={`${LABEL} bottom-3.5 -translate-x-1/2`} style={{ left: x }} data-label={label} />}
                    </React.Fragment>
                );
            })}
        </div>
    );
}
