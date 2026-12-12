import Link from "next/link";
import { Project } from "@/shared/interfaces/projects";
import { Brackets } from "@/shared/components/tech/Brackets";
import { GroupHeading } from "@/shared/components/ui/tech";

const COLUMNS = 3;

const monogram = (title: string) =>
    title
        .split(/[\s._-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase())
        .join("") || "··";

/**
 * Projects on the author sheet: a hairline table (after skills.pphat.me's agent targets): a header
 * bar with the count, one cell per project (monogram tile, title, path, first
 * language), a hatched end cell filling the last row, and a footnote.
 */
export function SectionProjects({ projects, total }: { projects: Project[]; total: number }) {
    const rest = (COLUMNS - (projects.length % COLUMNS)) % COLUMNS;

    return (
        <section id="projects" aria-labelledby="projects-h" className="scroll-mt-24 pt-10">
            <GroupHeading id="projects-h" label="projects" count={total} />
            <div className="relative border border-border bg-card/40 font-mono">
                <Brackets size={10} inset={-1} />
                <div className="flex h-10 items-center gap-2 border-b border-border px-4 text-[10px] uppercase tracking-widest text-muted-foreground">
                    <b className="text-foreground">projects</b> / case studies
                </div>

                {projects.length > 0 ? (
                    <ul className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
                        {projects.map((project) => (
                            <li key={project.id ?? project.slug} className="bg-background">
                                <Link
                                    href={`/projects/${encodeURIComponent(project.slug)}`}
                                    className="group relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
                                >
                                    <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
                                    <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center border border-border text-[10px] font-bold text-muted-foreground">
                                        {monogram(project.title)}
                                    </span>
                                    <span className="flex min-w-0 flex-col">
                                        <span className="truncate text-[13px] font-bold text-foreground">{project.title}</span>
                                        <span className="truncate text-[10px] text-muted-foreground">/projects/{project.slug}</span>
                                    </span>
                                    {project.languages?.[0] && (
                                        <span className="ml-auto shrink-0 border border-border px-1.5 text-[10px] text-muted-foreground">{project.languages[0]}</span>
                                    )}
                                </Link>
                            </li>
                        ))}
                        {rest > 0 && (
                            <li aria-hidden="true" className="hidden items-end justify-end bg-background bg-hatch p-3 text-[10px] uppercase tracking-widest text-muted-foreground/60 lg:flex" style={{ gridColumn: `span ${rest}` }}>
                                end · {projects.length} / {total}
                            </li>
                        )}
                    </ul>
                ) : (
                    <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                        Projects are unavailable right now. <Link href="/projects" className="text-primary">Try the projects page →</Link>
                    </p>
                )}

                <div className="border-t border-dashed border-border px-4 py-2.5 text-[10px] uppercase tracking-widest text-muted-foreground/70">
                    monograms stand in for logos · <Link href="/projects" className="hover:text-foreground">all projects →</Link>
                </div>
            </div>
        </section>
    );
}
