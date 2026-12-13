/**
 * Hosts whitelisted in `next.config.ts` (`images.remotePatterns`).
 * Local paths and whitelisted HTTPS hosts go through Next/Cloudflare Images
 * optimization; any other external URL bypasses the optimizer so it never throws.
 */
export function shouldBypassOptimizer(src: string): boolean {
    if (!src.startsWith("http://") && !src.startsWith("https://")) return false;
    try {
        const url = new URL(src);
        if (url.protocol !== "https:") return true;
        if (
            url.hostname === "pphat.me" ||
            url.hostname === "github.com" ||
            url.hostname === "avatars.githubusercontent.com"
        ) {
            return false;
        }
        if (url.hostname === "raw.githubusercontent.com" && url.pathname.startsWith("/pphatdev/")) {
            return false;
        }
        return true;
    } catch {
        return true;
    }
}
