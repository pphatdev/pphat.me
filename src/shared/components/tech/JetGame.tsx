"use client";

import { useEffect, useRef } from "react";
import { watchScrolling } from "./while-still";

/**
 * Hero mini-game, drawn on a canvas behind the hero content.
 *
 *  - A small jet sits on the bottom edge (just above the stack rows) and eases left/right
 *    to the pointer's x, its exhaust flame flickering.
 *  - It fires on its own, each shot aimed at the pointer (straight up when the pointer is
 *    below the jet).
 *  - Shooting stars drift down from the top; a hit bursts one into sparks and counts on the
 *    `hits` readout beside the jet. Now and then a tech stack logo falls instead, ringed in
 *    the accent: a bonus worth BONUS_PTS, with a "+N" that floats up where it burst. Logos
 *    come from the brand sprite, recoloured to the theme's ink and drawn as images.
 *  - Combo: hits less than COMBO_MS apart build a streak; each streak hit floats "2x",
 *    "3x"… where the target burst, and the readout shows the live streak.
 *
 * Decorative only (aria-hidden, no pointer events of its own: it reads window pointer
 * moves, so the hero's links and buttons work as usual). Runs at ~60fps only while on
 * screen, the tab is visible and the device has a fine pointer; nothing is drawn under
 * prefers-reduced-motion.
 */

const JET_W = 18;
const JET_H = 20;
const BOTTOM = 18;          // jet's distance from the canvas bottom (px)
const FOLLOW = 0.12;        // how fast the jet eases to the pointer (0..1 per frame)
const FIRE_MS = 170;        // time between shots
const SHOT_SPEED = 760;     // px/s
const SHOT_LEN = 10;
const MAX_STARS = 7;
const STAR_SPAWN_MS = 650;
const SPARKS = 10;
const BONUS_CHANCE = 0.12;  // share of spawns that are a logo (bonus) instead of a star
const BONUS_PTS = 5;
const POP_MS = 900;         // how long a floating label ("+5", "3x") lasts
const COMBO_MS = 1200;      // a hit within this long of the last one extends the streak
const FRAME_MS = 1000 / 60;

type Shot = { x: number; y: number; vx: number; vy: number };
type Star = { x: number; y: number; vx: number; vy: number; r: number; spin: number; born: number; logo: number };
type Spark = { x: number; y: number; vx: number; vy: number; born: number; life: number };
type Pop = { x: number; y: number; born: number; text: string };

/** The sprite's symbols behind `icons` (`…/brand-sprite.svg#id`) as standalone SVG markup; none if it fails to load. */
async function loadLogos(icons: string[], signal: AbortSignal): Promise<string[]> {
    const inSprite = icons.filter((icon) => icon.includes("#"));
    if (!inSprite.length) return [];
    const response = await fetch(inSprite[0].split("#")[0], { signal });
    if (!response.ok) return [];
    const sprite = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
    return inSprite.flatMap((icon) => {
        const symbol = sprite.getElementById(icon.split("#")[1]);
        if (!symbol) return [];
        const svg = sprite.createElementNS("http://www.w3.org/2000/svg", "svg");
        for (const { name, value } of symbol.attributes) if (name !== "id") svg.setAttribute(name, value);
        svg.setAttribute("width", "48");
        svg.setAttribute("height", "48");
        for (const node of Array.from(symbol.childNodes)) svg.appendChild(node);
        return [new XMLSerializer().serializeToString(svg)];
    });
}

/** An SVG string as a data-URL image in one flat colour. */
function logoImage(svg: string, color: string): HTMLImageElement {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/currentColor/g, color))}`;
    return img;
}

export function JetGame({ logos = [], className = "" }: {
    /** Logo URLs (`getSkill().icon`) for the falling targets. */
    logos?: string[];
    className?: string;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    // the effect reads the list through a ref, so a new array doesn't restart the game
    const logosRef = useRef(logos);
    useEffect(() => { logosRef.current = logos; }, [logos]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        // Touch screens have no pointer to follow, and reduced motion means no game at all.
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(pointer: fine)").matches) return;

        let width = 0;
        let height = 0;
        let fg = "210 20% 92%";
        let accent = "160 84% 39%";
        let muted = "212 10% 66%";
        let mono = "ui-monospace, monospace";
        let raf = 0;
        let last = 0;
        let lastShot = 0;
        let lastStar = 0;
        let visible = true;
        let scrolling = false; // held while the page scrolls, to leave it the frames
        let hits = 0;
        let shots: Shot[] = [];
        let stars: Star[] = [];
        let sparks: Spark[] = [];
        let marks: string[] = []; // logo markup, once the sprite is in
        let images: HTMLImageElement[] = [];
        let pops: Pop[] = [];
        let combo = 0;
        let lastHit = -Infinity;
        const jet = { x: 0 };
        const pointer = { x: -1, y: -1, inside: false };

        const readTheme = () => {
            const cs = getComputedStyle(canvas);
            fg = cs.getPropertyValue("--foreground").trim() || fg;
            accent = cs.getPropertyValue("--primary").trim() || accent;
            muted = cs.getPropertyValue("--muted-foreground").trim() || muted;
            const font = cs.getPropertyValue("--font-mono").trim();
            mono = font ? `${font}, ui-monospace, monospace` : mono;
            images = marks.map((svg) => logoImage(svg, `hsl(${fg})`));
        };

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = rect.width;
            height = rect.height;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (!jet.x) jet.x = width / 2;
        };

        const jetY = () => height - BOTTOM;

        const spawnStar = (now: number): Star => {
            const logo = images.length && Math.random() < BONUS_CHANCE ? Math.floor(Math.random() * images.length) : -1;
            const r = logo >= 0 ? 12 + Math.random() * 3 : 3 + Math.random() * 3; // logos: a 24–30px box (the marks are padded inside it)
            return { x: 20 + Math.random() * (width - 40), y: -r * 2, vx: (Math.random() - 0.5) * 40, vy: 30 + Math.random() * 50, r, spin: Math.random() * Math.PI, born: now, logo };
        };

        const burst = (x: number, y: number, now: number) => {
            for (let i = 0; i < SPARKS; i++) {
                const a = (i / SPARKS) * Math.PI * 2 + Math.random() * 0.4;
                const v = 60 + Math.random() * 120;
                sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, born: now, life: 350 + Math.random() * 300 });
            }
        };

        /** A falling target: a four-point star (✦), or a bonus stack logo, swaying, in a pulsing accent ring. */
        const drawStar = (s: Star, now: number) => {
            const twinkle = 0.55 + 0.45 * Math.sin(now / 180 + s.born);
            const img = images[s.logo];
            if (img?.complete && img.naturalWidth) {
                const size = s.r * 2;
                ctx.save();
                ctx.translate(s.x, s.y);
                ctx.rotate(Math.sin(now / 700 + s.spin) * 0.25);
                ctx.strokeStyle = `hsl(${accent} / ${(0.35 + 0.35 * twinkle).toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(0, 0, s.r * 0.78 + twinkle * 2, 0, Math.PI * 2);
                ctx.stroke();
                ctx.globalAlpha = 0.7 + 0.3 * twinkle;
                ctx.drawImage(img, -size / 2, -size / 2, size, size);
                ctx.restore();
                return;
            }
            const rot = s.spin + now / 900;
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(rot);
            ctx.fillStyle = `hsl(${muted} / ${(0.5 + 0.4 * twinkle).toFixed(3)})`;
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
                const rr = k % 2 === 0 ? s.r * 1.6 : s.r * 0.45;
                const a = (k / 8) * Math.PI * 2;
                ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            // short fading tail behind the star's motion
            const len = 4 + s.vy / 6;
            const n = Math.hypot(s.vx, s.vy) || 1;
            const g = ctx.createLinearGradient(s.x, s.y, s.x - (s.vx / n) * len * 2, s.y - (s.vy / n) * len * 2);
            g.addColorStop(0, `hsl(${muted} / 0.35)`);
            g.addColorStop(1, `hsl(${muted} / 0)`);
            ctx.strokeStyle = g;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x - (s.vx / n) * len * 2, s.y - (s.vy / n) * len * 2);
            ctx.stroke();
        };

        const drawJet = (now: number) => {
            const x = Math.round(jet.x);
            const y = Math.round(jetY());
            // exhaust: two flickering flame tongues under the body
            const flick = 0.6 + 0.4 * Math.sin(now / 40) * Math.sin(now / 67);
            const flame = 7 + 6 * flick;
            const g = ctx.createLinearGradient(x, y + JET_H / 2 - 2, x, y + JET_H / 2 + flame);
            g.addColorStop(0, `hsl(${accent} / 0.95)`);
            g.addColorStop(1, `hsl(${accent} / 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(x - 4, y + JET_H / 2 - 2);
            ctx.lineTo(x, y + JET_H / 2 + flame);
            ctx.lineTo(x + 4, y + JET_H / 2 - 2);
            ctx.closePath();
            ctx.fill();

            // body: nose, swept wings, tail notch
            ctx.fillStyle = `hsl(${fg} / 0.92)`;
            ctx.beginPath();
            ctx.moveTo(x, y - JET_H / 2);
            ctx.lineTo(x + 3, y - 3);
            ctx.lineTo(x + JET_W / 2, y + 5);
            ctx.lineTo(x + 3, y + 4);
            ctx.lineTo(x + 4, y + JET_H / 2);
            ctx.lineTo(x, y + JET_H / 2 - 3);
            ctx.lineTo(x - 4, y + JET_H / 2);
            ctx.lineTo(x - 3, y + 4);
            ctx.lineTo(x - JET_W / 2, y + 5);
            ctx.lineTo(x - 3, y - 3);
            ctx.closePath();
            ctx.fill();
            // cockpit
            ctx.fillStyle = `hsl(${accent} / 0.9)`;
            ctx.fillRect(x - 1, y - 4, 2, 4);
        };

        const draw = (now: number, dt: number) => {
            ctx.clearRect(0, 0, width, height);
            const s = dt / 1000;

            // jet follows the pointer's x
            if (pointer.inside) jet.x += (Math.min(width - JET_W, Math.max(JET_W, pointer.x)) - jet.x) * FOLLOW;

            // fire at the pointer (straight up when it's below the jet)
            if (pointer.inside && now - lastShot > FIRE_MS) {
                lastShot = now;
                const ox = jet.x;
                const oy = jetY() - JET_H / 2;
                let dx = pointer.x - ox;
                let dy = pointer.y - oy;
                if (dy > -20) { dx = 0; dy = -1; }
                const n = Math.hypot(dx, dy) || 1;
                shots.push({ x: ox, y: oy, vx: (dx / n) * SHOT_SPEED, vy: (dy / n) * SHOT_SPEED });
            }

            // stars
            if (stars.length < MAX_STARS && now - lastStar > STAR_SPAWN_MS) {
                lastStar = now;
                stars.push(spawnStar(now));
            }
            for (const st of stars) { st.x += st.vx * s; st.y += st.vy * s; }

            // shots move; a shot within reach of a star bursts it
            for (const sh of shots) { sh.x += sh.vx * s; sh.y += sh.vy * s; }
            const hitShots = new Set<Shot>();
            stars = stars.filter((st) => {
                const hit = shots.find((sh) => !hitShots.has(sh) && Math.hypot(sh.x - st.x, sh.y - st.y) < (st.logo >= 0 ? st.r : st.r * 2) + 3);
                if (!hit) return true;
                hitShots.add(hit);
                burst(st.x, st.y, now);
                combo = now - lastHit < COMBO_MS ? combo + 1 : 1;
                lastHit = now;
                const streak = combo > 1 ? `${combo}x` : "";
                if (st.logo >= 0) {
                    hits += BONUS_PTS;
                    pops.push({ x: st.x, y: st.y, born: now, text: streak ? `+${BONUS_PTS} · ${streak}` : `+${BONUS_PTS}` });
                } else {
                    hits++;
                    if (streak) pops.push({ x: st.x, y: st.y, born: now, text: streak });
                }
                return false;
            });
            shots = shots.filter((sh) => !hitShots.has(sh) && sh.y > -SHOT_LEN && sh.x > -SHOT_LEN && sh.x < width + SHOT_LEN);
            stars = stars.filter((st) => st.y < height + 10 && st.x > -20 && st.x < width + 20);

            for (const st of stars) drawStar(st, now);

            ctx.lineWidth = 1.5;
            ctx.lineCap = "round";
            for (const sh of shots) {
                const n = Math.hypot(sh.vx, sh.vy) || 1;
                ctx.strokeStyle = `hsl(${accent} / 0.9)`;
                ctx.beginPath();
                ctx.moveTo(sh.x, sh.y);
                ctx.lineTo(sh.x - (sh.vx / n) * SHOT_LEN, sh.y - (sh.vy / n) * SHOT_LEN);
                ctx.stroke();
            }
            ctx.lineCap = "butt";

            sparks = sparks.filter((sp) => now - sp.born < sp.life);
            for (const sp of sparks) {
                sp.x += sp.vx * s;
                sp.y += sp.vy * s;
                sp.vx *= 0.94;
                sp.vy *= 0.94;
                const a = 1 - (now - sp.born) / sp.life;
                ctx.fillStyle = `hsl(${accent} / ${a.toFixed(3)})`;
                ctx.fillRect(sp.x - 1, sp.y - 1, 2, 2);
            }

            // bonus labels float up and fade
            pops = pops.filter((p) => now - p.born < POP_MS);
            ctx.font = `bold 11px ${mono}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            for (const p of pops) {
                const t = (now - p.born) / POP_MS;
                // a quick pop in size, then drift up and fade
                const scale = t < 0.15 ? 0.6 + (t / 0.15) * 0.6 : 1.2 - Math.min(0.2, (t - 0.15) * 0.5);
                ctx.save();
                ctx.translate(p.x, p.y - 24 * t);
                ctx.scale(scale, scale);
                ctx.fillStyle = `hsl(${accent} / ${(1 - t).toFixed(3)})`;
                ctx.fillText(p.text, 0, 0);
                ctx.restore();
            }
            if (now - lastHit >= COMBO_MS) combo = 0;

            drawJet(now);

            // score, mono like the rest of the sheet
            ctx.font = `10px ${mono}`;
            ctx.textBaseline = "middle";
            // the readout rides beside the jet, flipping sides near the right edge
            const right = jet.x < width - 90;
            ctx.textAlign = right ? "left" : "right";
            ctx.fillStyle = `hsl(${muted} / 0.7)`;
            ctx.fillText(`HITS ${String(hits).padStart(3, "0")}${combo > 1 ? ` · ${combo}x` : ""}`, jet.x + (right ? 1 : -1) * (JET_W / 2 + 10), jetY() + 2);
        };

        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);
            const dt = now - last;
            if (dt < FRAME_MS - 2) return;
            last = now;
            draw(now, Math.min(dt, 50));
        };
        const start = () => {
            if (raf || !visible || scrolling || document.hidden) return;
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
            pointer.inside = pointer.x >= 0 && pointer.x <= rect.width && pointer.y >= -40 && pointer.y <= rect.height + 120;
        };
        const onLeave = () => { pointer.inside = false; };
        const onVisibility = () => (document.hidden ? stop() : start());

        readTheme();
        resize();
        start();
        // until then (or without it) only stars fall
        const loading = new AbortController();
        loadLogos(logosRef.current, loading.signal)
            .then((loaded) => {
                marks = loaded;
                readTheme();
            })
            .catch(() => {});

        const mo = new MutationObserver(readTheme);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        const ro = new ResizeObserver(resize);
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
            loading.abort();
            mo.disconnect();
            ro.disconnect();
            io.disconnect();
            window.removeEventListener("pointermove", onMove);
            document.documentElement.removeEventListener("pointerleave", onLeave);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, []);

    return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none block ${className}`} />;
}
