"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/shared/libs/utils";

/** Space (px) kept under the box before it starts: it holds still until it's fully in view. */
const CLEAR = 48;
/** The slide ends when the box's top reaches this share of the viewport height. */
const TO = 0.12;

/**
 * A box whose content is wider than itself, slid sideways by the page's vertical scroll. The
 * content holds at its normal position until the whole box is in view (its bottom CLEAR px above
 * the viewport's), so its start can be read first; then, as the box rises until its top reaches
 * TO of the viewport height, the content moves left until its right end meets the box's.
 * Only at `lg` (below it the content is laid out to fit). Under reduced motion it holds still and
 * the box scrolls sideways by hand instead. One transform per frame, on scroll and resize.
 */
export function ScrollTrack({ children, className }: { children: React.ReactNode; className?: string }) {
    const box = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = box.current;
        const tape = track.current;
        if (!el || !tape) return;
        const wide = window.matchMedia("(min-width: 64rem)");
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        let frame = 0;
        let visible = true;
        let travel = 0; // how far the track can slide; only a resize changes it

        const measure = () => {
            // the room inside the box's padding, so the track's right end stops at the padding edge
            const style = getComputedStyle(el);
            const room = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            travel = Math.max(0, tape.scrollWidth - room);
            schedule();
        };

        const update = () => {
            frame = 0;
            if (!wide.matches || reduced.matches) {
                tape.style.transform = "";
                return;
            }
            const { top, height } = el.getBoundingClientRect();
            const vh = window.innerHeight;
            const end = vh * TO;
            // start once fully in view (never lower than 60% down); a box too tall to fit starts at once
            const start = Math.max(end + 1, Math.min(vh - height - CLEAR, vh * 0.6));
            const progress = Math.min(1, Math.max(0, (start - top) / (start - end)));
            tape.style.transform = `translate3d(${-travel * progress}px, 0, 0)`;
        };
        const schedule = () => {
            if (!frame && visible) frame = requestAnimationFrame(update);
        };

        measure();
        // also catches late font and image loads, which change the track's width
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        ro.observe(tape);
        // out of view it holds still, then catches up as it comes back
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            schedule();
        });
        io.observe(el);
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
        wide.addEventListener("change", schedule);
        reduced.addEventListener("change", schedule);
        return () => {
            cancelAnimationFrame(frame);
            ro.disconnect();
            io.disconnect();
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
            wide.removeEventListener("change", schedule);
            reduced.removeEventListener("change", schedule);
        };
    }, []);

    return (
        <div ref={box} className={cn("lg:overflow-hidden lg:motion-reduce:overflow-x-auto", className)}>
            <div ref={track} className="lg:w-max lg:will-change-transform">
                {children}
            </div>
        </div>
    );
}
