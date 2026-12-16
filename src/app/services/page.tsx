import Link from "next/link";
import { Metadata } from "next";
import type { CSSProperties } from "react";
import { getFeaturedProjects } from "@/app/(home)/latest-post";
import { OPEN_TO_WORK } from "@/app/(home)/profile";
import { ProjectCard } from "@/app/(home)/project-card";
import { Reveal } from "@/app/(home)/reveal";
import { at } from "@/app/(home)/reveal-at";
import { ServiceSlides } from "@/app/(home)/service-slides";
import { draw, SERVICES, type Service } from "@/app/(home)/services";
import { BrandIcon } from "@/shared/components/ui/brand-icon";
import { CoverBackdrop } from "@/shared/components/ui/cover-backdrop";
import { Brackets, GroupHeading, LABEL, Readouts, TitleStrip } from "@/shared/components/ui/tech";
import { getSkill } from "@/shared/libs/brands";
import { cn } from "@/shared/libs/utils";
import { OG_IMAGES, openGraphBase, SITE_URL, twitterBase } from "@/shared/seo/site";
import { collectionPageStructuredData, JsonLd } from "@/shared/seo/structured-data";
import { DETAILS } from "./details";

const title = "Services: Website Development & SEO";
const description = "Website design and development, and SEO improvement, by LEAT Sophat, a senior front-end developer and UI/UX designer in Phnom Penh, Cambodia.";

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/services" },
    openGraph: {
        ...openGraphBase,
        title,
        description,
        url: "/services",
        images: [OG_IMAGES.home],
    },
    twitter: {
        ...twitterBase,
        title,
        description,
        images: [{ url: OG_IMAGES.home.url, alt: OG_IMAGES.home.alt }],
    },
};

/** Render on request: the build has no API key, so it would bake in an empty project list (see the home page). */
export const dynamic = "force-dynamic";

/** How a job goes, whichever service it is. */
const STEPS: [name: string, text: string][] = [
    ["talk", "You tell me what you need, who it is for, and what you have today."],
    ["plan", "I write down what will be done and in which order, so we both know before work starts."],
    ["build", "You see the work as it grows, and can steer it along the way."],
    ["launch", "It goes live, we check it together, and you know how to look after it."],
];

/** Projects shown as examples: a full row at xl, two rows of two below it. */
const WORK = 4;

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Drawn (or done) until ServiceSlides takes over. */
const DRAWN = { "--p": 1 } as CSSProperties;
const HEADLINE = "font-display text-[clamp(1.75rem,4.5vw,2.5rem)] font-normal uppercase leading-[1.05] text-foreground";

/**
 * One service: its name, when to pick it and the way to ask for it on one side, staying in view at lg while the other side
 * scrolls by: the sketch, then a card per part of the work. Every other one is mirrored.
 */
function ServiceSection({ service: { id, title: name, summary, sketch, sketchNote }, index }: { service: Service; index: number }) {
    const { when, parts, tools } = DETAILS[id];
    const mirrored = index % 2 === 1;

    return (
        <section id={id} aria-labelledby={`${id}-h`} className={cn("grid gap-8 lg:gap-12", mirrored ? "lg:grid-cols-[minmax(0,1fr)_20rem]" : "lg:grid-cols-[20rem_minmax(0,1fr)]")}>
            <div className={cn("min-w-0", mirrored && "lg:order-2")}>
                <Reveal className="flex flex-col gap-6 lg:sticky lg:top-24 dock:lg:top-12">
                    <p className={cn("reveal flex items-center gap-3", LABEL)}>
                        <span className="inline-flex h-6 items-center bg-primary px-2 tabular-nums tracking-normal text-primary-foreground">{pad2(index + 1)}</span>
                        service
                    </p>
                    <div className="flex flex-col gap-3">
                        <h2 id={`${id}-h`} className="reveal reveal-wipe font-display text-4xl font-normal uppercase leading-[1.05] text-foreground sm:text-5xl" style={at(1)}>{name}</h2>
                        <p className="reveal text-base leading-relaxed text-muted-foreground" style={at(2)}>{summary}</p>
                    </div>
                    <div className="reveal" style={at(3)}>
                        <h3 className="border-b border-foreground pb-2.5 font-mono text-xs font-normal text-muted-foreground">{"// pick this when"}</h3>
                        <ul>
                            {when.map((reason) => (
                                <li key={reason} className="flex gap-3 border-b border-dashed border-border py-2.5 text-sm text-foreground/85">
                                    <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 bg-primary" />
                                    {reason}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <Link href="/contact" aria-label={`Ask about this: ${name}`} style={at(4)} className="reveal flex h-11 items-center justify-between gap-2 bg-foreground px-4 font-mono text-xs uppercase tracking-widest text-background transition-opacity hover:opacity-85">
                        ask about this <span aria-hidden="true">→</span>
                    </Link>
                </Reveal>
            </div>

            <div className="relative min-w-0 border border-border bg-background">
                <Brackets size={10} inset={-1} />
                {/* decorative: the cards say what the work is */}
                <div aria-hidden="true" data-slide style={DRAWN} className="border-b border-border font-mono">
                    <div className="bg-dot-grid px-5 py-8 sm:px-12 sm:py-12">
                        <div className="mx-auto h-112 max-w-2xl sm:h-120">{sketch}</div>
                    </div>
                    <p className="flex justify-between gap-4 border-t border-dashed border-border px-5 py-2.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                        <span>fig. {pad2(index + 1)}</span>
                        <span>{sketchNote}</span>
                    </p>
                </div>

                <Reveal>
                    <ul aria-label={`${name}: what it covers`} className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
                        {parts.map(({ icon: PartIcon, name: part, text }, i) => (
                            <li key={part} className="group bg-background">
                                <div className="reveal flex h-full flex-col gap-3 p-5 transition-colors group-hover:bg-muted/25 sm:p-6" style={at(1 + i)}>
                                    <span className="flex items-center justify-between">
                                        <span aria-hidden="true" className="flex size-10 items-center justify-center border border-border text-primary transition-colors group-hover:border-primary/50">
                                            <PartIcon size={20} stroke={1.5} />
                                        </span>
                                        <span aria-hidden="true" className="font-mono text-[10px] tabular-nums text-muted-foreground">{pad2(index + 1)}.{i + 1}</span>
                                    </span>
                                    <h3 className="mt-1 text-base font-bold text-foreground">{part}</h3>
                                    <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
                                </div>
                            </li>
                        ))}
                        {/* the sixth cell evens out the rows */}
                        <li className="bg-background">
                            <Link href="/contact" style={at(1 + parts.length)} className="reveal bg-hatch group flex h-full flex-col gap-3 p-5 transition-colors hover:bg-muted/25 sm:p-6">
                                <span className="text-base font-bold text-foreground">Something else?</span>
                                <span className="text-sm leading-relaxed text-muted-foreground">Ask me. If I can&apos;t help with it, I&apos;ll say so.</span>
                                <span className="mt-auto pt-2 font-mono text-[11px] uppercase tracking-widest text-foreground">
                                    write to me <span aria-hidden="true" className="ml-1 inline-block transition-transform group-hover:translate-x-0.5">→</span>
                                </span>
                            </Link>
                        </li>
                    </ul>
                </Reveal>

                <ul aria-label={`${name}: what I work with`} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border px-5 py-3.5 font-mono text-[11px] lowercase text-muted-foreground sm:px-6">
                    <li aria-hidden="true" className="text-[10px] uppercase tracking-widest">with ·</li>
                    {tools.map(([tool, file]) => {
                        const icon = file && getSkill(tool, file).icon;
                        return (
                            <li key={tool} className="flex items-center gap-2">
                                {icon ? <BrandIcon icon={icon} className="-m-1 size-6 shrink-0 text-foreground" /> : <span aria-hidden="true" className="size-1 bg-primary" />}
                                {tool}
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}

/** How a job goes: four steps on a line that fills as the page scrolls. */
function Steps() {
    return (
        <section aria-labelledby="steps-h">
            <Reveal className="flex flex-col gap-4">
                <GroupHeading id="steps-h" label="how it goes" count={STEPS.length} className="reveal reveal-wipe mb-0" />
                <p className={`reveal reveal-wipe ${HEADLINE}`} style={at(1)}>From first message <span className="text-primary">to live.</span></p>
            </Reveal>
            <div data-slide style={DRAWN} className="relative mt-8">
                {/* the line: across the steps at lg, down their left side below it */}
                <span aria-hidden="true" className="absolute bottom-0 left-[15px] top-0 w-px bg-border lg:bottom-auto lg:left-0 lg:right-0 lg:top-[15px] lg:h-px lg:w-auto" />
                <span aria-hidden="true" style={draw(0.05, 0.9)} className="absolute bottom-0 left-[15px] top-0 w-px origin-top bg-primary [scale:1_var(--t)] lg:bottom-auto lg:left-0 lg:right-0 lg:top-[15px] lg:h-px lg:w-auto lg:origin-left lg:[scale:var(--t)_1]" />
                <ol className="relative grid gap-8 lg:grid-cols-4 lg:gap-6">
                    {STEPS.map(([name, text], i) => (
                        <li key={name} style={draw(0.05 + i * 0.21, 0.13 + i * 0.21)} className="grid grid-cols-[2rem_minmax(0,1fr)] content-start gap-x-5 lg:grid-cols-1 lg:gap-y-5">
                            <span className="relative flex size-8 items-center justify-center border border-border bg-background font-mono text-[11px] tabular-nums text-muted-foreground">
                                {pad2(i + 1)}
                                {/* lit as the line reaches it */}
                                <span aria-hidden="true" data-n={pad2(i + 1)} className="absolute -inset-px flex items-center justify-center bg-primary text-primary-foreground opacity-(--t) before:content-[attr(data-n)]" />
                            </span>
                            <div className="flex flex-col gap-2 lg:pr-4">
                                <h3 className="font-display text-2xl font-normal uppercase leading-8 text-foreground sm:text-3xl">{name}</h3>
                                <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">{text}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

/** Services: pick one at the top, then a section for each, how a job goes, and work to judge it by. */
export default async function Services() {
    const projects = await getFeaturedProjects(9);
    const work = projects.items.slice(0, WORK);

    return (
        <>
            <JsonLd
                data={collectionPageStructuredData({
                    name: "Services",
                    path: "/services",
                    description,
                    image: OG_IMAGES.home.url,
                    items: SERVICES.map(({ id, title: name }) => ({ name, url: `${SITE_URL}/services#${id}` })),
                })}
            />
            <main className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
                <div className="relative isolate pt-6 sm:pt-10">
                    <CoverBackdrop covers={projects.items.map(({ thumbnail }) => thumbnail).filter(Boolean)} />
                    <nav aria-label="Breadcrumb" className="font-mono text-xs text-muted-foreground">
                        <Link href="/" className="text-muted-foreground hover:text-foreground">home</Link>
                        {" / "}
                        <span className="text-foreground" aria-current="page">services</span>
                    </nav>

                    <header className="relative mt-4 border bg-background bg-dot-grid">
                        <Brackets size={10} />
                        <TitleStrip
                            cells={[["dwg", "svc-000"], ["title", "services"], ["based", "phnom penh · utc+7"]]}
                            status={OPEN_TO_WORK ? "open to work" : undefined}
                        />
                        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12 lg:py-14">
                            <div className="flex min-w-0 flex-col gap-5">
                                <p className="font-mono text-[13px] text-primary">{"// services · what i can do"}</p>
                                <h1 className="font-display text-[clamp(1.5rem,9vw,3rem)] uppercase leading-[1.05] sm:text-6xl lg:text-[2.75rem] xl:text-7xl">
                                    <span className="block">Get it built,</span>{" "}
                                    <span className="block text-primary">get it found.</span>
                                </h1>
                                <p className="max-w-xl text-base leading-relaxed text-foreground/80 sm:text-[17px]">
                                    I build websites, and I help the ones you already have show up in search. Pick one, or start with both.
                                </p>
                            </div>
                            <div className="flex flex-col gap-3 self-end">
                                <Readouts
                                    size="md"
                                    items={[
                                        { label: "status", value: <span className="text-primary">{OPEN_TO_WORK ? "open to work" : "busy"}</span> },
                                        { label: "projects", value: projects.total ? pad2(projects.total) : "—" },
                                    ]}
                                />
                                <Link href="/contact" className="flex h-11 items-center justify-between gap-2 bg-foreground px-4 font-mono text-xs uppercase tracking-widest text-background transition-opacity hover:opacity-85">
                                    get in touch <span aria-hidden="true">→</span>
                                </Link>
                            </div>
                        </div>

                        {/* the two to pick from */}
                        <ul aria-label="Services" className="grid grid-cols-1 gap-px border-t border-border bg-border md:grid-cols-2">
                            {SERVICES.map(({ id, title: name }, i) => {
                                const { icon: ServiceIcon, pitch } = DETAILS[id];
                                return (
                                    <li key={id} className="bg-background">
                                        <a href={`#${id}`} className="group relative flex h-full items-center gap-5 overflow-hidden p-6 transition-colors hover:bg-muted/25 sm:px-10 sm:py-8">
                                            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                                            {/* its number, huge and faint behind */}
                                            <span aria-hidden="true" data-n={pad2(i + 1)} className="pointer-events-none absolute -bottom-3 right-16 hidden select-none xl:block font-display text-8xl leading-none text-muted-foreground/10 transition-colors before:content-[attr(data-n)] group-hover:text-primary/15" />
                                            <span aria-hidden="true" className="relative flex size-14 shrink-0 items-center justify-center border border-border bg-background text-primary transition-colors group-hover:border-primary/50">
                                                <ServiceIcon size={28} stroke={1.5} />
                                            </span>
                                            <span className="relative flex min-w-0 flex-col gap-1.5">
                                                <span className="font-display text-2xl uppercase leading-none text-foreground sm:text-3xl">{name}</span>
                                                <span className="text-sm text-muted-foreground">{pitch}</span>
                                            </span>
                                            <span aria-hidden="true" className="relative ml-auto font-mono text-lg text-muted-foreground transition group-hover:translate-y-1 group-hover:text-primary">↓</span>
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                    </header>
                </div>

                <ServiceSlides count={SERVICES.length} stacked>
                    <div className="mt-20 flex flex-col gap-20 sm:mt-28 sm:gap-28">
                        {SERVICES.map((service, i) => <ServiceSection key={service.id} service={service} index={i} />)}
                        <Steps />

                        {work.length > 0 && (
                            <section aria-labelledby="work-h">
                                <Reveal className="flex flex-col gap-6">
                                    <div className="flex flex-col gap-4">
                                        <GroupHeading id="work-h" label="work" count={projects.total} className="reveal reveal-wipe mb-0" />
                                        <div className="flex flex-wrap items-end justify-between gap-4">
                                            <p className={`reveal reveal-wipe ${HEADLINE}`} style={at(1)}>See it <span className="text-primary">before you ask.</span></p>
                                            <Link href="/projects" style={at(2)} className="reveal font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary">
                                                all {pad2(projects.total)} projects <span aria-hidden="true">→</span>
                                            </Link>
                                        </div>
                                    </div>
                                    <div className="relative border border-border">
                                        <Brackets size={10} inset={-1} />
                                        <ul aria-label="Selected projects" className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 xl:grid-cols-4">
                                            {work.map((project, i) => <ProjectCard key={project.id ?? project.slug} project={project} index={i} />)}
                                        </ul>
                                    </div>
                                </Reveal>
                            </section>
                        )}
                    </div>
                </ServiceSlides>
            </main>
        </>
    );
}
