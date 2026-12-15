/** How long (ms) after the last scroll event the page counts as still again. */
const STILL_MS = 120;

/**
 * Calls `onScroll` when the page starts scrolling and `onStill` once it has stopped, so ambient
 * canvas loops can leave those frames to the scroll. Returns the cleanup.
 */
export function watchScrolling(onScroll: () => void, onStill: () => void) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const handle = () => {
        if (timer === undefined) onScroll();
        clearTimeout(timer);
        timer = setTimeout(() => {
            timer = undefined;
            onStill();
        }, STILL_MS);
    };
    window.addEventListener("scroll", handle, { passive: true });
    return () => {
        clearTimeout(timer);
        window.removeEventListener("scroll", handle);
    };
}
