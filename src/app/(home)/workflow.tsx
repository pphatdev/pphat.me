import { GroupHeading, TitleStrip } from "@/shared/components/ui/tech";
import type { StackItem } from "@/shared/components/tech/StackMarquee";
import { WORKFLOW_DOCS, WORKFLOW_SKILLS_COUNT, WORKFLOW_STEPS } from "./workflow-data";
import { WorkflowTree } from "./workflow-tree";

/** The agent skills I publish, on skills.pphat.me. */
const SKILLS_URL = "https://skills.pphat.me/authors/pphatdev";

/**
 * The workflow, full width under the hero (outside the 6xl article): Me & My Agent Flow drawn as a
 * top-down tree (`01 Imagine UI` → `02 Create Agent Architecture` with its 7 context folders →
 * `03 Implement Tasks` → `04 Review` → `05 Staging` → `06 Shipping`).
 */
export function SectionWorkflow({ agents }: { agents: StackItem[] }) {
    return (
        <section id="workflow" aria-labelledby="workflow-h" className="relative scroll-mt-24 border-b border-border dock:-mx-12 sm:dock:-mx-18">
            <div className="dock:px-12 sm:dock:px-18">
                <div className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
                    <div className="mb-5 flex flex-col gap-4">
                        <GroupHeading id="workflow-h" label="workflow · me & my agent" count={WORKFLOW_STEPS.length} className="mb-0" />
                        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                            <p className="font-display text-[clamp(1.75rem,4.5vw,3rem)] uppercase leading-[1.05] text-foreground">
                                From idea<br />to production <span className="text-primary">with agents.</span>
                            </p>
                            {/* hover: a foreground fill wipes in from the left and the text inverts to the background colour */}
                            <a
                                href={SKILLS_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group relative inline-flex h-9 shrink-0 items-center gap-2 self-start overflow-hidden border border-border px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background md:self-auto"
                            >
                                <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                                <span className="relative">checkout my public skills</span>
                                <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
                            </a>
                        </div>
                    </div>

                    {/* no frame: the tree sits straight on the page, between the title strip and the agents row */}
                    <figure aria-labelledby="wf-tree-h" className="relative">
                        <TitleStrip
                            className="bg-transparent backdrop-blur-none [&>div]:max-w-none"
                            cells={[
                                ["dwg", "agt-001"],
                                ["title", <span key="t" id="wf-tree-h">me &amp; my agent flow</span>],
                                ["stages", String(WORKFLOW_STEPS.length).padStart(2, "0")],
                                ["architecture", `${WORKFLOW_DOCS.length} dirs · ${WORKFLOW_SKILLS_COUNT}+ skills`],
                            ]}
                            status="idea → ship"
                        />

                        <WorkflowTree />

                        {/* The agents I work with, as a slim footer row */}
                        <ul aria-label="agents" className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dashed border-border px-4 py-2.5 font-mono text-[11px] lowercase text-muted-foreground">
                            <li className="text-[10px] uppercase tracking-widest text-muted-foreground/60">agents ·</li>
                            {agents.map((agent) => (
                                <li key={agent.title} className="flex items-center gap-2">
                                    {agent.svg ? (
                                        <span aria-hidden="true" className="-m-1 size-5 shrink-0 [&>svg]:size-full [&_[opacity='0.1']]:hidden" dangerouslySetInnerHTML={{ __html: agent.svg }} />
                                    ) : (
                                        <span aria-hidden="true" className="flex size-4 items-center justify-center border border-border text-[7px] font-bold uppercase">{agent.monogram}</span>
                                    )}
                                    {agent.title}
                                </li>
                            ))}
                        </ul>
                    </figure>
                </div>
            </div>
        </section>
    );
}
