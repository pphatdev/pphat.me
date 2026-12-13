import Link from "next/link";
import type { CSSProperties } from "react";
import { CompaniesProps, SkillsType } from "@/shared/hooks/skills";
import { GroupHeading } from "@/shared/components/ui/tech";
import { OPEN_TO_WORK } from "./profile";
import { ScrollTrack } from "./scroll-track";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

interface Role {
    company: string;
    logo: string;
    title: string;
    /** Months since year 0, so roles compare and subtract directly. */
    start: number;
    end: number;
    current: boolean;
    label: string;
    skills: SkillsType[];
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SHOWN_SKILLS = 5;

/** "Oct 2022" → months since year 0; a bare "2021" counts from January. */
function toMonth(text: string): number | null {
    const year = Number(/\d{4}/.exec(text)?.[0]);
    if (!year) return null;
    const month = MONTHS.indexOf(text.trim().slice(0, 3).toLowerCase());
    return year * 12 + Math.max(month, 0);
}

/** Every role across companies, oldest start first; "Present" ends at the current month. */
function toRoles(companies: CompaniesProps[], now: number): Role[] {
    return companies
        .flatMap((company) =>
            company.works.map((work) => {
                const [from = "", to = ""] = work.date.split(" - ");
                const current = /present/i.test(to);
                const start = toMonth(from) ?? now;
                return {
                    company: company.title,
                    logo: company.logo,
                    title: work.title,
                    start,
                    end: current ? now : (toMonth(to) ?? start),
                    current,
                    label: work.date.replace(" - ", " → "),
                    skills: work.skills,
                };
            }),
        )
        .sort((a, b) => a.start - b.start);
}

/** "3 yrs 2 mos", counting both end months. */
function duration(role: Role): string {
    const months = role.end - role.start + 1;
    const years = Math.floor(months / 12);
    const rest = months % 12;
    return [years && `${years} yr${years > 1 ? "s" : ""}`, rest && `${rest} mo${rest > 1 ? "s" : ""}`].filter(Boolean).join(" ") || "1 mo";
}

/*
 * One stop on the roadmap. Below lg it is vertical: the node sits in the stop's left gutter level
 * with the year, and a line runs from it down to the next stop's node. Those live on the stop (the
 * <li>), not in the box: the box plays in with `translate`, which would make it their containing
 * block and cut the line at every box. At lg it is horizontal: year on top, track through the node
 * row inside the box, text below. Each stop draws the segment that leaves it, so segments from
 * current roles are lit and the run into "next" dashed.
 */
const STOP = "relative flex flex-col pb-6 pl-7 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-6";
/** Below lg: node level with the year line (box padding + half the 24px year), line node → next node. */
const NODE_V = "absolute left-0 top-5 z-10 flex size-4 items-center justify-center bg-background sm:top-6 lg:hidden";
const TRACK_V = "absolute -bottom-5 left-[7px] top-9 border-l sm:-bottom-6 sm:top-10 lg:hidden";
/** At lg each stop is one 18rem column, so the next node sits exactly 18rem to the right. */
const TRACK_H = "absolute left-0 top-[7px] w-[18rem] border-t";
/** The box around a whole stop: year, node and text. */
const BOX = "flex min-w-0 flex-col gap-2 border p-4 transition-colors sm:p-5 lg:flex-1 lg:gap-0";
const YEAR = "flex items-baseline gap-2 lg:mb-6";
const NODE_H = "relative z-10 flex size-4 items-center justify-center bg-background";
/** Below lg the duration sits at the end of the year row, where it scans down the column. */
const SPAN = "ml-auto font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70 lg:hidden";

/**
 * Work history as a roadmap: each role a milestone on one track, oldest first and evenly spaced
 * (order, not scale). A stop is its start year, a node (lit while the role is current), then the
 * title, company, dates and duration, and its stack as a row of logo tiles. While I'm open to
 * work the track runs on, dashed, to a last `next` stop that leads to the contact page. Each
 * stop is one box with the track running through it; at lg the stops have a fixed width, so the track
 * is wider than its box and `ScrollTrack` slides it left as the page scrolls down.
 * Shared by the home and about pages.
 */
export function SectionExperience({ experiences }: { experiences: CompaniesProps[] }) {
    const today = new Date();
    const now = today.getUTCFullYear() * 12 + today.getUTCMonth();
    const roles = toRoles(experiences, now);
    if (!roles.length) return null;

    const stops = roles.length + (OPEN_TO_WORK ? 1 : 0);

    return (
        <section id="experience" aria-labelledby="experience-h" className="scroll-mt-24 pt-10">
            <Reveal className="flex flex-col gap-10">
                <div className="flex flex-col gap-4">
                    <GroupHeading id="experience-h" label="experience" count={roles.length} className="reveal reveal-wipe mb-0" />
                    <div className="flex max-w-2xl flex-col gap-2">
                        <p className="reveal reveal-wipe font-display text-[clamp(1.75rem,4.5vw,2.5rem)] uppercase leading-[1.05] text-foreground" style={at(1)}>
                            The road <span className="text-primary">so far.</span>
                        </p>
                        <p className="reveal text-sm leading-relaxed text-muted-foreground sm:text-base" style={at(2)}>
                            From UI design and content to senior frontend, with Nintrea built alongside.
                        </p>
                    </div>
                </div>

                {/* wider than the text column from lg: it breaks out into the margins (no rulers here).
                    At lg the track is wider still and slides left as the page scrolls down. Up to 2xl the
                    7xl column fills the space between the rails, so the bleed is the page gutter (px-6) and
                    no more: any extra runs under the rails or past the screen edge. From 2xl there are
                    56px+ of margin beside the column, so it takes 80px a side. */}
                <div className="lg:-mx-6 2xl:-mx-20">
                    <ScrollTrack className="py-2 lg:px-8 lg:py-4 lg:[mask-image:linear-gradient(to_right,transparent,black_2rem,black_calc(100%-2rem),transparent)]">
                        <ol
                            aria-label="Roadmap"
                            style={{ "--stops": stops } as CSSProperties}
                            className="grid grid-cols-1 lg:grid-cols-[repeat(var(--stops),18rem)]"
                        >
                            {roles.map((role, i) => {
                                const intoNext = OPEN_TO_WORK && i === roles.length - 1;
                                const last = i === stops - 1;
                                const segment = intoNext ? "border-dashed border-primary/70" : role.current ? "border-primary/60" : "border-border";
                                const extra = role.skills.length - SHOWN_SKILLS;
                                return (
                                    <li key={`${role.company}-${role.title}`} className={STOP}>
                                        {!last && <span aria-hidden="true" className={`${TRACK_V} ${segment}`} />}
                                        <span aria-hidden="true" className={`${NODE_V} border ${role.current ? "border-primary" : "border-muted-foreground/50"}`}>
                                            <i className={`size-1.5 ${role.current ? "bg-primary" : "bg-muted-foreground/60"}`} />
                                        </span>
                                        <div style={at(3 + i)} className={`reveal ${BOX} bg-card/40 ${role.current ? "border-primary/40 hover:border-primary" : "border-border hover:border-muted-foreground/50"}`}>
                                            <span className={YEAR}>
                                                <span className="font-display text-2xl leading-none tabular-nums text-foreground lg:text-3xl">{Math.floor(role.start / 12)}</span>
                                                {role.current && <span className="font-mono text-[10px] uppercase tracking-widest text-primary">now</span>}
                                                <span className={SPAN}>{duration(role)}</span>
                                            </span>

                                            <span className="relative mb-6 hidden h-4 lg:block">
                                                {!last && <span aria-hidden="true" className={`${TRACK_H} ${segment}`} />}
                                                <span aria-hidden="true" className={`${NODE_H} border ${role.current ? "border-primary" : "border-muted-foreground/50"}`}>
                                                    <i className={`size-1.5 ${role.current ? "bg-primary" : "bg-muted-foreground/60"}`} />
                                                </span>
                                            </span>

                                            <span className="flex min-w-0 flex-col gap-1.5">
                                                <span className="text-base font-bold leading-snug text-foreground">{role.title}</span>
                                                <span className="text-sm text-muted-foreground">{role.company.replace(/\b(\w)(\w*)/g, (_, a: string, b: string) => a + b.toLowerCase())}</span>
                                                <span className="mt-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/80">
                                                    {role.label} <span className="hidden whitespace-nowrap text-muted-foreground/50 lg:inline">· {duration(role)}</span>
                                                </span>
                                                {role.skills.length > 0 && (
                                                    <ul aria-label={`Stack for ${role.title}`} className="mt-4 flex flex-wrap gap-1.5">
                                                        {role.skills.slice(0, SHOWN_SKILLS).map((skill) => (
                                                            <li key={skill.title} title={skill.title} className="flex size-8 items-center justify-center border border-border text-foreground/75 transition-colors hover:border-muted-foreground/60 hover:text-foreground">
                                                                {skill.svg ? (
                                                                    // trusted inline SVG from the build-time brands snapshot (libs/brands.ts)
                                                                    <span aria-hidden="true" className="-m-1 size-7 [&>svg]:size-full [&_[opacity='0.1']]:hidden" dangerouslySetInnerHTML={{ __html: skill.svg }} />
                                                                ) : (
                                                                    <span aria-hidden="true" className="font-mono text-[9px] font-bold uppercase">{skill.title.slice(0, 2)}</span>
                                                                )}
                                                                <span className="sr-only">{skill.title}</span>
                                                            </li>
                                                        ))}
                                                        {extra > 0 && (
                                                            <li className="flex h-8 items-center px-1 font-mono text-[10px] text-muted-foreground/60">+{extra}</li>
                                                        )}
                                                    </ul>
                                                )}
                                            </span>
                                        </div>
                                    </li>
                                );
                            })}

                            {OPEN_TO_WORK && (
                                <li className={STOP}>
                                    <span aria-hidden="true" className={`${NODE_V} border border-dashed border-primary`} />
                                    <div style={at(3 + roles.length)} className={`reveal ${BOX} border-dashed border-primary/60 bg-primary/5`}>
                                        <span className={YEAR}>
                                            <span className="font-display text-2xl uppercase leading-none text-primary lg:text-3xl">next</span>
                                        </span>
                                        <span className="relative mb-6 hidden h-4 lg:block">
                                            <span aria-hidden="true" className={`${NODE_H} border border-dashed border-primary`} />
                                        </span>
                                        <span className="flex min-w-0 flex-col gap-1.5">
                                            <span className="text-base font-bold leading-snug text-foreground">Your team, maybe?</span>
                                            <span className="text-sm text-muted-foreground">Open to frontend and UI work.</span>
                                            <Link href="/contact" className="mt-2 w-fit font-mono text-[10px] uppercase tracking-widest text-primary transition-colors hover:text-foreground">
                                                get in touch <span aria-hidden="true">→</span>
                                            </Link>
                                        </span>
                                    </div>
                                </li>
                            )}
                        </ol>
                    </ScrollTrack>
                </div>
            </Reveal>
        </section>
    );
}
