"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SideRulers } from "@/shared/components/tech/SideRulers";

const pad2 = (n: number) => String(n).padStart(2, "0");
const pad4 = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, "0");

/** Edge fades on the scroll box, only where there is more to scroll. */
const FADE = 40;
const fade = (top: boolean, bottom: boolean) =>
    `linear-gradient(to bottom, ${top ? "transparent" : "black"}, black ${FADE}px, black calc(100% - ${FADE}px), ${bottom ? "transparent" : "black"})`;

/**
 * The FAQ body. From `md` the answers (`children`, server-rendered rows with `id="faq-NN"`)
 * scroll inside a box framed by two rulers whose numbers read the box's scroll position, with a
 * foot strip carrying a scroll readout, a gauge and ↑ ↓ steps. From `lg` a question index
 * sits on the left. Below `md` the rows flow with the page, and the index and rulers are hidden.
 */
export function FaqScroller({ questions, children }: { questions: string[]; children: React.ReactNode }) {
    const box = useRef<HTMLDivElement>(null);
    const gauge = useRef<HTMLSpanElement>(null);
    const readout = useRef<HTMLSpanElement>(null);
    const [active, setActive] = useState(0);
    const [edges, setEdges] = useState({ top: false, bottom: false });

    const rows = useCallback(
        () => questions.map((_, i) => document.getElementById(`faq-${pad2(i + 1)}`)).filter((el): el is HTMLElement => !!el),
        [questions],
    );

    useEffect(() => {
        const el = box.current;
        if (!el) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            const max = el.scrollHeight - el.clientHeight;
            const y = el.scrollTop;
            const scrolls = max > 1;
            if (gauge.current) gauge.current.style.transform = `scaleX(${scrolls ? y / max : 0})`;
            if (readout.current) readout.current.textContent = `${pad4(y)} / ${pad4(scrolls ? max : 0)}`;
            setEdges({ top: scrolls && y > 1, bottom: scrolls && y < max - 1 });
            if (!scrolls) return;
            // the question being read: the last row whose top has passed the box's top (the last one at the very end)
            const list = rows();
            let at = 0;
            list.forEach((r, i) => {
                if (r.offsetTop <= y + 24) at = i;
            });
            if (y >= max - 1) at = list.length - 1;
            setActive(at);
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        el.addEventListener("scroll", schedule, { passive: true });
        el.addEventListener("toggle", schedule, true); // a <details> opening or closing changes the height
        const ro = new ResizeObserver(schedule);
        ro.observe(el);
        return () => {
            cancelAnimationFrame(frame);
            el.removeEventListener("scroll", schedule);
            el.removeEventListener("toggle", schedule, true);
            ro.disconnect();
        };
    }, [rows]);

    const go = (i: number) => {
        const el = box.current;
        const row = rows()[i];
        if (!el || !row) return;
        const details = row.querySelector("details");
        if (details) details.open = true;
        const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
        if (el.scrollHeight > el.clientHeight + 1) el.scrollTo({ top: row.offsetTop, behavior });
        else row.scrollIntoView({ behavior, block: "start" });
        setActive(i);
    };

    const step = "flex size-9 items-center justify-center border-l border-dashed border-border text-muted-foreground transition-colors hover:bg-muted/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40";

    return (
        <div className="grid lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            {/* left: the question index */}
            <nav aria-label="Questions" className="hidden flex-col border-r border-border lg:flex">
                <p className="flex h-9 shrink-0 items-center gap-2 border-b border-dashed border-border px-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span className="text-primary">{"//"}</span> index
                </p>
                <ol className="flex flex-col">
                    {questions.map((q, i) => {
                        const on = i === active;
                        return (
                            <li key={q}>
                                <a
                                    href={`#faq-${pad2(i + 1)}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        go(i);
                                    }}
                                    aria-current={on ? "true" : undefined}
                                    className="group relative flex items-start gap-3 border-b border-dashed border-border px-4 py-3 font-mono text-[11px] lowercase leading-snug transition-colors hover:bg-muted/25 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary"
                                >
                                    <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-px transition-colors ${on ? "bg-primary" : "bg-transparent group-hover:bg-border"}`} />
                                    <span
                                        aria-hidden="true"
                                        className={`flex size-6 shrink-0 items-center justify-center border text-[10px] tabular-nums transition-colors ${on ? "border-primary text-primary" : "border-border text-muted-foreground"}`}
                                    >
                                        {pad2(i + 1)}
                                    </span>
                                    <span className={`min-w-0 pt-1 transition-colors ${on ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}>{q}</span>
                                </a>
                            </li>
                        );
                    })}
                </ol>
                {/* close the column under the index */}
                <div aria-hidden="true" className="bg-hatch flex-1 opacity-60" />
            </nav>

            {/* right: ruler | scrolling answers | ruler */}
            <div className="flex min-w-0 flex-col">
                <div className="flex min-h-0 md:h-[34rem]">
                    <div className="relative hidden w-12 shrink-0 border-r border-dashed border-border md:block">
                        <SideRulers edges="right" follow target={box} />
                    </div>
                    <div
                        ref={box}
                        className="relative min-w-0 flex-1 overscroll-contain [scrollbar-width:none] md:overflow-y-auto [&::-webkit-scrollbar]:hidden"
                        style={{ maskImage: fade(edges.top, edges.bottom), WebkitMaskImage: fade(edges.top, edges.bottom) }}
                    >
                        {children}
                    </div>
                    <div className="relative hidden w-12 shrink-0 border-l border-dashed border-border md:block">
                        <SideRulers edges="left" follow target={box} />
                    </div>
                </div>

                {/* foot strip: scroll readout, gauge and steps */}
                <div className="relative hidden h-9 items-stretch border-t border-dashed border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground md:flex">
                    <span aria-hidden="true" className="absolute inset-x-0 -top-px h-px">
                        <span ref={gauge} className="block h-full origin-left scale-x-0 bg-primary" />
                    </span>
                    <span className="flex items-center gap-2 px-4">
                        <span>scroll</span>
                        <span ref={readout} className="tabular-nums text-foreground">0000 / 0000</span>
                        <span>px</span>
                    </span>
                    <span className="ml-auto flex items-center gap-2 border-l border-dashed border-border px-4 tabular-nums">
                        <span className="text-primary">{pad2(active + 1)}</span>
                        <span>/ {pad2(questions.length)}</span>
                    </span>
                    <button type="button" aria-label="Previous question" disabled={active === 0} onClick={() => go(active - 1)} className={step}>
                        ↑
                    </button>
                    <button type="button" aria-label="Next question" disabled={active === questions.length - 1} onClick={() => go(active + 1)} className={step}>
                        ↓
                    </button>
                </div>
            </div>
        </div>
    );
}
