import { GroupHeading } from "@/shared/components/ui/tech";
import type { StackItem } from "@/shared/components/tech/StackMarquee";
import { WORKFLOW_STEPS } from "./workflow-data";
import { DocksAway } from "./docks-away";
import { OffscreenPause } from "./offscreen-pause";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";
import { WorkflowStack } from "./workflow-stack";
import { WorkflowTree } from "./workflow-tree";
import { BrandIcon } from "@/shared/components/ui/brand-icon";

/** The agent skills I publish, on skills.pphat.me. */
const SKILLS_URL = "https://skills.pphat.me/authors/pphatdev";

/**
 * The workflow, full width under the hero (outside the 7xl article): Me & My Agent Flow drawn as a
 * top-down tree (`01 Imagine UI` → `02 Create Agent Architecture` with its 7 context folders →
 * `03 Implement Tasks` → `04 Review` → `05 Staging` → `06 Shipping`). The flow builds itself
 * card by card on first view, and the side docks step aside while the section holds the screen.
 * From lg it is the draggable canvas; below lg the same flow as one static column (WorkflowStack),
 * since the canvas world doesn't fit and a drag surface would trap the page's swipe-scroll.
 */
export function SectionWorkflow({ agents }: { agents: StackItem[] }) {
    return (
        <section id="workflow" aria-labelledby="workflow-h" className="relative scroll-mt-24 border-b border-border dock:-mx-12 sm:dock:-mx-18">
            <DocksAway />
            <OffscreenPause />
            {/* background: slides in from the left as the section arrives, ahead of the flow's cards */}
            <Reveal className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div aria-hidden="true" className="reveal reveal-slide bg-dot-grid size-full bg-card" />
            </Reveal>
            <div className="dock:px-12 sm:dock:px-18">
                <Reveal className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
                    <div className="mb-5 flex flex-col gap-4">
                        <GroupHeading id="workflow-h" label="workflow · me & my agent" count={WORKFLOW_STEPS.length} className="reveal reveal-wipe mb-0" />
                        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                            <p className="font-display text-[clamp(1.75rem,4.5vw,3rem)] uppercase leading-[1.05] text-foreground">
                                <span className="reveal reveal-wipe block" style={at(1)}>From idea</span>
                                <span className="reveal reveal-wipe block" style={at(3)}>
                                    to production <span className="text-primary">with agents.</span>
                                </span>
                            </p>
                            {/* hover: a foreground fill wipes in from the left and the text inverts to the background colour */}
                            <a
                                href={SKILLS_URL}
                                style={at(5)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="reveal group relative inline-flex h-9 shrink-0 items-center gap-2 self-start overflow-hidden border border-border px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background md:self-auto"
                            >
                                <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                                <span className="relative">checkout my public skills</span>
                                <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
                            </a>
                        </div>
                    </div>

                    {/* no frame: the tree sits straight on the page, above the agents row */}
                    <figure aria-label="Me & my agent flow" className="relative">
                        <div className="hidden lg:block">
                            <WorkflowTree />
                        </div>
                        <div className="lg:hidden">
                            <WorkflowStack />
                        </div>

                        {/* The agents I work with, as a slim footer row */}
                        <ul aria-label="agents" className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dashed border-border px-4 py-2.5 font-mono text-[11px] lowercase text-muted-foreground">
                            <li className="text-[10px] uppercase tracking-widest text-muted-foreground">agents ·</li>
                            {agents.map((agent) => (
                                <li key={agent.title} className="flex items-center gap-2">
                                    {agent.icon ? (
                                        <BrandIcon icon={agent.icon} className="-m-1 size-5 shrink-0" />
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
