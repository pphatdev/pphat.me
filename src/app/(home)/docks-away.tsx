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
        // Zero-height observer roots along the viewport's top and bottom edges: the section fills
        // the screen while it crosses both. No layout reads on scroll.
        let top = false;
        let bottom = false;
        const update = () => {
            if (top && bottom) root.dataset.docks = "hidden";
            else delete root.dataset.docks;
        };
        const atTop = new IntersectionObserver(([e]) => { top = e.isIntersecting; update(); }, { rootMargin: "0px 0px -100% 0px" });
        const atBottom = new IntersectionObserver(([e]) => { bottom = e.isIntersecting; update(); }, { rootMargin: "-100% 0px 0px 0px" });
        atTop.observe(section);
        atBottom.observe(section);
        return () => {
            atTop.disconnect();
            atBottom.disconnect();
            delete root.dataset.docks;
        };
    }, []);

    return <span ref={ref} hidden />;
}
