"use client";

import { useEffect, useRef } from "react";
import { watchScrolling } from "./while-still";

/**
 * Hero backdrop — "blueprint HUD".
 *
 *  - Blueprint grid: faint major lines every MAJOR cells with "+" marks at
 *    their crossings (no in-between dots).
 *  - Pointer: marks near the cursor brighten (they don't move); dashed
 *    crosshair lines + a coordinate readout follow it.
 *  - Activity: random cells on major lines flash and fade.
 *  - Rulers: tick marks with numbers down both side edges and along the top;
 *    the right one scrolls upward like a tape, its numbers counting on.
 *
 * Runs at ~30fps only while on screen and the tab is visible; fully static
 * under prefers-reduced-motion.
 */

const GAP = 24;          // grid cell (px)
const MAJOR = 4;         // major line every N cells
const RADIUS = 150;      // pointer influence radius (px)
const ARM = 3.5;         // half-length of a "+" mark (px)
// Opacities, tuned for the neutral (grey) palette on the dark hero.
const LINE_A = 0.1;      // major grid lines (uses --border)
const BASE_A = 0.14;     // resting "+" marks (cursor highlights reach full)
const CELL_FILL_A = 0.03;
const CELL_STROKE_A = 0.1;
const RULER_A = 0.3;
const RULER_SPEED = 18; // px/s the right ruler scrolls up
const EASE = 0.16;       // follow speed (0..1)
const MAX_CELLS = 8;
const FRAME_MS = 1000 / 30;

type Mark = { x: number; y: number; s: number };
type Cell = { x: number; y: number; born: number; life: number };

export function TechField({ className = "" }: { className?: string }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let marks: Mark[] = [];
        let cells: Cell[] = [];
        let width = 0;
        let height = 0;
        let offX = 0;
        let offY = 0;
        let color = "212 10% 66%";
        let lineColor = "212 14% 18%";
        let mono = "ui-monospace, monospace";
        let raf = 0;
        let rulerShift = 0; // how far the right ruler has scrolled up (px)
        let last = 0;
        let lastCell = 0;
        let visible = true;
        let scrolling = false; // held while the page scrolls, to leave it the frames
        const pointer = { x: -9999, y: -9999, inside: false };

        const readTheme = () => {
            // read from the canvas itself so a scoped theme (e.g. a `.dark` hero) applies
            const cs = getComputedStyle(canvas);
            color = cs.getPropertyValue("--muted-foreground").trim() || color;
            lineColor = cs.getPropertyValue("--border").trim() || lineColor;
            const font = cs.getPropertyValue("--font-mono").trim();
            mono = font ? `${font}, ui-monospace, monospace` : mono;
        };

        const build = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = rect.width;
            height = rect.height;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // centre the major grid so the composition is symmetric
            const majorPx = GAP * MAJOR;
            offX = ((width / 2) % majorPx);
            offY = ((height / 2) % majorPx);
            marks = [];
            for (let j = 0, y = offY - majorPx; y <= height + GAP; j++, y += GAP) {
                for (let i = 0, x = offX - majorPx; x <= width + GAP; i++, x += GAP) {
                    // only the major crossings get a mark — no in-between dots
                    if (i % MAJOR === 0 && j % MAJOR === 0) marks.push({ x, y, s: 0 });
                }
            }
            cells = [];
        };

        const spawnCell = (now: number): Cell => {
            // pick a cell touching a major line so activity sits on the "traces"
            const majorPx = GAP * MAJOR;
            const cols = Math.ceil(width / majorPx);
            const rows = Math.ceil(height / majorPx);
            const cx = offX + Math.floor(Math.random() * cols) * majorPx + Math.floor(Math.random() * MAJOR) * GAP;
            const cy = offY + Math.floor(Math.random() * rows) * majorPx;
            return { x: cx, y: Math.random() < 0.5 ? cy : cy - GAP, born: now, life: 900 + Math.random() * 900 };
        };

        const draw = (now: number, dt: number) => {
            ctx.clearRect(0, 0, width, height);
            const majorPx = GAP * MAJOR;

            // 1. major grid lines
            ctx.strokeStyle = `hsl(${lineColor} / ${LINE_A})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = offX; x <= width; x += majorPx) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, height); }
            for (let y = offY; y <= height; y += majorPx) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(width, Math.round(y) + 0.5); }
            ctx.stroke();

            // 2. activity cells
            for (const c of cells) {
                const t = (now - c.born) / c.life;
                const a = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
                ctx.fillStyle = `hsl(${color} / ${(CELL_FILL_A * Math.max(0, a)).toFixed(3)})`;
                ctx.fillRect(c.x + 1, c.y + 1, GAP - 1, GAP - 1);
                ctx.strokeStyle = `hsl(${color} / ${(CELL_STROKE_A * Math.max(0, a)).toFixed(3)})`;
                ctx.strokeRect(c.x + 1.5, c.y + 1.5, GAP - 2, GAP - 2);
            }

            // 3. "+" marks at major crossings; they brighten near the pointer (no movement)
            ctx.lineWidth = 1;
            for (const m of marks) {
                let ts = 0;
                if (pointer.inside && !reduced) {
                    const dist = Math.hypot(m.x - pointer.x, m.y - pointer.y);
                    if (dist < RADIUS) {
                        const f = 1 - dist / RADIUS;
                        ts = f * f * (3 - 2 * f); // smoothstep
                    }
                }
                m.s += (ts - m.s) * EASE;

                const a = BASE_A + (1 - BASE_A) * m.s;
                ctx.strokeStyle = `hsl(${color} / ${a.toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(m.x - ARM, m.y + 0.5); ctx.lineTo(m.x + ARM, m.y + 0.5);
                ctx.moveTo(m.x + 0.5, m.y - ARM); ctx.lineTo(m.x + 0.5, m.y + ARM);
                ctx.stroke();
            }

            // 4. rulers on both side edges: the left one fixed, the right one scrolling up
            ctx.fillStyle = `hsl(${color} / ${RULER_A})`;
            ctx.font = `9px ${mono}`;
            ctx.textBaseline = "middle";
            for (let y = offY % GAP; y <= height; y += GAP) {
                const isMajor = Math.abs(((y - offY) / GAP) % MAJOR) < 0.01;
                const len = isMajor ? 10 : 5;
                ctx.fillRect(0, Math.round(y), len, 1);
                if (isMajor && y > 20 && y < height - 20) {
                    ctx.textAlign = "left";
                    ctx.fillText(String(Math.round(y)).padStart(4, "0"), 14, y);
                }
            }
            const shift = rulerShift % GAP;
            const step0 = Math.floor(rulerShift / GAP);
            const base = offY % GAP;
            const first = Math.round((base - offY) / GAP) + step0; // tape index of the first tick
            ctx.textAlign = "right";
            for (let k = 0, y = base - shift; y <= height + GAP; k++, y += GAP) {
                // ticks are indexed along the endless tape, so majors and labels travel with it
                const n = first + k;
                const isMajor = ((n % MAJOR) + MAJOR) % MAJOR === 0;
                const len = isMajor ? 10 : 5;
                ctx.fillRect(width - len, Math.round(y), len, 1);
                if (isMajor && y > 20 && y < height - 20) {
                    // fade labels in at the bottom edge and out at the top
                    const edge = Math.min(1, (y - 20) / 40, (height - 20 - y) / 40);
                    ctx.globalAlpha = Math.max(0, edge);
                    ctx.fillText(String(Math.round(offY + n * GAP)).padStart(4, "0"), width - 14, y);
                    ctx.globalAlpha = 1;
                }
            }

            // 4b. ruler along the top edge (same ticks/labels as the sides, measuring x)
            ctx.textBaseline = "top";
            ctx.textAlign = "center";
            for (let x = offX % GAP; x <= width; x += GAP) {
                const isMajor = Math.abs(((x - offX) / GAP) % MAJOR) < 0.01;
                const len = isMajor ? 10 : 5;
                ctx.fillRect(Math.round(x), 0, 1, len);
                if (isMajor && x > 48 && x < width - 48) {
                    ctx.fillText(String(Math.round(x)).padStart(4, "0"), x, 14);
                }
            }
            ctx.textBaseline = "middle";

            // 5. cursor HUD: dashed crosshair + coordinate readout
            if (pointer.inside && !reduced && pointer.x >= 0 && pointer.y >= 0 && pointer.x <= width && pointer.y <= height) {
                ctx.save();
                ctx.strokeStyle = `hsl(${color} / 0.22)`;
                ctx.setLineDash([3, 5]);
                ctx.beginPath();
                ctx.moveTo(0, Math.round(pointer.y) + 0.5); ctx.lineTo(width, Math.round(pointer.y) + 0.5);
                ctx.moveTo(Math.round(pointer.x) + 0.5, 0); ctx.lineTo(Math.round(pointer.x) + 0.5, height);
                ctx.stroke();
                ctx.restore();

                const label = `X ${String(Math.round(pointer.x)).padStart(4, "0")} · Y ${String(Math.round(pointer.y)).padStart(4, "0")}`;
                ctx.font = `10px ${mono}`;
                const w = ctx.measureText(label).width + 12;
                const lx = Math.min(pointer.x + 14, width - w - 4);
                const ly = Math.max(pointer.y - 26, 4);
                ctx.fillStyle = `hsl(${color} / 0.12)`;
                ctx.fillRect(lx, ly, w, 18);
                ctx.strokeStyle = `hsl(${color} / 0.5)`;
                ctx.strokeRect(lx + 0.5, ly + 0.5, w - 1, 17);
                ctx.fillStyle = `hsl(${color} / 0.95)`;
                ctx.textAlign = "left";
                ctx.textBaseline = "middle";
                ctx.fillText(label, lx + 6, ly + 9.5);
            }

            if (reduced) return;

            // advance animated state
            rulerShift += RULER_SPEED * (dt / 1000);
            cells = cells.filter((c) => now - c.born < c.life);
            if (cells.length < MAX_CELLS && now - lastCell > 260) {
                cells.push(spawnCell(now));
                lastCell = now;
            }
        };

        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);
            const dt = now - last;
            if (dt < FRAME_MS) return;
            last = now;
            draw(now, Math.min(dt, 100));
        };

        const start = () => {
            if (reduced || raf || !visible || scrolling || document.hidden) return;
            last = performance.now();
            raf = requestAnimationFrame(loop);
        };
        const stop = () => {
            cancelAnimationFrame(raf);
            raf = 0;
        };

        const onMove = (e: PointerEvent) => {
            const rect = canvas.getBoundingClientRect();
            pointer.x = e.clientX - rect.left;
            pointer.y = e.clientY - rect.top;
            pointer.inside = pointer.x >= -RADIUS && pointer.y >= -RADIUS && pointer.x <= rect.width + RADIUS && pointer.y <= rect.height + RADIUS;
        };
        const onLeave = () => { pointer.inside = false; };
        const onVisibility = () => (document.hidden ? stop() : start());

        readTheme();
        build();
        draw(performance.now(), 0);
        start();

        const mo = new MutationObserver(() => {
            readTheme();
            if (reduced) draw(performance.now(), 0);
        });
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

        const ro = new ResizeObserver(() => {
            build();
            draw(performance.now(), 0);
        });
        ro.observe(canvas);

        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) start(); else stop();
        });
        io.observe(canvas);

        const unwatch = watchScrolling(
            () => { scrolling = true; stop(); },
            () => { scrolling = false; start(); },
        );
        window.addEventListener("pointermove", onMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        document.addEventListener("visibilitychange", onVisibility);

        return () => {
            unwatch();
            stop();
            mo.disconnect();
            ro.disconnect();
            io.disconnect();
            window.removeEventListener("pointermove", onMove);
            document.documentElement.removeEventListener("pointerleave", onLeave);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, []);

    return <canvas ref={canvasRef} aria-hidden className={`block w-full h-full ${className}`} />;
}
