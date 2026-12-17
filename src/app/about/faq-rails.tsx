"use client";

import React, { useEffect, useRef, useState } from "react";

const GAP = 24; // minor tick every 24px, as in SideRulers / ContentRulers
const MAJOR = GAP * 4; // major tick + label every 96px
const INK = "hsl(var(--muted-foreground) / 0.3)";
/** Travel per px of page scroll, for the rulers and the names alike. */
const RATE = 0.5;
/** Each half of a name tape repeats until it's at least this many names (taller than the screen). */
const MIN_NAMES = 12;

const ticks = (len: number, period: number): React.CSSProperties => ({
    width: len,
    backgroundImage: `repeating-linear-gradient(to bottom, ${INK} 0 1px, transparent 1px ${period}px)`,
});

/* Numbers and names are set from data attributes by CSS: decoration, kept faint on purpose, not text to read. */
const LABEL = "absolute -translate-y-1/2 font-mono text-[9px] leading-none text-muted-foreground/30 tabular-nums before:content-[attr(data-label)]";
const MASK = "[mask-image:linear-gradient(to_bottom,transparent,black_64px,black_calc(100%-64px),transparent)]";

/**
 * The FAQ body from `lg`: the questions (`children`) between two rails, each held in view
 * (sticky, up to a screen tall) and driven by page scroll. The left rail runs the questions up
 * as vertical display type (`TitleColumn`'s look) beside a ruler whose tape runs down; the right
 * rail mirrors it, its ruler running up and the questions down. The rulers' ticks face the
 * questions and their labels count on as each major tick passes (`ContentRulers`' look).
 * Decorative and hidden from assistive tech; below `lg` only the questions show, and under
 * reduced motion the rails hold still.
 */
export function FaqRails({ names, children }: { names: string[]; children: React.ReactNode }) {
    const root = useRef<HTMLDivElement>(null);
    const rulerL = useRef<HTMLDivElement>(null);
    const rulerR = useRef<HTMLDivElement>(null);
    const namesL = useRef<HTMLUListElement>(null);
    const namesR = useRef<HTMLUListElement>(null);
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
            if (rulerL.current) rulerL.current.style.transform = `translateY(${frac}px)`;
            if (rulerR.current) rulerR.current.style.transform = `translateY(${-frac}px)`;
            // the name tapes hold two copies: wrap at one copy's height so the loop never shows a seam
            for (const [tape, dir] of [[namesL.current, -1], [namesR.current, 1]] as const) {
                if (!tape) continue;
                const loop = tape.scrollHeight / 2;
                if (!loop) continue;
                const t = travel % loop;
                tape.style.transform = `translateY(${dir < 0 ? -t : t - loop}px)`;
            }
        };
        const onScroll = () => {
            if (!raf && visible) raf = requestAnimationFrame(paint);
        };
        paint();
        // out of view (or hidden below lg) it holds still, then catches up as it comes back
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            onScroll();
        });
        if (root.current) io.observe(root.current);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(raf);
            io.disconnect();
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", measure);
        };
    }, []);

    // a major spare at each end, so neither ruler runs out as it slides
    const span = Math.ceil(height / MAJOR) * MAJOR + 2 * MAJOR;
    const marks: number[] = [];
    for (let p = MAJOR; p < span; p += MAJOR) marks.push(p);

    const half = [...names];
    while (half.length && half.length < MIN_NAMES) half.push(...names);
    // the right rail starts halfway down the list, so the two don't show the same question side by side
    const from = Math.ceil(names.length / 2);
    const halfR = [...half.slice(from), ...half.slice(0, from)];

    const rail = "relative hidden w-24 shrink-0 overflow-clip lg:block";
    const sticky = `sticky top-0 flex h-svh max-h-full ${MASK}`;

    return (
        <div ref={root} className="flex">
            {/* left: questions running up | ruler running down, ticks on its inner (right) edge */}
            <div aria-hidden="true" className={`${rail} pointer-events-none select-none border-r border-dashed border-border`}>
                <div className={sticky}>
                    <NameTape ref={namesL} names={half} />
                    <div className="relative h-full w-12 contain-strict overflow-hidden">
                        <div ref={rulerL} className="absolute inset-x-0 will-change-transform" style={{ top: -MAJOR, height: span }}>
                            <span className="absolute inset-y-0 right-0" style={ticks(5, GAP)} />
                            <span className="absolute inset-y-0 right-0" style={ticks(10, MAJOR)} />
                            {marks.map((y) => (
                                <span key={y} className={`${LABEL} right-3.5`} style={{ top: y }} data-label={String(span - y + base).padStart(4, "0")} />
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="min-w-0 flex-1">{children}</div>

            {/* right: ruler running up, ticks on its inner (left) edge | questions running down */}
            <div aria-hidden="true" className={`${rail} pointer-events-none select-none border-l border-dashed border-border`}>
                <div className={sticky}>
                    <div className="relative h-full w-12 contain-strict overflow-hidden">
                        <div ref={rulerR} className="absolute inset-x-0 top-0 will-change-transform" style={{ height: span }}>
                            <span className="absolute inset-y-0 left-0" style={ticks(5, GAP)} />
                            <span className="absolute inset-y-0 left-0" style={ticks(10, MAJOR)} />
                            {marks.map((y) => (
                                <span key={y} className={`${LABEL} left-3.5`} style={{ top: y }} data-label={String(y + base).padStart(4, "0")} />
                            ))}
                        </div>
                    </div>
                    <NameTape ref={namesR} names={halfR} />
                </div>
            </div>
        </div>
    );
}

/** A strip of names in vertical display type strung on one hairline (TitleColumn's look), twice over for the loop. */
function NameTape({ names, ref }: { names: string[]; ref: React.Ref<HTMLUListElement> }) {
    return (
        <div className="relative h-full w-12 overflow-hidden">
            <ul ref={ref} className="flex flex-col items-center will-change-transform">
                {[...names, ...names].map((name, i) => (
                    <li key={i} className="flex flex-col items-center">
                        <span className="h-6 w-px bg-border" />
                        <span className="block rotate-180 whitespace-nowrap py-2 font-mono text-3xl font-bold uppercase leading-none tracking-tight text-muted-foreground/35 [writing-mode:vertical-rl]">
                            <span className="text-primary/50 before:content-['./']" />
                            <span className="before:content-[attr(data-name)]" data-name={` ${name}`} />
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
