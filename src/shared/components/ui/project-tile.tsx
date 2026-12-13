import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Project } from "@/shared/interfaces/projects";
import { cn } from "@/shared/libs/utils";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * One project cell of a hairline grid: its screenshot (grey until hovered), then index and tags,
 * title, a short summary and the way to its case study. The `featured` cell spans two columns
 * (md) and two rows (lg). `className` / `style` go on the inner link, so a home section can play
 * it in (`reveal` + `--at`) without moving the cell and its hairlines.
 */
export function ProjectTile({ project, index, featured = false, className, style }: {
    project: Project;
    index: number;
    featured?: boolean;
    className?: string;
    style?: CSSProperties;
}) {
    const tags = (project.tags ?? []).slice(0, featured ? 3 : 2);

    return (
        <li className={cn("group relative flex bg-background", featured && "md:col-span-2 lg:row-span-2")}>
            <span aria-hidden="true" className="absolute inset-y-0 left-0 z-10 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
            <Link href={`/projects/${encodeURIComponent(project.slug)}`} style={style} className={cn("flex w-full flex-col transition-colors hover:bg-muted/25", className)}>
                <span className={cn("relative block w-full overflow-hidden border-b border-border bg-muted", featured ? "aspect-video lg:aspect-auto lg:flex-1" : "aspect-video")}>
                    {project.thumbnail ? (
                        <Image
                            src={project.thumbnail}
                            alt=""
                            fill
                            sizes={featured ? "(min-width: 1024px) 760px, 100vw" : "(min-width: 1024px) 380px, (min-width: 768px) 50vw, 100vw"}
                            className="object-cover object-top brightness-90 grayscale transition-[filter,transform] duration-500 group-hover:scale-[1.02] group-hover:brightness-100 group-hover:grayscale-0 motion-reduce:transition-none"
                        />
                    ) : (
                        <span aria-hidden="true" className="absolute inset-0 bg-hatch" />
                    )}
                    {featured && (
                        <span className="absolute left-3 top-3 border border-primary bg-background/80 px-1.5 font-mono text-[10px] uppercase tracking-widest text-primary backdrop-blur-sm">
                            featured
                        </span>
                    )}
                </span>

                <span className={cn("flex flex-col gap-2", featured ? "p-5 sm:p-6" : "p-4")}>
                    <span className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        <span className="tabular-nums text-muted-foreground/60">{pad2(index + 1)}</span>
                        {tags.map(({ tag }) => (
                            <span key={tag} className="border border-border px-1.5">{tag}</span>
                        ))}
                    </span>
                    <span className={cn("font-bold leading-snug text-foreground group-hover:text-primary", featured ? "text-xl sm:text-2xl" : "text-base")}>{project.title}</span>
                    {project.description && (
                        <span className={cn("text-sm leading-relaxed text-muted-foreground", featured ? "line-clamp-3" : "line-clamp-2")}>{project.description}</span>
                    )}
                    <span className="mt-1 font-mono text-[10px] uppercase tracking-widest text-foreground/80">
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
