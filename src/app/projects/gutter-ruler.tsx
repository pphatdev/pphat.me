'use client';
import { useEffect, useRef, useState } from "react";
import { SideRulers } from "@/shared/components/tech/SideRulers";

/**
 * A numbered ruler in the gutter left of its `relative` parent: it starts level with the top of the
 * first element matching `target` inside it (the featured project tile) and runs to the parent's
 * bottom, numbered from that top. Without a match it draws nothing.
 * Shown only from 1440px, where the gutter clears the rail and the content.
 */
export function GutterRuler({ target }: { target: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const [box, setBox] = useState({ top: 0, height: 0 });

    useEffect(() => {
        const parent = ref.current?.parentElement;
        if (!parent) return;
        const measure = () => {
            const el = parent.querySelector(target);
            if (!el) return setBox({ top: 0, height: 0 });
            const p = parent.getBoundingClientRect();
            const top = el.getBoundingClientRect().top - p.top;
            const height = Math.max(0, p.height - top);
            setBox((b) => (b.top === top && b.height === height ? b : { top, height }));
        };
        measure();
        // the parent resizes when the grid streams in, wraps or the tag band changes
        const ro = new ResizeObserver(measure);
        ro.observe(parent);
        window.addEventListener("resize", measure);
        return () => {
            ro.disconnect();
            window.removeEventListener("resize", measure);
        };
    }, [target]);

    return (
        <div
            ref={ref}
            aria-hidden="true"
            className="pointer-events-none absolute right-full hidden w-12 min-[1440px]:block"
            style={{ top: box.top, height: box.height }}
        >
            {box.height > 0 && <SideRulers edges="right" />}
        </div>
    );
}
