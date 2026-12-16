import Link from "next/link";
import { Project } from "@/shared/interfaces/projects";
import { Brackets } from "@/shared/components/tech/Brackets";
import { SideRulers } from "@/shared/components/tech/SideRulers";
import { GroupHeading } from "@/shared/components/ui/tech";
import { describeProject, ProjectCard } from "./project-card";
import { ProjectDeck } from "./project-deck";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

/** How many projects the pinned deck goes through before it lands on the grid. */
const DECK = 5;
const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Projects: the section header (headline, one-line intro, all-projects button), then the first
 * project as a large featured cell and the rest as screenshot cards around it, in one hairline
 * grid (4 columns at xl, 3 at lg, 2 at md): with nine projects the rows come out even. Below md the rest
 * are compact rows (small screenshot, kind, title, two lines), so nine projects
 * stay a short scroll on a phone. At lg a pinned deck of the first five (`ProjectDeck`) opens the
 * section and lands on the featured cell.
 */
export function SectionProjects({ projects, total }: { projects: Project[]; total: number }) {
    return (
        // its own full-width band, like the stack and about sections: out of the journal's column
        <section id="projects" aria-labelledby="projects-h" className="relative scroll-mt-24 border-y border-border dock:-mx-12 sm:dock:-mx-18">
            <SideRulers edges="top" />
            <div className="dock:px-12 sm:dock:px-18">
                <Reveal className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 sm:py-16">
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
                        <>
                            {projects.length > 1 && (
                                <ProjectDeck projects={projects.slice(0, DECK).map((project) => {
                                    const { slug, title, description, thumbnail } = project;
                                    const { tech, kind, rest } = describeProject(project);
                                    return { slug, title, description, thumbnail, kind, icon: tech?.icon, chips: rest.slice(0, 3) };
                                })} all={projects.map(({ slug, title, thumbnail }) => ({ slug, title, thumbnail }))} />
                            )}
                            <Reveal className="relative border border-border">
                                <Brackets size={10} inset={-1} />
                                <ul aria-label="Selected projects" className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                    {projects.map((project, i) => (
                                        <ProjectCard key={project.id ?? project.slug} project={project} index={i} featured={i === 0} />
                                    ))}
                                </ul>
                                <p className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground sm:px-6">
                                    <span>{projects.length} of {total}</span>
                                    <Link href="/projects" className="text-foreground/80 transition-colors hover:text-primary">see every project →</Link>
                                </p>
                            </Reveal>
                        </>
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
