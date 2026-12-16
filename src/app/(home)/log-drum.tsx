"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Height of a line on the drum, in px: every child must be this tall. */
export const LINE = 56;
/** Px per second it turns on its own. */
const IDLE = 12;
/** Px it turns per px the page scrolls. */
const GEAR = 0.9;
/** How fast it catches up with the page: the share of the remaining turn made per 60th of a second. */
const EASE = 0.12;
/** Distance of the eye from the drum, in px: smaller narrows the far lines more. */
const EYE = 1100;

/**
 * A list wound on an upright drum, pinned to the window while its (tall, `relative`) parent
 * scrolls by. Scrolling the page turns it, with a little glide, and it turns slowly on its own
 * between scrolls; `reverse` turns it the other way. Lines bend away and fade towards its ends, and
 * the one facing the reader is marked `data-front`. It holds still under the pointer (the page still
 * turns it) and entirely under reduced motion. The list must be longer than half the drum's
 * circumference, or it shows gaps.
 */
export function LogDrum({ reverse = false, children }: { reverse?: boolean; children: ReactNode }) {
    const ref = useRef<HTMLUListElement>(null);

    useEffect(() => {
        const drum = ref.current;
        if (!drum) return;
        const lines = [...drum.children] as HTMLElement[];
        const loop = lines.length * LINE;
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const dir = reverse ? -1 : 1;
        let radius = 0;
        let turn = 0; // px the drum has turned
        let due = 0; // px still to turn, from scrolling
        let hover = false;
        let raf = 0;
        let last = 0;
        let lastY = window.scrollY;

        const draw = () => {
            const reach = (radius * Math.PI) / 2;
            lines.forEach((line, i) => {
                // where the line is along the drum's surface, measured from the front
                const along = ((((i * LINE - turn + loop / 2) % loop) + loop) % loop) - loop / 2;
                if (Math.abs(along) >= reach) {
                    line.style.visibility = "hidden";
                    return;
                }
                const angle = along / radius;
                const facing = Math.cos(angle);
                const scale = EYE / (EYE + radius * (1 - facing));
                line.style.visibility = "visible";
                line.style.opacity = (facing ** 1.5).toFixed(3);
                line.style.transform = `translateY(${(radius * Math.sin(angle)).toFixed(2)}px) scale(${scale.toFixed(4)}, ${(scale * facing).toFixed(4)})`;
                line.toggleAttribute("data-front", along >= -LINE / 2 && along < LINE / 2);
            });
        };
        const tick = (now: number) => {
            raf = requestAnimationFrame(tick);
            const dt = Math.min(now - last, 100);
            last = now;
            const y = window.scrollY;
            due += (y - lastY) * GEAR;
            lastY = y;
            const step = due * (1 - (1 - EASE) ** (dt / (1000 / 60)));
            due -= step;
            turn = (turn + dir * (step + (hover ? 0 : (IDLE * dt) / 1000))) % loop;
            draw();
        };

        const ro = new ResizeObserver(() => {
            radius = drum.offsetHeight / 2;
            if (radius) draw();
        });
        ro.observe(drum);
        if (still) return () => ro.disconnect();

        const io = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(raf);
            if (!entry.isIntersecting) return;
            last = performance.now();
            lastY = window.scrollY;
            raf = requestAnimationFrame(tick);
        });
        io.observe(drum);
        const enter = () => { hover = true; };
        const leave = () => { hover = false; };
        drum.addEventListener("pointerenter", enter);
        drum.addEventListener("pointerleave", leave);
        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            drum.removeEventListener("pointerenter", enter);
            drum.removeEventListener("pointerleave", leave);
        };
    }, [reverse]);

    return (
        <ul ref={ref} className="sticky top-0 h-svh max-h-300 overflow-hidden *:absolute *:inset-x-0 *:top-[calc(50%-1.75rem)] *:h-14 *:invisible">
            {children}
        </ul>
    );
}
