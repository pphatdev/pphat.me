"use client";

import { useEffect, useRef } from "react";
import { SideRulers } from "@/shared/components/tech/SideRulers";

/** How far (px) each column travels either side of its rest place, from `md`. */
const SHIFT = 72;

const signed = (n: number) => `${n < 0 ? "−" : "+"}${String(Math.abs(Math.round(n))).padStart(3, "0")}`;

/**
 * The FAQ's two columns on a dot-grid stage. From `md`, as the section crosses the screen
 * the left column slides up and the right one slides down (a transform tied to the page
 * scroll), each carrying a ruler on its outer edge, so the tapes run opposite ways. A foot strip
 * reads both offsets. Below `md` the columns stack and hold still, as they do under reduced motion.
 */
export function FaqColumns({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
    const stage = useRef<HTMLDivElement>(null);
    const colL = useRef<HTMLDivElement>(null);
    const colR = useRef<HTMLDivElement>(null);
    const readL = useRef<HTMLSpanElement>(null);
    const readR = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const el = stage.current;
        if (!el) return;
        const wide = window.matchMedia("(min-width: 48rem)");
        const still = window.matchMedia("(prefers-reduced-motion: reduce)");

        let frame = 0;
        let visible = true;
        const set = (y: number) => {
            if (colL.current) colL.current.style.transform = y ? `translate3d(0, ${-y}px, 0)` : "";
            if (colR.current) colR.current.style.transform = y ? `translate3d(0, ${y}px, 0)` : "";
            if (readL.current) readL.current.textContent = signed(-y);
            if (readR.current) readR.current.textContent = signed(y);
        };
        const update = () => {
            frame = 0;
            if (!wide.matches || still.matches) return set(0);
            const r = el.getBoundingClientRect();
            const vh = window.innerHeight;
            // 0 as the stage's top enters at the bottom of the screen, 1 as its foot leaves at the top
            const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
            set((p * 2 - 1) * SHIFT);
        };
        const schedule = () => {
            if (!frame && visible) frame = requestAnimationFrame(update);
        };
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            schedule();
        });
        io.observe(el);
        update();
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
        wide.addEventListener("change", schedule);
        still.addEventListener("change", schedule);
        el.addEventListener("toggle", schedule, true); // a <details> opening changes the stage's height
        return () => {
            cancelAnimationFrame(frame);
            io.disconnect();
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
            wide.removeEventListener("change", schedule);
            still.removeEventListener("change", schedule);
            el.removeEventListener("toggle", schedule, true);
        };
    }, []);

    // the ruler runs past its column's ends, so no end shows as the column slides
    const ruler = "pointer-events-none absolute hidden w-12 md:block";
    const reach = { top: -SHIFT * 2, bottom: -SHIFT * 2 };

    return (
        <>
            <div
                ref={stage}
                className="relative overflow-hidden bg-dot-grid px-4 py-4 sm:px-6 md:px-16 md:[mask-image:linear-gradient(to_bottom,transparent,black_48px,black_calc(100%-48px),transparent)]"
                style={{ ["--shift" as string]: `${SHIFT}px` }}
            >
                {/* the seam between the columns */}
                <span aria-hidden="true" className="absolute inset-y-0 left-1/2 hidden border-l border-dashed border-border md:block" />
                <div className="grid gap-3 md:grid-cols-2 md:gap-8 md:py-[var(--shift)]">
                    <div ref={colL} className="relative will-change-transform">
                        <div className={`${ruler} right-full mr-2`} style={reach} aria-hidden="true">
                            <SideRulers edges="right" />
                        </div>
                        {left}
                    </div>
                    <div ref={colR} className="relative will-change-transform">
                        <div className={`${ruler} left-full ml-2`} style={reach} aria-hidden="true">
                            <SideRulers edges="left" />
                        </div>
                        {right}
                    </div>
                </div>
            </div>

            {/* foot strip: each column's live offset */}
            <div aria-hidden="true" className="hidden h-9 items-stretch border-t border-dashed border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground md:flex">
                <span className="flex items-center gap-2 px-4">
                    <span className="text-primary">↑</span>
                    <span>left</span>
                    <span ref={readL} className="tabular-nums text-foreground">+000</span>
                    <span>px</span>
                </span>
                <span className="ml-auto flex items-center gap-2 border-l border-dashed border-border px-4">
                    <span>right</span>
                    <span ref={readR} className="tabular-nums text-foreground">+000</span>
                    <span>px</span>
                    <span className="text-primary">↓</span>
                </span>
            </div>
        </>
    );
}
