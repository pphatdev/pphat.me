/** Each half of the track repeats until it's at least this many items (taller than the screen). */
const MIN_ITEMS = 24;

/** Column width, type size and drift per name (smaller names travel faster per name). */
const COLUMN = {
    "7xl": { width: "w-20", text: "text-7xl", seconds: 26 },
    "3xl": { width: "w-12", text: "text-3xl", seconds: 12 },
} as const;

/**
 * A vertical strip of names set as vertical display type, drifting up (or down with
 * `reverse`), strung on one hairline. Port of skills.pphat.me's SkillColumn: sticky to the
 * viewport inside a `relative` parent, purely decorative (no links, hidden from assistive
 * tech). Reduced motion stops it (globals.css).
 */
export function TitleColumn({ names, reverse = false, size = "3xl", className = "" }: {
    names: string[];
    reverse?: boolean;
    size?: keyof typeof COLUMN;
    className?: string;
}) {
    const col = COLUMN[size];
    if (!names.length) return null;
    const half = [...names];
    while (half.length < MIN_ITEMS) half.push(...names);

    return (
        <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 select-none ${col.width} ${className}`}>
            <div className="sticky top-0 h-svh overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)]">
                <ul
                    className="marquee-track-y flex flex-col items-center"
                    style={{ animation: `marquee-y ${half.length * col.seconds}s linear infinite${reverse ? " reverse" : ""}` }}
                >
                    {[...half, ...half].map((name, i) => (
                        <li key={i} className="flex flex-col items-center">
                            <span className="h-6 w-px bg-border" />
                            <span className={`block rotate-180 whitespace-nowrap py-2 font-mono font-bold uppercase leading-none tracking-tight text-muted-foreground/35 [writing-mode:vertical-rl] ${col.text}`}>
                                {/* CSS content, not text: decoration, kept faint on purpose */}
                                <span className="text-primary/50 before:content-['./']" />
                                <span className="before:content-[attr(data-name)]" data-name={` ${name}`} />
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
