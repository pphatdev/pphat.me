import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Reveal } from "@/app/(home)/reveal";
import { at } from "@/app/(home)/reveal-at";
import { BrandWordmark } from "@/shared/components/tech/BrandMark";
import { SideRulers } from "@/shared/components/tech/SideRulers";
import { Brackets, GroupHeading, LABEL, Readouts, Tag, TitleStrip } from "@/shared/components/ui/tech";
import { LOGO_EVENTS } from "@/shared/libs/event-logo";
import { cn } from "@/shared/libs/utils";
import {
    BRAND_KEYWORDS,
    BRAND_LOGOS,
    PRIMARY_LOGOS,
    SEASONAL_LOGO_FAMILIES,
    SEASONAL_LOGOS,
    type BrandLogoAsset,
    type LogoSurface,
} from "@/shared/seo/logos";
import { OG_IMAGES, openGraphBase, ORG_LOGO, ORG_NAME, SITE_NAME, twitterBase } from "@/shared/seo/site";
import { brandPageStructuredData, JsonLd, SPEAKABLE } from "@/shared/seo/structured-data";

const pageTitle = `Brand & Logos — ${SITE_NAME} (PPhat)`;
const description =
    "Official brand marks, Khmer Lo Sor (ល+ស) vector SVGs, 512×512 transparent PNGs, dot-matrix glyph, and seasonal Cambodia festival logos (Khmer New Year, Pchum Ben, Bon Om Touk, and Christmas) of LEAT Sophat (PPhat / PPhat Labs).";

export const metadata: Metadata = {
    title: "Brand & Logos",
    description,
    keywords: BRAND_KEYWORDS,
    alternates: {
        canonical: "/brand",
        types: { "text/markdown": "/brand.md" },
    },
    openGraph: {
        ...openGraphBase,
        title: pageTitle,
        description,
        url: "/brand",
        images: [
            OG_IMAGES.brand,
            {
                url: ORG_LOGO.url,
                width: ORG_LOGO.width,
                height: ORG_LOGO.height,
                type: "image/png",
                alt: `${SITE_NAME} (PPhat / ${ORG_NAME}) official 512×512 brand logo`,
            },
        ],
    },
    twitter: {
        ...twitterBase,
        title: pageTitle,
        description,
        images: [{ url: OG_IMAGES.brand.url, alt: OG_IMAGES.brand.alt }],
    },
};

const pad2 = (n: number) => String(n).padStart(2, "0");
const HEADLINE = "font-display text-[clamp(1.75rem,4.5vw,2.5rem)] font-normal uppercase leading-[1.05] text-foreground";

const SECTIONS = [
    {
        id: "primary-marks",
        title: "Primary marks",
        pitch: "Vector SVGs, 512×512 transparent PNGs & dot-matrix ល+ស glyph.",
    },
    {
        id: "seasonal-logos",
        title: "Seasonal event logos",
        pitch: "Khmer New Year, Pchum Ben, Bon Om Touk & Christmas editions.",
    },
    {
        id: "usage",
        title: "Wordmark & usage",
        pitch: "ស./PPHAT construction, clear space & attribution rules.",
    },
] as const;

const USAGE_RULES: readonly [title: string, body: string][] = [
    [
        "Attribution",
        `Credit ${SITE_NAME} (PPhat) or ${ORG_NAME} and link back to pphat.me when featuring these marks in articles, directories, or showcases.`,
    ],
    [
        "Proportions & clear space",
        "Keep every mark at its native aspect ratio (1:1 for 512×512 marks, 4:3 for the 160×120 dot-matrix glyph) with at least 25% of its width clear around all four edges.",
    ],
    [
        "Surface pairing",
        "Place light-surface marks (dark ink #020020) on light paper or white backgrounds, and dark-surface marks (light ink #e6e6e6) on dark or blueprint surfaces.",
    ],
    [
        "Integrity & non-endorsement",
        "Do not skew, recolour, or redraw the Khmer Lo Sor (ល+ស) ligature, and do not use any mark to imply official sponsorship or endorsement without written permission.",
    ],
];

const SURFACE_LABEL: Record<LogoSurface, string> = {
    light: "light surface",
    dark: "dark surface",
    adaptive: "adaptive css",
};

function surfacePlateClass(surface: LogoSurface): string {
    if (surface === "dark") return "bg-[#0c1014]";
    if (surface === "adaptive") return "bg-[linear-gradient(135deg,#fafdfc_50%,#0c1014_50%)]";
    return "bg-[#fafdfc]";
}

function surfaceTickClass(surface: LogoSurface): string {
    if (surface === "dark") return "border-white/15";
    if (surface === "adaptive") return "border-[#097d5b]/40";
    return "border-black/15";
}

function LogoAssetCard({
    logo,
    index,
    compact = false,
}: {
    logo: BrandLogoAsset;
    index: number;
    compact?: boolean;
}) {
    const tick = surfaceTickClass(logo.surface);

    return (
        <figure id={logo.id} className="group flex h-full scroll-mt-24 flex-col bg-background">
            {/* top spec strip */}
            <div className="flex h-9 items-center justify-between gap-2 border-b border-dashed border-border px-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className="flex min-w-0 items-center gap-2">
                    <span className="tabular-nums text-primary">{pad2(index)}</span>
                    <span className="truncate">{SURFACE_LABEL[logo.surface]}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                    <span className="tabular-nums">
                        {logo.width}×{logo.height}
                    </span>
                    <Tag className="px-1 py-0 text-[9px]">{logo.format}</Tag>
                </span>
            </div>

            {/* high-contrast specimen plate so both light-ink and dark-ink marks stay crisp for humans and crawlers */}
            <div
                className={cn(
                    "relative flex items-center justify-center border-b border-border px-6",
                    compact ? "h-44 sm:h-48" : "h-52 sm:h-56",
                    surfacePlateClass(logo.surface),
                )}
            >
                <span aria-hidden="true" className={cn("pointer-events-none absolute left-3 top-3 size-2.5 border-l border-t", tick)} />
                <span aria-hidden="true" className={cn("pointer-events-none absolute right-3 top-3 size-2.5 border-r border-t", tick)} />
                <span aria-hidden="true" className={cn("pointer-events-none absolute bottom-3 left-3 size-2.5 border-b border-l", tick)} />
                <span aria-hidden="true" className={cn("pointer-events-none absolute bottom-3 right-3 size-2.5 border-b border-r", tick)} />

                <Image
                    src={logo.src}
                    alt={logo.alt}
                    width={logo.width}
                    height={logo.height}
                    unoptimized
                    className={cn(
                        "select-none object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none",
                        logo.width === 160 ? "h-24 w-32" : "size-28 sm:size-32",
                    )}
                />
            </div>

            {/* caption + file path + raw/download actions */}
            <figcaption className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
                <div className="flex flex-col gap-1.5">
                    <h3 className="text-sm font-bold leading-snug text-foreground sm:text-base">{logo.name}</h3>
                    <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">{logo.description}</p>
                </div>

                <div className="mt-auto flex flex-col gap-2.5 pt-2">
                    <code className="block truncate border border-dashed border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
                        {logo.src}
                    </code>
                    <div className="grid grid-cols-2 gap-px border border-border bg-border font-mono text-[10px] uppercase tracking-widest">
                        <a
                            href={logo.src}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open raw ${logo.name}`}
                            className="flex h-8 items-center justify-center gap-1.5 bg-background px-2 text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground"
                        >
                            raw <span aria-hidden="true">↗</span>
                        </a>
                        <a
                            href={logo.src}
                            download={logo.downloadName}
                            aria-label={`Download ${logo.name}`}
                            className="flex h-8 items-center justify-center gap-1.5 bg-background px-2 text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                        >
                            download <span aria-hidden="true">↓</span>
                        </a>
                    </div>
                </div>
            </figcaption>
        </figure>
    );
}

/**
 * Brand & Logos blueprint sheet (/brand): showcases every official PPhat primary and seasonal
 * event logo with crawlable <img> tags, high-contrast plates, direct SVG/PNG downloads, and JSON-LD.
 */
export default function BrandPage() {
    return (
        <>
            <JsonLd data={brandPageStructuredData(description)} />
            <main className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
                <nav aria-label="Breadcrumb" className="mt-6 font-mono text-xs text-muted-foreground sm:mt-10">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">home</Link>
                    {" / "}
                    <span className="text-foreground" aria-current="page">brand</span>
                </nav>

                {/* ---------- hero sheet ---------- */}
                <header className="relative mt-4 border border-border bg-background bg-dot-grid">
                    <Brackets size={10} />
                    <TitleStrip
                        cells={[
                            ["dwg", "brd-001"],
                            ["title", "brand & logos"],
                            ["rev", "v2.0"],
                            ["assets", pad2(BRAND_LOGOS.length)],
                            ["sheet", "01 / 01"],
                        ]}
                        status="official assets"
                    />

                    <div className="grid gap-8 bg-background/70 p-6 backdrop-blur-sm sm:p-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12 lg:py-14">
                        <div className="flex min-w-0 flex-col gap-5">
                            <p className={LABEL}>
                                <span className="text-primary">{"//"}</span> brand <span className="text-muted-foreground">· identity &amp; logos</span>
                            </p>
                            <h1 className={cn(SPEAKABLE.headline, "font-display text-[clamp(1.75rem,8.5vw,3.25rem)] font-normal uppercase leading-[1.05] text-foreground sm:text-6xl xl:text-7xl")}>
                                <span className="block">Official marks</span>{" "}
                                <span className="block text-primary">&amp; event logos.</span>
                            </h1>
                            <p className={cn(SPEAKABLE.summary, "max-w-2xl text-base leading-relaxed text-foreground/80 sm:text-[17px]")}>
                                Every brand mark of <b className="font-semibold text-foreground">{SITE_NAME}</b> (known online as{" "}
                                <b className="font-semibold text-foreground">PPhat</b>) and{" "}
                                <b className="font-semibold text-foreground">{ORG_NAME}</b> is built around the Khmer{" "}
                                <span lang="km" className="font-semibold text-foreground">ល+ស</span> (<i>Lo Sor</i>) monogram:{" "}
                                <span lang="km" className="font-semibold text-foreground">ល</span> (<i>Lo</i>) stands for{" "}
                                <span lang="km" className="font-semibold text-foreground">លាត</span> (<i>LEAT</i>, last name) and{" "}
                                <span lang="km" className="font-semibold text-foreground">ស</span> (<i>Sor</i>) stands for{" "}
                                <span lang="km" className="font-semibold text-foreground">សុផាត</span> (<i>Sophat</i>, first name),
                                interlocked into one continuous ribbon, a 16×12 dot-matrix glyph, and seasonal editions for
                                Cambodia&apos;s annual festivals.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 self-end">
                            <Readouts
                                size="md"
                                items={[
                                    { label: "marks", value: pad2(BRAND_LOGOS.length), note: "svg & png" },
                                    { label: "editions", value: pad2(LOGO_EVENTS.length), note: "asia/phnom_penh" },
                                    { label: "canvas", value: "512px", note: "1:1 & 160×120" },
                                    { label: "glyph", value: <span lang="km" className="leading-normal text-primary">ល+ស</span>, note: "khmer lo sor" },
                                ]}
                            />
                            <a
                                href={ORG_LOGO.url}
                                download="pphat-logo-transparent-light-512.png"
                                className="flex h-11 items-center justify-between gap-2 bg-foreground px-4 font-mono text-xs font-bold uppercase tracking-widest text-background transition-opacity hover:opacity-85"
                            >
                                download official png <span aria-hidden="true">↓</span>
                            </a>
                        </div>
                    </div>

                    {/* monogram meaning: ល = លាត (LEAT, last name) + ស = សុផាត (Sophat, first name) */}
                    <dl
                        aria-label="Meaning of the ល+ស monogram"
                        className="grid grid-cols-1 gap-px border-t border-border bg-border sm:grid-cols-2"
                    >
                        <div className="flex items-start gap-4 bg-background/90 p-5 sm:px-7 sm:py-6">
                            <span
                                lang="km"
                                aria-hidden="true"
                                className="flex size-12 shrink-0 items-center justify-center border border-border bg-card text-2xl font-bold leading-normal text-primary"
                            >
                                ល
                            </span>
                            <div className="flex min-w-0 flex-col gap-1">
                                <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                                    <span className="text-primary">{"//"}</span> last name · khmer lo (<span lang="km">ល</span>)
                                </dt>
                                <dd className="text-sm font-bold text-foreground sm:text-base">
                                    <span lang="km" className="leading-normal">ល</span> stands for{" "}
                                    <span lang="km" className="leading-normal">លាត</span> (LEAT), last name
                                </dd>
                                <dd className="text-xs leading-relaxed text-muted-foreground">
                                    Drawn as the upper-left accent hook of the monogram.
                                </dd>
                            </div>
                        </div>
                        <div className="flex items-start gap-4 bg-background/90 p-5 sm:px-7 sm:py-6">
                            <span
                                lang="km"
                                aria-hidden="true"
                                className="flex size-12 shrink-0 items-center justify-center border border-border bg-card text-2xl font-bold leading-normal text-foreground"
                            >
                                ស
                            </span>
                            <div className="flex min-w-0 flex-col gap-1">
                                <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                                    <span className="text-primary">{"//"}</span> first name · khmer sor (<span lang="km">ស</span>)
                                </dt>
                                <dd className="text-sm font-bold text-foreground sm:text-base">
                                    <span lang="km" className="leading-normal">ស</span> stands for{" "}
                                    <span lang="km" className="leading-normal">សុផាត</span> (Sophat), first name
                                </dd>
                                <dd className="text-xs leading-relaxed text-muted-foreground">
                                    Drawn as the continuous main ribbon body of the monogram.
                                </dd>
                            </div>
                        </div>
                    </dl>

                    {/* section index along the hero sheet's foot */}
                    <ul aria-label="Brand sections" className="grid grid-cols-1 gap-px border-t border-border bg-border md:grid-cols-3">
                        {SECTIONS.map((section, i) => (
                            <li key={section.id} className="bg-background">
                                <a
                                    href={`#${section.id}`}
                                    className="group relative flex h-full items-center gap-4 overflow-hidden p-5 transition-colors hover:bg-muted/25 sm:px-7 sm:py-6"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
                                    />
                                    <span
                                        aria-hidden="true"
                                        data-n={pad2(i + 1)}
                                        className="pointer-events-none absolute -bottom-3 right-10 hidden select-none font-display text-7xl leading-none text-muted-foreground/10 transition-colors before:content-[attr(data-n)] group-hover:text-primary/15 xl:block"
                                    />
                                    <span className="relative flex size-9 shrink-0 items-center justify-center border border-border bg-background font-mono text-xs tabular-nums text-primary transition-colors group-hover:border-primary/50">
                                        {pad2(i + 1)}
                                    </span>
                                    <span className="relative flex min-w-0 flex-col gap-1">
                                        <span className="font-display text-xl uppercase leading-none text-foreground sm:text-2xl">
                                            {section.title}
                                        </span>
                                        <span className="text-xs leading-relaxed text-muted-foreground">{section.pitch}</span>
                                    </span>
                                    <span aria-hidden="true" className="relative ml-auto font-mono text-sm text-muted-foreground transition group-hover:translate-y-0.5 group-hover:text-primary">
                                        ↓
                                    </span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </header>

                <div className="mt-16 flex flex-col gap-20 sm:mt-24 sm:gap-24">
                    {/* ---------- 01: primary brand marks ---------- */}
                    <section id="primary-marks" aria-labelledby="primary-marks-h" className="scroll-mt-24">
                        <Reveal className="flex flex-col gap-6">
                            <div className="flex flex-col gap-3">
                                <GroupHeading id="primary-marks-h" label="primary marks" count={PRIMARY_LOGOS.length} className="reveal reveal-wipe mb-0" />
                                <p className={`reveal reveal-wipe ${HEADLINE}`} style={at(1)}>
                                    The <span lang="km" className="leading-normal">ល+ស</span> mark,{" "}
                                    <span className="text-primary">vector &amp; raster.</span>
                                </p>
                                <p className="reveal max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base" style={at(2)}>
                                    Core brand logos for light and dark surfaces in scalable SVG and 512×512 transparent PNG, plus the
                                    16×12 dot-matrix glyph and adaptive favicon marks.
                                </p>
                            </div>

                            <div className="relative border border-border">
                                <Brackets size={10} inset={-1} />
                                <ul aria-label="Primary brand logos" className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
                                    {PRIMARY_LOGOS.map((logo, i) => (
                                        <li key={logo.id} className="bg-background">
                                            <LogoAssetCard logo={logo} index={i + 1} compact />
                                        </li>
                                    ))}
                                    {/* 8th cell closes the 4×2 / 2×4 grid cleanly with hatched paper */}
                                    <li className="bg-background">
                                        <Link
                                            href="/contact"
                                            className="bg-hatch group flex h-full flex-col justify-between gap-4 p-5 transition-colors hover:bg-muted/25 sm:p-6"
                                        >
                                            <div className="flex flex-col gap-2">
                                                <span className="font-mono text-[10px] uppercase tracking-widest text-primary">
                                                    {"// press & media"}
                                                </span>
                                                <span className="text-base font-bold text-foreground">Need another lockup?</span>
                                                <span className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                                                    Reach out for print vectors, custom co-branding, or high-resolution press assets.
                                                </span>
                                            </div>
                                            <span className="font-mono text-[11px] uppercase tracking-widest text-foreground">
                                                get in touch{" "}
                                                <span aria-hidden="true" className="ml-1 inline-block transition-transform group-hover:translate-x-0.5">
                                                    →
                                                </span>
                                            </span>
                                        </Link>
                                    </li>
                                </ul>
                            </div>
                        </Reveal>
                    </section>

                    {/* ---------- 02: seasonal event logos ---------- */}
                    <section id="seasonal-logos" aria-labelledby="seasonal-logos-h" className="scroll-mt-24">
                        <Reveal className="flex flex-col gap-8">
                            <div className="flex flex-col gap-3">
                                <GroupHeading id="seasonal-logos-h" label="seasonal event logos" count={SEASONAL_LOGOS.length} className="reveal reveal-wipe mb-0" />
                                <p className={`reveal reveal-wipe ${HEADLINE}`} style={at(1)}>
                                    Cambodia calendar <span className="text-primary">&amp; holiday editions.</span>
                                </p>
                                <p className="reveal max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base" style={at(2)}>
                                    Evaluated automatically in Cambodia time (<code>Asia/Phnom_Penh</code>, UTC+7), the site header swaps
                                    the default mark for four seasonal illustrations—each drawn in dedicated light-surface and
                                    dark-surface SVG pairs.
                                </p>
                            </div>

                            <div className="flex flex-col gap-10">
                                {SEASONAL_LOGO_FAMILIES.map((family, fi) => {
                                    const baseIndex = PRIMARY_LOGOS.length + fi * 2 + 1;
                                    return (
                                        <article
                                            key={family.event}
                                            id={`event-${family.event}`}
                                            aria-labelledby={`event-${family.event}-h`}
                                            className="relative scroll-mt-24 border border-border bg-background"
                                        >
                                            <Brackets size={10} inset={-1} />
                                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-border bg-muted/20 px-4 py-2.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground sm:px-6">
                                                <span className="flex items-center gap-2.5">
                                                    <span className="inline-flex h-5 items-center bg-primary px-1.5 tabular-nums text-primary-foreground">
                                                        {pad2(fi + 1)}
                                                    </span>
                                                    <span className="text-foreground">{family.event}</span>
                                                    <span aria-hidden="true">·</span>
                                                    <span>{family.schedule}</span>
                                                </span>
                                                <Link
                                                    href={`/?event=${family.event}`}
                                                    className="inline-flex items-center gap-1.5 text-primary transition-colors hover:text-foreground"
                                                >
                                                    preview live on header <span aria-hidden="true">→</span>
                                                </Link>
                                            </div>

                                            <div className="flex flex-col gap-2 border-b border-border p-5 sm:p-6">
                                                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                                    <h3
                                                        id={`event-${family.event}-h`}
                                                        className="font-display text-2xl font-normal uppercase leading-none text-foreground sm:text-3xl"
                                                    >
                                                        {family.title}
                                                    </h3>
                                                    {family.khmerTitle && (
                                                        <span lang="km" className="text-base font-semibold leading-normal text-primary sm:text-lg">
                                                            {family.khmerTitle}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                                                    {family.story}
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-1 gap-px bg-border md:grid-cols-2">
                                                <LogoAssetCard logo={family.light} index={baseIndex} />
                                                <LogoAssetCard logo={family.dark} index={baseIndex + 1} />
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </Reveal>
                    </section>

                    {/* ---------- 03: wordmark & usage guidelines ---------- */}
                    <section id="usage" aria-labelledby="usage-h" className="scroll-mt-24">
                        <Reveal className="flex flex-col gap-6">
                            <div className="flex flex-col gap-3">
                                <GroupHeading id="usage-h" label="wordmark & usage" count={USAGE_RULES.length} className="reveal reveal-wipe mb-0" />
                                <p className={`reveal reveal-wipe ${HEADLINE}`} style={at(1)}>
                                    Wordmark construction <span className="text-primary">&amp; guidelines.</span>
                                </p>
                            </div>

                            <div className="relative border border-border bg-background">
                                <Brackets size={10} inset={-1} />
                                <SideRulers edges="top" />

                                {/* wordmark specimen */}
                                <div className="border-b border-border bg-dot-grid px-6 py-12 sm:px-12 sm:py-16">
                                    <p className="text-center text-[clamp(2.5rem,11vw,6.5rem)] leading-none text-foreground">
                                        <BrandWordmark
                                            body="fill-foreground"
                                            accent="fill-primary"
                                            period="text-primary"
                                            textClassName="tracking-[-0.04em]"
                                        />
                                    </p>
                                </div>
                                <p className="flex flex-wrap justify-between gap-4 border-b border-dashed border-border px-5 py-2.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground sm:px-6">
                                    <span>fig. {pad2(BRAND_LOGOS.length + 1)} · wordmark specimen</span>
                                    <span>dot-matrix ល+ស glyph + ./PPHAT in bitcount grid double</span>
                                </p>

                                {/* 4 usage rules */}
                                <ol className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2">
                                    {USAGE_RULES.map(([ruleTitle, ruleBody], i) => (
                                        <li key={ruleTitle} className="flex flex-col gap-2 bg-background p-5 sm:p-6">
                                            <span className="flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                                <span className="tabular-nums text-primary">{pad2(i + 1)}</span>
                                                <span>rule</span>
                                            </span>
                                            <h3 className="text-base font-bold text-foreground">{ruleTitle}</h3>
                                            <p className="text-sm leading-relaxed text-muted-foreground">{ruleBody}</p>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </Reveal>
                    </section>
                </div>
            </main>
        </>
    );
}
