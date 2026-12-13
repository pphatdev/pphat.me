import Image from "next/image";
import { shouldBypassOptimizer } from "@/shared/libs/image";
import { SideRulers } from "@/shared/components/tech/SideRulers";

/** A row repeats its covers up to this many, so half the track always outruns a wide screen and loops clean. */
const MIN_PER_ROW = 8;

function fill(row: string[]): string[] {
    if (!row.length) return row;
    const out = [...row];
    while (out.length < MIN_PER_ROW) out.push(...row);
    return out;
}

/**
 * Index-hero backdrop: the covers drift in two rows, opposite ways, full-bleed across the viewport
 * behind the sheet, gray and faint, with an accent glow; plus a numbered ruler along the top.
 * Render it first inside a `relative isolate` wrapper that holds the hero. Still under reduced motion.
 */
export function CoverBackdrop({ covers }: { covers: string[] }) {
    const half = Math.ceil(covers.length / 2);
    const rows = [
        { row: fill(covers), reverse: false },
        // the second row starts halfway through the list
        { row: fill([...covers.slice(half), ...covers.slice(0, half)]), reverse: true },
    ];

    return (
        <>
            {/* fades out top and bottom */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_80%,transparent)]">
                {covers.length > 0 && (
                    <div className="absolute inset-0 flex flex-col opacity-[0.12] grayscale dark:opacity-[0.16]">
                        {rows.map(({ row, reverse }, r) => (
                            <div key={r} className="min-h-0 flex-1 border-b border-foreground/20 last:border-b-0">
                                <div
                                    className="marquee-track flex h-full w-max"
                                    // longhands, so the reduced-motion rule can stop it
                                    style={{
                                        animationName: "marquee",
                                        animationDuration: `${row.length * 16}s`,
                                        animationTimingFunction: "linear",
                                        animationIterationCount: "infinite",
                                        animationDirection: reverse ? "reverse" : "normal",
                                    }}
                                >
                                    {[...row, ...row].map((src, i) => (
                                        <div key={i} className="relative aspect-video h-full shrink-0 overflow-hidden border-r border-foreground/20">
                                            <Image src={src} alt="" fill sizes="360px" loading="lazy" unoptimized={shouldBypassOptimizer(src)} className="object-cover object-top" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                <div className="absolute inset-0 bg-[radial-gradient(55%_90%_at_10%_0%,hsl(var(--primary)/0.16),transparent_70%)]" />
            </div>
            {/* a numbered ruler along the top, full-bleed like the backdrop (outside its fade), drifting left
                with the first row of covers, and back the other way while the page scrolls down; it rhymes
                with the footer's. Still under reduced motion. */}
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 -z-10 h-12 w-screen -translate-x-1/2">
                <SideRulers edges="top" scroll reverse flip />
            </div>
        </>
    );
}
