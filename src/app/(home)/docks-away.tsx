"use client";

import { useEffect, useRef } from "react";

/**
 * Moves the side docks out of the way while its parent section fills the whole screen (its top
 * at or above the viewport's top and its bottom at or below the viewport's bottom): it sets
 * `html[data-docks="hidden"]`, and globals.css slides the rails off and edge rulers in (only on
 * screens tall enough to have docks). Renders an empty marker; put it inside the section.
 */
export function DocksAway() {
    const ref = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const section = ref.current?.parentElement;
        if (!section) return;
        const root = document.documentElement;
        let raf = 0;

        const update = () => {
            raf = 0;
            const { top, bottom } = section.getBoundingClientRect();
            // a pixel of slack so sub-pixel scroll positions still count as filling the screen
            if (top <= 1 && bottom >= window.innerHeight - 1) root.dataset.docks = "hidden";
            else delete root.dataset.docks;
        };
        const schedule = () => {
            if (!raf) raf = requestAnimationFrame(update);
        };

        update();
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
            delete root.dataset.docks;
        };
    }, []);

    return <span ref={ref} hidden />;
}
