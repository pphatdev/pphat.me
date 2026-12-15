"use client";

import { useEffect, useRef } from "react";

/**
 * Marks its parent `data-offscreen` while that is out of view, so globals.css can pause the
 * animations in it that run on the main thread (`flow-dash`, `active-frame`): browsers keep
 * ticking those off screen, restyling on every frame of a scroll elsewhere on the page.
 * Renders an empty marker; put it inside the section.
 */
export function OffscreenPause() {
    const ref = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const section = ref.current?.parentElement;
        if (!section) return;
        const io = new IntersectionObserver(([entry]) => section.toggleAttribute("data-offscreen", !entry.isIntersecting));
        io.observe(section);
        return () => {
            io.disconnect();
            section.removeAttribute("data-offscreen");
        };
    }, []);

    return <span ref={ref} hidden />;
}
