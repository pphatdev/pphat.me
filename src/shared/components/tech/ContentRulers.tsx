"use client";

import React, { useEffect, useRef, useState } from "react";

const GAP = 24; // minor tick every 24px, as in SideRulers
const MAJOR = GAP * 4; // major tick + label every 96px
const INK = "hsl(var(--muted-foreground) / 0.3)";
/** Ruler travel per px of page scroll. */
const RATE = 0.5;

const ticks = (len: number, period: number): React.CSSProperties => ({
    width: len,
    backgroundImage: `repeating-linear-gradient(to bottom, ${INK} 0 1px, transparent 1px ${period}px)`,
});

/* The number is set from `data-label` by CSS: it is decoration, kept faint on purpose, not text to read. */
const LABEL = "absolute font-mono text-[9px] leading-none text-muted-foreground/30 tabular-nums before:content-[attr(data-label)] -translate-y-1/2";
const MASK = "[mask-image:linear-gradient(to_bottom,transparent,black_64px,black_calc(100%-64px),transparent)]";

/**
 * A pair of numbered rulers just outside a `relative` content column, held in view
 * (sticky, one screen tall) and driven by page scroll: scrolling down runs the right ruler
 * up and the left ruler down, the labels counting on as each major tick passes. Ticks face
 * the content. Wide screens only (`2xl`, where the gutters fit them); still under reduced motion.
 */
export function ContentRulers() {
    const ref = useRef<HTMLDivElement>(null);
    const left = useRef<HTMLDivElement>(null);
    const right = useRef<HTMLDivElement>(null);
    const [height, setHeight] = useState(0);
    const [base, setBase] = useState(0); // whole majors travelled so far, in px

    useEffect(() => {
        const measure = () => setHeight(window.innerHeight);
        measure();
        window.addEventListener("resize", measure);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => window.removeEventListener("resize", measure);

        let raf = 0;
        let visible = true;
        let lastBase = -1;
        const paint = () => {
            raf = 0;
            const travel = Math.max(0, window.scrollY) * RATE;
            const b = Math.floor(travel / MAJOR) * MAJOR;
            const frac = travel - b;
            if (b !== lastBase) {
                lastBase = b;
                setBase(b);
            }
            if (right.current) right.current.style.transform = `translateY(${-frac}px)`;
            if (left.current) left.current.style.transform = `translateY(${frac}px)`;
        };
        const onScroll = () => {
            if (!raf && visible) raf = requestAnimationFrame(paint);
        };
        paint();
        // out of view (or hidden below 2xl) it holds still, then catches up as it comes back
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            onScroll();
        });
        if (ref.current) io.observe(ref.current);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(raf);
            io.disconnect();
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", measure);
        };
    }, []);

    // a major spare at each end, so neither tape runs out as it slides
    const span = Math.ceil(height / MAJOR) * MAJOR + 2 * MAJOR;
    const marks: number[] = [];
    for (let p = MAJOR; p < span; p += MAJOR) marks.push(p);

    return (
        <div ref={ref} aria-hidden className="hidden 2xl:block absolute inset-y-0 -left-14 -right-14 pointer-events-none select-none">
            <div className="sticky top-0 h-svh flex justify-between">
                {/* left: ticks on its inner (right) edge, tape runs down; new, higher numbers enter at the top */}
                <div className={`relative w-12 h-full contain-strict overflow-hidden ${MASK}`}>
                    <div ref={left} className="absolute inset-x-0 will-change-transform" style={{ top: -MAJOR, height: span }}>
                        <span className="absolute right-0 inset-y-0" style={ticks(5, GAP)} />
                        <span className="absolute right-0 inset-y-0" style={ticks(10, MAJOR)} />
                        {marks.map(y => (
                            <span key={y} className={`${LABEL} right-3.5`} style={{ top: y }} data-label={String(span - y + base).padStart(4, "0")} />
                        ))}
                    </div>
                </div>
                {/* right: ticks on its inner (left) edge, tape runs up; numbers count on at the bottom */}
                <div className={`relative w-12 h-full contain-strict overflow-hidden ${MASK}`}>
                    <div ref={right} className="absolute inset-x-0 top-0 will-change-transform" style={{ height: span }}>
                        <span className="absolute left-0 inset-y-0" style={ticks(5, GAP)} />
                        <span className="absolute left-0 inset-y-0" style={ticks(10, MAJOR)} />
                        {marks.map(y => (
                            <span key={y} className={`${LABEL} left-3.5`} style={{ top: y }} data-label={String(y + base).padStart(4, "0")} />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
