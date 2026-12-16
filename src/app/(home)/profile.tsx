import Link from "next/link";
import { IconBrandFacebook, IconBrandGithub, IconBrandLinkedin, IconBrandX, IconMail, type Icon } from "@tabler/icons-react";
import { appName, contactData } from "@/shared/data";
import { Brackets } from "@/shared/components/tech/Brackets";
import { LABEL, TitleStrip } from "@/shared/components/ui/tech";
import { ParticlePortrait } from "./particle-portrait";
import { OffscreenPause } from "./offscreen-pause";
import { PACKAGE_COUNT, Packages } from "./packages";

/** The profile heading: given name first. */
const DISPLAY_NAME = "Sophat LEAT";
/** Looking for work: the status reads "open to work" and the portrait frame animates. */
export const OPEN_TO_WORK = true;
/** Icons for the social links under the name (keyed by contact.json titles). */
const SOCIAL_ICON: Record<string, Icon> = {
    GitHub: IconBrandGithub,
    LinkedIn: IconBrandLinkedin,
    Facebook: IconBrandFacebook,
    X: IconBrandX,
    Email: IconMail,
};
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export interface CurrentRole {
    title: string;
    company: string;
    since: string;
}

/**
 * The author card under the home hero, drawn like skills.pphat.me's author profile sheet:
 * a dashed title strip; fig. 2, a bracketed portrait;
 * the identity (the name, every social profile, summary); the facts (current role, base, output)
 * as a band under both; then the published packages along the foot, each linking to its registry
 * page. At lg the portrait fills the first of the four columns the facts below stand on.
 */
export function ProfileHeader({ totalPosts, topics, role }: {
    totalPosts: number;
    /** Topic names, largest group first. */
    topics: string[];
    role?: CurrentRole;
}) {
    const facts: [label: string, value: string, note?: string][] = [
        ...(role ? [["now", role.title, `@ ${role.company} · since ${role.since}`] as [string, string, string]] : []),
        ["based in", "Phnom Penh, Cambodia"],
        ...(totalPosts ? [["journal", plural(totalPosts, "post"), topics.length ? `across ${plural(topics.length, "topic")}` : undefined] as [string, string, string?]] : []),
        ["packages", `${PACKAGE_COUNT} published`],
    ];

    return (
        <section id="author" aria-labelledby="author-h" className="relative scroll-mt-24 border border-border bg-background/70 backdrop-blur-sm">
            <OffscreenPause />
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

            <div className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-4">
                {/* fig. 2: portrait */}
                <div className="flex flex-col gap-4 p-6 pb-0 sm:border-r sm:border-dashed sm:border-border sm:p-8">
                    <figure className="flex flex-col gap-2">
                        {/* open to work: the frame and its brackets breathe from grey to the accent (`active-frame`, globals.css) */}
                        <span className={`relative block size-32 sm:size-44 lg:aspect-square lg:size-auto ${OPEN_TO_WORK ? "active-frame" : "text-border"}`}>
                            {/* hover: a particle brush uncovers a second photo; click: the whole portrait ripples over to it */}
                            <ParticlePortrait
                                from="/assets/gallery/WEBP/IMG_1915.webp"
                                to="/assets/avatars/krate-1-square.webp"
                                alt={`Portrait of ${appName}`}
                                size={352}
                            />
                            {/* the frame is its own span: next/image sets `color: transparent` on the img, so a border-current there would vanish */}
                            <span aria-hidden="true" className="pointer-events-none absolute inset-0 border border-current" />
                            <Brackets size={8} inset={-6} color={OPEN_TO_WORK ? "currentColor" : undefined} />
                        </span>
                        <figcaption className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">fig. 2 · portrait</figcaption>
                    </figure>
                </div>

                {/* identity */}
                <div className="flex min-w-0 flex-col justify-center gap-5 p-6 pt-8 sm:p-8 lg:col-span-3 lg:gap-6 lg:px-12">
                    <span className={LABEL}>
                        <span className="text-primary">{"//"}</span> author <span className="text-muted-foreground">· profile</span>
                    </span>
                    <div className="flex flex-col gap-2 lg:gap-4">
                        <h2 id="author-h" className="font-display text-4xl font-normal uppercase leading-[1.05] text-foreground sm:text-5xl lg:text-7xl">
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
                                                <SocialIcon aria-hidden="true" size={14} stroke={1.75} className="text-primary" />
                                            ) : (
                                                <span className="text-[10px] uppercase tracking-widest text-primary">{social.title}</span>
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
                        shipping interfaces.
                    </p>
                    {/* actions */}
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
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
                </div>
            </div>

            {/* facts: one band of four at lg, two by two on tablets, stacked on phones; each cell draws its own hairline */}
            <dl className="grid grid-cols-1 gap-px overflow-hidden pt-px font-mono text-[11px] sm:grid-cols-2 lg:grid-cols-4">
                {facts.map(([label, value, note]) => (
                    <div key={label} className="flex flex-col gap-1 px-6 py-4 shadow-[0_0_0_1px_hsl(var(--border))] sm:px-8 lg:px-5">
                        <dt className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</dt>
                        <dd className="text-xs lowercase text-foreground">{value}</dd>
                        {note && <dd className="lowercase text-muted-foreground">{note}</dd>}
                    </div>
                ))}
            </dl>

            <Packages />
        </section>
    );
}
