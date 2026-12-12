import type { CSSProperties } from "react";
import { GroupHeading } from "@/shared/components/ui/tech";
import type { StackItem } from "@/shared/components/tech/StackMarquee";
import { WORKFLOW_STEPS } from "./workflow-data";
import { DocksAway } from "./docks-away";
import { Reveal } from "./reveal";
import { WorkflowTree } from "./workflow-tree";

/** The agent skills I publish, on skills.pphat.me. */
const SKILLS_URL = "https://skills.pphat.me/authors/pphatdev";
/** A header piece's turn in the opening (`.wf-head`, steps of 110ms). */
const at = (n: number) => ({ "--at": n }) as CSSProperties;

/**
 * The workflow, full width under the hero (outside the 6xl article): Me & My Agent Flow drawn as a
 * top-down tree (`01 Imagine UI` → `02 Create Agent Architecture` with its 7 context folders →
 * `03 Implement Tasks` → `04 Review` → `05 Staging` → `06 Shipping`). The flow builds itself
 * card by card on first view, and the side docks step aside while the section holds the screen.
 */
export function SectionWorkflow({ agents }: { agents: StackItem[] }) {
    return (
        <section id="workflow" aria-labelledby="workflow-h" className="relative scroll-mt-24 border-b border-border dock:-mx-12 sm:dock:-mx-18">
            <DocksAway />
            <div className="dock:px-12 sm:dock:px-18">
                <Reveal className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
                    <div className="mb-5 flex flex-col gap-4">
                        <GroupHeading id="workflow-h" label="workflow · me & my agent" count={WORKFLOW_STEPS.length} className="wf-head wf-wipe mb-0" />
                        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                            <p className="font-display text-[clamp(1.75rem,4.5vw,3rem)] uppercase leading-[1.05] text-foreground">
                                <span className="wf-head wf-wipe block" style={at(1)}>From idea</span>
                                <span className="wf-head wf-wipe block" style={at(3)}>
                                    to production <span className="text-primary">with agents.</span>
                                </span>
                            </p>
                            {/* hover: a foreground fill wipes in from the left and the text inverts to the background colour */}
                            <a
                                href={SKILLS_URL}
                                style={at(5)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="wf-head group relative inline-flex h-9 shrink-0 items-center gap-2 self-start overflow-hidden border border-border px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background md:self-auto"
                            >
                                <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                                <span className="relative">checkout my public skills</span>
                                <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
                            </a>
                        </div>
                    </div>

                    {/* no frame: the tree sits straight on the page, above the agents row */}
                    <figure aria-label="Me & my agent flow" className="relative">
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
                </Reveal>
            </div>
        </section>
    );
}
