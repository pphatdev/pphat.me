import Link from "next/link";
import { getSkill } from "@/shared/libs/brands";
import type { TagCount } from "@/shared/libs/tags";
import { cn } from "@/shared/libs/utils";
import { TagRail } from "./tag-rail";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Full-width band of tag links under an index sheet: `all`, then every tag, most used first.
 * Each link keeps the search (`?q=`) and drops the page.
 */
export function TagFilter({ basePath, tags, active, query, total }: {
    /** the index route, e.g. `/projects` */
    basePath: string;
    tags: TagCount[];
    /** the selected tag key, if any */
    active: string | null;
    query: string;
    total: number | null;
}) {
    const href = (key: string | null) => {
        const q = new URLSearchParams();
        if (query) q.set("q", query);
        if (key) q.set("tag", key);
        const qs = q.toString();
        return qs ? `${basePath}?${qs}` : basePath;
    };
    const cell = "group flex h-11 items-center gap-2 whitespace-nowrap px-4 font-mono text-[12px] lowercase transition-colors focus-visible:bg-muted/25";
    const idle = "text-muted-foreground hover:bg-muted/25 hover:text-foreground";
    const on = "bg-foreground text-background";

    return (
        <nav aria-label="Filter by tag" className="flex border-t border-dashed border-border bg-background/70 backdrop-blur-sm">
            <span aria-hidden="true" className="hidden shrink-0 items-center border-r border-dashed border-border px-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70 sm:flex">
                {"// filter"}
            </span>
            <TagRail label="Tags">
                <li className="flex shrink-0 border-r border-dashed border-border">
                    <Link href={href(null)} scroll={false} aria-current={!active ? "page" : undefined} className={cn(cell, !active ? on : idle)}>
                        all
                        {total !== null && <span className="tabular-nums opacity-60">{pad2(total)}</span>}
                    </Link>
                </li>
                {tags.map((t) => {
                    const svg = getSkill(t.label).svg;
                    const isOn = active === t.key;
                    return (
                        <li key={t.key} className="flex shrink-0 border-r border-dashed border-border">
                            <Link href={href(isOn ? null : t.key)} scroll={false} aria-current={isOn ? "page" : undefined} className={cn(cell, isOn ? on : idle)}>
                                {svg ? (
                                    // trusted inline SVG from the build-time brands snapshot (libs/brands.ts)
                                    <span aria-hidden="true" className="-mx-0.5 size-4 shrink-0 [&>svg]:size-full [&_[opacity='0.1']]:hidden" dangerouslySetInnerHTML={{ __html: svg }} />
                                ) : (
                                    <span aria-hidden="true" className={cn("transition-colors", isOn ? "text-background/70" : "text-primary/70 group-hover:text-primary")}>#</span>
                                )}
                                {t.label}
                                <span className="tabular-nums opacity-60">{pad2(t.count)}</span>
                            </Link>
                        </li>
                    );
                })}
            </TagRail>
        </nav>
    );
}
