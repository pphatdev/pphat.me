"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { WORKFLOW_DOCS, WORKFLOW_SKILLS_COUNT, WORKFLOW_STEPS, type WorkflowDoc, type WorkflowStep } from "./workflow-data";

const pad2 = (n: number) => String(n).padStart(2, "0");

type NodeId =
    | "step-1"
    | "step-2"
    | "step-3"
    | "step-4"
    | "step-5"
    | "step-6"
    | "doc-project"
    | "doc-development"
    | "doc-operations"
    | "doc-rules"
    | "doc-skills"
    | "doc-test"
    | "doc-tasks";

interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}

interface EdgeDef {
    id: string;
    from: NodeId;
    to: NodeId;
    orientation: "vertical" | "horizontal";
    dashed?: boolean;
    /** Optional fixed bend Y so sibling tree branches share one crisp manifold rail when untouched. */
    railY?: number;
}

const DOC_WIDTHS: Record<string, number> = {
    project: 176,
    development: 176,
    operations: 172,
    rules: 160,
    skills: 340,
    test: 160,
    tasks: 172,
};

const DOC_GAP = 16;
const DOC_Y = 264;

// Default world coordinates (independent of container width; ~1452 × 634 world)
const INITIAL_NODES: Record<NodeId, Rect> = (() => {
    const docPositions: Record<string, Rect> = {};
    let cursor = 0;
    for (const doc of WORKFLOW_DOCS) {
        const w = DOC_WIDTHS[doc.name] ?? 172;
        const rows = doc.twoCol ? Math.ceil(doc.items.length / 2) : doc.items.length;
        const h = 86 + rows * 21;
        docPositions[`doc-${doc.name}`] = { x: cursor, y: DOC_Y, w, h };
        cursor += w + DOC_GAP;
    }
    const worldW = cursor - DOC_GAP; // 1452
    const cx = worldW / 2; // 726

    const execW = 260;
    const execGap = 60;
    const execTotal = execW * 4 + execGap * 3; // 1220
    const execStartX = Math.round(cx - execTotal / 2); // 116
    const execY = 548;

    return {
        "step-1": { x: Math.round(cx - 170), y: 20, w: 340, h: 78 },
        "step-2": { x: Math.round(cx - 190), y: 138, w: 380, h: 78 },
        ...(docPositions as Record<`doc-${string}`, Rect>),
        "step-3": { x: execStartX, y: execY, w: execW, h: 96 },
        "step-4": { x: execStartX + (execW + execGap), y: execY, w: execW, h: 96 },
        "step-5": { x: execStartX + (execW + execGap) * 2, y: execY, w: execW, h: 96 },
        "step-6": { x: execStartX + (execW + execGap) * 3, y: execY, w: execW, h: 96 },
    } as Record<NodeId, Rect>;
})();

const DOC_IDS = WORKFLOW_DOCS.map((d) => `doc-${d.name}` as NodeId);

const WRITES_RAIL_Y = 240;
const READS_RAIL_Y = 512;

const EDGES: EdgeDef[] = [
    { id: "e-1-2", from: "step-1", to: "step-2", orientation: "vertical" },
    ...DOC_IDS.map((docId) => ({
        id: `e-2-${docId}`,
        from: "step-2" as NodeId,
        to: docId,
        orientation: "vertical" as const,
        railY: WRITES_RAIL_Y,
    })),
    ...DOC_IDS.map((docId) => ({
        id: `e-${docId}-3`,
        from: docId,
        to: "step-3" as NodeId,
        orientation: "vertical" as const,
        dashed: true,
        railY: READS_RAIL_Y,
    })),
    { id: "e-3-4", from: "step-3", to: "step-4", orientation: "horizontal" },
    { id: "e-4-5", from: "step-4", to: "step-5", orientation: "horizontal" },
    { id: "e-5-6", from: "step-5", to: "step-6", orientation: "horizontal" },
];

/*
 * The first time the canvas comes into view the flow builds itself, card by card along the way the
 * work goes: 01, its link, 02, the writes rail, each folder in turn, the reads rail, then 03 → 06
 * with the links between them. Values are steps of BUILD_STEP ms.
 */
const BUILD_STEP = 120;
const BUILD_AT: Record<string, number> = {
    "step-1": 0,
    "e-1-2": 1,
    "step-2": 2,
    writes: 3,
    ...Object.fromEntries(DOC_IDS.map((id, i) => [id, 4 + i])),
    reads: 4 + DOC_IDS.length,
    "step-3": 5 + DOC_IDS.length,
    "e-3-4": 6 + DOC_IDS.length,
    "step-4": 7 + DOC_IDS.length,
    "e-4-5": 8 + DOC_IDS.length,
    "step-5": 9 + DOC_IDS.length,
    "e-5-6": 10 + DOC_IDS.length,
    "step-6": 11 + DOC_IDS.length,
};

/** What a piece of the flow wears: hidden until the build starts, then its keyframe at its step. */
interface Reveal {
    className: string;
    style?: CSSProperties;
}
const reveal = (built: boolean, key: string, kind: "card" | "line" = "card"): Reveal =>
    built
        ? { className: kind === "card" ? "wf-build" : "wf-build-line", style: { animationDelay: `${(BUILD_AT[key] ?? 0) * BUILD_STEP}ms` } }
        : { className: "opacity-0" };

const MIN_SCALE = 0.45;
const MAX_SCALE = 1.6;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Builds a clean right-angle orthogonal path between live node ports. */
function buildEdgePath(from: Rect, to: Rect, edge: EdgeDef, useDefaultRail: boolean): { d: string; sx: number; sy: number } {
    if (edge.orientation === "horizontal") {
        const sx = from.x + from.w;
        const sy = from.y + from.h / 2;
        const tx = to.x - 2;
        const ty = to.y + to.h / 2;

        if (tx >= sx + 16) {
            const mx = (sx + tx) / 2;
            return { d: `M${sx} ${sy} H${mx} V${ty} H${tx}`, sx, sy };
        }
        const my = (sy + ty) / 2;
        return { d: `M${sx} ${sy} H${sx + 20} V${my} H${tx - 20} V${ty} H${tx}`, sx, sy };
    }

    const sx = from.x + from.w / 2;
    const sy = from.y + from.h;
    const tx = to.x + to.w / 2;
    const ty = to.y - 2;

    if (ty >= sy + 20) {
        const midY =
            useDefaultRail && edge.railY !== undefined && edge.railY > sy + 8 && edge.railY < ty - 8
                ? edge.railY
                : (sy + ty) / 2;
        return { d: `M${sx} ${sy} V${midY} H${tx} V${ty}`, sx, sy };
    }
    const mx = (sx + tx) / 2;
    return { d: `M${sx} ${sy} V${sy + 18} H${mx} V${ty - 18} H${tx} V${ty}`, sx, sy };
}

/** Bounding box of all current nodes in world space. */
function getWorldBounds(nodes: Record<NodeId, Rect>) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const r of Object.values(nodes)) {
        if (r.x < minX) minX = r.x;
        if (r.y < minY) minY = r.y;
        if (r.x + r.w > maxX) maxX = r.x + r.w;
        if (r.y + r.h > maxY) maxY = r.y + r.h;
    }
    return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

/**
 * Interactive draggable & pannable flow canvas for Me & My Agent Flow.
 * The graph uses its own natural world coordinates (not tied to container width):
 *  - Drag any stage or folder card to reposition it; connected orthogonal SVG edges follow live.
 *  - Drag the empty canvas to pan; use +/- / Fit / Reset controls (or Ctrl/Cmd + wheel) to zoom.
 *  - Normal wheel scrolling is never intercepted, so the page scrolls smoothly past the section.
 *  - The first time it comes into view it builds itself card by card (BUILD_AT).
 */
export function WorkflowTree() {
    const viewportRef = useRef<HTMLDivElement>(null);
    const nodeRefs = useRef<Partial<Record<NodeId, HTMLDivElement | null>>>({});

    const [nodes, setNodes] = useState<Record<NodeId, Rect>>(INITIAL_NODES);
    const [view, setView] = useState({ x: 32, y: 20, scale: 1 });
    const [draggingNode, setDraggingNode] = useState<NodeId | null>(null);
    const [hoveredNode, setHoveredNode] = useState<NodeId | null>(null);
    const [panning, setPanning] = useState(false);
    const [movedNodes, setMovedNodes] = useState<Set<NodeId>>(() => new Set());
    const [dirtyView, setDirtyView] = useState(false);
    const [built, setBuilt] = useState(false);

    // Build the flow once, when a third of the canvas is on screen (at once under reduced motion).
    useEffect(() => {
        const vp = viewportRef.current;
        if (!vp) return;
        const io = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                setBuilt(true);
                io.disconnect();
            },
            { threshold: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.3 },
        );
        io.observe(vp);
        return () => io.disconnect();
    }, []);

    const dragRef = useRef<{
        kind: "node" | "pan";
        id?: NodeId;
        startClientX: number;
        startClientY: number;
        originX: number;
        originY: number;
    } | null>(null);

    const fitToViewport = useCallback((currentNodes: Record<NodeId, Rect>, allowSmallFloor = false) => {
        const vp = viewportRef.current;
        if (!vp) return;
        const vw = vp.clientWidth;
        const vh = vp.clientHeight;
        if (!vw || !vh) return;
        const b = getWorldBounds(currentNodes);
        const padX = 48;
        const padTop = 36;
        const padBottom = 56;
        const availH = vh - padTop - padBottom;
        const rawScale = Math.min((vw - padX * 2) / b.w, availH / b.h, 1);
        // On narrow screens, keep initial text readable and pan-ready unless the user explicitly clicked Fit.
        const scale = clamp(allowSmallFloor ? Math.max(rawScale, 0.72) : rawScale, MIN_SCALE, 1);
        const x = Math.round((vw - b.w * scale) / 2 - b.minX * scale);
        const y = Math.round(
            b.h * scale <= availH ? padTop + (availH - b.h * scale) / 2 - b.minY * scale : padTop - b.minY * scale,
        );
        setView({ x, y, scale });
    }, []);

    const dirtyViewRef = useRef(false);
    const hasMovedRef = useRef(false);
    useEffect(() => {
        dirtyViewRef.current = dirtyView;
        hasMovedRef.current = movedNodes.size > 0;
    }, [dirtyView, movedNodes.size]);

    // Measure actual DOM card heights & fit the flow into the viewport inside ResizeObserver
    // (runs on mount and resizes while untouched, avoiding synchronous setState in an effect body).
    useEffect(() => {
        const vp = viewportRef.current;
        if (!vp) return;
        let measured = false;
        const sync = () => {
            if (!measured) {
                measured = true;
                const next: Record<NodeId, Rect> = { ...INITIAL_NODES };
                let changed = false;
                for (const id of Object.keys(INITIAL_NODES) as NodeId[]) {
                    const el = nodeRefs.current[id];
                    if (!el) continue;
                    const h = el.offsetHeight;
                    const w = el.offsetWidth;
                    if (h && w && (h !== next[id].h || w !== next[id].w)) {
                        next[id] = { ...next[id], w, h };
                        changed = true;
                    }
                }
                if (changed) setNodes(next);
                fitToViewport(next, true);
                return;
            }
            if (!dirtyViewRef.current && !hasMovedRef.current) {
                setNodes((cur) => {
                    fitToViewport(cur, true);
                    return cur;
                });
            }
        };
        const ro = new ResizeObserver(sync);
        ro.observe(vp);
        return () => ro.disconnect();
    }, [fitToViewport]);

    // Ctrl/Cmd + wheel zooms toward the pointer; regular wheel always scrolls the page normally.
    useEffect(() => {
        const vp = viewportRef.current;
        if (!vp) return;
        const onWheel = (e: WheelEvent) => {
            if (!e.ctrlKey && !e.metaKey) return;
            e.preventDefault();
            const rect = vp.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;
            const factor = e.deltaY < 0 ? 1.1 : 0.9;
            setView((prev) => {
                const nextScale = clamp(prev.scale * factor, MIN_SCALE, MAX_SCALE);
                const k = nextScale / prev.scale;
                return {
                    scale: nextScale,
                    x: mx - (mx - prev.x) * k,
                    y: my - (my - prev.y) * k,
                };
            });
            setDirtyView(true);
        };
        vp.addEventListener("wheel", onWheel, { passive: false });
        return () => vp.removeEventListener("wheel", onWheel);
    }, []);

    const onCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = {
            kind: "pan",
            startClientX: e.clientX,
            startClientY: e.clientY,
            originX: view.x,
            originY: view.y,
        };
        setPanning(true);
    };

    const onNodePointerDown = (id: NodeId) => (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        const cur = nodes[id];
        dragRef.current = {
            kind: "node",
            id,
            startClientX: e.clientX,
            startClientY: e.clientY,
            originX: cur.x,
            originY: cur.y,
        };
        setDraggingNode(id);
    };

    const onPointerMove = (e: React.PointerEvent) => {
        const drag = dragRef.current;
        if (!drag) return;
        const dx = e.clientX - drag.startClientX;
        const dy = e.clientY - drag.startClientY;

        if (drag.kind === "pan") {
            setView((prev) => ({ ...prev, x: drag.originX + dx, y: drag.originY + dy }));
            if (Math.abs(dx) > 2 || Math.abs(dy) > 2) setDirtyView(true);
        } else if (drag.kind === "node" && drag.id) {
            const id = drag.id;
            const nx = Math.round(drag.originX + dx / view.scale);
            const ny = Math.round(drag.originY + dy / view.scale);
            setNodes((prev) => ({ ...prev, [id]: { ...prev[id], x: nx, y: ny } }));
            if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
                setMovedNodes((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
            }
        }
    };

    const onPointerUp = () => {
        dragRef.current = null;
        setDraggingNode(null);
        setPanning(false);
    };

    const zoomBy = (factor: number) => {
        const vp = viewportRef.current;
        if (!vp) return;
        const cx = vp.clientWidth / 2;
        const cy = vp.clientHeight / 2;
        setView((prev) => {
            const nextScale = clamp(prev.scale * factor, MIN_SCALE, MAX_SCALE);
            const k = nextScale / prev.scale;
            return {
                scale: nextScale,
                x: cx - (cx - prev.x) * k,
                y: cy - (cy - prev.y) * k,
            };
        });
        setDirtyView(true);
    };

    const handleFit = () => {
        fitToViewport(nodes, false);
        setDirtyView(false);
    };

    const handleReset = () => {
        const next: Record<NodeId, Rect> = { ...INITIAL_NODES };
        for (const id of Object.keys(INITIAL_NODES) as NodeId[]) {
            const el = nodeRefs.current[id];
            if (el && el.offsetHeight && el.offsetWidth) {
                next[id] = { ...next[id], w: el.offsetWidth, h: el.offsetHeight };
            }
        }
        setNodes(next);
        setMovedNodes(new Set());
        setDirtyView(false);
        fitToViewport(next, true);
    };

    const activeNode = draggingNode ?? hoveredNode;
    const writesUntouched = !movedNodes.has("step-2") && DOC_IDS.every((id) => !movedNodes.has(id));
    const readsUntouched = !movedNodes.has("step-3") && DOC_IDS.every((id) => !movedNodes.has(id));

    const renderedEdges = useMemo(() => {
        return EDGES.map((edge) => {
            const from = nodes[edge.from];
            const to = nodes[edge.to];
            const untouched = !movedNodes.has(edge.from) && !movedNodes.has(edge.to);
            const { d, sx, sy } = buildEdgePath(from, to, edge, untouched);
            const highlighted = activeNode !== null && (edge.from === activeNode || edge.to === activeNode);
            return { edge, d, sx, sy, highlighted };
        });
    }, [nodes, movedNodes, activeNode]);

    // Clean single-pass manifold geometry when tree groups haven't been dragged apart yet
    const docMidXs = DOC_IDS.map((id) => nodes[id].x + nodes[id].w / 2);
    const writesMinX = Math.min(...docMidXs);
    const writesMaxX = Math.max(...docMidXs);
    const step2BotX = nodes["step-2"].x + nodes["step-2"].w / 2;
    const step2BotY = nodes["step-2"].y + nodes["step-2"].h;
    const step3TopX = nodes["step-3"].x + nodes["step-3"].w / 2;
    const step3TopY = nodes["step-3"].y;
    const readsMinX = Math.min(step3TopX, ...docMidXs);
    const readsMaxX = Math.max(step3TopX, ...docMidXs);
    const writesBaseRailY = Math.min(DOC_Y - 16, Math.max(step2BotY + 18, WRITES_RAIL_Y));
    const readsBaseRailY = Math.min(step3TopY - 24, Math.max(...DOC_IDS.map((id) => nodes[id].y + nodes[id].h)) + 24);

    const draggedRect = draggingNode ? nodes[draggingNode] : null;
    const isDirty = movedNodes.size > 0 || dirtyView;

    return (
        <div
            ref={viewportRef}
            onPointerDown={onCanvasPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            role="region"
            aria-label="Interactive draggable workflow flow canvas"
            className={`relative h-[580px] w-full overflow-hidden select-none touch-none sm:h-[660px] lg:h-[720px] ${
                panning ? "cursor-grabbing" : "cursor-grab"
            }`}
        >
            {/* World transform layer — natural fixed coordinates, independent of container width */}
            <div
                className="absolute left-0 top-0 origin-top-left will-change-transform"
                style={{ transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})` }}
            >
                {/* Live orthogonal SVG edge layer (overflow-visible so edges extend cleanly anywhere in world space) */}
                <svg
                    aria-hidden="true"
                    width={1}
                    height={1}
                    className="pointer-events-none absolute left-0 top-0 overflow-visible"
                >
                    <defs>
                        <marker id="flow-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
                            <path d="M0 0.5 L7.5 4 L0 7.5 Z" className="fill-muted-foreground/75" />
                        </marker>
                        <marker id="flow-arrow-primary" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto">
                            <path d="M0 0.5 L7.5 4 L0 7.5 Z" className="fill-primary" />
                        </marker>
                    </defs>

                    {/* Root origin stem above 01 Imagine UI */}
                    <g {...reveal(built, "step-1", "line")}>
                        <rect x={nodes["step-1"].x + nodes["step-1"].w / 2 - 2.5} y={nodes["step-1"].y - 16} width={5} height={5} className="fill-primary" />
                        <path
                            d={`M${nodes["step-1"].x + nodes["step-1"].w / 2} ${nodes["step-1"].y - 11} V${nodes["step-1"].y - 1}`}
                            fill="none"
                            className="stroke-primary/70"
                        />
                    </g>

                    {/* Single-pass writes manifold when step-2 & folders are in default alignment */}
                    {writesUntouched && (
                        <g {...reveal(built, "writes", "line")}>
                            <path d={`M${step2BotX} ${step2BotY} V${writesBaseRailY}`} fill="none" className="stroke-muted-foreground/50" />
                            <line x1={writesMinX} x2={writesMaxX} y1={writesBaseRailY} y2={writesBaseRailY} className="stroke-muted-foreground/50" />
                            <rect x={step2BotX - 2} y={step2BotY - 2} width={4} height={4} className="fill-muted-foreground/70" />
                            <rect x={step2BotX - 2} y={writesBaseRailY - 2} width={4} height={4} className="fill-muted-foreground/75" />
                            {DOC_IDS.map((id) => {
                                const dx = nodes[id].x + nodes[id].w / 2;
                                return (
                                    <g key={`wb-${id}`} {...reveal(built, id, "line")}>
                                        <path
                                            d={`M${dx} ${writesBaseRailY} V${nodes[id].y - 2}`}
                                            fill="none"
                                            markerEnd="url(#flow-arrow)"
                                            className="stroke-muted-foreground/50"
                                        />
                                        <rect x={dx - 1.5} y={writesBaseRailY - 1.5} width={3} height={3} className="fill-muted-foreground/65" />
                                    </g>
                                );
                            })}
                        </g>
                    )}

                    {/* Single-pass dashed emerald reads manifold when folders & step-3 are in default alignment */}
                    {readsUntouched && (
                        <g {...reveal(built, "reads", "line")}>
                            <line
                                x1={readsMinX}
                                x2={readsMaxX}
                                y1={readsBaseRailY}
                                y2={readsBaseRailY}
                                strokeDasharray="4 4"
                                className="stroke-primary/55"
                            />
                            {DOC_IDS.map((id) => {
                                const dx = nodes[id].x + nodes[id].w / 2;
                                const dy = nodes[id].y + nodes[id].h;
                                return (
                                    <g key={`rb-${id}`}>
                                        <path
                                            d={`M${dx} ${dy} V${readsBaseRailY}`}
                                            fill="none"
                                            strokeDasharray="4 4"
                                            className="stroke-primary/55"
                                        />
                                        <rect x={dx - 1.5} y={dy - 1.5} width={3} height={3} className="fill-primary/80" />
                                        <rect x={dx - 1.5} y={readsBaseRailY - 1.5} width={3} height={3} className="fill-primary" />
                                    </g>
                                );
                            })}
                            <path
                                d={`M${step3TopX} ${readsBaseRailY} V${step3TopY - 2}`}
                                fill="none"
                                strokeDasharray="4 4"
                                markerEnd="url(#flow-arrow-primary)"
                                className="stroke-primary/75"
                            />
                            <path
                                d={`M${step3TopX} ${readsBaseRailY} V${step3TopY - 2}`}
                                fill="none"
                                strokeWidth={2}
                                strokeLinecap="round"
                                className="flow-dash stroke-primary"
                            />
                            <rect x={step3TopX - 2} y={readsBaseRailY - 2} width={4} height={4} className="fill-primary" />
                        </g>
                    )}

                    {renderedEdges.map(({ edge, d, sx, sy, highlighted }) => {
                        const isWriteEdge = edge.from === "step-2" && edge.to.startsWith("doc-");
                        const isReadEdge = edge.from.startsWith("doc-") && edge.to === "step-3";
                        // Skip duplicate base strokes when single-pass manifold handles the untouched idle state
                        if (isWriteEdge && writesUntouched && !highlighted) return null;
                        if (isReadEdge && readsUntouched && !highlighted) return null;

                        const usePath =
                            isWriteEdge && writesUntouched
                                ? `M${step2BotX} ${step2BotY} V${writesBaseRailY} H${nodes[edge.to].x + nodes[edge.to].w / 2} V${nodes[edge.to].y - 2}`
                                : isReadEdge && readsUntouched
                                  ? `M${nodes[edge.from].x + nodes[edge.from].w / 2} ${nodes[edge.from].y + nodes[edge.from].h} V${readsBaseRailY} H${step3TopX} V${step3TopY - 2}`
                                  : d;

                        const primary = highlighted || !!edge.dashed;
                        const mainFlow = !edge.dashed && edge.from.startsWith("step-") && edge.to.startsWith("step-");
                        return (
                            <g key={edge.id} {...reveal(built, edge.id, "line")}>
                                <path
                                    d={usePath}
                                    fill="none"
                                    strokeDasharray={edge.dashed ? "4 4" : undefined}
                                    strokeWidth={highlighted ? 1.5 : 1}
                                    markerEnd={primary ? "url(#flow-arrow-primary)" : "url(#flow-arrow)"}
                                    className={
                                        highlighted
                                            ? "stroke-primary"
                                            : edge.dashed
                                              ? "stroke-primary/55"
                                              : "stroke-muted-foreground/50"
                                    }
                                />
                                {(mainFlow || highlighted) && (
                                    <path d={usePath} fill="none" strokeWidth={2} strokeLinecap="round" className="flow-dash stroke-primary" />
                                )}
                                <rect
                                    x={sx - 2}
                                    y={sy - 2}
                                    width={4}
                                    height={4}
                                    className={primary ? "fill-primary" : "fill-muted-foreground/70"}
                                />
                            </g>
                        );
                    })}
                </svg>

                {/* Draggable Stage Cards (01..06) */}
                {WORKFLOW_STEPS.map((step) => {
                    const id = `step-${step.index}` as NodeId;
                    const rect = nodes[id];
                    const isDragging = draggingNode === id;
                    const isHovered = hoveredNode === id;
                    return (
                        <DraggableStageCard
                            key={id}
                            step={step}
                            rect={rect}
                            dragging={isDragging}
                            hovered={isHovered}
                            reveal={reveal(built, id)}
                            nodeRef={(el) => {
                                nodeRefs.current[id] = el;
                            }}
                            onPointerDown={onNodePointerDown(id)}
                            onMouseEnter={() => setHoveredNode(id)}
                            onMouseLeave={() => setHoveredNode((cur) => (cur === id ? null : cur))}
                        />
                    );
                })}

                {/* Draggable Context Folder Cards (01..07) */}
                {WORKFLOW_DOCS.map((doc, idx) => {
                    const id = `doc-${doc.name}` as NodeId;
                    const rect = nodes[id];
                    const isDragging = draggingNode === id;
                    const isHovered = hoveredNode === id;
                    return (
                        <DraggableDocCard
                            key={id}
                            doc={doc}
                            index={idx}
                            rect={rect}
                            dragging={isDragging}
                            hovered={isHovered}
                            reveal={reveal(built, id)}
                            nodeRef={(el) => {
                                nodeRefs.current[id] = el;
                            }}
                            onPointerDown={onNodePointerDown(id)}
                            onMouseEnter={() => setHoveredNode(id)}
                            onMouseLeave={() => setHoveredNode((cur) => (cur === id ? null : cur))}
                        />
                    );
                })}
            </div>

            {/* Bottom-left HUD: drag hint / live world coordinates while dragging */}
            <div
                aria-live="polite"
                className="pointer-events-none absolute bottom-3 left-3 z-30 flex items-center gap-2 border border-border bg-background/95 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
            >
                {draggedRect ? (
                    <>
                        <span className="size-1.5 bg-primary" />
                        <span className="tabular-nums text-primary">
                            x {String(draggedRect.x).padStart(4, "0")} · y {String(draggedRect.y).padStart(4, "0")}
                        </span>
                    </>
                ) : (
                    <span>drag nodes · drag canvas to pan</span>
                )}
            </div>

            {/* Bottom-right HUD: square hairline zoom / fit / reset controls */}
            <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute bottom-3 right-3 z-30 flex items-stretch gap-px border border-border bg-border font-mono text-[10px] uppercase tracking-widest"
            >
                <button
                    type="button"
                    onClick={() => zoomBy(1 / 1.15)}
                    aria-label="Zoom out"
                    className="flex h-7 w-7 items-center justify-center bg-background text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
                >
                    −
                </button>
                <span className="flex h-7 min-w-12 items-center justify-center bg-background px-2 tabular-nums text-foreground">
                    {Math.round(view.scale * 100)}%
                </span>
                <button
                    type="button"
                    onClick={() => zoomBy(1.15)}
                    aria-label="Zoom in"
                    className="flex h-7 w-7 items-center justify-center bg-background text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
                >
                    +
                </button>
                <button
                    type="button"
                    onClick={handleFit}
                    aria-label="Fit flow to view"
                    className="flex h-7 items-center justify-center bg-background px-2.5 text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
                >
                    fit
                </button>
                {isDirty && (
                    <button
                        type="button"
                        onClick={handleReset}
                        aria-label="Reset node positions and zoom"
                        className="flex h-7 items-center justify-center bg-background px-2.5 text-primary transition-colors hover:bg-muted/40"
                    >
                        reset
                    </button>
                )}
            </div>
        </div>
    );
}

function DraggableStageCard({
    step,
    rect,
    dragging,
    hovered,
    reveal,
    nodeRef,
    onPointerDown,
    onMouseEnter,
    onMouseLeave,
}: {
    step: WorkflowStep;
    rect: Rect;
    dragging: boolean;
    hovered: boolean;
    reveal: Reveal;
    nodeRef: (el: HTMLDivElement | null) => void;
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onMouseEnter: () => void;
    onMouseLeave: () => void;
}) {
    return (
        <div
            ref={nodeRef}
            onPointerDown={onPointerDown}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            style={{
                ...reveal.style,
                width: rect.w,
                transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
            }}
            className={`absolute left-0 top-0 ${reveal.className} ${step.index >= 3 ? "min-h-[96px]" : ""} ${
                dragging ? "z-20 cursor-grabbing" : "z-10 cursor-grab"
            } ${stageFrame(step, dragging || hovered)}`}
        >
            <StageFace step={step} active={dragging || hovered} />
        </div>
    );
}

function DraggableDocCard({
    doc,
    index,
    rect,
    dragging,
    hovered,
    reveal,
    nodeRef,
    onPointerDown,
    onMouseEnter,
    onMouseLeave,
}: {
    doc: WorkflowDoc;
    index: number;
    rect: Rect;
    dragging: boolean;
    hovered: boolean;
    reveal: Reveal;
    nodeRef: (el: HTMLDivElement | null) => void;
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onMouseEnter: () => void;
    onMouseLeave: () => void;
}) {
    return (
        <div
            ref={nodeRef}
            onPointerDown={onPointerDown}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            style={{
                ...reveal.style,
                width: rect.w,
                transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
            }}
            className={`absolute left-0 top-0 border ${reveal.className} ${
                dragging ? "z-20 cursor-grabbing" : "z-10 cursor-grab"
            } ${docFrame(dragging || hovered)}`}
        >
            <DocFace doc={doc} index={index} active={dragging || hovered} />
        </div>
    );
}

/** A stage card's frame (border, fill, padding), shared by the canvas and the stacked flow; the caller positions it. */
export function stageFrame(step: WorkflowStep, active: boolean) {
    const terminal = !!step.terminal;
    return `group flex flex-col gap-2.5 border px-4 py-3.5 font-mono transition-colors ${
        terminal
            ? active
                ? "border-primary bg-accent/50"
                : "border-primary/65 bg-accent/30"
            : active
              ? "border-primary bg-card"
              : "border-border bg-card/85"
    }`;
}

/** What's inside a stage card: the accent edge, number/actor row and label. */
export function StageFace({ step, active }: { step: WorkflowStep; active: boolean }) {
    const terminal = !!step.terminal;
    return (
        <>
            <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-0.5 bg-primary transition-opacity ${
                    terminal || active ? "opacity-100" : "opacity-0"
                }`}
            />
            <div className="flex items-center justify-between gap-3 text-[10px] uppercase tracking-widest">
                <span
                    className={`flex size-6 items-center justify-center border tabular-nums ${
                        terminal || active ? "border-primary text-primary" : "border-border text-muted-foreground"
                    }`}
                >
                    {terminal ? "✓" : pad2(step.index)}
                </span>
                <span className={step.actor === "agent" ? "text-primary" : "text-muted-foreground"}>{step.actor}</span>
            </div>
            <div>
                <h3 className={`text-[13px] font-bold uppercase leading-snug tracking-wider ${terminal ? "text-primary" : "text-foreground"}`}>
                    {step.label}
                </h3>
                {step.sub && <p className="mt-0.5 text-[11px] lowercase text-muted-foreground">{step.sub}</p>}
            </div>
        </>
    );
}

/** A folder card's frame (fill, padding) without its border, which the stacked grid draws as hairlines. */
export function docFrame(active: boolean) {
    return `group flex flex-col p-3.5 font-mono transition-colors ${active ? "border-primary bg-card" : "border-border bg-background"}`;
}

/** What's inside a folder card: name, index, role and its tree of contents. */
export function DocFace({ doc, index, active }: { doc: WorkflowDoc; index: number; active: boolean }) {
    const isSkills = !!doc.twoCol;
    return (
        <>
            <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-0.5 bg-primary transition-opacity ${active ? "opacity-100" : "opacity-0"}`}
            />
            <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-[13px] font-bold text-foreground">{doc.name}/</h4>
                <span className="text-[10px] tabular-nums text-muted-foreground/50">
                    {isSkills ? `${pad2(index + 1)} · ${WORKFLOW_SKILLS_COUNT}+` : pad2(index + 1)}
                </span>
            </div>
            <p className="mt-0.5 text-[10.5px] text-primary">{doc.role}</p>
            <ul
                aria-label={`${doc.name} contents`}
                className={`mt-2.5 grid gap-x-4 gap-y-0.5 border-t border-dashed border-border pt-2.5 text-[11.5px] leading-relaxed text-muted-foreground ${
                    isSkills ? "grid-flow-col grid-cols-2 grid-rows-6" : ""
                }`}
            >
                {doc.items.map((item, j) => (
                    <li key={item} className={`flex items-baseline gap-1.5 ${active ? "text-foreground/90" : ""}`}>
                        <span aria-hidden="true" className="text-muted-foreground/40">
                            {j === doc.items.length - 1 ? "└" : "├"}
                        </span>
                        <span className="whitespace-nowrap">{item}</span>
                    </li>
                ))}
            </ul>
        </>
    );
}
