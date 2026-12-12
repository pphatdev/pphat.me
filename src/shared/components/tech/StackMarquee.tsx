export interface StackItem {
    title: string;
    /**
     * Inline SVG from the build-time brands snapshot (trusted, see libs/brands.ts). These are
     * single-colour (`currentColor`) glyphs on a faint badge rect, padded inside their viewBox:
     * the chip hides the badge (drawn at opacity 0.1, as a rect or a path) and sizes the icon up so the glyph reads at text size.
     */
    svg?: string;
    /** Two letters drawn in a square when there's no logo (`CO` for Codex). */
    monogram?: string;
}

/** Each half of a track repeats until it's at least this many logos (wider than the screen). */
const MIN_ITEMS = 12;
/** Seconds per chip: smaller is faster. */
const ROW_SPEED = [3.2, 4.2];

function Row({ items, seconds, reverse = false }: { items: StackItem[]; seconds: number; reverse?: boolean }) {
    const half = [...items];
    while (half.length < MIN_ITEMS) half.push(...items);

    return (
        <div className="marquee-row flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <ul
                className="marquee-track flex w-max shrink-0"
                // longhands, not the `animation` shorthand: the shorthand would also set an inline
                // play-state that beats the hover pause rule (globals.css)
                style={{
                    animationName: "marquee",
                    animationDuration: `${half.length * seconds}s`,
                    animationTimingFunction: "linear",
                    animationIterationCount: "infinite",
                    animationDirection: reverse ? "reverse" : "normal",
                }}
            >
                {[...half, ...half].map((item, i) => (
                    <li
                        key={i}
                        aria-hidden={i >= half.length || undefined}
                        className="group/chip flex h-12 shrink-0 items-center gap-2.5 border-r border-dashed border-border px-5 font-mono text-[12px] text-muted-foreground transition-colors hover:text-foreground"
                    >
                        {item.svg ? (
                            <span
                                aria-hidden="true"
                                className="-mx-1 size-7 shrink-0 [&>svg]:size-full [&_[opacity='0.1']]:hidden"
                                dangerouslySetInnerHTML={{ __html: item.svg }}
                            />
                        ) : (
                            <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center border border-border text-[8px] font-bold uppercase tracking-normal">
                                {item.monogram}
                            </span>
                        )}
                        <span className="whitespace-nowrap lowercase">{item.title}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/**
 * Logo + name chips in scrolling rows between dashed hairlines: the first row runs
 * right → left, the second left → right (a little slower). Pauses on hover; reduced
 * motion stops it and lets each row scroll by hand (globals.css). Each list is announced
 * once; the repeats are aria-hidden.
 */
export function StackMarquee({ rows, label = "Tech stack", className = "" }: {
    /** One list per row (one or two). */
    rows: StackItem[][];
    label?: string;
    className?: string;
}) {
    // Every chip has a mark: a logo from the brands snapshot, else a monogram; items with neither are left out.
    const lists = rows.map((row) => row.filter((item) => item.svg || item.monogram)).filter((row) => row.length);
    if (!lists.length) return null;
    const total = lists.reduce((n, row) => n + row.length, 0);

    return (
        <div role="region" aria-label={label} className={`relative ${className}`}>
            <span className="absolute left-4 top-0 z-10 -translate-y-1/2 bg-background px-2 font-mono text-[9px] uppercase tracking-widest text-muted-foreground/70 sm:left-6">
                <span className="text-primary">{"//"}</span> {label.toLowerCase()} · {total}
            </span>
            {lists.map((row, i) => (
                <div key={i} className={i ? "border-t border-dashed border-border" : ""}>
                    <Row items={row} seconds={ROW_SPEED[i] ?? ROW_SPEED[0]} reverse={i % 2 === 1} />
                </div>
            ))}
        </div>
    );
}
