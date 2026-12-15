import Link from "next/link";
import type { CSSProperties } from "react";
import { PostCoverImage } from "@/app/projects/[slug]/cover";
import { Project } from "@/shared/interfaces/projects";
import { cn } from "@/shared/libs/utils";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * One project cell of a hairline grid: its screenshot (grey until hovered), then index and tags,
 * title, a short summary and the way to its case study. The `featured` cell spans two columns
 * (md) and two rows (lg). `className` / `style` go on the inner link, so a home section can play
 * it in (`reveal` + `--at`) without moving the cell and its hairlines. `compact` (non-featured
 * only) makes it a row below md: a small screenshot on the left, one tag, the title and two lines
 * of summary on the right, the whole row the link; from md it is the usual card.
 */
export function ProjectTile({ project, index, featured = false, compact = false, eager = featured, className, style }: {
    project: Project;
    index: number;
    featured?: boolean;
    compact?: boolean;
    /** Load the cover at once, at high priority. Off when the tile sits below the fold. */
    eager?: boolean;
    className?: string;
    style?: CSSProperties;
}) {
    const tags = (project.tags ?? []).slice(0, featured ? 3 : 2);
    const row = compact && !featured;

    return (
        <li className={cn("group relative flex bg-background", featured && "md:col-span-2 lg:row-span-2")}>
            <span aria-hidden="true" className="absolute inset-y-0 left-0 z-10 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
            <Link href={`/projects/${encodeURIComponent(project.slug)}`} style={style} className={cn("flex w-full transition-colors hover:bg-muted/25", row ? "flex-row md:flex-col" : "flex-col", className)}>
                {/* the home page's project deck lands on the featured cover (project-deck.tsx) */}
                <span
                    data-dock-target={featured || undefined}
                    className={cn(
                        "relative block overflow-hidden border-border bg-muted",
                        featured ? "aspect-video w-full border-b lg:aspect-auto lg:flex-1" : row ? "min-h-24 w-28 shrink-0 border-r sm:w-36 md:aspect-video md:min-h-0 md:w-full md:border-b md:border-r-0" : "aspect-video w-full border-b",
                    )}
                >
                    <span className="absolute inset-0">
                        <PostCoverImage
                            src={project.thumbnail}
                            alt=""
                            eager={eager}
                            compactFallback={row}
                            fallbackLabel={tags[0]?.tag ?? "project"}
                            sizes={featured ? "(min-width: 1024px) 760px, 100vw" : row ? "(min-width: 1024px) 380px, (min-width: 768px) 50vw, 144px" : "(min-width: 1024px) 380px, (min-width: 768px) 50vw, 100vw"}
                            className={cn(
                                // the featured cell is narrower than its 16:9 cover: keep the side with the title
                                featured ? "object-left-top" : "object-top",
                                "brightness-90 grayscale transition-[filter,transform] duration-500 group-hover:scale-[1.02] group-hover:brightness-100 group-hover:grayscale-0 motion-reduce:transition-none",
                            )}
                        />
                    </span>
                    {featured && (
                        <span className="absolute left-3 top-3 border border-primary bg-background/80 px-1.5 font-mono text-[10px] uppercase tracking-widest text-primary backdrop-blur-sm">
                            featured
                        </span>
                    )}
                </span>

                <span className={cn("flex min-w-0 flex-col", featured ? "gap-2 p-5 sm:p-6" : row ? "gap-1.5 p-3 sm:p-4 md:gap-2" : "gap-2 p-4")}>
                    <span className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        <span className="tabular-nums text-muted-foreground">{pad2(index + 1)}</span>
                        {tags.map(({ tag }, t) => (
                            <span key={tag} className={cn("border border-border px-1.5", row && t > 0 && "hidden md:inline")}>{tag}</span>
                        ))}
                    </span>
                    <span className={cn("font-bold leading-snug text-foreground group-hover:text-primary", featured ? "text-xl sm:text-2xl" : row ? "text-[15px] md:text-base" : "text-base")}>{project.title}</span>
                    {project.description && (
                        <span className={cn("leading-relaxed text-muted-foreground", featured ? "line-clamp-3 text-sm" : row ? "line-clamp-2 text-[13px] md:text-sm" : "line-clamp-2 text-sm")}>{project.description}</span>
                    )}
                    <span className={cn("mt-1 font-mono text-[10px] uppercase tracking-widest text-foreground/80", row && "hidden md:inline")}>
                        case study <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
                    </span>
                </span>
            </Link>
        </li>
    );
}

/**
 * Hatched cells that close a grid of `count` tiles (a featured first tile counts as four at lg,
 * two at md) so the last row has no hole. 1 column below md never needs one.
 */
export function ProjectFillers({ count, featured }: { count: number; featured: boolean }) {
    const md = (2 - ((count + (featured ? 1 : 0)) % 2)) % 2;
    const lg = (3 - ((count + (featured ? 3 : 0)) % 3)) % 3;

    return Array.from({ length: Math.max(md, lg) }, (_, i) => (
        <li
            key={`filler-${i}`}
            aria-hidden="true"
            className={cn("hidden bg-background bg-hatch", i < md ? "md:block" : "md:hidden", i < lg ? "lg:block" : "lg:hidden")}
        />
    ));
}
