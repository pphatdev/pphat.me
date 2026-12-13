import { getSkill } from "@/shared/libs/brands";
import { GroupHeading } from "@/shared/components/ui/tech";
import type { StackItem } from "@/shared/components/tech/StackMarquee";
import { CellParticles } from "./cell-particles";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

/** The stack by phase, after the workflow: [title, brand file] pairs (public/assets/brands/**). */
const GROUPS: [label: string, note: string, tools: [title: string, file?: string][]][] = [
    ["design", "interfaces & systems", [["Figma"], ["shadcn/ui", "shadcnui"], ["Tailwind CSS", "tailwindcss"], ["GSAP"]]],
    ["frontend", "what people touch", [["React"], ["Next.js", "nextjs"], ["TypeScript"], ["Vue.js", "vuejs"], ["TanStack"]]],
    ["backend", "apis & services", [["Laravel"], ["PHP"], ["Node.js", "nodejs"], ["Express"], ["Hono"], ["Bun"], ["Deno"]]],
    ["data", "where it lives", [["PostgreSQL"], ["MySQL"], ["Redis"], ["SQLite"], ["Supabase"], ["Drizzle"]]],
    ["ship", "build, deploy, run", [["Docker"], ["GitHub Actions", "githubactions"], ["Cloudflare"], ["Vercel"], ["Nginx"], ["Linux"]]],
];
const pad2 = (n: number) => String(n).padStart(2, "0");

function Mark({ item }: { item: StackItem }) {
    return item.svg ? (
        <span aria-hidden="true" className="-m-1 size-6 shrink-0 [&>svg]:size-full [&_[opacity='0.1']]:hidden" dangerouslySetInnerHTML={{ __html: item.svg }} />
    ) : (
        <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center border border-border text-[7px] font-bold uppercase">
            {item.monogram ?? item.title.slice(0, 2)}
        </span>
    );
}

/** Seconds per logo in the side columns: smaller is faster. */
const COLUMN_SPEED = [2.6, 3.4];
/** Each half of a column repeats until it's at least this many logos (taller than the grid). */
const COLUMN_MIN = 16;

/**
 * One column of logo tiles drifting up (or down with `reverse`), looped from two copies.
 * Pauses on hover; reduced motion stops it (globals.css). Decorative: the grid lists them all.
 */
function LogoColumn({ items, reverse = false, seconds }: { items: StackItem[]; reverse?: boolean; seconds: number }) {
    const base = items.filter((item) => item.svg);
    if (!base.length) return null;
    const half = [...base];
    while (half.length < COLUMN_MIN) half.push(...base);

    return (
        <div className="relative w-12 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)] hover:[&>ul]:[animation-play-state:paused]">
            <ul
                className="marquee-track-y absolute inset-x-0 top-0 flex flex-col"
                // longhands, so the hover pause above can override the play state
                style={{
                    animationName: "marquee-y",
                    animationDuration: `${half.length * seconds}s`,
                    animationTimingFunction: "linear",
                    animationIterationCount: "infinite",
                    animationDirection: reverse ? "reverse" : "normal",
                }}
            >
                {[...half, ...half].map((item, i) => (
                    <li key={i} title={item.title} className="flex size-12 shrink-0 items-center justify-center border-b border-dashed border-border text-muted-foreground/70 transition-colors hover:text-foreground">
                        <span className="size-6 [&>svg]:size-full [&_[opacity='0.1']]:hidden" dangerouslySetInnerHTML={{ __html: item.svg! }} />
                    </li>
                ))}
            </ul>
        </div>
    );
}

/**
 * Agents & stack: what the workflow runs on. One hairline cell per group (2 → 3 → 6 across):
 * the AI agents first, then the stack by phase (design → ship), each cell with its index, the
 * group number set huge and faint, and its tools as logo + name rows. Hovering a cell lights a
 * particle field behind it around the pointer (`CellParticles`). At 2xl two columns of the same
 * logos drift up and down along the band's right edge (`LogoColumn`). Logos come from the
 * build-time brands snapshot (trusted inline SVG, see libs/brands.ts).
 */
export function SectionStack({ agents }: { agents: StackItem[] }) {
    const groups: [string, string, StackItem[]][] = [
        ["agents", "pair programmers", agents],
        ...GROUPS.map(([label, note, tools]) => [label, note, tools.map(([title, file]) => getSkill(title, file))] as [string, string, StackItem[]]),
    ];
    const total = groups.reduce((n, [, , items]) => n + items.length, 0);
    // the side columns: every logo once, dealt alternately so neighbours differ
    const all = groups.flatMap(([, , items]) => items);
    const columns = [all.filter((_, i) => i % 2 === 0), all.filter((_, i) => i % 2 === 1)];

    return (
        <section id="stack" aria-labelledby="stack-h" className="relative scroll-mt-24 border-b border-border dock:-mx-12 sm:dock:-mx-18">
            {/* one column of logos down each edge of the band, the section's full height (drifting
                opposite ways); only where the margin beside the 7xl column fits one (2xl) */}
            {columns.map((items, i) => (
                <div
                    key={i}
                    aria-hidden="true"
                    className={`absolute inset-y-0 hidden border-x border-border 2xl:flex ${i ? "right-0 dock:right-12 sm:dock:right-18" : "left-0 dock:left-12 sm:dock:left-18"}`}
                >
                    <LogoColumn items={items} reverse={i === 1} seconds={COLUMN_SPEED[i]} />
                </div>
            ))}
            <div className="dock:px-12 sm:dock:px-18">
                <Reveal className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
                    <GroupHeading id="stack-h" label="agents & stack" count={total} className="reveal reveal-wipe" />
                    <ol className="grid grid-cols-2 gap-px border border-border bg-border font-mono md:grid-cols-3 lg:grid-cols-6">
                        {groups.map(([label, note, items], i) => (
                            <li key={label} className="group relative isolate flex flex-col gap-5 overflow-hidden bg-background p-4 transition-colors hover:bg-muted/25">
                                <CellParticles accent={i === 0} />
                                <span className="reveal flex items-center justify-between" style={at(1 + i)}>
                                    <span aria-hidden="true" className={`flex size-7 items-center justify-center border text-[10px] tabular-nums ${i === 0 ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
                                        {pad2(i + 1)}
                                    </span>
                                    <span className="text-[10px] tabular-nums text-muted-foreground/60">{pad2(items.length)}</span>
                                </span>

                                {/* the group number, huge and faint behind the list */}
                                <span aria-hidden="true" className="pointer-events-none absolute -bottom-2 -right-1 select-none font-display text-7xl leading-none text-muted-foreground/10 transition-colors group-hover:text-muted-foreground/20">
                                    {pad2(i + 1)}
                                </span>

                                <span className="reveal relative flex flex-col gap-1" style={at(1 + i)}>
                                    <h3 className={`text-base font-bold uppercase tracking-widest ${i === 0 ? "text-primary" : "text-foreground"}`}>{label}</h3>
                                    <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60">{note}</span>
                                </span>

                                <ul aria-label={`${label}`} className="reveal relative flex flex-col gap-2.5" style={at(1.5 + i)}>
                                    {items.map((item) => (
                                        <li key={item.title} className="flex items-center gap-2.5 text-[12px] lowercase text-muted-foreground transition-colors hover:text-foreground">
                                            <Mark item={item} />
                                            <span className="truncate">{item.title}</span>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ol>
                </Reveal>
            </div>
        </section>
    );
}
