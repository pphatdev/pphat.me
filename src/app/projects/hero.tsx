import { Suspense } from "react";
import { Brackets, Readouts, TitleStrip } from "@/shared/components/ui/tech";
import { IndexSearch } from "@/shared/components/ui/index-search";
import { TagFilter } from "@/shared/components/ui/tag-filter";
import { CoverBackdrop } from "@/shared/components/ui/cover-backdrop";
import type { TagCount } from "@/shared/libs/tags";

const pad2 = (n: number) => String(n).padStart(2, "0");

export function ProjectHero({ total, tags, active, query, shown, updated, covers = [] }: {
    total: number | null;
    tags: TagCount[];
    /** the selected tag key, if any */
    active: string | null;
    query: string;
    /** projects matching the current search and tag */
    shown: number | null;
    /** the newest update across the catalogue */
    updated: string | null;
    /** project covers, scrolled slowly through the backdrop */
    covers?: string[];
}) {
    return (
        <div className="relative isolate pt-6 sm:pt-10">
            <CoverBackdrop covers={covers} />
        <header className="relative border bg-background bg-dot-grid">
            <Brackets size={10} />
            <TitleStrip cells={[["dwg", "prj-000"], ["title", "project index"], ["sheet", "01 / 01"]]} status="shipped" />
            {/* title on the left; on lg a spec panel on the right: readouts, then the search */}
            <div className="relative grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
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
                        <IndexSearch id="project-search" placeholder="title, keyword…" />
                    </Suspense>
                </div>
            </div>
            {tags.length > 0 && <TagFilter basePath="/projects" tags={tags} active={active} query={query} total={total} />}
        </header>
        </div>
    );
}
