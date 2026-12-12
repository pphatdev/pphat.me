import { Brackets, GroupHeading, TitleStrip } from "@/shared/components/ui/tech";
import type { StackItem } from "@/shared/components/tech/StackMarquee";
import { WORKFLOW_DOCS, WORKFLOW_LOOPS, WORKFLOW_SKILLS_COUNT, WORKFLOW_STEPS } from "./workflow-data";
import { WorkflowTree } from "./workflow-tree";

/**
 * The workflow, in normal page flow at the top of the home sheet: me and my agent, drawn as a
 * single top-down schematic tree (`WorkflowTree`). Starts from `01 imagine ui`, branches through
 * `02 agent architecture` into the 7 context folders, converges into `03 implement tasks`, then
 * cascades through the `04 review` and `05 staging` decision gates to `06 ship` with feedback loops.
 */
export function SectionWorkflow({ agents }: { agents: StackItem[] }) {
    return (
        <section id="workflow" aria-labelledby="workflow-h" className="scroll-mt-24 pb-16">
            <div className="mb-5 flex flex-col gap-4">
                <GroupHeading id="workflow-h" label="workflow · me & my agent" count={WORKFLOW_STEPS.length} className="mb-0" />
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                    <p className="font-display text-[clamp(1.75rem,4.5vw,3rem)] uppercase leading-[1.05] text-foreground">
                        From idea<br />to production <span className="text-primary">with agents.</span>
                    </p>
                    <ul aria-label="legend" className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        <li className="flex items-center gap-2"><span aria-hidden="true" className="h-px w-5 bg-muted-foreground/60" />flow</li>
                        <li className="flex items-center gap-2"><span aria-hidden="true" className="w-5 border-t border-dashed border-primary/60" />context · loop</li>
                        <li className="flex items-center gap-2"><span aria-hidden="true" className="size-2 rotate-45 border border-primary" />gate</li>
                    </ul>
                </div>
            </div>

            <figure aria-labelledby="wf-tree-h" className="relative border border-border bg-background/70 backdrop-blur-sm">
                <Brackets size={10} inset={-1} />
                <TitleStrip
                    className="bg-transparent backdrop-blur-none [&>div]:max-w-none"
                    cells={[
                        ["dwg", "agt-001"],
                        ["title", <span key="t" id="wf-tree-h">workflow tree</span>],
                        ["stages", String(WORKFLOW_STEPS.length).padStart(2, "0")],
                        ["context", `${WORKFLOW_DOCS.length} dirs · ${WORKFLOW_SKILLS_COUNT}+ skills`],
                        ["loops", String(WORKFLOW_LOOPS.length).padStart(2, "0")],
                    ]}
                    status="idea → ship"
                />

                {/* Full semantic outline for screen readers; the schematic SVG is drawn for the eye */}
                <div className="sr-only">
                    <ol>
                        {WORKFLOW_STEPS.map((step) => (
                            <li key={step.id}>
                                {step.label} ({step.actor.replace("you", "me")}): {step.note}
                            </li>
                        ))}
                    </ol>
                    <ul>
                        {WORKFLOW_DOCS.map((doc) => (
                            <li key={doc.id}>
                                {doc.name}/ ({doc.role}): {doc.items.join(", ")}
                            </li>
                        ))}
                    </ul>
                </div>

                <WorkflowTree />

                {/* The agents I work with, as a logo strip along the sheet's foot */}
                <ul aria-label="agents" className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border px-4 py-2.5 font-mono text-[11px] lowercase text-muted-foreground">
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
        </section>
    );
}
