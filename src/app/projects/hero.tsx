import { Suspense } from "react";
import Link from "next/link";
import { Brackets, Readouts, TitleStrip } from "@/shared/components/ui/tech";
import { getSkill } from "@/shared/libs/brands";
import { cn } from "@/shared/libs/utils";
import { ProjectSearch } from "./search";
import { TagRail } from "./tag-rail";
import type { TagCount } from "./tags";

const pad2 = (n: number) => String(n).padStart(2, "0");

export function ProjectHero({ total, tags, active, query, shown, updated }: {
    total: number | null;
    tags: TagCount[];
    /** the selected tag key, if any */
    active: string | null;
    query: string;
    /** projects matching the current search and tag */
    shown: number | null;
    /** the newest update across the catalogue */
    updated: string | null;
}) {
    return (
        <header className="relative mt-6 border bg-background bg-dot-grid sm:mt-10">
            <Brackets size={10} />
            <TitleStrip cells={[["dwg", "prj-000"], ["title", "project index"], ["sheet", "01 / 01"]]} status="shipped" />
            {/* title on the left; on lg a spec panel on the right: readouts, then the search */}
            <div className="grid gap-10 bg-background/60 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
                <div className="flex min-w-0 flex-col">
                    <p className="mb-2.5 font-mono text-[13px] text-primary">{"// work · index"}</p>
                    <h1 className="font-display text-5xl uppercase sm:text-7xl">Projects</h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-foreground/80 sm:text-[17px]">
                        Products, tools and sites I&apos;ve designed and built, from CLIs to client websites. Each one has a case study.
                    </p>
                </div>
                <div className="flex flex-col gap-3 self-end">
                    <Readouts
                        size="md"
                        items={[
                            { label: "projects", value: total !== null ? pad2(total) : "—" },
                            { label: "tags", value: tags.length ? pad2(tags.length) : "—" },
                            { label: "showing", value: shown !== null ? pad2(shown) : "—" },
                            { label: "updated", value: updated ?? "—" },
                        ]}
                    />
                    <Suspense fallback={<div className="h-[46px] border bg-card" />}>
                        <ProjectSearch />
                    </Suspense>
                </div>
            </div>
            {tags.length > 0 && <TagFilter tags={tags} active={active} query={query} total={total} />}
        </header>
    );
}

/** Full-width band of tag links under the sheet: `all`, then every tag, most used first. */
function TagFilter({ tags, active, query, total }: { tags: TagCount[]; active: string | null; query: string; total: number | null }) {
    const href = (key: string | null) => {
        const q = new URLSearchParams();
        if (query) q.set("q", query);
        if (key) q.set("tag", key);
        const qs = q.toString();
        return qs ? `/projects?${qs}` : "/projects";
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
