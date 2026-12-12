"use client";

import { useEffect, useMemo, useState } from "react";
import {
    WORKFLOW_DOCS,
    WORKFLOW_LOOPS,
    WORKFLOW_SKILLS_COUNT,
    WORKFLOW_STEPS,
    WORKFLOW_SUMMARY,
    type WorkflowDoc,
    type WorkflowLoop,
    type WorkflowStep,
} from "./workflow-data";

type NodeId = WorkflowStep["id"] | WorkflowDoc["id"] | WorkflowLoop["id"];

const pad2 = (n: number) => String(n).padStart(2, "0");

// ---- Top-down tree geometry (viewBox 0 0 1220 826) ----
const W = 1220;
const H = 826;
const DOC_START_X = 24;
const DOC_GAP = 8;

interface DocBox {
    doc: WorkflowDoc;
    index: number;
    x: number;
    y: number;
    w: number;
    h: number;
    midX: number;
    bottom: number;
}

const DOC_Y = 228;
const DOC_HEADER_H = 56;
const DOC_ROW_H = 15;
const DOC_PAD_BOTTOM = 12;

const DOC_BOXES: DocBox[] = (() => {
    let cursor = DOC_START_X;
    return WORKFLOW_DOCS.map((doc, index) => {
        const rows = doc.twoCol ? Math.ceil(doc.items.length / 2) : doc.items.length;
        const h = DOC_HEADER_H + rows * DOC_ROW_H + DOC_PAD_BOTTOM;
        const x = cursor;
        cursor += doc.width + DOC_GAP;
        return { doc, index, x, y: DOC_Y, w: doc.width, h, midX: x + doc.width / 2, bottom: DOC_Y + h };
    });
})();

const CANOPY_LEFT = DOC_BOXES[0].x;
const CANOPY_RIGHT = DOC_BOXES[DOC_BOXES.length - 1].x + DOC_BOXES[DOC_BOXES.length - 1].w;
const CX = (CANOPY_LEFT + CANOPY_RIGHT) / 2; // 596 — exact center of the 7-folder canopy

const WRITES_RAIL_Y = 202;
const READS_RAIL_Y = 412;

interface StepBox {
    step: WorkflowStep;
    x: number;
    y: number;
    w: number;
    h: number;
    midX: number;
    midY: number;
    right: number;
    bottom: number;
}

function makeBox(step: WorkflowStep, centerX: number, y: number, w: number, h = 56): StepBox {
    const x = Math.round(centerX - w / 2);
    return { step, x, y, w, h, midX: x + w / 2, midY: y + h / 2, right: x + w, bottom: y + h };
}

const STEP_MAP: Record<WorkflowStep["id"], StepBox> = {
    imagine: makeBox(WORKFLOW_STEPS[0], CX, 24, 264),
    architecture: makeBox(WORKFLOW_STEPS[1], CX, 118, 280),
    implement: makeBox(WORKFLOW_STEPS[2], CX, 450, 272),
    review: makeBox(WORKFLOW_STEPS[3], CX, 544, 264),
    staging: makeBox(WORKFLOW_STEPS[4], 820, 646, 252),
    ship: makeBox(WORKFLOW_STEPS[5], 1018, 748, 248),
};

const STEP_LIST: StepBox[] = WORKFLOW_STEPS.map((s) => STEP_MAP[s.id]);

// Gate fork Y positions (22px below each gate card)
const REVIEW_FORK_Y = STEP_MAP.review.bottom + 22; // 622
const STAGING_FORK_Y = STEP_MAP.staging.bottom + 22; // 724

// Loop branch cards & outer return rails
const CHANGES_BOX = { x: 210, y: 646, w: 156, h: 44, midX: 288, midY: 668 };
const FIX_BOX = { x: 470, y: 748, w: 156, h: 44, midX: 548, midY: 770 };
const DOCS_TAG = { x: 894, y: 135, w: 156, h: 22, midX: 972, midY: 146 };

const LEFT_RETURN_X = DOC_BOXES[0].midX; // 93 — aligns vertically with project/ stem
const RIGHT_RETURN_X = 1196;

/** How long each main-path step stays lit in the idle cycle. */
const STEP_MS = 900;

interface HighlightSet {
    nodes: Set<NodeId>;
    edges: Set<string>;
}

const ALL_DOC_IDS = WORKFLOW_DOCS.map((d) => d.id);

function getHighlight(active: NodeId | null): HighlightSet | null {
    if (!active) return null;
    const nodes = new Set<NodeId>([active]);
    const edges = new Set<string>();

    if (active === "imagine") {
        nodes.add("architecture");
        edges.add("imagine-arch");
    } else if (active === "architecture") {
        nodes.add("imagine");
        nodes.add("ship");
        nodes.add("update-docs");
        ALL_DOC_IDS.forEach((id) => {
            nodes.add(id);
            edges.add(`write-${id}`);
        });
        edges.add("imagine-arch");
        edges.add("writes-trunk");
        edges.add("loop-docs");
    } else if (active.startsWith("doc-")) {
        nodes.add("architecture");
        nodes.add("implement");
        edges.add("writes-trunk");
        edges.add(`write-${active}`);
        edges.add(`read-${active}`);
        edges.add("reads-trunk");
    } else if (active === "implement") {
        nodes.add("review");
        nodes.add("changes");
        nodes.add("fix");
        ALL_DOC_IDS.forEach((id) => {
            nodes.add(id);
            edges.add(`read-${id}`);
        });
        edges.add("reads-trunk");
        edges.add("impl-review");
        edges.add("loop-changes");
        edges.add("loop-fix");
    } else if (active === "review") {
        nodes.add("implement");
        nodes.add("staging");
        nodes.add("changes");
        edges.add("impl-review");
        edges.add("review-staging");
        edges.add("loop-changes");
    } else if (active === "staging") {
        nodes.add("review");
        nodes.add("ship");
        nodes.add("fix");
        nodes.add("implement");
        edges.add("review-staging");
        edges.add("staging-ship");
        edges.add("loop-fix");
    } else if (active === "ship") {
        nodes.add("staging");
        nodes.add("architecture");
        nodes.add("update-docs");
        edges.add("staging-ship");
        edges.add("loop-docs");
    } else if (active === "changes") {
        nodes.add("review");
        nodes.add("implement");
        edges.add("loop-changes");
    } else if (active === "fix") {
        nodes.add("staging");
        nodes.add("implement");
        edges.add("loop-fix");
    } else if (active === "update-docs") {
        nodes.add("ship");
        nodes.add("architecture");
        edges.add("loop-docs");
    }

    return { nodes, edges };
}

function getInspector(active: NodeId | null): { code: string; title: string; meta: string; note: string } | null {
    if (!active) return null;
    const step = WORKFLOW_STEPS.find((s) => s.id === active);
    if (step) {
        return {
            code: step.terminal ? "✓ 06" : pad2(step.index),
            title: step.label,
            meta: `${step.actor}${step.gate ? " · gate" : ""}`,
            note: step.note,
        };
    }
    const docIdx = WORKFLOW_DOCS.findIndex((d) => d.id === active);
    if (docIdx >= 0) {
        const doc = WORKFLOW_DOCS[docIdx];
        const count = doc.name === "skills" ? `${WORKFLOW_SKILLS_COUNT}+ skills` : `${doc.items.length} docs`;
        return {
            code: `dir ${pad2(docIdx + 1)}`,
            title: `${doc.name}/`,
            meta: `${doc.role} · ${count}`,
            note: `Written in 02 agent architecture, read before every task in 03 implement tasks.`,
        };
    }
    const loop = WORKFLOW_LOOPS.find((l) => l.id === active);
    if (loop) {
        const fromStep = WORKFLOW_STEPS.find((s) => s.id === loop.from)!;
        const toStep = WORKFLOW_STEPS.find((s) => s.id === loop.to)!;
        return {
            code: "↺ loop",
            title: loop.label,
            meta: `${pad2(fromStep.index)} ${fromStep.label} → ${pad2(toStep.index)} ${toStep.label}`,
            note: loop.note,
        };
    }
    return null;
}

/**
 * Interactive top-down schematic tree of the workflow (`01 imagine ui` → `02 agent architecture` →
 * 7 context folders → `03 implement tasks` → `04 review` ◇ → `05 staging` ◇ → `06 ship`), with
 * decision-gate feedback loops (`changes`, `fix`, `update docs`). Desktop/tablet gets the full
 * SVG blueprint tree; phones get a matching vertical schematic tree with expandable context dirs.
 */
export function WorkflowTree() {
    const [hovered, setHovered] = useState<NodeId | null>(null);
    const [pinned, setPinned] = useState<NodeId | null>(null);
    const [openDirs, setOpenDirs] = useState<Record<string, boolean>>({});

    const active = hovered ?? pinned;
    const hl = useMemo(() => getHighlight(active), [active]);
    const info = useMemo(() => getInspector(active), [active]);

    useEffect(() => {
        if (!pinned) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setPinned(null);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [pinned]);

    const togglePin = (id: NodeId) => setPinned((cur) => (cur === id ? null : id));

    const interact = (id: NodeId, ariaLabel: string) => ({
        role: "button" as const,
        tabIndex: 0,
        "aria-label": ariaLabel,
        "aria-pressed": pinned === id,
        className: "cursor-pointer outline-none",
        onMouseEnter: () => setHovered(id),
        onMouseLeave: () => setHovered((cur) => (cur === id ? null : cur)),
        onFocus: () => setHovered(id),
        onBlur: () => setHovered((cur) => (cur === id ? null : cur)),
        onClick: (e: React.MouseEvent) => {
            e.stopPropagation();
            togglePin(id);
        },
        onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                togglePin(id);
            }
        },
    });

    const nodeDim = (id: NodeId) => (hl ? (hl.nodes.has(id) ? "opacity-100" : "opacity-30") : "opacity-100");
    const edgeOn = (key: string) => (hl ? hl.edges.has(key) : false);
    const edgeDim = (key: string) => (hl ? (hl.edges.has(key) ? "opacity-100" : "opacity-20") : "opacity-100");

    const allDirsOpen = WORKFLOW_DOCS.every((d) => openDirs[d.id]);
    const toggleAllDirs = () => {
        const next = !allDirsOpen;
        setOpenDirs(Object.fromEntries(WORKFLOW_DOCS.map((d) => [d.id, next])));
    };
    const toggleDir = (id: string) => setOpenDirs((prev) => ({ ...prev, [id]: !prev[id] }));

    // Main-path SVG strings
    const pImagineArch = `M${CX} ${STEP_MAP.imagine.bottom} V${STEP_MAP.architecture.y - 2}`;
    const pWritesTrunk = `M${CX} ${STEP_MAP.architecture.bottom} V${WRITES_RAIL_Y}`;
    const pReadsTrunk = `M${CX} ${READS_RAIL_Y} V${STEP_MAP.implement.y - 2}`;
    const pImplReview = `M${CX} ${STEP_MAP.implement.bottom} V${STEP_MAP.review.y - 2}`;
    const pReviewStaging = `M${CX} ${STEP_MAP.review.bottom} V${REVIEW_FORK_Y} H${STEP_MAP.staging.midX} V${STEP_MAP.staging.y - 2}`;
    const pStagingShip = `M${STEP_MAP.staging.midX} ${STEP_MAP.staging.bottom} V${STAGING_FORK_Y} H${STEP_MAP.ship.midX} V${STEP_MAP.ship.y - 2}`;

    // Loop SVG strings (split cleanly at the shared T-junction so dashed strokes never overlap)
    const pChangesOut = `M${CX - 5} ${REVIEW_FORK_Y} H${CHANGES_BOX.midX} V${CHANGES_BOX.y - 2}`;
    const pChangesStub = `M${CHANGES_BOX.x} ${CHANGES_BOX.midY} H${LEFT_RETURN_X}`;
    const pFixOut = `M${STEP_MAP.staging.midX - 5} ${STAGING_FORK_Y} H${FIX_BOX.midX} V${FIX_BOX.y - 2}`;
    const pFixLower = `M${FIX_BOX.x} ${FIX_BOX.midY} H${LEFT_RETURN_X} V${CHANGES_BOX.midY}`;
    const pLeftSpine = `M${LEFT_RETURN_X} ${CHANGES_BOX.midY} V${STEP_MAP.implement.midY} H${STEP_MAP.implement.x - 2}`;
    const pDocsLoop = `M${STEP_MAP.ship.right} ${STEP_MAP.ship.midY} H${RIGHT_RETURN_X} V${STEP_MAP.architecture.midY} H${STEP_MAP.architecture.right + 2}`;

    const anyWriteOn = DOC_BOXES.some((b) => edgeOn(`write-${b.doc.id}`));
    const anyReadOn = DOC_BOXES.some((b) => edgeOn(`read-${b.doc.id}`));
    const leftSpineOn = edgeOn("loop-changes") || edgeOn("loop-fix");

    return (
        <>
            {/* Blueprint canvas */}
            <div
                className="relative overflow-hidden"
                onClick={() => {
                    if (pinned) setPinned(null);
                }}
            >
                {/* Dual-scale drafting grid, radially masked to fade softly into the edges */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_88%)]"
                    style={{
                        backgroundImage:
                            "linear-gradient(to right, hsl(var(--border) / 0.5) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--border) / 0.5) 1px, transparent 1px), linear-gradient(to right, hsl(var(--border) / 0.22) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--border) / 0.22) 1px, transparent 1px)",
                        backgroundSize: "96px 96px, 96px 96px, 24px 24px, 24px 24px",
                        backgroundPosition: "center",
                    }}
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.045),transparent_65%)]"
                />
                {(["left-3 top-3", "right-3 top-3", "left-3 bottom-3", "right-3 bottom-3"] as const).map((pos) => (
                    <span key={pos} aria-hidden="true" className={`pointer-events-none absolute ${pos} font-mono text-xs leading-none text-muted-foreground/40`}>
                        +
                    </span>
                ))}
                <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-8 hidden font-mono text-[9px] uppercase tracking-widest text-muted-foreground/40 md:block">
                    dwg agt-001 · top-down tree
                </span>
                <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-8 hidden font-mono text-[9px] uppercase tabular-nums tracking-widest text-muted-foreground/40 md:block">
                    6 stages · {WORKFLOW_DOCS.length} dirs · {WORKFLOW_LOOPS.length} loops
                </span>

                {/* Desktop & tablet: top-down SVG schematic tree */}
                <div className="relative hidden overflow-x-auto px-4 pt-6 pb-8 md:block">
                    <svg
                        viewBox={`0 0 ${W} ${H}`}
                        role="img"
                        aria-label="Top-down workflow tree from imagine ui through agent architecture and its 7 context folders to implement tasks, review, staging and ship."
                        className="mx-auto block h-auto w-full min-w-[54rem] select-none font-mono"
                    >
                        <defs>
                            <marker id="wf-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
                                <path d="M0 0.5 L7.5 4 L0 7.5 z" className="fill-muted-foreground/75" />
                            </marker>
                            <marker id="wf-arrow-primary" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
                                <path d="M0 0.5 L7.5 4 L0 7.5 z" className="fill-primary" />
                            </marker>
                        </defs>

                        {/* Root entry tick */}
                        <g className={`transition-opacity duration-200 ${nodeDim("imagine")}`}>
                            <rect x={CX - 2} y={8} width={4} height={4} className="fill-primary" />
                            <path d={`M${CX} 12 V${STEP_MAP.imagine.y - 2}`} fill="none" className="stroke-primary/70" />
                        </g>

                        {/* Edge: 01 imagine ui -> 02 agent architecture */}
                        <g className={`transition-opacity duration-200 ${edgeDim("imagine-arch")}`}>
                            <path
                                d={pImagineArch}
                                fill="none"
                                strokeWidth={edgeOn("imagine-arch") ? 1.5 : 1}
                                markerEnd={edgeOn("imagine-arch") ? "url(#wf-arrow-primary)" : "url(#wf-arrow)"}
                                className={edgeOn("imagine-arch") ? "stroke-primary" : "stroke-muted-foreground/55"}
                            />
                            {(!hl || edgeOn("imagine-arch")) && (
                                <path d={pImagineArch} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                            )}
                            <text x={CX + 12} y={102} className="fill-muted-foreground/65 text-[8.5px] uppercase tracking-widest">
                                spec &amp; ui
                            </text>
                        </g>

                        {/* Branch manifold: 02 agent architecture -> 7 context folders (writes) */}
                        <g className={`transition-opacity duration-200 ${edgeDim("writes-trunk")}`}>
                            <path
                                d={pWritesTrunk}
                                fill="none"
                                strokeWidth={edgeOn("writes-trunk") ? 1.5 : 1}
                                className={edgeOn("writes-trunk") ? "stroke-primary" : "stroke-muted-foreground/55"}
                            />
                            {(!hl || edgeOn("writes-trunk")) && (
                                <path d={pWritesTrunk} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                            )}
                            <text x={CX - 12} y={192} textAnchor="end" className="fill-muted-foreground/70 text-[8.5px] uppercase tracking-widest">
                                writes context
                            </text>
                        </g>

                        {/* Base writes horizontal rail (single pass, no double-stroke) */}
                        <line
                            x1={DOC_BOXES[0].midX}
                            x2={DOC_BOXES[DOC_BOXES.length - 1].midX}
                            y1={WRITES_RAIL_Y}
                            y2={WRITES_RAIL_Y}
                            className={`stroke-muted-foreground/45 transition-opacity duration-200 ${hl ? (anyWriteOn ? "opacity-35" : "opacity-20") : "opacity-100"}`}
                        />

                        {DOC_BOXES.map((box) => {
                            const key = `write-${box.doc.id}`;
                            const on = edgeOn(key);
                            return (
                                <g key={key} className={`transition-opacity duration-200 ${edgeDim(key)}`}>
                                    {on ? (
                                        <path
                                            d={`M${CX} ${WRITES_RAIL_Y} H${box.midX} V${box.y - 2}`}
                                            fill="none"
                                            strokeWidth={1.5}
                                            markerEnd="url(#wf-arrow-primary)"
                                            className="stroke-primary"
                                        />
                                    ) : (
                                        <path
                                            d={`M${box.midX} ${WRITES_RAIL_Y} V${box.y - 2}`}
                                            fill="none"
                                            markerEnd="url(#wf-arrow)"
                                            className="stroke-muted-foreground/45"
                                        />
                                    )}
                                    <rect
                                        x={box.midX - 2}
                                        y={WRITES_RAIL_Y - 2}
                                        width={4}
                                        height={4}
                                        className={on ? "fill-primary" : "fill-muted-foreground/60"}
                                    />
                                </g>
                            );
                        })}
                        {/* Central fork square on writes rail */}
                        <rect
                            x={CX - 2.5}
                            y={WRITES_RAIL_Y - 2.5}
                            width={5}
                            height={5}
                            className={`transition-opacity duration-200 ${edgeDim("writes-trunk")} ${edgeOn("writes-trunk") ? "fill-primary" : "fill-muted-foreground/75"}`}
                        />

                        {/* Base reads collector horizontal rail (single dashed pass, uniform dashes) */}
                        <line
                            x1={DOC_BOXES[0].midX}
                            x2={DOC_BOXES[DOC_BOXES.length - 1].midX}
                            y1={READS_RAIL_Y}
                            y2={READS_RAIL_Y}
                            strokeDasharray="3 3"
                            className={`stroke-primary/50 transition-opacity duration-200 ${hl ? (anyReadOn ? "opacity-35" : "opacity-20") : "opacity-100"}`}
                        />

                        {/* Collector manifold: 7 context folders -> 03 implement tasks (reads) */}
                        {DOC_BOXES.map((box) => {
                            const key = `read-${box.doc.id}`;
                            const on = edgeOn(key);
                            return (
                                <g key={key} className={`transition-opacity duration-200 ${edgeDim(key)}`}>
                                    {on ? (
                                        <path
                                            d={`M${box.midX} ${box.bottom} V${READS_RAIL_Y} H${CX}`}
                                            fill="none"
                                            strokeDasharray="3 3"
                                            strokeWidth={1.5}
                                            className="stroke-primary"
                                        />
                                    ) : (
                                        <path
                                            d={`M${box.midX} ${box.bottom} V${READS_RAIL_Y}`}
                                            fill="none"
                                            strokeDasharray="3 3"
                                            className="stroke-primary/50"
                                        />
                                    )}
                                    <rect
                                        x={box.midX - 1.5}
                                        y={READS_RAIL_Y - 1.5}
                                        width={3}
                                        height={3}
                                        className={on ? "fill-primary" : "fill-primary/65"}
                                    />
                                </g>
                            );
                        })}
                        <g className={`transition-opacity duration-200 ${edgeDim("reads-trunk")}`}>
                            <rect
                                x={CX - 2.5}
                                y={READS_RAIL_Y - 2.5}
                                width={5}
                                height={5}
                                className="fill-primary"
                            />
                            <path
                                d={pReadsTrunk}
                                fill="none"
                                strokeDasharray="3 3"
                                strokeWidth={edgeOn("reads-trunk") ? 1.5 : 1}
                                markerEnd="url(#wf-arrow-primary)"
                                className={edgeOn("reads-trunk") ? "stroke-primary" : "stroke-primary/70"}
                            />
                            {(!hl || edgeOn("reads-trunk")) && (
                                <path d={pReadsTrunk} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                            )}
                            <text x={CX + 12} y={434} className="fill-primary text-[8.5px] uppercase tracking-widest">
                                reads before every task
                            </text>
                        </g>

                        {/* Edge: 03 implement tasks -> 04 review */}
                        <g className={`transition-opacity duration-200 ${edgeDim("impl-review")}`}>
                            <path
                                d={pImplReview}
                                fill="none"
                                strokeWidth={edgeOn("impl-review") ? 1.5 : 1}
                                markerEnd={edgeOn("impl-review") ? "url(#wf-arrow-primary)" : "url(#wf-arrow)"}
                                className={edgeOn("impl-review") ? "stroke-primary" : "stroke-muted-foreground/55"}
                            />
                            {(!hl || edgeOn("impl-review")) && (
                                <path d={pImplReview} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                            )}
                            <text x={CX + 12} y={528} className="fill-muted-foreground/65 text-[8.5px] uppercase tracking-widest">
                                pr &amp; diff
                            </text>
                        </g>

                        {/* Edge: 04 review -> 05 staging (approved) */}
                        <g className={`transition-opacity duration-200 ${edgeDim("review-staging")}`}>
                            <path
                                d={pReviewStaging}
                                fill="none"
                                strokeWidth={edgeOn("review-staging") ? 1.5 : 1}
                                markerEnd={edgeOn("review-staging") ? "url(#wf-arrow-primary)" : "url(#wf-arrow)"}
                                className={edgeOn("review-staging") ? "stroke-primary" : "stroke-muted-foreground/55"}
                            />
                            {(!hl || edgeOn("review-staging")) && (
                                <path d={pReviewStaging} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                            )}
                            <text
                                x={(CX + STEP_MAP.staging.midX) / 2}
                                y={REVIEW_FORK_Y - 7}
                                textAnchor="middle"
                                className="fill-muted-foreground/80 text-[8.5px] uppercase tracking-widest"
                            >
                                approved
                            </text>
                        </g>

                        {/* Edge: 05 staging -> 06 ship (verified) */}
                        <g className={`transition-opacity duration-200 ${edgeDim("staging-ship")}`}>
                            <path
                                d={pStagingShip}
                                fill="none"
                                strokeWidth={edgeOn("staging-ship") ? 1.5 : 1}
                                markerEnd={edgeOn("staging-ship") ? "url(#wf-arrow-primary)" : "url(#wf-arrow)"}
                                className={edgeOn("staging-ship") ? "stroke-primary" : "stroke-muted-foreground/55"}
                            />
                            {(!hl || edgeOn("staging-ship")) && (
                                <path d={pStagingShip} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                            )}
                            <text
                                x={(STEP_MAP.staging.midX + STEP_MAP.ship.midX) / 2}
                                y={STAGING_FORK_Y - 7}
                                textAnchor="middle"
                                className="fill-muted-foreground/80 text-[8.5px] uppercase tracking-widest"
                            >
                                verified
                            </text>
                        </g>

                        {/* Loop: 04 review -> changes -> T-junction */}
                        <g className={`transition-opacity duration-200 ${edgeDim("loop-changes")}`}>
                            <path
                                d={pChangesOut}
                                fill="none"
                                strokeDasharray="4 4"
                                strokeWidth={edgeOn("loop-changes") ? 1.5 : 1}
                                markerEnd="url(#wf-arrow-primary)"
                                className={edgeOn("loop-changes") ? "stroke-primary" : "stroke-primary/55"}
                            />
                            <path
                                d={pChangesStub}
                                fill="none"
                                strokeDasharray="4 4"
                                strokeWidth={edgeOn("loop-changes") ? 1.5 : 1}
                                className={edgeOn("loop-changes") ? "stroke-primary" : "stroke-primary/55"}
                            />
                            {edgeOn("loop-changes") && (
                                <>
                                    <path d={pChangesOut} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                                    <path d={pChangesStub} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                                </>
                            )}
                            <text
                                x={(CX + CHANGES_BOX.midX) / 2}
                                y={REVIEW_FORK_Y - 7}
                                textAnchor="middle"
                                className="fill-primary/85 text-[8.5px] uppercase tracking-widest"
                            >
                                needs changes
                            </text>
                        </g>

                        {/* Loop: 05 staging -> fix -> T-junction */}
                        <g className={`transition-opacity duration-200 ${edgeDim("loop-fix")}`}>
                            <path
                                d={pFixOut}
                                fill="none"
                                strokeDasharray="4 4"
                                strokeWidth={edgeOn("loop-fix") ? 1.5 : 1}
                                markerEnd="url(#wf-arrow-primary)"
                                className={edgeOn("loop-fix") ? "stroke-primary" : "stroke-primary/55"}
                            />
                            <path
                                d={pFixLower}
                                fill="none"
                                strokeDasharray="4 4"
                                strokeWidth={edgeOn("loop-fix") ? 1.5 : 1}
                                className={edgeOn("loop-fix") ? "stroke-primary" : "stroke-primary/55"}
                            />
                            {edgeOn("loop-fix") && (
                                <>
                                    <path d={pFixOut} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                                    <path d={pFixLower} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                                </>
                            )}
                            <text
                                x={(STEP_MAP.staging.midX + FIX_BOX.midX) / 2}
                                y={STAGING_FORK_Y - 7}
                                textAnchor="middle"
                                className="fill-primary/85 text-[8.5px] uppercase tracking-widest"
                            >
                                issue found
                            </text>
                        </g>

                        {/* Shared left return spine (T-junction -> 03 implement tasks, single dashed pass) */}
                        <g className={`transition-opacity duration-200 ${hl ? (leftSpineOn ? "opacity-100" : "opacity-20") : "opacity-100"}`}>
                            <path
                                d={pLeftSpine}
                                fill="none"
                                strokeDasharray="4 4"
                                strokeWidth={leftSpineOn ? 1.5 : 1}
                                markerEnd="url(#wf-arrow-primary)"
                                className={leftSpineOn ? "stroke-primary" : "stroke-primary/55"}
                            />
                            {leftSpineOn && (
                                <path d={pLeftSpine} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                            )}
                            <rect x={LEFT_RETURN_X - 2} y={CHANGES_BOX.midY - 2} width={4} height={4} className="fill-primary" />
                            <text
                                x={(LEFT_RETURN_X + STEP_MAP.implement.x) / 2}
                                y={STEP_MAP.implement.midY - 8}
                                textAnchor="middle"
                                className="fill-primary text-[8.5px] uppercase tracking-widest"
                            >
                                ↺ back to implement
                            </text>
                        </g>

                        {/* Loop: 06 ship -> update docs -> 02 agent architecture */}
                        <g className={`transition-opacity duration-200 ${edgeDim("loop-docs")}`}>
                            <path
                                d={pDocsLoop}
                                fill="none"
                                strokeDasharray="4 4"
                                strokeWidth={edgeOn("loop-docs") ? 1.5 : 1}
                                markerEnd="url(#wf-arrow-primary)"
                                className={edgeOn("loop-docs") ? "stroke-primary" : "stroke-primary/55"}
                            />
                            {edgeOn("loop-docs") && (
                                <path d={pDocsLoop} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                            )}
                        </g>

                        {/* Decision diamond junctions on the two gate forks */}
                        <rect
                            x={CX - 4}
                            y={REVIEW_FORK_Y - 4}
                            width={8}
                            height={8}
                            transform={`rotate(45 ${CX} ${REVIEW_FORK_Y})`}
                            className={`fill-background stroke-primary transition-opacity duration-200 ${nodeDim("review")}`}
                        />
                        <rect
                            x={STEP_MAP.staging.midX - 4}
                            y={STAGING_FORK_Y - 4}
                            width={8}
                            height={8}
                            transform={`rotate(45 ${STEP_MAP.staging.midX} ${STAGING_FORK_Y})`}
                            className={`fill-background stroke-primary transition-opacity duration-200 ${nodeDim("staging")}`}
                        />

                        {/* Interactive tag on the update-docs return rail */}
                        <g
                            {...interact("update-docs", "Loop: update docs from ship back to agent architecture")}
                            className={`cursor-pointer outline-none transition-opacity duration-200 ${nodeDim("update-docs")}`}
                        >
                            <rect
                                x={DOCS_TAG.x}
                                y={DOCS_TAG.y}
                                width={DOCS_TAG.w}
                                height={DOCS_TAG.h}
                                strokeDasharray="3 3"
                                strokeWidth={active === "update-docs" ? 1.5 : 1}
                                className={`fill-background transition-colors duration-200 ${active === "update-docs" ? "stroke-primary" : "stroke-primary/60"}`}
                            />
                            <text
                                x={DOCS_TAG.midX}
                                y={DOCS_TAG.midY + 3}
                                textAnchor="middle"
                                className="fill-primary text-[8.5px] font-bold uppercase tracking-widest"
                            >
                                ↺ update docs
                            </text>
                        </g>

                        {/* Loop branch cards: CHANGES & FIX */}
                        {([
                            { id: "changes" as const, box: CHANGES_BOX, sub: "↺ loop · 04 → 03", title: "changes" },
                            { id: "fix" as const, box: FIX_BOX, sub: "↺ loop · 05 → 03", title: "fix" },
                        ]).map(({ id, box, sub, title }) => {
                            const selected = active === id;
                            return (
                                <g
                                    key={id}
                                    {...interact(id, `Loop ${title}: ${sub}`)}
                                    className={`cursor-pointer outline-none transition-opacity duration-200 ${nodeDim(id)}`}
                                >
                                    <rect
                                        x={box.x}
                                        y={box.y}
                                        width={box.w}
                                        height={box.h}
                                        strokeDasharray="3 3"
                                        strokeWidth={selected ? 1.5 : 1}
                                        className={`transition-colors duration-200 ${selected ? "fill-primary/[0.06] stroke-primary" : "fill-background stroke-primary/60"}`}
                                    />
                                    {selected && <rect x={box.x} y={box.y} width={2.5} height={box.h} className="fill-primary" />}
                                    <text x={box.x + 10} y={box.y + 15} className="fill-primary/70 text-[8px] uppercase tabular-nums tracking-widest">
                                        {sub}
                                    </text>
                                    <text x={box.x + 10} y={box.y + 33} className="fill-primary text-[11px] font-bold uppercase tracking-wider">
                                        {title}
                                    </text>
                                </g>
                            );
                        })}

                        {/* Level 2: The 7 context folder cards */}
                        {DOC_BOXES.map(({ doc, index, x, y, w, h }) => {
                            const selected = active === doc.id;
                            const highlighted = hl ? hl.nodes.has(doc.id) : false;
                            const countText = doc.name === "skills" ? `${WORKFLOW_SKILLS_COUNT}+ skills` : `${doc.items.length} docs`;
                            const colSplit = doc.twoCol ? Math.ceil(doc.items.length / 2) : doc.items.length;

                            return (
                                <g
                                    key={doc.id}
                                    {...interact(doc.id, `Folder ${doc.name}: ${doc.role}, ${countText}`)}
                                    className={`cursor-pointer outline-none transition-opacity duration-200 ${nodeDim(doc.id)}`}
                                >
                                    <rect
                                        x={x}
                                        y={y}
                                        width={w}
                                        height={h}
                                        strokeDasharray={selected || highlighted ? undefined : "3 3"}
                                        strokeWidth={selected ? 1.5 : 1}
                                        className={`transition-colors duration-200 ${
                                            selected
                                                ? "fill-primary/[0.05] stroke-primary"
                                                : highlighted
                                                  ? "fill-background stroke-primary/75"
                                                  : "fill-background stroke-border"
                                        }`}
                                    />
                                    {selected && <rect x={x} y={y} width={2.5} height={h} className="fill-primary" />}

                                    {/* Header: index + count */}
                                    <text x={x + 9} y={y + 15} className="fill-muted-foreground/55 text-[8.5px] uppercase tabular-nums tracking-widest">
                                        {pad2(index + 1)}
                                    </text>
                                    <text x={x + w - 9} y={y + 15} textAnchor="end" className="fill-muted-foreground/55 text-[8.5px] uppercase tabular-nums tracking-widest">
                                        {countText}
                                    </text>

                                    {/* Folder title & role */}
                                    <text x={x + 9} y={y + 32} className="fill-foreground text-[11.5px] font-bold">
                                        {doc.name}/
                                    </text>
                                    <text x={x + 9} y={y + 46} className="fill-primary/85 text-[8.8px]">
                                        {doc.role}
                                    </text>

                                    {/* Hairline divider */}
                                    <line x1={x + 1} x2={x + w - 1} y1={y + 54} y2={y + 54} className="stroke-border/80" />

                                    {/* Tree file items */}
                                    {doc.items.map((item, j) => {
                                        const col = doc.twoCol && j >= colSplit ? 1 : 0;
                                        const row = col === 0 ? j : j - colSplit;
                                        const ix = col === 0 ? x + 9 : x + 158;
                                        const iy = y + 69 + row * DOC_ROW_H;
                                        const isLast = j === doc.items.length - 1;
                                        return (
                                            <text key={item} x={ix} y={iy} className={`text-[9.5px] ${selected ? "fill-foreground" : "fill-muted-foreground"}`}>
                                                <tspan className="fill-muted-foreground/45">{isLast ? "└\u00A0" : "├\u00A0"}</tspan>
                                                {item}
                                            </text>
                                        );
                                    })}
                                </g>
                            );
                        })}

                        {/* Main workflow step nodes (01..06) */}
                        {STEP_LIST.map((box, i) => {
                            const { step } = box;
                            const selected = active === step.id;
                            const highlighted = hl ? hl.nodes.has(step.id) : false;
                            const idle = !hl;

                            return (
                                <g
                                    key={step.id}
                                    {...interact(step.id, `Step ${pad2(step.index)} ${step.label}, ${step.actor}${step.gate ? ", gate" : ""}`)}
                                    className={`cursor-pointer outline-none transition-opacity duration-200 ${nodeDim(step.id)}`}
                                >
                                    <rect
                                        x={box.x}
                                        y={box.y}
                                        width={box.w}
                                        height={box.h}
                                        strokeWidth={selected ? 1.5 : 1}
                                        className={
                                            idle
                                                ? `node-light ${step.terminal ? "fill-primary/[0.04]" : "fill-background"}`
                                                : `transition-colors duration-200 ${
                                                      selected
                                                          ? "fill-primary/[0.06] stroke-primary"
                                                          : highlighted
                                                            ? `${step.terminal ? "fill-primary/[0.04]" : "fill-background"} stroke-primary/75`
                                                            : "fill-background stroke-border"
                                                  }`
                                        }
                                        style={
                                            idle
                                                ? {
                                                      animationDelay: `${i * STEP_MS}ms`,
                                                      animationDuration: `${STEP_LIST.length * STEP_MS}ms`,
                                                  }
                                                : undefined
                                        }
                                    />
                                    {/* Left emerald accent bar on active selection or terminal node */}
                                    {(selected || (idle && step.terminal)) && (
                                        <rect x={box.x} y={box.y} width={2.5} height={box.h} className="fill-primary" />
                                    )}
                                    {/* Gate diamond badge at top-right corner */}
                                    {step.gate && (
                                        <rect
                                            x={box.right - 4}
                                            y={box.y - 4}
                                            width={8}
                                            height={8}
                                            transform={`rotate(45 ${box.right} ${box.y})`}
                                            className="fill-background stroke-primary"
                                        />
                                    )}
                                    <text x={box.x + 12} y={box.y + 19} className="fill-muted-foreground/60 text-[9px] uppercase tabular-nums tracking-widest">
                                        <tspan className={step.terminal ? "fill-primary" : undefined}>{step.terminal ? "✓ done" : pad2(step.index)}</tspan>
                                        <tspan className={step.actor === "agent" ? "fill-primary" : "fill-muted-foreground"}>{`\u00A0·\u00A0${step.actor}`}</tspan>
                                    </text>
                                    <text
                                        x={box.right - 12}
                                        y={box.y + 19}
                                        textAnchor="end"
                                        className={`text-[8.5px] uppercase tracking-widest ${step.gate || step.terminal ? "fill-primary/80" : "fill-muted-foreground/50"}`}
                                    >
                                        {step.tag}
                                    </text>
                                    <text
                                        x={box.x + 12}
                                        y={box.y + 40}
                                        className={`text-[12.5px] font-bold uppercase tracking-wide ${step.terminal ? "fill-primary" : "fill-foreground"}`}
                                    >
                                        {step.label}
                                    </text>
                                </g>
                            );
                        })}
                    </svg>
                </div>

                {/* Mobile (< md): native vertical top-down schematic tree */}
                <div className="relative px-4 py-6 font-mono md:hidden">
                    <ol className="relative flex flex-col">
                        {/* 01 imagine ui */}
                        <MobileStepNode step={WORKFLOW_STEPS[0]} />
                        <MobileStem label="spec & ui" />

                        {/* 02 agent architecture */}
                        <MobileStepNode step={WORKFLOW_STEPS[1]} />
                        <MobileStem label="writes context" />

                        {/* Context folders sub-tree */}
                        <li className="relative pl-5">
                            {/* vertical spine down through the 7 folders */}
                            <span aria-hidden="true" className="absolute bottom-3 left-2 top-0 w-px bg-border" />
                            <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-widest text-muted-foreground/70">
                                <span>context · {WORKFLOW_DOCS.length} dirs</span>
                                <button
                                    type="button"
                                    onClick={toggleAllDirs}
                                    className="text-primary underline-offset-4 hover:underline"
                                >
                                    {allDirsOpen ? "collapse all" : "expand all"}
                                </button>
                            </div>
                            <ul className="flex flex-col gap-1.5">
                                {WORKFLOW_DOCS.map((doc, idx) => {
                                    const open = !!openDirs[doc.id];
                                    const countText = doc.name === "skills" ? `${WORKFLOW_SKILLS_COUNT}+` : String(doc.items.length);
                                    return (
                                        <li key={doc.id} className="relative">
                                            <span aria-hidden="true" className="absolute -left-3 top-4 h-px w-3 bg-border" />
                                            <button
                                                type="button"
                                                aria-expanded={open}
                                                onClick={() => toggleDir(doc.id)}
                                                className={`flex w-full items-center justify-between gap-2 border border-dashed px-3 py-2 text-left transition-colors ${
                                                    open ? "border-primary bg-primary/[0.04]" : "border-border bg-background hover:border-muted-foreground/50"
                                                }`}
                                            >
                                                <span className="flex min-w-0 items-baseline gap-2">
                                                    <span className="text-[9px] tabular-nums text-muted-foreground/55">{pad2(idx + 1)}</span>
                                                    <span className="text-xs font-bold text-foreground">{doc.name}/</span>
                                                    <span className="truncate text-[10px] text-primary/80">{doc.role}</span>
                                                </span>
                                                <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground/60">
                                                    {countText} {open ? "−" : "+"}
                                                </span>
                                            </button>
                                            {open && (
                                                <ul className="border-x border-b border-dashed border-primary/50 bg-background/90 px-3 py-2 text-[11px] text-muted-foreground">
                                                    {doc.items.map((item, j) => (
                                                        <li key={item} className="flex gap-2 py-0.5">
                                                            <span aria-hidden="true" className="text-muted-foreground/40">
                                                                {j === doc.items.length - 1 ? "└" : "├"}
                                                            </span>
                                                            {item}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        </li>
                        <MobileStem label="reads before every task" primary />

                        {/* 03 implement tasks */}
                        <MobileStepNode step={WORKFLOW_STEPS[2]} />
                        <MobileStem label="pr & diff" />

                        {/* 04 review (gate) */}
                        <MobileStepNode step={WORKFLOW_STEPS[3]} />
                        <MobileGateBranch loopLabel="↺ changes → 03 implement tasks" passLabel="approved" />

                        {/* 05 staging (gate) */}
                        <MobileStepNode step={WORKFLOW_STEPS[4]} />
                        <MobileGateBranch loopLabel="↺ fix → 03 implement tasks" passLabel="verified" />

                        {/* 06 ship */}
                        <MobileStepNode step={WORKFLOW_STEPS[5]} />
                        <li className="relative flex flex-col gap-1.5 pl-6 pt-2 text-[10px] uppercase tracking-widest">
                            <span aria-hidden="true" className="absolute bottom-2 left-2.5 top-0 w-px border-l border-dashed border-primary/50" />
                            <span className="relative flex items-center gap-2 text-primary">
                                <span aria-hidden="true" className="absolute -left-3.5 top-1/2 h-px w-3 border-t border-dashed border-primary/50" />
                                <span aria-hidden="true" className="size-1.5 bg-primary" />
                                production · live
                            </span>
                            <span className="relative flex items-center gap-2 text-primary/80">
                                <span aria-hidden="true" className="absolute -left-3.5 top-1/2 h-px w-3 border-t border-dashed border-primary/50" />
                                ↺ update docs → 02 agent architecture
                            </span>
                        </li>
                    </ol>
                </div>
            </div>

            {/* Live blueprint inspector strip */}
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-dashed border-border px-4 py-2.5 text-xs">
                {info ? (
                    <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="font-mono text-[10px] uppercase tabular-nums tracking-widest text-primary">[{info.code}]</span>
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-foreground">{info.title}</span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70">· {info.meta}</span>
                        <span className="font-sans text-[13px] text-muted-foreground">— {info.note}</span>
                    </p>
                ) : (
                    <p className="font-sans text-[13px] text-muted-foreground">{WORKFLOW_SUMMARY}</p>
                )}
                <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/55 md:inline">
                    {pinned ? "click or esc to reset" : "hover or select node"}
                </span>
            </div>
        </>
    );
}

function MobileStepNode({ step }: { step: WorkflowStep }) {
    return (
        <li className={`relative border px-3.5 py-3 ${step.terminal ? "border-primary/70 bg-primary/[0.04]" : "border-border bg-background"}`}>
            {step.terminal && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-primary" />}
            {step.gate && <span aria-hidden="true" className="absolute -right-1 -top-1 size-2 rotate-45 border border-primary bg-background" />}
            <div className="flex items-center justify-between text-[9px] uppercase tabular-nums tracking-widest text-muted-foreground/60">
                <span>
                    <span className={step.terminal ? "text-primary" : undefined}>{step.terminal ? "✓ done" : pad2(step.index)}</span>
                    <span className={step.actor === "agent" ? "text-primary" : "text-muted-foreground"}>{` · ${step.actor}`}</span>
                </span>
                <span className={step.gate || step.terminal ? "text-primary/80" : "text-muted-foreground/50"}>{step.tag}</span>
            </div>
            <p className={`mt-1 text-xs font-bold uppercase tracking-wider ${step.terminal ? "text-primary" : "text-foreground"}`}>{step.label}</p>
            <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">{step.note}</p>
        </li>
    );
}

function MobileStem({ label, primary }: { label: string; primary?: boolean }) {
    return (
        <li aria-hidden="true" className="relative flex items-center gap-3 py-2 pl-6 text-[9px] uppercase tracking-widest">
            <span className={`absolute inset-y-0 left-2.5 w-px ${primary ? "border-l border-dashed border-primary/70" : "bg-border"}`} />
            <span className={primary ? "text-primary" : "text-muted-foreground/65"}>↓ {label}</span>
        </li>
    );
}

function MobileGateBranch({ loopLabel, passLabel }: { loopLabel: string; passLabel: string }) {
    return (
        <li aria-hidden="true" className="relative flex flex-col gap-1.5 py-2.5 pl-6 text-[9px] uppercase tracking-widest">
            <span className="absolute inset-y-0 left-2.5 w-px bg-border" />
            <span className="relative inline-flex w-fit items-center gap-1.5 border border-dashed border-primary/50 bg-background px-2 py-0.5 text-primary">
                <span className="absolute -left-3.5 top-1/2 h-px w-3 border-t border-dashed border-primary/50" />
                {loopLabel}
            </span>
            <span className="text-muted-foreground/75">↓ {passLabel}</span>
        </li>
    );
}
