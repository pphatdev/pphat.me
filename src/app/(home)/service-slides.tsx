"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/** Matches the `slides` variant in globals.css. */
const PINNED = "(min-width: 64rem) and (min-height: 42.5rem) and (prefers-reduced-motion: no-preference)";
/** Scroll (shares of the viewport height) a slide holds the screen for, while it draws itself. */
const HOLD = 0.85;
/** Scroll spent on the next slide coming over it. */
const SLIDE = 0.55;
/** A slide starts drawing this much before it is in place, and is done at this share of its hold. */
const EARLY = 0.25;
const DONE = 0.8;
/** How quickly (per second) the slides close in on the scroll. */
const EASE = 9;

const ramp = (x: number, from: number, to: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));
const smooth = (t: number) => t * t * (3 - 2 * t);
const startOf = (i: number) => i * (HOLD + SLIDE);

/**
 * Runs its slides off the page's scroll. Where they are pinned (the `slides` variant) the stage
 * holds the screen and each slide comes in from the right over the one before; elsewhere they are
 * plain stacked cards. Either way scrolling draws them. It only sets variables, the markup does the rest:
 *  - on `[data-slide]`: `--p`, how much is drawn (0 to 1); `--in`, how far it has come in;
 *    `--out`, how far the next one covers it
 *  - on `[data-tab]` (buttons that scroll to a slide): `--p`, and `aria-current` on the shown one
 * `stacked` never pins them: on the services page the slides are parts of the page, each drawn as it comes up.
 * Under reduced motion nothing is set: the markup's defaults show everything drawn.
 */
export function ServiceSlides({ count, stacked = false, children }: { count: number; stacked?: boolean; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const track = ref.current;
        if (!track || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const slides = [...track.querySelectorAll<HTMLElement>("[data-slide]")];
        const tabs = [...track.querySelectorAll<HTMLElement>("[data-tab]")];
        const pinned = window.matchMedia(stacked ? "not all" : PINNED);
        let raf = 0;
        let last = 0;
        let visible = false;
        // the slides' own position, in viewport heights: it glides after the scroll's
        let head: number | null = null;

        const update = (now: number) => {
            raf = 0;
            const height = window.innerHeight;
            if (!pinned.matches) {
                head = null;
                // a card is drawn while its sketch (its top part) crosses the middle of the screen
                for (const slide of slides) {
                    slide.style.setProperty("--p", ramp(height - slide.getBoundingClientRect().top, height * 0.2, height * 0.85).toFixed(4));
                }
                return;
            }
            const goal = -track.getBoundingClientRect().top / height;
            const dt = Math.min(now - last, 100) / 1000;
            // fresh in view: start in place rather than playing through the slides
            head = head === null || now - last > 1000 ? goal : head + (goal - head) * (1 - Math.exp(-EASE * dt));
            if (Math.abs(goal - head) < 0.0005) head = goal;
            last = now;

            let shown = 0;
            slides.forEach((slide, i) => {
                const start = startOf(i);
                const p = ramp(head!, start - EARLY, start + HOLD * DONE).toFixed(4);
                const entered = i ? smooth(ramp(head!, start - SLIDE, start)) : 1;
                const covered = i < count - 1 ? smooth(ramp(head!, start + HOLD, start + HOLD + SLIDE)) : 0;
                if (entered > 0.5) shown = i;
                slide.style.setProperty("--p", p);
                slide.style.setProperty("--in", entered.toFixed(4));
                slide.style.setProperty("--out", covered.toFixed(4));
                tabs[i]?.style.setProperty("--p", p);
            });
            tabs.forEach((tab, i) => {
                if (i === shown) tab.setAttribute("aria-current", "true");
                else tab.removeAttribute("aria-current");
            });
            if (head !== goal) schedule();
        };
        const schedule = () => {
            if (!raf && visible) raf = requestAnimationFrame(update);
        };
        /** Where the page shows a slide in place, with most of it drawn. */
        const goTo = (i: number, behavior: ScrollBehavior) => {
            const top = window.scrollY + track.getBoundingClientRect().top;
            window.scrollTo({ top: top + (startOf(i) + HOLD * DONE) * window.innerHeight, behavior });
        };
        const onClick = (event: MouseEvent) => {
            const i = tabs.findIndex((tab) => tab.contains(event.target as Node));
            if (i >= 0) goTo(i, "smooth");
        };
        // tabbing to a link on a slide that is off to the side, or covered, brings that slide in
        const onFocus = (event: FocusEvent) => {
            if (!pinned.matches) return;
            const i = slides.findIndex((slide) => slide.contains(event.target as Node));
            if (i < 0) return;
            const style = slides[i].style;
            if (Number(style.getPropertyValue("--in")) < 1 || Number(style.getPropertyValue("--out")) > 0) goTo(i, "instant");
        };

        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            schedule();
        }, { rootMargin: "25% 0px" });
        io.observe(track);
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
        track.addEventListener("click", onClick);
        track.addEventListener("focusin", onFocus);
        return () => {
            cancelAnimationFrame(raf);
            io.disconnect();
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
            track.removeEventListener("click", onClick);
            track.removeEventListener("focusin", onFocus);
        };
    }, [count, stacked]);

    return (
        <div ref={ref} className={stacked ? "" : "slides:h-(--track)"} style={{ "--track": `${100 + (startOf(count - 1) + HOLD) * 100}vh` } as CSSProperties}>
            {children}
        </div>
    );
}
