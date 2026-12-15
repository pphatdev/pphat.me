"use client";

import { useEffect, useState } from "react";
import { Brackets } from "./Brackets";

/**
 * Back-to-top control in the nav's style: an always-dark 48px glass block with
 * corner brackets, an arrow, a mono readout of how far down the page you are,
 * and a thin progress bar filling its left edge. Appears after 400px of scroll.
 */
export default function ScrollToTop() {
    const [visible, setVisible] = useState(false);
    const [pct, setPct] = useState(0); // whole percents, so it re-renders at most 100 times down the page

    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            setVisible(window.scrollY > 400);
            setPct(max > 0 ? Math.round(Math.min(1, Math.max(0, window.scrollY / max)) * 100) : 0);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, []);

    return (
        <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            title="Back to top"
            aria-label={`Back to top (${pct}% scrolled)`}
            className={`dark group fixed bottom-6 right-6 z-40 w-12 flex flex-col items-stretch bg-card/85 text-foreground border border-border backdrop-blur-xl shadow-lg shadow-black/30 font-mono cursor-pointer transition-[opacity,translate] duration-300 ease-out active:translate-y-px ${visible ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-6 pointer-events-none"}`}
        >
            <Brackets size={6} inset={-1} />

            {/* progress along the left edge */}
            <span aria-hidden className="absolute left-0 inset-y-0 w-0.5 bg-border">
                <span className="absolute inset-0 origin-bottom bg-primary transition-transform duration-150" style={{ transform: `scaleY(${pct / 100})` }} />
            </span>

            <span className="flex items-center justify-center h-10 text-muted-foreground group-hover:text-foreground transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="square" strokeLinejoin="miter" className="transition-transform duration-200 group-hover:-translate-y-0.5">
                    <path d="M12 19V5" />
                    <path d="m5 12 7-7 7 7" />
                </svg>
            </span>
            <span aria-hidden className="mx-2 h-px bg-border" />
            <span aria-hidden className="flex flex-col items-center justify-center h-9 gap-0.5 leading-none">
                <span className="text-[10px] font-bold tabular-nums text-foreground">{String(pct).padStart(3, "0")}</span>
                <span className="text-[8px] uppercase tracking-widest text-muted-foreground">top</span>
            </span>
        </button>
    );
}
