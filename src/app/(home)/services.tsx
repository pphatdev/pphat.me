import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { IconLock, IconMicrophone, IconSearch } from "@tabler/icons-react";
import { GroupHeading } from "@/shared/components/ui/tech";
import { Brackets } from "@/shared/components/tech/Brackets";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";
import { ServiceSlides } from "./service-slides";

export interface Service {
    id: string;
    title: string;
    summary: string;
    /** What the work covers. */
    covers: [name: string, note: string][];
    sketch: ReactNode;
    sketchNote: string;
}

export const SERVICES: Service[] = [
    {
        id: "website",
        title: "Build website",
        summary: "A fast, responsive site designed and built for you, from the first sketch to the live domain.",
        covers: [
            ["ui/ux design", "layout, type and components"],
            ["front-end", "react, next.js, typescript"],
            ["every screen", "from phone to desktop"],
            ["content & api", "blog, cms, forms, data"],
            ["launch", "hosting, domain, deploys"],
        ],
        sketch: <SiteSketch />,
        sketchNote: "from wireframe to page",
    },
    {
        id: "seo",
        title: "Improve SEO",
        summary: "Help search engines and AI assistants read your site, so the right people can find it.",
        covers: [
            ["site audit", "what holds your pages back"],
            ["on-page", "titles, descriptions, headings"],
            ["structured data", "schema.org, previews"],
            ["indexing", "sitemap, robots, llms.txt"],
            ["speed", "core web vitals"],
        ],
        sketch: <SearchSketch />,
        sketchNote: "example search, before and after",
    },
];

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * A part's turn in its slide's drawing: `--t` runs 0 to 1 while the slide's progress (`--p`, set
 * from the scroll by ServiceSlides) goes between the two shares.
 */
export const draw = (from: number, to: number) => ({ "--t": `clamp(0, (var(--p) - ${from}) / ${(to - from).toFixed(3)}, 1)` }) as CSSProperties;
/** Ways for a part to appear over its turn. */
const RISE = "opacity-(--t) [translate:0_calc((1-var(--t))*14px)]";
const WIPE = "[clip-path:inset(0_calc((1-var(--t))*100%)_0_0)]";
const FADE_OUT = "[opacity:calc(1-var(--t))]";

/** When the finished page sweeps over its wireframe. */
const SWEEP = draw(0.42, 0.82);

/** A macOS browser window: the three buttons, the address in the middle, the page under them. */
function MacWindow({ address, className = "", children }: { address: string; className?: string; children: ReactNode }) {
    return (
        <div className="flex h-full flex-col overflow-hidden rounded-xl border border-black/15 shadow-2xl shadow-black/25 dark:border-white/15 dark:shadow-black/60">
            <div className="grid h-9 shrink-0 grid-cols-[1fr_minmax(0,16rem)_1fr] items-center gap-3 border-b border-black/10 bg-[#ececec] px-3.5 dark:border-black/60 dark:bg-[#38383a]">
                <span className="flex gap-2">
                    {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
                        <span key={color} className="size-3 rounded-full border border-black/15" style={{ backgroundColor: color }} />
                    ))}
                </span>
                <span className="flex h-5.5 items-center justify-center gap-1.5 rounded-md bg-white px-2 font-sans text-[11px] text-[#3c3c43] dark:bg-[#232325] dark:text-[#d1d1d6]">
                    <IconLock size={10} className="shrink-0 opacity-70" />
                    <span className="truncate">{address}</span>
                </span>
            </div>
            <div className={`relative flex min-h-0 flex-1 flex-col ${className}`}>{children}</div>
        </div>
    );
}

/** A browser window: its page is laid out as a wireframe, then the finished page sweeps over it; last, the same page on a phone. */
function SiteSketch() {
    const bar = "block bg-muted-foreground/30";
    return (
        <div className="relative h-full">
            <MacWindow address="your-site.com" className="bg-background">
                {/* the wireframe */}
                <div className="absolute inset-0 grid grid-cols-6 grid-rows-[auto_1fr_auto] gap-3 p-4">
                    <div className={`col-span-6 flex items-center justify-between ${WIPE}`} style={draw(0, 0.12)}>
                        <span className="h-2 w-12 bg-muted-foreground/50" />
                        <span className="flex gap-3">{[0, 1, 2].map((link) => <span key={link} className={`h-1 w-7 ${bar}`} />)}</span>
                    </div>
                    <div className={`col-span-4 flex flex-col justify-center gap-2.5 border border-dashed border-border p-4 ${RISE}`} style={draw(0.08, 0.22)}>
                        <span className="h-3.5 w-4/5 bg-muted-foreground/50" />
                        <span className="h-3.5 w-3/5 bg-muted-foreground/50" />
                        <span className={`mt-1 h-1 w-full ${bar}`} />
                        <span className={`h-1 w-2/3 ${bar}`} />
                        <span className="mt-1 h-5 w-16 border border-muted-foreground/50" />
                    </div>
                    <div className={`bg-hatch col-span-2 border border-dashed border-border ${RISE}`} style={draw(0.16, 0.3)} />
                    {[0, 1, 2].map((n) => (
                        <div key={n} className={`col-span-2 flex flex-col gap-2 border border-dashed border-border p-3 ${RISE}`} style={draw(0.22 + n * 0.05, 0.34 + n * 0.05)}>
                            <span className="h-1.5 w-1/2 bg-muted-foreground/50" />
                            <span className={`h-1 w-full ${bar}`} />
                        </div>
                    ))}
                </div>

                {/* the finished page, on the same grid */}
                <div className={`absolute inset-0 grid grid-cols-6 grid-rows-[auto_1fr_auto] gap-3 bg-card p-4 ${WIPE}`} style={SWEEP}>
                    <div className="col-span-6 flex items-center justify-between text-[10px]">
                        <span className="font-bold text-foreground">your<span className="text-primary">.</span>site</span>
                        <span className="flex gap-3 text-muted-foreground"><span>work</span><span>about</span><span>contact</span></span>
                    </div>
                    <div className="col-span-4 flex flex-col justify-center gap-2 p-1 sm:p-2">
                        <span className="font-sans text-lg font-bold leading-tight text-foreground sm:text-2xl">Your work, <span className="text-primary">at its best.</span></span>
                        <span className="font-sans text-[11px] leading-relaxed text-muted-foreground sm:text-xs">Clear, quick to load, and easy to keep up to date.</span>
                        <span className="mt-1 self-start bg-primary px-3 py-1.5 text-[10px] font-bold text-primary-foreground">Get started</span>
                    </div>
                    <div className="relative col-span-2 overflow-hidden bg-primary/15">
                        <span className="absolute right-[18%] top-[18%] size-8 rounded-full bg-primary" />
                        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-primary/40 [clip-path:polygon(0_60%,35%_10%,60%_55%,80%_30%,100%_65%,100%_100%,0_100%)]" />
                    </div>
                    {["Fast", "Responsive", "Yours"].map((name) => (
                        <div key={name} className="col-span-2 flex min-w-0 flex-col gap-1.5 border border-border bg-background p-2.5">
                            <span className="truncate font-sans text-[11px] font-bold text-foreground">{name}</span>
                            <span className="h-1 w-3/4 bg-primary/60" />
                        </div>
                    ))}
                </div>
                {/* the sweep's edge, seen only while it moves */}
                <span className="absolute inset-y-0 left-[calc(var(--t)*100%)] w-px bg-primary [opacity:calc(min(var(--t),1-var(--t))*20)]" style={SWEEP} />
            </MacWindow>

            <div className={`absolute -bottom-4 -right-3 flex h-42 w-22 flex-col gap-1.5 rounded-2xl border-2 border-[#8e8e93] bg-card p-2 shadow-xl dark:border-[#58585c] sm:-right-6 ${RISE}`} style={draw(0.84, 1)}>
                <span className="mx-auto h-1.5 w-7 rounded-full bg-black" />
                <span className="relative h-11 overflow-hidden bg-primary/15">
                    <span className="absolute inset-x-0 bottom-0 h-1/2 bg-primary/40 [clip-path:polygon(0_60%,35%_10%,60%_55%,80%_30%,100%_65%,100%_100%,0_100%)]" />
                </span>
                <span className="font-sans text-[10px] font-bold leading-tight text-foreground">Your work, <span className="text-primary">at its best.</span></span>
                <span className={`h-1 w-full ${bar}`} />
                <span className={`h-1 w-2/3 ${bar}`} />
                <span className="mt-auto h-4 rounded-md bg-primary" />
            </div>
        </div>
    );
}

/** Google's results page colours, light and dark, so the sketch reads as the real thing. */
const G = {
    page: "bg-white dark:bg-[#1f1f1f]",
    title: "text-[#1a0dab] dark:text-[#99c3ff]",
    strong: "text-[#1f1f1f] dark:text-[#e8e8e8]",
    text: "text-[#474747] dark:text-[#bfbfbf]",
    line: "border-[#d2d2d2] dark:border-[#3c4043]",
    chip: "bg-[#eef0f3] dark:bg-[#303134]",
};
const WORDMARK = [["G", "#4285F4"], ["o", "#EA4335"], ["o", "#FBBC05"], ["g", "#4285F4"], ["l", "#34A853"], ["e", "#EA4335"]];

/** The line over a result: the site's icon, its name and the address. */
function ResultSite({ letter, name, path, className }: { letter: ReactNode; name: ReactNode; path: ReactNode; className: string }) {
    return (
        <span className="flex items-center gap-2.5">
            <span className={`relative flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full text-[11px] font-bold ${className}`}>{letter}</span>
            <span className="flex min-w-0 flex-col leading-tight">
                <span className={`truncate text-[12px] ${G.strong}`}>{name}</span>
                <span className={`truncate text-[10px] ${G.text}`}>{path}</span>
            </span>
        </span>
    );
}

/** Another site in the results. */
function OtherResult({ site, path, title, text, style, className = "" }: { site: string; path: string; title: string; text: string; style?: CSSProperties; className?: string }) {
    return (
        <div className={`flex h-19 shrink-0 flex-col justify-center px-3 ${className}`} style={style}>
            <ResultSite letter={site[0]} name={site} path={path} className={`${G.chip} ${G.text}`} />
            <span className={`mt-1 truncate text-[15px] leading-tight ${G.title}`}>{title}</span>
            <span className={`mt-0.5 truncate text-[11px] ${G.text}`}>{text}</span>
        </div>
    );
}

/**
 * A Google search, for an example business: its bare result is given an icon, a title, a description and sitelinks, and
 * moves up past its neighbour.
 */
function SearchSketch() {
    // the same turn for both: they trade places (each moves by the other's height and the gap)
    const swap = draw(0.66, 0.86);
    return (
        <MacWindow address="google.com" className={`[font-family:arial,sans-serif] ${G.page}`}>
            <div className="flex shrink-0 items-center gap-3 px-4 pt-3.5 sm:gap-4">
                <span className="font-sans text-xl font-semibold tracking-tight">
                    {WORDMARK.map(([letter, color], i) => <span key={i} style={{ color }}>{letter}</span>)}
                </span>
                <span className={`flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-full border px-3.5 text-[13px] shadow-sm ${G.line} ${G.strong} dark:bg-[#303134]`}>
                    <span className="min-w-0 flex-1 truncate"><span className={`inline-block ${WIPE}`} style={draw(0, 0.18)}>coffee near me</span></span>
                    <IconMicrophone size={15} className="shrink-0 text-[#4285F4]" />
                    <IconSearch size={15} className="shrink-0 text-[#4285F4]" />
                </span>
            </div>
            <div className={`flex shrink-0 gap-4 border-b px-4 pt-2.5 text-[11px] ${G.line} ${G.text}`}>
                {["All", "Images", "Maps", "News", "Videos"].map((tab, i) => (
                    <span key={tab} className={i ? "pb-2" : `border-b-2 border-current pb-1.5 font-bold ${G.strong}`}>{tab}</span>
                ))}
            </div>

            <div className={`flex min-h-0 flex-1 flex-col gap-2 px-1 pt-2 ${RISE}`} style={draw(0.14, 0.22)}>
                <OtherResult
                    site="City Guide" path="https://cityguide.example › cafes" title="The best cafes in town" text="Our list of places to sit down with a good cup."
                    className="[translate:0_calc(var(--t)*8.5rem)]" style={swap}
                />
                <div className={`relative z-10 h-32 shrink-0 [translate:0_calc(var(--t)*-5.25rem)] ${G.page}`} style={swap}>
                    {/* marks which result is yours */}
                    <span className="absolute inset-0 border-l-2 border-primary bg-primary/10 opacity-(--t)" style={draw(0.22, 0.36)} />
                    <div className="relative flex h-full flex-col justify-center px-3">
                        <ResultSite
                            className={`${G.chip} ${G.text}`}
                            letter={<>?<span className="absolute inset-0 flex items-center justify-center bg-primary text-primary-foreground opacity-(--t)" style={draw(0.22, 0.3)}>Y</span></>}
                            name="Your Cafe"
                            path={<>https://your-cafe.com<span className={`inline-block align-bottom ${WIPE}`} style={draw(0.24, 0.34)}>&nbsp;› menu</span></>}
                        />
                        <span className={`mt-1.5 grid text-base leading-tight *:[grid-area:1/1] ${G.title}`}>
                            <span className={FADE_OUT} style={draw(0.28, 0.34)}>Home | Untitled</span>
                            <span className={`truncate ${WIPE}`} style={draw(0.32, 0.48)}>Your Cafe: fresh coffee in Phnom Penh</span>
                        </span>
                        <span className={`mt-1 grid text-[11px] leading-snug *:[grid-area:1/1] ${G.text}`}>
                            <span className={FADE_OUT} style={draw(0.42, 0.48)}>No information is available for this page.</span>
                            <span className={`line-clamp-2 ${WIPE}`} style={draw(0.46, 0.6)}>Coffee roasted every morning, with breakfast until noon. See the menu, find us on the map, or book a table.</span>
                        </span>
                        <span className={`mt-1.5 flex gap-4 text-[11px] ${G.title}`}>
                            {["Menu", "Opening hours", "Book a table"].map((link, i) => (
                                <span key={link} className={RISE} style={draw(0.56 + i * 0.04, 0.64 + i * 0.04)}>{link}</span>
                            ))}
                        </span>
                    </div>
                </div>
                <OtherResult site="Travel Notes" path="https://travelnotes.example › coffee" title="Where to find coffee in Phnom Penh" text="Notes from a weekend of walking between cafes." />
            </div>
        </MacWindow>
    );
}

/** One service: what the work covers beside its sketch. Its details are on the services page. */
function ServiceSheet({ service: { id, title, summary, covers, sketch, sketchNote }, index }: { service: Service; index: number }) {
    return (
        <article className="relative flex h-full flex-col border border-border bg-background font-mono lg:grid lg:grid-cols-[5fr_7fr] slides:pointer-events-auto slides:grid-rows-[minmax(0,1fr)]">
            <Brackets size={10} inset={-1} />
            {/* decorative: the list says what the work is */}
            <div aria-hidden="true" className="flex min-w-0 flex-col border-b border-border lg:order-2 lg:border-b-0 lg:border-l slides:min-h-0">
                <div className="bg-dot-grid flex flex-1 items-center px-6 py-8 sm:px-12 sm:py-10 slides:min-h-0 slides:py-6">
                    <div className="mx-auto h-112 w-full max-w-xl slides:h-full slides:max-h-112">{sketch}</div>
                </div>
                <p className="flex justify-between gap-4 border-t border-dashed border-border px-5 py-2.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span>fig. {pad2(index + 1)}</span>
                    <span>{sketchNote}</span>
                </p>
            </div>

            <div className="flex min-w-0 flex-col justify-center gap-5 p-5 sm:p-8 xl:px-12 slides:max-xl:gap-4 slides:max-xl:p-6">
                <span className="flex items-center gap-3 text-[11px] uppercase tracking-widest">
                    <span className="inline-flex h-6 items-center bg-primary px-2 tabular-nums text-primary-foreground">{pad2(index + 1)}</span>
                    <span className="tabular-nums text-muted-foreground">/ {pad2(SERVICES.length)}</span>
                </span>
                <div className="flex flex-col gap-3">
                    <h3 className="font-display text-3xl font-normal uppercase leading-[1.05] text-foreground sm:text-4xl xl:text-5xl">{title}</h3>
                    <p className="max-w-lg font-sans text-sm leading-relaxed text-muted-foreground sm:text-base slides:max-xl:text-sm">{summary}</p>
                </div>
                <ul aria-label={`${title}: what it covers`} className="border-t border-dashed border-border text-xs">
                    {covers.map(([name, note], n) => (
                        <li key={name} className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-dashed border-border py-2" style={draw(0.12 + n * 0.16, 0.24 + n * 0.16)}>
                            {/* ticked off as the sketch gets there */}
                            <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-px origin-left bg-primary/60 [scale:var(--t)_1]" />
                            <span className="flex items-baseline gap-2.5 text-foreground">
                                <span aria-hidden="true" className="relative size-2 self-center border border-muted-foreground/60"><span className="absolute -inset-px bg-primary [scale:var(--t)]" /></span>
                                {name}
                            </span>
                            <span className="text-[11px] text-muted-foreground">{note}</span>
                        </li>
                    ))}
                </ul>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                    {/* hover: a foreground fill wipes in from the left and the text inverts to the background colour */}
                    <Link
                        href="/contact"
                        aria-label={`Ask about this: ${title}`}
                        className="group/cta relative inline-flex h-10 shrink-0 items-center justify-between gap-6 overflow-hidden border border-border px-4 text-xs uppercase tracking-widest text-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background"
                    >
                        <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover/cta:scale-x-100 group-focus-visible/cta:scale-x-100 motion-reduce:transition-none" />
                        <span className="relative">ask about this</span>
                        <span aria-hidden="true" className="relative transition-transform duration-300 group-hover/cta:translate-x-0.5">→</span>
                    </Link>
                    <Link href={`/services#${id}`} aria-label={`Details: ${title}`} className="text-xs uppercase tracking-widest text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-primary">
                        details
                    </Link>
                </div>
            </div>
        </article>
    );
}

/**
 * What I can do for someone, one sheet per service: what the work covers beside a sketch of it.
 * The scroll draws the sketch and ticks the list off. From lg (the `slides` variant) the section
 * holds the screen and the sheets come over each other like slides; below that they are stacked.
 */
export function SectionServices() {
    return (
        <section
            id="services"
            aria-labelledby="services-h"
            // pinned, the section's top goes to the very top: takes back the page's 5rem scroll padding
            className="relative border-b border-border dock:-mx-12 sm:dock:-mx-18 slides:-scroll-mt-20"
        >
            <ServiceSlides count={SERVICES.length}>
                <div className="flex flex-col gap-6 overflow-x-clip py-12 sm:py-16 slides:sticky slides:top-0 slides:h-screen slides:justify-center slides:py-8">
                    <div className="dock:px-12 sm:dock:px-18">
                        <Reveal className="mx-auto w-full max-w-7xl px-4 sm:px-6">
                            <header className="flex flex-col gap-4">
                                <GroupHeading id="services-h" label="what i can do" count={SERVICES.length} className="reveal reveal-wipe mb-0" />
                                <div className="flex items-end justify-between gap-8">
                                    <p className="reveal reveal-wipe font-display text-[clamp(1.75rem,4.5vw,2.5rem)] uppercase leading-[1.05] text-foreground slides:max-xl:text-[1.75rem]" style={at(1)}>
                                        Get it built, <span className="text-primary">then get it found.</span>
                                    </p>
                                    {/* the slides, each with how much of it is drawn */}
                                    <nav aria-label="Services" className="reveal hidden shrink-0 gap-4 font-mono text-[11px] uppercase tracking-widest slides:flex" style={at(2)}>
                                        {SERVICES.map(({ id, title }, i) => (
                                            <button key={id} type="button" data-tab className="group/tab flex cursor-pointer flex-col gap-2 text-left text-muted-foreground transition-colors hover:text-foreground aria-[current]:text-foreground">
                                                <span><span className="tabular-nums group-aria-[current]/tab:text-primary">{pad2(i + 1)}</span><span className="max-xl:hidden"> {title}</span></span>
                                                <span aria-hidden="true" className="h-0.5 w-full min-w-16 bg-border"><span className="block h-full origin-left bg-primary [scale:var(--p,0)_1]" /></span>
                                            </button>
                                        ))}
                                    </nav>
                                </div>
                            </header>
                        </Reveal>
                    </div>

                    <ol className="grid gap-6 slides:relative slides:max-h-160 slides:min-h-0 slides:flex-1">
                        {SERVICES.map((service, i) => (
                            <li
                                key={service.id}
                                data-slide
                                // drawn and in place until ServiceSlides takes over
                                style={{ "--p": 1, "--in": i ? 0 : 1, "--out": 0 } as CSSProperties}
                                className="min-w-0 dock:px-12 sm:dock:px-18 slides:pointer-events-none slides:absolute slides:inset-0 slides:[opacity:calc(1-var(--out)*0.8)] slides:[scale:calc(1-var(--out)*0.08)] slides:[translate:calc((1-var(--in))*100%)_0]"
                            >
                                <div className="mx-auto h-full w-full max-w-7xl px-4 sm:px-6">
                                    <ServiceSheet service={service} index={i} />
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </ServiceSlides>
        </section>
    );
}
