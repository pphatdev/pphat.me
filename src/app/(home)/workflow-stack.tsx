"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { WORKFLOW_DOCS, WORKFLOW_STEPS } from "./workflow-data";
import { DocFace, StageFace, docFrame, stageFrame } from "./workflow-tree";

/*
 * Below lg the canvas can't fit (its world is ~1450px wide) and a drag surface would trap the
 * page's swipe-scroll, so the same flow is drawn as one static column: 01 → 02, the seven folders
 * in a hairline grid (writes), a dashed primary segment into 03 (reads), then 03 → 06 ✓. Links sit
 * on the cards' number boxes, so the column reads as one spine. It builds itself on first view in
 * the canvas's order, with the canvas's keyframes.
 */

const STEP_MS = 90;
const [S1, S2, S3, S4, S5, S6] = WORKFLOW_STEPS;
const DOCS_AT = 5; // the folders build at 5..11
const AFTER_DOCS = DOCS_AT + WORKFLOW_DOCS.length;

interface Build {
    className: string;
    style?: CSSProperties;
}

export function WorkflowStack() {
    const ref = useRef<HTMLOListElement>(null);
    const [built, setBuilt] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                setBuilt(true);
                io.disconnect();
            },
            { threshold: 0.1 },
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);

    const at = (step: number, kind: "card" | "line" = "card"): Build =>
        built
            ? { className: kind === "card" ? "wf-build" : "wf-build-line", style: { animationDelay: `${step * STEP_MS}ms` } }
            : { className: "opacity-0" };

    return (
        <ol ref={ref} aria-label="Me & my agent flow, in order" className="pb-6 pt-2">
            {/* root origin, like the canvas: a primary square and stem above 01 */}
            <li aria-hidden="true" className={`relative h-5 ${at(0, "line").className}`} style={at(0, "line").style}>
                <span className="absolute left-[25.5px] top-0 size-[5px] bg-primary" />
                <span className="absolute bottom-0 left-7 top-[5px] w-px bg-primary/70" />
            </li>

            <Stage step={S1} build={at(1)} />
            <Link build={at(2, "line")} />
            <Stage step={S2} build={at(3)} />
            <Link build={at(4, "line")} label={`writes · ${WORKFLOW_DOCS.length} folders`} />

            <li>
                {/* each folder brings its own hairline (a 1px ring filling the gaps): a `bg-border` grid would show as a solid slab until they arrive */}
                <ul aria-label="Agent architecture folders" className="grid grid-cols-2 gap-px p-px">
                    {WORKFLOW_DOCS.map((doc, i) => {
                        const b = at(DOCS_AT + i);
                        return (
                            <li key={doc.name} style={b.style} className={`relative min-w-0 shadow-[0_0_0_1px_hsl(var(--border))] ${doc.twoCol ? "col-span-2" : ""} ${b.className} ${docFrame(false)}`}>
                                <DocFace doc={doc} index={i} active={false} />
                            </li>
                        );
                    })}
                </ul>
            </li>

            <Link build={at(AFTER_DOCS, "line")} label="reads · agent works from these" dashed />
            <Stage step={S3} build={at(AFTER_DOCS + 1)} />
            <Link build={at(AFTER_DOCS + 2, "line")} flow />
            <Stage step={S4} build={at(AFTER_DOCS + 3)} />
            <Link build={at(AFTER_DOCS + 4, "line")} flow />
            <Stage step={S5} build={at(AFTER_DOCS + 5)} />
            <Link build={at(AFTER_DOCS + 6, "line")} flow />
            <Stage step={S6} build={at(AFTER_DOCS + 7)} />
        </ol>
    );
}

function Stage({ step, build }: { step: (typeof WORKFLOW_STEPS)[number]; build: Build }) {
    return (
        <li style={build.style} className={`relative ${build.className} ${stageFrame(step, false)}`}>
            <StageFace step={step} active={false} />
        </li>
    );
}

/**
 * The link between two pieces, at x = 28px (the centre of a card's number box): a port square on
 * top, a stem, an arrowhead into the next card. `dashed` is the primary reads link; `flow` runs the
 * canvas's moving dash down the stem (03 → 06, the work itself).
 */
function Link({ build, label, dashed, flow }: { build: Build; label?: ReactNode; dashed?: boolean; flow?: boolean }) {
    const tone = dashed ? "text-primary" : "text-muted-foreground";
    return (
        <li aria-hidden="true" style={build.style} className={`relative flex h-10 items-center ${build.className}`}>
            <span className={`absolute left-[26.5px] top-0 size-[3px] ${dashed ? "bg-primary" : "bg-muted-foreground/70"}`} />
            <svg width="9" height="40" viewBox="0 0 9 40" className={`absolute left-6 top-0 overflow-visible ${tone}`}>
                <path
                    d="M4.5 3 V33"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={dashed ? 0.6 : 0.5}
                    strokeDasharray={dashed ? "4 4" : undefined}
                />
                {flow && <path d="M4.5 3 V33" fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />}
                <path d="M1 33 L4.5 39 L8 33 Z" fill="currentColor" fillOpacity={dashed ? 1 : 0.75} />
            </svg>
            {label && <span className={`ml-12 font-mono text-[10px] uppercase tracking-widest ${dashed ? "text-primary" : "text-muted-foreground"}`}>{label}</span>}
        </li>
    );
}
