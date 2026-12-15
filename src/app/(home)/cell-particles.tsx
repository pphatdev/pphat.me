"use client";

import { useEffect, useRef } from "react";

/** Css px between particles, and each particle's side at rest. */
const STEP = 12;
const DOT = 1.5;
/** Brush radius in css px: full strength at the pointer, none past it. */
const RADIUS = 110;
/** Per second: how fast particles light under the pointer, and how slowly they fade (the trail). */
const RISE = 9;
const FALL = 2.2;
/** How far (px) particles are pushed out from the pointer, and how fast they follow. */
const PUSH = 7;
const FOLLOW = 10;
/** Share of particles that light in the accent rather than grey. */
const ACCENT = 0.14;

const smoothstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

/**
 * A hover field for one stack cell: a grid of square particles, unseen at rest, that light up
 * around the pointer, drift out from it and twinkle, a few in the accent (more of them in an
 * `accent` cell), then fade back behind it as a short trail. Mouse and pen only; idle (no frames)
 * once everything has faded. Under reduced motion they light in place without drifting or
 * twinkling. Sits behind the cell's content: the parent needs `relative isolate`.
 */
export function CellParticles({ accent = false }: { accent?: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const host = canvas?.parentElement;
        if (!canvas || !host) return;
        // made on the first hover: a canvas with a context is a layer of its own, and a page-full of
        // idle ones slows every scroll frame
        let ctx: CanvasRenderingContext2D | null = null;

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const share = accent ? ACCENT * 3 : ACCENT;
        let width = 0;
        let height = 0;
        let n = 0;
        // per particle: rest position, offset, light, and a fixed seed for colour and twinkle
        let x0 = new Float32Array(0);
        let y0 = x0, ox = x0, oy = x0, lit = x0, seed = x0;
        let grey = "215 16% 47%";
        let primary = "160 84% 39%";
        const pointer = { x: 0, y: 0, inside: false };
        let raf = 0;
        let last = 0;

        const build = () => {
            ctx ??= canvas.getContext("2d");
            if (!ctx) return;
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = rect.width;
            height = rect.height;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const cols = Math.ceil(width / STEP);
            const rows = Math.ceil(height / STEP);
            n = cols * rows;
            x0 = new Float32Array(n);
            y0 = new Float32Array(n);
            ox = new Float32Array(n);
            oy = new Float32Array(n);
            lit = new Float32Array(n);
            seed = new Float32Array(n);
            for (let i = 0; i < n; i++) {
                x0[i] = (i % cols) * STEP + STEP / 2;
                y0[i] = Math.floor(i / cols) * STEP + STEP / 2;
                seed[i] = Math.random();
            }
            const cs = getComputedStyle(canvas);
            grey = cs.getPropertyValue("--muted-foreground").trim() || grey;
            primary = cs.getPropertyValue("--primary").trim() || primary;
        };

        const frame = (t: number) => {
            if (!ctx) return;
            const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60);
            last = t;
            ctx.clearRect(0, 0, width, height);
            let busy = pointer.inside;
            const rise = Math.min(1, dt * RISE);
            const fall = Math.min(1, dt * FALL);
            const follow = Math.min(1, dt * FOLLOW);

            for (let i = 0; i < n; i++) {
                const dx = x0[i] - pointer.x;
                const dy = y0[i] - pointer.y;
                const d = Math.hypot(dx, dy) || 1;
                const target = pointer.inside ? smoothstep(RADIUS, 0, d) : 0;
                lit[i] += (target - lit[i]) * (target > lit[i] ? rise : fall);
                if (!reduced) {
                    const push = target * PUSH;
                    ox[i] += ((dx / d) * push - ox[i]) * follow;
                    oy[i] += ((dy / d) * push - oy[i]) * follow;
                }
                const a = lit[i];
                if (a < 0.01) {
                    lit[i] = 0;
                    continue;
                }
                busy = true;
                const twinkle = reduced ? 1 : 0.6 + 0.4 * Math.sin(t / 260 + seed[i] * 40);
                const hot = seed[i] < share;
                const side = DOT + a * (hot ? 1.5 : 1);
                ctx.fillStyle = `hsl(${hot ? primary : grey} / ${(a * twinkle * (hot ? 0.9 : 0.5)).toFixed(3)})`;
                ctx.fillRect(x0[i] + ox[i] - side / 2, y0[i] + oy[i] - side / 2, side, side);
            }

            if (busy) raf = requestAnimationFrame(frame);
            else {
                raf = 0;
                last = 0;
            }
        };
        const wake = () => {
            if (!raf) raf = requestAnimationFrame(frame);
        };

        const move = (e: PointerEvent) => {
            if (e.pointerType === "touch") return;
            if (!ctx) build();
            const rect = canvas.getBoundingClientRect();
            pointer.x = e.clientX - rect.left;
            pointer.y = e.clientY - rect.top;
            pointer.inside = true;
            wake();
        };
        const leave = () => {
            pointer.inside = false;
            if (ctx) wake();
        };

        const resize = new ResizeObserver(() => {
            if (!ctx) return;
            build();
            wake();
        });
        resize.observe(host);
        host.addEventListener("pointermove", move);
        host.addEventListener("pointerleave", leave);
        return () => {
            cancelAnimationFrame(raf);
            resize.disconnect();
            host.removeEventListener("pointermove", move);
            host.removeEventListener("pointerleave", leave);
        };
    }, [accent]);

    return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />;
}
