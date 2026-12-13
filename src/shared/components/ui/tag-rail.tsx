'use client';
import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/libs/utils";

const DRAG_THRESHOLD = 4;

/**
 * Horizontal rail for the tag cells. Touch and trackpads scroll it natively; on top of that
 * a mouse can drag it, the wheel turns it sideways, and ← → step it by most of a screen.
 * The edges fade only on the side that has more to show.
 */
export function TagRail({ children, label }: { children: React.ReactNode; label: string }) {
    const ref = useRef<HTMLUListElement>(null);
    const [edges, setEdges] = useState({ start: true, end: true });
    const drag = useRef<{ x: number; left: number; id: number; moved: boolean } | null>(null);
    const suppressClick = useRef(false);

    const measure = useCallback(() => {
        const el = ref.current;
        if (!el) return;
        setEdges({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
    }, []);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        // bring the selected tag into view without moving the page
        const current = el.querySelector<HTMLElement>('[aria-current="page"]');
        if (current) {
            const cell = current.closest("li") ?? current;
            if (cell.offsetLeft + cell.offsetWidth > el.clientWidth) {
                el.scrollLeft = cell.offsetLeft - el.clientWidth / 3;
            }
        }
        measure();

        // vertical wheel turns the rail, but only while it can still move that way
        const onWheel = (e: WheelEvent) => {
            if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
            const max = el.scrollWidth - el.clientWidth;
            if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max)) return;
            e.preventDefault();
            el.scrollLeft += e.deltaY;
        };
        el.addEventListener("wheel", onWheel, { passive: false });
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => {
            el.removeEventListener("wheel", onWheel);
            observer.disconnect();
        };
    }, [measure]);

    const step = (dir: -1 | 1) => {
        const el = ref.current;
        if (!el) return;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: reduce ? "auto" : "smooth" });
    };

    const onPointerDown = (e: React.PointerEvent<HTMLUListElement>) => {
        if (e.pointerType !== "mouse" || e.button !== 0 || !ref.current) return;
        drag.current = { x: e.clientX, left: ref.current.scrollLeft, id: e.pointerId, moved: false };
    };
    const onPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
        const d = drag.current;
        const el = ref.current;
        if (!d || !el || d.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        if (!d.moved && Math.abs(dx) < DRAG_THRESHOLD) return;
        if (!d.moved) {
            d.moved = true;
            el.setPointerCapture(e.pointerId);
        }
        el.scrollLeft = d.left - dx;
    };
    const endDrag = (e: React.PointerEvent<HTMLUListElement>) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        // a drag ends on a link: swallow the click it would fire
        suppressClick.current = d.moved;
        drag.current = null;
    };

    const fade = edges.start && edges.end
        ? undefined
        : `linear-gradient(to right, ${edges.start ? "black" : "transparent"}, black 3rem, black calc(100% - 3rem), ${edges.end ? "black" : "transparent"})`;
    const arrow = "flex w-10 shrink-0 items-center justify-center border-l border-dashed border-border font-mono text-xs text-muted-foreground transition-colors hover:bg-muted/25 hover:text-foreground focus-visible:bg-muted/25 focus-visible:text-foreground disabled:pointer-events-none disabled:opacity-30";

    return (
        <div className="flex min-w-0 flex-1">
            <ul
                ref={ref}
                aria-label={label}
                onScroll={measure}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onClickCapture={(e) => {
                    if (!suppressClick.current) return;
                    suppressClick.current = false;
                    e.preventDefault();
                    e.stopPropagation();
                }}
                onDragStart={(e) => e.preventDefault()}
                style={{ maskImage: fade, WebkitMaskImage: fade }}
                className={cn(
                    "flex min-w-0 flex-1 select-none overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                    !(edges.start && edges.end) && "cursor-grab active:cursor-grabbing",
                )}
            >
                {children}
            </ul>
            {!(edges.start && edges.end) && (
                <>
                    <button type="button" onClick={() => step(-1)} disabled={edges.start} aria-label="Scroll tags left" className={arrow}>←</button>
                    <button type="button" onClick={() => step(1)} disabled={edges.end} aria-label="Scroll tags right" className={arrow}>→</button>
                </>
            )}
        </div>
    );
}
