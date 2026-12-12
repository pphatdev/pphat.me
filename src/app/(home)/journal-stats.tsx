import { Brackets } from "@/shared/components/tech/Brackets";

const FIRST_YEAR = 2020;
/** Cells in each readout's tick meter; values past it fill the meter. */
const METER = 20;
const pad2 = (n: number) => String(n).padStart(2, "0");

/** A row of METER square cells, the first `value` lit: a gauge under each readout. */
function Meter({ value }: { value: number }) {
    const lit = Math.min(value, METER);
    return (
        <span aria-hidden="true" className="flex gap-[3px]">
            {Array.from({ length: METER }, (_, i) => (
                <i key={i} className={`h-1.5 flex-1 ${i < lit ? "bg-primary/80" : "bg-border"}`} />
            ))}
        </span>
    );
}

/**
 * The journal's head: an A–D readout block (posts, projects, topics, years), each cell with a
 * tick-meter gauge.
 */
export function JournalStats({ totalPosts, totalProjects, topics }: {
    totalPosts: number;
    totalProjects: number;
    /** Topic names, largest group first. */
    topics: string[];
}) {
    const years = new Date().getUTCFullYear() - FIRST_YEAR;
    const readouts: [label: string, value: number, note: string][] = [
        ["posts", totalPosts, "in the journal"],
        ["projects", totalProjects, "shipped & in progress"],
        ["topics", topics.length, topics.slice(0, 4).join(" · ") || "by first tag"],
        ["years", years, `shipping since ${FIRST_YEAR}`],
    ];

    return (
        <section aria-label="Journal at a glance" className="relative border border-border bg-background/70">
            <Brackets size={10} inset={-1} />
            {/* readouts as a drawing title block, each with a tick-meter gauge */}
            <dl className="grid grid-cols-2 font-mono md:grid-cols-4">
                {readouts.map(([label, value, note], i) => (
                    <div
                        key={label}
                        className={`flex min-w-0 flex-col gap-2 px-4 py-4 sm:px-6 ${i % 2 ? "border-l border-border" : ""} ${i >= 2 ? "border-t border-border md:border-l md:border-t-0" : ""}`}
                    >
                        <dt className="flex items-center justify-between text-[9px] uppercase tracking-widest text-muted-foreground">
                            {label}
                            <span className="tabular-nums text-muted-foreground/50">{String.fromCharCode(65 + i)}</span>
                        </dt>
                        <dd className="flex min-w-0 items-baseline gap-2">
                            <span className="font-display text-3xl tabular-nums text-foreground">{value ? pad2(value) : "--"}</span>
                            <span className="truncate text-[10px] text-muted-foreground/70">{note}</span>
                        </dd>
                        <dd><Meter value={value} /></dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
