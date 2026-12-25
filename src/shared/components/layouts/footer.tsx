import Image from "next/image";
import Link from "next/link";
import { Brackets } from "@/shared/components/tech/Brackets";
import { BrandWordmark } from "@/shared/components/tech/BrandMark";
import { SideRulers } from "@/shared/components/tech/SideRulers";
import { GithubIcon } from "@/shared/components/tech/github-icon";
import { appName, navbarMenu } from "@/shared/data";
import { BRAND_URL } from "@/shared/seo/site";

type FooterLink = { label: string; href: string; external?: boolean; note?: string };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
    {
        title: "site",
        links: [
            ...navbarMenu.map((item) => ({ label: item.name, href: item.link })),
            { label: "Brand & Logos", href: BRAND_URL, external: true, note: "brand.pphat.dev" },
        ],
    },
    {
        title: "elsewhere",
        links: [
            { label: "GitHub", href: "https://github.com/pphatdev", external: true, note: "@pphatdev" },
            { label: "LinkedIn", href: "https://linkedin.com/in/pphatdev", external: true, note: "in/pphatdev" },
            { label: "X", href: "https://x.com/pphatdev", external: true, note: "@pphatdev" },
            { label: "RSS feed", href: "/blogs/rss.xml", note: "/blogs/rss.xml" },
            { label: "LLMs", href: "/llms.txt", note: "/llms.txt" },
            { label: "Skills", href: "https://skills.pphat.me", external: true, note: "skills.pphat.me" },
        ],
    },
];

const PRIVACY_URL = "https://github.com/pphatdev/api.pphat.me?tab=security-ov-file#security-policy";

const Arrow = ({ external }: { external?: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-px">
        {external ? (
            <>
                <path d="M7 17 17 7" />
                <path d="M7 7h10v10" />
            </>
        ) : (
            <>
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
            </>
        )}
    </svg>
);

const COLUMN_HEAD = "flex h-10 items-center gap-2 border-b border-dashed border-border px-5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground";

/**
 * Site footer in the skills.pphat.me style: a closing line with actions, a hairline grid
 * of link columns and the author card, then a status strip over the ស./PPHAT wordmark.
 */
export default function Footer() {
    const year = new Date().getFullYear();

    return (
        <footer id="footer" className="relative mt-12 w-full overflow-hidden border-t border-border/60">
            <SideRulers edges="top" scroll />
            <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20">
                {/* ---------- closing line ---------- */}
                <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
                    <div className="flex max-w-xl flex-col gap-3">
                        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                            <span className="text-primary">{"//"}</span> eof
                        </span>
                        <p className="font-display text-3xl font-normal uppercase leading-[1.1] text-foreground sm:text-4xl">
                            Have a project? Let&apos;s talk.
                        </p>
                    </div>

                    <div className="flex gap-2 font-mono text-xs">
                        <Link href="/contact" className="group inline-flex h-10 items-center gap-2 bg-foreground px-4 font-bold text-background transition-colors hover:bg-foreground/90">
                            Get in touch
                            <Arrow />
                        </Link>
                        <a
                            href="https://github.com/pphatdev"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-10 items-center gap-2 border border-border px-4 text-foreground transition-colors hover:bg-muted/50"
                        >
                            <GithubIcon width={14} height={14} />
                            GitHub
                        </a>
                    </div>
                </div>

                {/* ---------- link grid ---------- */}
                <div className="relative">
                    <Brackets size={12} inset={-1} />
                    <div className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.2fr)]">
                        {COLUMNS.map((col, ci) => (
                            <nav key={col.title} aria-label={col.title} className="flex flex-col bg-background">
                                <div className={COLUMN_HEAD}>
                                    <span className="tabular-nums text-muted-foreground">[{String(ci + 1).padStart(2, "0")}]</span>
                                    {col.title}
                                </div>
                                <ul className="flex flex-col py-2">
                                    {col.links.map((link) => {
                                        const inner = (
                                            <>
                                                <span className="font-semibold text-foreground/85 transition-colors group-hover:text-foreground">{link.label}</span>
                                                {link.note && <span className="hidden truncate font-mono text-[10px] text-muted-foreground xl:inline">{link.note}</span>}
                                                <span className="ml-auto text-muted-foreground transition-colors group-hover:text-foreground">
                                                    <Arrow external={link.external} />
                                                </span>
                                            </>
                                        );
                                        const cls = "group flex h-9 items-center gap-3 px-5 text-sm transition-colors hover:bg-muted/40";
                                        return (
                                            <li key={link.href}>
                                                {link.external ? (
                                                    <a href={link.href} target="_blank" rel="noreferrer" className={cls}>{inner}</a>
                                                ) : (
                                                    <Link href={link.href} className={cls}>{inner}</Link>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </nav>
                        ))}

                        {/* author */}
                        <div className="flex flex-col bg-background sm:col-span-2 lg:col-span-1">
                            <div className={COLUMN_HEAD}>
                                <span className="tabular-nums text-muted-foreground">[03]</span>
                                written by
                            </div>
                            <Link href="/about" className="group flex flex-1 items-center gap-4 p-5 transition-colors hover:bg-muted/40">
                                <span className="relative shrink-0">
                                    <Image
                                        src="/assets/gallery/WEBP/IMG_1915.webp"
                                        alt=""
                                        width={56}
                                        height={56}
                                        className="size-14 object-cover opacity-80 grayscale transition-all duration-500 group-hover:opacity-100 group-hover:grayscale-0"
                                    />
                                    <Brackets size={6} inset={-4} />
                                </span>
                                <span className="flex min-w-0 flex-col gap-1">
                                    <span className="text-base font-bold leading-none text-foreground">
                                        <span className="sr-only">{appName} (</span>PPhat<span className="sr-only">)</span>
                                    </span>
                                    <span className="text-xs text-muted-foreground">Senior Front-end Developer &amp; UI/UX Designer</span>
                                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground transition-colors group-hover:text-foreground">
                                        about me
                                        <Arrow />
                                    </span>
                                </span>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* ---------- status strip ---------- */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span className="flex items-center gap-2">
                        <span className="size-1.5 bg-primary" aria-hidden="true" />
                        <span className="normal-case tracking-normal text-foreground">pphat.me</span>
                    </span>
                    <span>rev <span className="tabular-nums text-foreground">v2.0</span></span>
                    <span>based <span className="text-foreground">Phnom Penh</span></span>
                    <a href={PRIVACY_URL} className="hover:text-foreground">privacy</a>
                    <span className="sm:ml-auto">© <span className="tabular-nums">{year}</span> PPhat</span>
                </div>
            </div>

            {/* ---------- wordmark ---------- */}
            <div aria-hidden="true" className="pointer-events-none relative select-none border-t border-border/60">
                {/* Same box as the footer content; the size is fitted so the wordmark fills the padded width. */}
                <div className="@container mx-auto max-w-7xl px-4 sm:px-6">
                    <p className="translate-y-[2%] text-center text-[19.3cqw] leading-[0.8] text-muted">
                        <BrandWordmark body="fill-current" accent="fill-primary/25" period="text-primary/25" textClassName="tracking-[-0.05em]" />
                    </p>
                </div>
            </div>
        </footer>
    );
}
