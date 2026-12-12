import { getSkill } from "@/shared/libs/brands";
import { GroupHeading } from "@/shared/components/ui/tech";
import type { StackItem } from "@/shared/components/tech/StackMarquee";
import { CellParticles } from "./cell-particles";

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

/**
 * Agents & stack: what the workflow runs on. One hairline cell per group (2 → 3 → 6 across):
 * the AI agents first, then the stack by phase (design → ship), each cell with its index, the
 * group number set huge and faint, and its tools as logo + name rows. Hovering a cell lights a
 * particle field behind it around the pointer (`CellParticles`). Logos come from the
 * build-time brands snapshot (trusted inline SVG, see libs/brands.ts).
 */
export function SectionStack({ agents }: { agents: StackItem[] }) {
    const groups: [string, string, StackItem[]][] = [
        ["agents", "pair programmers", agents],
        ...GROUPS.map(([label, note, tools]) => [label, note, tools.map(([title, file]) => getSkill(title, file))] as [string, string, StackItem[]]),
    ];
    const total = groups.reduce((n, [, , items]) => n + items.length, 0);

    return (
        <section id="stack" aria-labelledby="stack-h" className="relative scroll-mt-24 border-b border-border dock:-mx-12 sm:dock:-mx-18">
            <div className="dock:px-12 sm:dock:px-18">
                <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
                    <GroupHeading id="stack-h" label="agents & stack" count={total} />
                    <ol className="grid grid-cols-2 gap-px border border-border bg-border font-mono md:grid-cols-3 lg:grid-cols-6">
                        {groups.map(([label, note, items], i) => (
                            <li key={label} className="group relative isolate flex flex-col gap-5 overflow-hidden bg-background p-4 transition-colors hover:bg-muted/25">
                                <CellParticles accent={i === 0} />
                                <span className="flex items-center justify-between">
                                    <span aria-hidden="true" className={`flex size-7 items-center justify-center border text-[10px] tabular-nums ${i === 0 ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
                                        {pad2(i + 1)}
                                    </span>
                                    <span className="text-[10px] tabular-nums text-muted-foreground/60">{pad2(items.length)}</span>
                                </span>

                                {/* the group number, huge and faint behind the list */}
                                <span aria-hidden="true" className="pointer-events-none absolute -bottom-2 -right-1 select-none font-display text-7xl leading-none text-muted-foreground/10 transition-colors group-hover:text-muted-foreground/20">
                                    {pad2(i + 1)}
                                </span>

                                <span className="relative flex flex-col gap-1">
                                    <h3 className={`text-base font-bold uppercase tracking-widest ${i === 0 ? "text-primary" : "text-foreground"}`}>{label}</h3>
                                    <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60">{note}</span>
                                </span>

                                <ul aria-label={`${label}`} className="relative flex flex-col gap-2.5">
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
                </div>
            </div>
        </section>
    );
}
