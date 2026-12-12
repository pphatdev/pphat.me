"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Plays its `.reveal` children in (globals.css) the first time it comes into view. Each child
 * sets its turn with `--at` (steps of 110ms; `at(n)` from reveal-at.ts). Used by every home section. Rendered visible, so without JS (or under reduced
 * motion) nothing hides: only once mounted does it mark itself `pending` (children hidden), then
 * `shown` once its top is 15% of the screen height above the bottom edge.
 */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        el.dataset.reveal = "pending";
        const io = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                el.dataset.reveal = "shown";
                io.disconnect();
            },
            // its top a little way into the screen; a ratio would never be reached by a section
            // taller than a few screens (the journal on a phone)
            { rootMargin: "0px 0px -15% 0px" },
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}
