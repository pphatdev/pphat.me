import Link from "next/link";
import type { ReactNode } from "react";
import { IconBrandFacebook, IconBrandGithub, IconBrandLinkedin, IconBrandX, IconMail, type Icon } from "@tabler/icons-react";
import { appName, contactData } from "@/shared/data";
import { Brackets, LABEL, TitleStrip } from "@/shared/components/ui/tech";
import { BRAND_URL } from "@/shared/seo/site";
import { SPEAKABLE } from "@/shared/seo/structured-data";
import { ParticlePortrait } from "@/app/(home)/particle-portrait";
import { OffscreenPause } from "@/app/(home)/offscreen-pause";
import { PACKAGES } from "@/app/(home)/packages-data";
import { OPEN_TO_WORK, type CurrentRole } from "@/app/(home)/profile";

/** The profile heading: given name first. */
const DISPLAY_NAME = "Sophat LEAT";
/** Icons for the social links under the name (keyed by contact.json titles). */
const SOCIAL_ICON: Record<string, Icon> = {
    GitHub: IconBrandGithub,
    LinkedIn: IconBrandLinkedin,
    Facebook: IconBrandFacebook,
    X: IconBrandX,
    Email: IconMail,
};

const TEXT_LINK = "text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary";

/**
 * The about page's header, drawn like skills.pphat.me's author profile sheet: a dashed title
 * strip; fig. 1, a bracketed portrait; who (the name, every social profile, the bio, the ways
 * on); the facts (current role, base, career, packages) as a band under both; then `children`
 * along the foot. At lg the portrait fills the first of the four columns the facts stand on.
 * Built from the code alone, so the page can be prerendered without the API.
 */
export function AboutProfile({ role, since, children }: {
    role?: CurrentRole;
    /** The first year in the work log. */
    since?: number;
    children?: ReactNode;
}) {
    const facts: [label: string, value: ReactNode, note?: ReactNode][] = [
        ...(role ? [["now", role.title, `@ ${role.company.replace(/ co\., ltd$/i, "")} · since ${role.since}`] as [string, string, string]] : []),
        ["based in", "Phnom Penh, Cambodia"],
        ...(since ? [["career", `since ${since}`] as [string, string]] : []),
        [
            "packages",
            `${PACKAGES.length} published`,
            <Link key="packages" href="/#packages" className="transition-colors hover:text-foreground">see the list →</Link>,
        ],
    ];

    return (
        <header id="author" aria-labelledby="author-h" className="relative mt-4 scroll-mt-24 border border-border bg-background bg-dot-grid">
            <OffscreenPause />
            <Brackets size={10} />
            <TitleStrip
                cells={[
                    ["dwg", "aut-001"],
                    ["title", "author profile"],
                    ["rev", "v2.0"],
                    ...(role ? [["since", role.since.toLowerCase()] as [string, string]] : []),
                    ["sheet", "01 / 01"],
                ]}
                status={OPEN_TO_WORK ? "open to work" : undefined}
            />

            <div className="grid grid-cols-1 bg-background/60 sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-4">
                {/* fig. 1: portrait */}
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
                        <figcaption className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">fig. 1 · portrait</figcaption>
                    </figure>
                </div>

                {/* who */}
                <div className="flex min-w-0 flex-col justify-center gap-5 p-6 pt-8 sm:p-8 lg:col-span-3 lg:gap-6 lg:px-12">
                    <span className={LABEL}>
                        <span className="text-primary">{"//"}</span> about <span className="text-muted-foreground">· profile</span>
                    </span>
                    <div className="flex flex-col gap-2 lg:gap-4">
                        <h1 id="author-h" className="font-display text-4xl font-normal uppercase leading-[1.05] text-foreground sm:text-5xl lg:text-7xl">
                            {DISPLAY_NAME}
                        </h1>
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
                    <div className={`${SPEAKABLE.summary} flex max-w-2xl flex-col gap-4 text-base leading-relaxed text-foreground/80 sm:text-[17px]`}>
                        <p>
                            I&apos;m <b className="font-semibold text-foreground">Leat Sophat</b>, known online as{" "}
                            <b className="font-semibold text-foreground">PPhat</b>: a senior front-end developer at{" "}
                            <a href="https://turbotech.com.kh/" target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>TURBOTECH</a>{" "}
                            and a freelance UI/UX designer, from{" "}
                            <a href="https://en.wikipedia.org/wiki/Phnom_Penh" target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>Phnom Penh, Cambodia</a>.
                        </p>
                        <p>
                            I like building interfaces that are both beautiful and useful, learning something new every day, and
                            contributing to open source. Sharing what I learn is half the job, so I write it up in the journal.
                        </p>
                    </div>
                    {/* the ways on */}
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <Link href="/contact" className="inline-flex h-9 items-center gap-2 bg-foreground px-4 font-bold uppercase tracking-widest text-background transition-opacity hover:opacity-85">
                            get in touch <span aria-hidden="true">→</span>
                        </Link>
                        {/* hover: a foreground fill wipes in from the left and the text inverts to the background colour */}
                        <Link
                            href="/posts"
                            className="group relative inline-flex h-9 items-center gap-2 overflow-hidden border border-border px-4 uppercase tracking-widest text-muted-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background"
                        >
                            <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                            <span className="relative">journal</span>
                            <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                        </Link>
                        <a
                            href={BRAND_URL}
                            className="group relative inline-flex h-9 items-center gap-2 overflow-hidden border border-border px-4 uppercase tracking-widest text-muted-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background"
                        >
                            <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                            <span className="relative">brand &amp; logos</span>
                            <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                        </a>
                    </div>
                </div>
            </div>

            {/* facts: one band of four at lg, two by two on tablets, stacked on phones; each cell draws its own hairline */}
            <dl className="grid grid-cols-1 gap-px overflow-hidden bg-background/60 pt-px font-mono text-[11px] sm:grid-cols-2 lg:grid-cols-4">
                {facts.map(([label, value, note]) => (
                    <div key={label} className="flex flex-col gap-1 px-6 py-4 shadow-[0_0_0_1px_hsl(var(--border))] sm:px-8 lg:px-5">
                        <dt className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</dt>
                        <dd className="text-xs lowercase text-foreground">{value}</dd>
                        {note && <dd className="lowercase text-muted-foreground">{note}</dd>}
                    </div>
                ))}
            </dl>

            {children}
        </header>
    );
}
