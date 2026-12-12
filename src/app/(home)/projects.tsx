import Image from "next/image";
import Link from "next/link";
import { Project } from "@/shared/interfaces/projects";
import { Brackets } from "@/shared/components/tech/Brackets";
import { SideRulers } from "@/shared/components/tech/SideRulers";
import { GroupHeading } from "@/shared/components/ui/tech";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * One project cell: its screenshot (grey until hovered), then index and tags, title, a short
 * summary and the way to its case study. The `featured` cell spans two columns and two rows.
 */
function ProjectCell({ project, index, featured = false }: { project: Project; index: number; featured?: boolean }) {
    const tags = (project.tags ?? []).slice(0, featured ? 3 : 2);

    return (
        <li className={`group relative flex bg-background ${featured ? "md:col-span-2 lg:row-span-2" : ""}`}>
            <span aria-hidden="true" className="absolute inset-y-0 left-0 z-10 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
            <Link href={`/projects/${encodeURIComponent(project.slug)}`} style={at(4 + index)} className="reveal flex w-full flex-col transition-colors hover:bg-muted/25">
                <span className={`relative block w-full overflow-hidden border-b border-border bg-muted ${featured ? "aspect-video lg:aspect-auto lg:flex-1" : "aspect-video"}`}>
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

                <span className={`flex flex-col gap-2 ${featured ? "p-5 sm:p-6" : "p-4"}`}>
                    <span className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        <span className="tabular-nums text-muted-foreground/60">{pad2(index + 1)}</span>
                        {tags.map(({ tag }) => (
                            <span key={tag} className="border border-border px-1.5">{tag}</span>
                        ))}
                    </span>
                    <span className={`font-bold leading-snug text-foreground group-hover:text-primary ${featured ? "text-xl sm:text-2xl" : "text-base"}`}>{project.title}</span>
                    {project.description && (
                        <span className={`text-sm leading-relaxed text-muted-foreground ${featured ? "line-clamp-3" : "line-clamp-2"}`}>{project.description}</span>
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
 * Projects: the section header (headline, one-line intro, all-projects button), then the first
 * project as a large featured cell and the rest as screenshot cards around it, in one hairline
 * grid (3 columns at lg, 2 at md): with nine projects it fills four even rows.
 */
export function SectionProjects({ projects, total }: { projects: Project[]; total: number }) {
    return (
        // its own full-width band, like the stack and about sections: out of the journal's column
        <section id="projects" aria-labelledby="projects-h" className="relative scroll-mt-24 border-y border-border dock:-mx-12 sm:dock:-mx-18">
            <SideRulers edges="top" />
            <div className="dock:px-12 sm:dock:px-18">
                <Reveal className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 sm:py-16">
                    <div className="flex flex-col gap-4">
                        <GroupHeading id="projects-h" label="projects" count={total} className="reveal reveal-wipe mb-0" />
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <div className="flex max-w-2xl flex-col gap-2">
                                <p className="reveal reveal-wipe font-display text-[clamp(1.75rem,4.5vw,2.5rem)] uppercase leading-[1.05] text-foreground" style={at(1)}>
                                    Things <span className="text-primary">I&apos;ve shipped.</span>
                                </p>
                                <p className="reveal text-sm leading-relaxed text-muted-foreground sm:text-base" style={at(2)}>
                                    Products, tools and sites I&apos;ve designed and built, from CLIs to client websites. Each one has a case study.
                                </p>
                            </div>
                            {/* hover: a foreground fill wipes in from the left and the text inverts to the background colour */}
                            <Link
                                href="/projects"
                                style={at(3)}
                                className="reveal group relative inline-flex h-9 items-center gap-2 overflow-hidden border border-border px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background"
                            >
                                <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                                <span className="relative">all {pad2(total)} projects</span>
                                <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                            </Link>
                        </div>
                    </div>

                    {projects.length > 0 ? (
                        <div className="relative border border-border">
                            <Brackets size={10} inset={-1} />
                            <ul aria-label="Selected projects" className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
                                {projects.map((project, i) => (
                                    <ProjectCell key={project.id ?? project.slug} project={project} index={i} featured={i === 0} />
                                ))}
                            </ul>
                            <p className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70 sm:px-6">
                                <span>{projects.length} of {total}</span>
                                <Link href="/projects" className="text-foreground/80 transition-colors hover:text-primary">see every project →</Link>
                            </p>
                        </div>
                    ) : (
                        <p className="border border-border bg-hatch px-4 py-10 text-center text-sm text-muted-foreground">
                            Projects are unavailable right now. <Link href="/projects" className="text-primary">Try the projects page →</Link>
                        </p>
                    )}
                </Reveal>
            </div>
        </section>
    );
}
