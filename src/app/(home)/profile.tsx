import Image from "next/image";
import Link from "next/link";
import { IconBrandFacebook, IconBrandGithub, IconBrandLinkedin, IconBrandX, IconMail, type Icon } from "@tabler/icons-react";
import { appName, contactData } from "@/shared/data";
import { Brackets } from "@/shared/components/tech/Brackets";
import { LABEL, Tag, TitleStrip } from "@/shared/components/ui/tech";

const FIRST_YEAR = 2020;
/** The profile heading: given name first. */
const DISPLAY_NAME = "Sophat LEAT";
/** Looking for work: the status reads "open to work" and the portrait frame animates. */
const OPEN_TO_WORK = true;
/** Icons for the social links under the name (keyed by contact.json titles). */
const SOCIAL_ICON: Record<string, Icon> = {
    GitHub: IconBrandGithub,
    LinkedIn: IconBrandLinkedin,
    Facebook: IconBrandFacebook,
    X: IconBrandX,
    Email: IconMail,
};
const FOCUS = ["react", "next.js", "typescript", "laravel", "figma"];
/** Phnom Penh, for the portrait's coordinate readout. */
const COORDS = "11.56°n · 104.92°e";
/** Cells in each readout's tick meter; values past it fill the meter. */
const METER = 20;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const pad2 = (n: number) => String(n).padStart(2, "0");

export interface CurrentRole {
    title: string;
    company: string;
    since: string;
}

/** A row of METER square cells, the first `value` lit: a gauge under each readout. */
function Meter({ value }: { value: number }) {
    const lit = Math.min(value, METER);
    return (
        <span aria-hidden="true" className="flex gap-[3px]">
            {Array.from({ length: METER }, (_, i) => (
                <i key={i} className={`h-1.5 flex-1 ${i < lit ? "bg-primary/80" : "bg-border"}`} />
            ))}
        </span>
    );
}

/**
 * The author card under the home hero, drawn like skills.pphat.me's author profile sheet:
 * a dashed title strip; fig. 2, a bracketed portrait over a coordinate and status readout;
 * the identity (the name, every social profile, summary, focus tags);
 * then an A–D readout block, each
 * cell with a tick-meter gauge; then the actions (styled like the hero's) in a bar along the foot.
 */
export function ProfileHeader({ totalPosts, totalProjects, topics, role }: {
    totalPosts: number;
    totalProjects: number;
    /** Topic names, largest group first. */
    topics: string[];
    role?: CurrentRole;
}) {
    const years = new Date().getUTCFullYear() - FIRST_YEAR;
    const readouts: [label: string, value: number, note: string][] = [
        ["posts", totalPosts, "in the journal"],
        ["projects", totalProjects, "shipped & in progress"],
        ["topics", topics.length, topics.slice(0, 4).join(" · ") || "by first tag"],
        ["years", years, `shipping since ${FIRST_YEAR}`],
    ];

    return (
        <section id="author" aria-labelledby="author-h" className="relative scroll-mt-24 border border-border bg-background/70 backdrop-blur-sm">
            <Brackets size={10} inset={-1} />
            <TitleStrip
                className="bg-transparent backdrop-blur-none [&>div]:max-w-none"
                cells={[
                    ["dwg", "aut-001"],
                    ["title", "author profile"],
                    ["rev", "v2.0"],
                    ...(role ? [["since", role.since.toLowerCase()] as [string, string]] : []),
                    ["sheet", "01 / 01"],
                ]}
                status={OPEN_TO_WORK ? "open to work" : undefined}
            />

            <div className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,1fr)]">
                {/* fig. 2: portrait, with its coordinate + status readout filling the column */}
                <div className="flex flex-col gap-4 p-6 pb-0 sm:border-r sm:border-dashed sm:border-border sm:p-8">
                    <figure className="flex flex-col gap-2">
                        {/* open to work: the frame and its brackets breathe from grey to the accent (`active-frame`, globals.css) */}
                        <span className={`relative block size-32 sm:size-44 ${OPEN_TO_WORK ? "active-frame" : "text-border"}`}>
                            <Image
                                src="/assets/gallery/WEBP/IMG_1915.webp"
                                alt={`Portrait of ${appName}`}
                                width={176}
                                height={176}
                                priority
                                className="size-full object-cover grayscale transition-[filter] duration-500 hover:grayscale-0"
                            />
                            {/* the frame is its own span: next/image sets `color: transparent` on the img, so a border-current there would vanish */}
                            <span aria-hidden="true" className="pointer-events-none absolute inset-0 border border-current" />
                            <Brackets size={8} inset={-6} color={OPEN_TO_WORK ? "currentColor" : undefined} />
                        </span>
                        <figcaption className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground/60">fig. 2 · portrait</figcaption>
                    </figure>
                    <dl className="hidden w-44 flex-col border-t border-dashed border-border pt-3 font-mono text-[10px] sm:flex">
                        <div className="flex justify-between gap-2 py-0.5">
                            <dt className="uppercase tracking-widest text-muted-foreground/60">loc</dt>
                            <dd className="tabular-nums text-muted-foreground">{COORDS}</dd>
                        </div>
                        <div className="flex justify-between gap-2 py-0.5">
                            <dt className="uppercase tracking-widest text-muted-foreground/60">status</dt>
                            {OPEN_TO_WORK ? (
                                <dd className="flex items-center gap-1.5 text-primary">
                                    <span aria-hidden="true" className="relative inline-flex size-1.5">
                                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75 motion-reduce:animate-none" />
                                        <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
                                    </span>
                                    open to work
                                </dd>
                            ) : (
                                <dd className="text-muted-foreground">not available</dd>
                            )}
                        </div>
                    </dl>
                </div>

                {/* identity */}
                <div className="flex min-w-0 flex-col gap-5 p-6 pt-8 sm:p-8">
                    <span className={LABEL}>
                        <span className="text-primary">{"//"}</span> author <span className="text-muted-foreground/50">· profile</span>
                    </span>
                    <div className="flex flex-col gap-2">
                        <h2 id="author-h" className="font-display text-4xl font-normal uppercase leading-[1.05] text-foreground sm:text-5xl">
                            {DISPLAY_NAME}
                        </h2>
                        {/* every social profile, as mono `icon handle` links (from contact.json, shared with /contact) */}
                        <ul aria-label="Social profiles" className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
                            {contactData.map((social) => {
                                const external = !social.href.startsWith("mailto:");
                                const SocialIcon = SOCIAL_ICON[social.title];
                                return (
                                    <li key={social.title}>
                                        <a
                                            href={social.href}
                                            {...(external ? { target: "_blank", rel: "noopener noreferrer me" } : {})}
                                            aria-label={`${social.title}: ${social.handle}`}
                                            className="group inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
                                        >
                                            {SocialIcon ? (
                                                <SocialIcon aria-hidden="true" size={14} stroke={1.75} className="text-primary/70 group-hover:text-primary" />
                                            ) : (
                                                <span className="text-[10px] uppercase tracking-widest text-primary/70 group-hover:text-primary">{social.title}</span>
                                            )}
                                            <span>{social.handle}</span>
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                    <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Senior front-end developer and UI/UX designer in Phnom Penh, writing about React, Next.js, TypeScript and the craft of
                        shipping interfaces.{totalPosts ? ` ${plural(totalPosts, "post")} in the journal${topics.length ? ` across ${plural(topics.length, "topic")}` : ""}.` : ""}
                    </p>
                    <ul aria-label="Focus" className="flex flex-wrap gap-1.5">
                        {FOCUS.map((f) => (
                            <li key={f}><Tag className="bg-card">{f}</Tag></li>
                        ))}
                    </ul>
                </div>

            </div>

            {/* readouts as a drawing title block, each with a tick-meter gauge */}
            <dl className="grid grid-cols-2 border-t border-border font-mono md:grid-cols-4">
                {readouts.map(([label, value, note], i) => (
                    <div
                        key={label}
                        className={`flex min-w-0 flex-col gap-2 px-4 py-4 sm:px-6 ${i % 2 ? "border-l border-border" : ""} ${i >= 2 ? "border-t border-border md:border-l md:border-t-0" : ""}`}
                    >
                        <dt className="flex items-center justify-between text-[9px] uppercase tracking-widest text-muted-foreground">
                            {label}
                            <span className="tabular-nums text-muted-foreground/50">{String.fromCharCode(65 + i)}</span>
                        </dt>
                        <dd className="flex min-w-0 items-baseline gap-2">
                            <span className="font-display text-3xl tabular-nums text-foreground">{value ? pad2(value) : "--"}</span>
                            <span className="truncate text-[10px] text-muted-foreground/70">{note}</span>
                        </dd>
                        <dd><Meter value={value} /></dd>
                    </div>
                ))}
            </dl>

            {/* actions: the card's foot, a bar across its full width */}
            <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-border px-4 py-3 font-mono text-xs sm:px-6">
                <Link href="/about" className="inline-flex h-9 items-center gap-2 bg-foreground px-4 font-bold uppercase tracking-widest text-background transition-opacity hover:opacity-85">
                    more about me <span aria-hidden="true">→</span>
                </Link>
                {/* hover: a foreground fill wipes in from the left and the text inverts to the background colour */}
                <Link
                    href="/contact"
                    className="group relative inline-flex h-9 items-center gap-2 overflow-hidden border border-border px-4 uppercase tracking-widest text-muted-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background"
                >
                    <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                    <span className="relative">get in touch</span>
                    <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                </Link>
            </div>
        </section>
    );
}
