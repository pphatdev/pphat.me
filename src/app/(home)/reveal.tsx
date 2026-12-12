"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Plays its `.wf-head` children in (globals.css) the first time it comes into view. Each child
 * sets its turn with `--at` (steps of 110ms). Rendered visible, so without JS (or under reduced
 * motion) nothing hides: only once mounted does it mark itself `pending` (children hidden), then
 * `shown` when a fifth of it is on screen.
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
            { threshold: 0.2 },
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
