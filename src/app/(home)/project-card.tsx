import Link from "next/link";
import { PostCoverImage } from "@/app/projects/[slug]/cover";
import { BrandIcon } from "@/shared/components/ui/brand-icon";
import { Project } from "@/shared/interfaces/projects";
import { getSkill } from "@/shared/libs/brands";
import { cn } from "@/shared/libs/utils";
import { at } from "./reveal-at";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * What the tags say about a project: its main technology (the first tag with a logo), what kind of
 * project it is (the first tag without one, else that technology) and the other tags. The
 * catch-all `Projects` tag says nothing here, so it is dropped.
 */
export function describeProject(project: Project) {
    const names = (project.tags ?? []).map(({ tag }) => tag).filter((tag) => tag.trim().toLowerCase() !== "projects");
    const tech = names.map((name) => getSkill(name)).find(({ icon }) => icon);
    const kind = names.find((name) => !getSkill(name).icon) ?? tech?.title ?? "project";
    return { tech, kind, rest: names.filter((name) => name !== kind) };
}

/**
 * One cell of the home page's projects grid, the journal card's sibling (topics.tsx): a strip with
 * its number and kind, the cover with the main technology's logo stamped over its lower edge, then
 * title, summary, stack and the way in. The whole cell is one link. The `featured` cell spans two
 * columns (md) and two rows (lg); at xl it is a row of its own, the whole cover over three columns
 * and the text in the fourth. Its cover is where the pinned deck lands (project-deck.tsx).
 * `data-land` marks the parts of a cell that the deck drops into place with it.
 * Below md the others are rows, a small cover beside the text, so nine stay a short scroll.
 */
export function ProjectCard({ project, index, featured = false }: { project: Project; index: number; featured?: boolean }) {
    const { tech, kind, rest } = describeProject(project);
    const chips = rest.slice(0, featured ? 4 : 2);
    const row = !featured;

    return (
        <li className={cn("group relative flex overflow-clip bg-background", featured && "md:col-span-2 lg:row-span-2 xl:col-span-4 xl:row-span-1")}>
            <span aria-hidden="true" className="absolute inset-x-0 top-0 z-10 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-out group-focus-within:scale-x-100 group-hover:scale-x-100 motion-reduce:transition-none" />
            <Link
                href={`/projects/${encodeURIComponent(project.slug)}`}
                style={at(index)}
                className={cn("reveal flex w-full min-w-0 transition-colors hover:bg-muted/25", row ? "flex-row md:flex-col" : "flex-col xl:grid xl:grid-cols-4 xl:grid-rows-[auto_1fr]")}
            >
                <span data-land className={cn("h-12 shrink-0 items-center justify-between gap-4 px-5 font-mono text-[11px] uppercase tracking-widest sm:px-6", row ? "hidden md:flex" : "flex xl:col-span-4")}>
                    <span className="flex items-center gap-3">
                        <span aria-hidden="true" className="inline-flex h-6 items-center bg-primary px-2 tabular-nums text-primary-foreground">{pad2(index + 1)}</span>
                        {featured && <span className="text-primary">featured</span>}
                    </span>
                    <span className="truncate text-muted-foreground">{kind}</span>
                </span>

                <span
                    data-dock-target={featured || undefined}
                    data-land={featured ? undefined : true}
                    className={cn(
                        "relative block shrink-0 overflow-hidden border-border bg-muted",
                        row ? "min-h-28 w-28 border-r sm:w-36 md:aspect-video md:min-h-0 md:w-full md:border-y md:border-r-0" : "aspect-video w-full border-y lg:aspect-auto lg:flex-1 xl:col-span-3 xl:aspect-video xl:border-b-0 xl:border-r",
                    )}
                >
                    <span className="absolute inset-0">
                        <PostCoverImage
                            src={project.thumbnail}
                            alt=""
                            compactFallback={row}
                            fallbackLabel={kind}
                            sizes={featured ? "(min-width: 1280px) 925px, (min-width: 1024px) 820px, 100vw" : "(min-width: 1280px) 308px, (min-width: 1024px) 410px, (min-width: 768px) 50vw, 144px"}
                            className={cn(
                                // at lg the featured cell is narrower than its 16:9 cover: keep the side with the title
                                featured ? "object-left-top" : "object-top",
                                "transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none",
                            )}
                        />
                    </span>
                </span>

                <span data-land className={cn("flex min-w-0 flex-col", row ? "flex-1 justify-center p-3 sm:p-4 md:justify-start md:px-6 md:pb-6 md:pt-0" : "px-5 pb-6 sm:px-6 xl:border-t xl:border-border xl:pt-6")}>
                    {tech?.icon && (
                        <span aria-hidden="true" className={cn("relative size-16 shrink-0 items-center justify-center border border-border bg-background text-foreground", row ? "-mt-8 hidden md:flex" : "-mt-8 flex sm:-mt-10 sm:size-20 xl:mt-0")}>
                            <BrandIcon icon={tech.icon} className={row ? "size-7" : "size-8 sm:size-10"} />
                        </span>
                    )}
                    {row && (
                        <span className="mb-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground md:hidden">
                            <span aria-hidden="true" className="tabular-nums text-primary">{pad2(index + 1)}</span>
                            <span className="truncate">{kind}</span>
                        </span>
                    )}
                    <span className={cn("line-clamp-2 font-bold leading-snug text-foreground transition-colors group-hover:text-primary", row ? "text-[15px] md:mt-4 md:text-lg" : "mt-5 text-2xl sm:text-3xl xl:text-2xl")}>{project.title}</span>
                    {project.description && (
                        <span className={cn("line-clamp-2 leading-relaxed text-muted-foreground", row ? "mt-1 text-[13px] md:mt-2 md:text-sm" : "mt-2.5 max-w-2xl text-sm sm:text-base xl:line-clamp-6 xl:text-[15px]")}>{project.description}</span>
                    )}
                    {chips.length > 0 && (
                        <span className={cn("mb-6 mt-4 flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground", row ? "hidden md:flex" : "flex")}>
                            {chips.map((tag) => <span key={tag} className="border border-border px-1.5 py-0.5">{tag}</span>)}
                        </span>
                    )}
                    <span className={cn("mt-auto font-mono text-[11px] uppercase tracking-widest text-foreground", row && "hidden md:block")}>
                        case study <span aria-hidden="true" className="ml-1 inline-block transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
                    </span>
                </span>
            </Link>
        </li>
    );
}
