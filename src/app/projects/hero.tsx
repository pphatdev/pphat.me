import { Suspense } from "react";
import Image from "next/image";
import { Brackets, Readouts, TitleStrip } from "@/shared/components/ui/tech";
import { IndexSearch } from "@/shared/components/ui/index-search";
import { TagFilter } from "@/shared/components/ui/tag-filter";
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
            {/* backdrop: the project covers drift in two rows, opposite ways, full-bleed across the viewport
                behind the sheet, faint, with an accent glow; fades out top and bottom. Still under reduced motion. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_80%,transparent)]">
                {covers.length > 0 && (
                    // two rows running opposite ways; the second starts halfway through the list
                    <div className="absolute inset-0 flex flex-col opacity-[0.12] grayscale dark:opacity-[0.16]">
                        {[
                            { row: covers, reverse: false },
                            { row: [...covers.slice(Math.ceil(covers.length / 2)), ...covers.slice(0, Math.ceil(covers.length / 2))], reverse: true },
                        ].map(({ row, reverse }, r) => (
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
                                            <Image src={src} alt="" fill sizes="360px" className="object-cover object-top" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                <div className="absolute inset-0 bg-[radial-gradient(55%_90%_at_10%_0%,hsl(var(--primary)/0.16),transparent_70%)]" />
            </div>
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
