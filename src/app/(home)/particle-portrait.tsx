"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

/** Css px per particle: a 176px portrait is a 44 × 44 field. */
const STEP = 4;
/** Brush radius as a share of the portrait's side: full strength inside 60% of it, none past it. */
const RADIUS = 0.3;
/** Per second: how fast a particle turns under the brush, and how slowly it turns back (the trail). */
const RISE = 7;
const FALL = 1.6;
/** How fast a click's ripple spreads, in portrait sides per second. */
const WAVE = 1.8;

interface Particle {
    x: number;
    y: number;
    /** 0 = first image, 1 = second. */
    s: number;
    /** Fixed per-particle randomness: angle jitter, how far it flies. */
    jitter: number;
    reach: number;
    /** Flight direction, set from the pointer (or a click's ripple) as the particle starts to turn. */
    ux: number;
    uy: number;
    /** The last ripple that reached it. */
    wave: number;
    /** From (grey) and to (rgba) colours. */
    g: number;
    r: number;
    gr: number;
    b: number;
    a: number;
}

const smoothstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

/** An image's pixels on a cols × rows grid, cropped like `object-cover` (centred). */
function sample(img: HTMLImageElement, cols: number, rows: number) {
    const c = document.createElement("canvas");
    c.width = cols;
    c.height = rows;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    const scale = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
    return ctx.getImageData(0, 0, cols, rows).data;
}

function load(src: string) {
    return new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new window.Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

/**
 * The portrait with a second one under it, uncovered by a particle brush: wherever the pointer
 * goes, the grey photo around it breaks into square particles that fly out from the pointer and
 * settle back as the second image, in colour; behind the pointer they fade back, leaving a short
 * trail. Only the brushed area changes. A click (or Enter / Space) turns the whole portrait over
 * in a ripple from where it landed, and it stays turned (drawn sharp once settled); another click
 * ripples it back. The first image is a real `next/image` (alt text, lazy); a canvas over it cuts
 * out and redraws just the particles in play. Under reduced motion the particles change colour
 * in place without flying.
 */
export function ParticlePortrait({ from, to, alt, size }: { from: string; to: string; alt: string; size: number }) {
    const wrap = useRef<HTMLSpanElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const el = wrap.current;
        const cv = canvas.current;
        if (!el || !cv) return;
        const ctx = cv.getContext("2d");
        if (!ctx) return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        let particles: Particle[] = [];
        let css = 0; // canvas side, css px
        let cell = 0;
        let pointer: { x: number; y: number } | null = null;
        /** Clicked over to the second image. */
        let locked = false;
        /** The ripple a click sets off: its origin, start time and id. */
        let wave: { x: number; y: number; start: number; id: number } | null = null;
        let a: HTMLImageElement | null = null;
        let b: HTMLImageElement | null = null;
        let raf = 0;
        let last = 0;
        let alive = true;

        const bg = () => `hsl(${getComputedStyle(document.documentElement).getPropertyValue("--background").trim()})`;

        const build = (a: HTMLImageElement, b: HTMLImageElement) => {
            css = el.clientWidth;
            const dpr = window.devicePixelRatio || 1;
            cv.width = Math.round(css * dpr);
            cv.height = Math.round(css * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = Math.max(1, Math.floor(css / STEP));
            cell = css / n;
            const pa = sample(a, n, n);
            const pb = sample(b, n, n);
            particles = [];
            for (let j = 0; j < n; j++) {
                for (let i = 0; i < n; i++) {
                    const k = (j * n + i) * 4;
                    particles.push({
                        x: i * cell,
                        y: j * cell,
                        s: locked ? 1 : 0,
                        jitter: (Math.random() - 0.5) * 1.2,
                        reach: 0.5 + Math.random(),
                        ux: 0,
                        uy: 0,
                        wave: 0,
                        g: Math.round(pa[k] * 0.299 + pa[k + 1] * 0.587 + pa[k + 2] * 0.114),
                        r: pb[k],
                        gr: pb[k + 1],
                        b: pb[k + 2],
                        a: pb[k + 3] / 255,
                    });
                }
            }
            ctx.clearRect(0, 0, css, css);
            wake();
        };

        const aimAway = (p: Particle, dx: number, dy: number) => {
            const angle = Math.atan2(dy, dx) + p.jitter;
            p.ux = Math.cos(angle);
            p.uy = Math.sin(angle);
        };

        /** Advance every particle toward its goal by `dt` seconds and draw; false once at rest. */
        const step = (dt: number, now: number) => {
            const radius = css * RADIUS;
            const fly = reduced ? 0 : cell * 2.5;
            const reach = wave ? ((now - wave.start) / 1000) * WAVE * css : 0;
            if (wave && reach > css * Math.SQRT2 + radius) wave = null;
            let active = false;
            let settled = true;

            for (const p of particles) {
                const cx = p.x + cell / 2;
                const cy = p.y + cell / 2;
                // inside a ripple the new state holds; outside it, still the old one
                let on = locked;
                if (wave) {
                    const wx = cx - wave.x;
                    const wy = cy - wave.y;
                    if (Math.hypot(wx, wy) <= reach) {
                        if (p.wave !== wave.id) {
                            p.wave = wave.id;
                            aimAway(p, wx, wy);
                        }
                    } else on = !locked;
                }
                let goal = 1;
                if (!on) {
                    goal = 0;
                    if (pointer) {
                        const dx = cx - pointer.x;
                        const dy = cy - pointer.y;
                        goal = 1 - smoothstep(radius * 0.6, radius, Math.hypot(dx, dy));
                        // aim the flight away from the pointer as the particle starts to turn
                        if (goal > p.s && p.s < 0.05) aimAway(p, dx, dy);
                    }
                }
                // the brush's trail fades slowly; a ripple turns particles back as fast as it turns them over
                const fall = wave && p.wave === wave.id ? RISE : FALL;
                p.s = goal > p.s ? Math.min(goal, p.s + RISE * dt) : Math.max(goal, p.s - fall * dt);
                if (p.s > 0.002) active = true;
                if (p.s < 1) settled = false;
            }

            ctx.clearRect(0, 0, css, css);
            if (!active) return false;
            ctx.fillStyle = bg();
            // turned over and settled: the second image, sharp
            if (locked && !wave && settled && b) {
                const scale = Math.max(css / b.naturalWidth, css / b.naturalHeight);
                const w = b.naturalWidth * scale;
                const h = b.naturalHeight * scale;
                ctx.fillRect(0, 0, css, css);
                ctx.drawImage(b, (css - w) / 2, (css - h) / 2, w, h);
                return false;
            }

            // cut the turned particles out of the photo underneath...
            for (const p of particles) if (p.s > 0.002) ctx.fillRect(p.x, p.y, cell, cell);
            // ...then draw them in flight: out and back along their direction, grey → colour
            const dot = Math.max(1, cell - 1);
            for (const p of particles) {
                const q = p.s;
                if (q <= 0.002) continue;
                const a = 1 + (p.a - 1) * q;
                if (a <= 0.02) continue;
                const arc = Math.sin(Math.PI * q);
                const lift = arc * fly * p.reach;
                const r = Math.round(p.g + (p.r - p.g) * q);
                const g = Math.round(p.g + (p.gr - p.g) * q);
                const b = Math.round(p.g + (p.b - p.g) * q);
                ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
                const s = dot * (1 - 0.35 * arc);
                ctx.fillRect(p.x + p.ux * lift + (cell - s) / 2, p.y + p.uy * lift + (cell - s) / 2, s, s);
            }
            return true;
        };

        const tick = (now: number) => {
            const dt = Math.min(now - last, 50) / 1000;
            last = now;
            const busy = step(dt, now);
            raf = busy || wave || (pointer && !locked) ? requestAnimationFrame(tick) : 0;
        };

        const wake = () => {
            if (raf || !particles.length) return;
            last = performance.now();
            raf = requestAnimationFrame(tick);
        };

        const move = (e: PointerEvent) => {
            const box = el.getBoundingClientRect();
            pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
            wake();
        };
        const leave = () => {
            pointer = null;
            wake();
        };
        /** Turn the whole portrait over (or back) in a ripple from (x, y), css px in the portrait. */
        const flip = (x: number, y: number) => {
            locked = !locked;
            el.setAttribute("aria-pressed", String(locked));
            wave = { x, y, start: performance.now(), id: (wave?.id ?? 0) + 1 };
            wake();
        };
        const click = (e: MouseEvent) => {
            const box = el.getBoundingClientRect();
            // a keyboard "click" has no position: ripple from the centre
            flip(e.detail ? e.clientX - box.left : css / 2, e.detail ? e.clientY - box.top : css / 2);
        };
        const key = (e: KeyboardEvent) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            flip(css / 2, css / 2);
        };
        el.addEventListener("pointerenter", move);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        el.addEventListener("pointercancel", leave);
        el.addEventListener("click", click);
        el.addEventListener("keydown", key);

        // Both photos load, and the particles are sampled, only as the portrait nears the screen.
        const io = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                io.disconnect();
                Promise.all([load(from), load(to)])
                    .then(([ia, ib]) => {
                        if (!alive) return;
                        a = ia;
                        b = ib;
                        build(ia, ib);
                    })
                    .catch(() => {});
            },
            { rootMargin: "400px 0px" },
        );
        io.observe(el);

        const ro = new ResizeObserver(() => {
            if (a && b && el.clientWidth !== css) build(a, b);
        });
        ro.observe(el);

        return () => {
            alive = false;
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            el.removeEventListener("pointerenter", move);
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerleave", leave);
            el.removeEventListener("pointercancel", leave);
            el.removeEventListener("click", click);
            el.removeEventListener("keydown", key);
        };
    }, [from, to]);

    return (
        <span
            ref={wrap}
            role="button"
            tabIndex={0}
            aria-pressed="false"
            aria-label={`${alt}: show another photo`}
            className="absolute inset-0 block cursor-pointer touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
            <Image src={from} alt={alt} width={size} height={size} className="size-full object-cover grayscale" />
            <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
        </span>
    );
}
