/** How quickly (per second) the page closes in on where the wheel asked it to be. */
const EASE = 10;
/** A wheel reporting lines instead of pixels (`deltaMode` 1). */
const LINE_PX = 16;

export interface Pace {
    /** The stretch of the page (scrollY, px) where the limit applies. */
    from: number;
    to: number;
    /** Top speed, px per second. */
    speed: number;
    /** How far (px) the wheel can run ahead of the page; the rest of a hard flick is dropped. */
    lead: number;
}

/**
 * Limits how fast the wheel or trackpad can scroll the page through a stretch of it, while the
 * pointer is over `el`. Direction and stopping stay with the visitor, and the keyboard, the
 * scrollbar, touch and in-page links are left alone, so there is always a quick way past.
 * `getPace` is read on every wheel event; null means no limit. Returns the clean-up.
 */
export function paceWheel(el: HTMLElement, getPace: () => Pace | null) {
    let raf = 0;
    let last = 0;
    let position = 0;
    let target = 0;
    let speed = 0;

    const stop = () => {
        cancelAnimationFrame(raf);
        raf = 0;
    };
    const step = (now: number) => {
        // something else moved the page (keyboard, scrollbar, a link): let it
        if (Math.abs(window.scrollY - position) > 2) return stop();
        const dt = Math.min(now - last, 150) / 1000;
        last = now;
        const left = target - position;
        const move = Math.min(Math.abs(left) * (1 - Math.exp(-EASE * dt)), speed * dt);
        position = Math.abs(left) < 0.5 ? target : position + Math.sign(left) * move;
        window.scrollTo({ top: position, behavior: "instant" });
        raf = position === target ? 0 : requestAnimationFrame(step);
    };

    const onWheel = (event: WheelEvent) => {
        if (event.defaultPrevented || event.ctrlKey || event.shiftKey || !event.deltaY) return;
        const pace = getPace();
        if (!pace) return stop();
        const unit = event.deltaMode === 1 ? LINE_PX : event.deltaMode === 2 ? window.innerHeight : 1;
        const delta = event.deltaY * unit;
        const at = raf ? position : window.scrollY;
        // outside the stretch, and not about to enter it: the browser's own scrolling
        if ((at <= pace.from && at + delta <= pace.from) || (at >= pace.to && at + delta >= pace.to)) return stop();
        event.preventDefault();

        // turning around answers at once, instead of first using up what was asked before
        const ahead = raf && Math.sign(target - at) === Math.sign(delta) ? target - at : 0;
        target = at + Math.max(-pace.lead, Math.min(pace.lead, ahead + delta));
        speed = pace.speed;
        if (!raf) {
            position = at;
            last = performance.now();
            raf = requestAnimationFrame(step);
        }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
        stop();
        el.removeEventListener("wheel", onWheel);
    };
}
