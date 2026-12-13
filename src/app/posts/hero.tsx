import { Suspense } from "react";
import { Brackets, Readouts, TitleStrip } from "@/shared/components/ui/tech";
import { IndexSearch } from "@/shared/components/ui/index-search";
import { TagFilter } from "@/shared/components/ui/tag-filter";
import { CoverBackdrop } from "@/shared/components/ui/cover-backdrop";
import type { TagCount } from "@/shared/libs/tags";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * The journal's index sheet: title on the left; on lg a spec panel on the right (readouts, then
 * the search); the tag filter runs across the foot. Same parts as the project index.
 */
export function PostsHero({ total, tags, active, query, shown, updated, page, pages, covers = [] }: {
    /** every public post, or null when the catalogue failed to load */
    total: number | null;
    tags: TagCount[];
    /** the selected tag key, if any */
    active: string | null;
    query: string;
    /** posts matching the current search and tag */
    shown: number | null;
    /** the newest post's date */
    updated: string | null;
    page: number;
    pages: number;
    /** post covers, scrolled slowly through the backdrop */
    covers?: string[];
}) {
    return (
        <div className="relative isolate pt-6 sm:pt-10">
            <CoverBackdrop covers={covers} />
        <header className="relative border bg-background bg-dot-grid">
            <Brackets size={10} />
            <TitleStrip
                cells={[["dwg", "pst-000"], ["title", "journal index"], ["sheet", `${pad2(page)} / ${pad2(pages)}`]]}
                status={total !== null ? `${pad2(total)} published` : undefined}
            />
            <div className="grid gap-10 bg-background/60 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
                <div className="flex min-w-0 flex-col">
                    <p className="mb-2.5 font-mono text-[13px] text-primary">{"// writing · index"}</p>
                    <h1 className="font-display text-5xl uppercase sm:text-7xl">Journal</h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-foreground/80 sm:text-[17px]">
                        Notes, tutorials and lessons from building for the web: React, Next.js, TypeScript and UI design.
                    </p>
                </div>
                <div className="flex flex-col gap-3 self-end">
                    <Readouts
                        size="md"
                        items={[
                            { label: "posts", value: total !== null ? pad2(total) : "—" },
                            { label: "topics", value: tags.length ? pad2(tags.length) : "—" },
                            { label: "showing", value: shown !== null ? pad2(shown) : "—" },
                            { label: "latest", value: updated ?? "—" },
                        ]}
                    />
                    <Suspense fallback={<div className="h-[46px] border bg-card" />}>
                        <IndexSearch id="post-search" placeholder="title, topic…" />
                    </Suspense>
                </div>
            </div>
            {tags.length > 0 && <TagFilter basePath="/posts" tags={tags} active={active} query={query} total={total} />}
        </header>
        </div>
    );
}
