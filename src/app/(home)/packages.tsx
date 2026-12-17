import { Suspense } from "react";
import { IconRosetteDiscountCheckFilled } from "@tabler/icons-react";
import { SideRulers } from "@/shared/components/tech/SideRulers";
import { BrandIcon } from "@/shared/components/ui/brand-icon";
import { Brackets, GroupHeading, LABEL, TitleStrip } from "@/shared/components/ui/tech";
import { getSkill } from "@/shared/libs/brands";
import { cn } from "@/shared/libs/utils";
import { getReleases, PACKAGES, REGISTRIES, REGISTRIES_USED, type Listing, type Registry, type Release } from "./packages-data";
import { ReleaseLogs } from "./release-logs";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

/** Each registry's logo file and brand colour (JSR's yellow is lost on white: its navy stands in). */
const LOGOS: Record<Registry, { file: string; color: string }> = {
    npm: { file: "npm", color: "text-[#CB3837]" },
    github: { file: "github", color: "text-foreground" },
    docker: { file: "docker", color: "text-[#2496ED]" },
    action: { file: "githubactions", color: "text-[#2088FF]" },
    jsr: { file: "jsr", color: "text-[#083344] dark:text-[#F7DF1E]" },
};

/** The registry's logo, in the parts list and the side logs. The mark fills about half of its box, hence the negative margins. */
export function RegistryLogo({ registry, className }: { registry: Registry; className?: string }) {
    const { file, color } = LOGOS[registry];
    const { icon } = getSkill(file);
    return icon ? <BrandIcon icon={icon} className={cn("-my-2 -ml-2 size-8 shrink-0", color, className)} /> : null;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** "a, b and c". */
const list = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items.join(""));

/** Columns of a row: number, package, where it is published, its latest release. */
/** Stacked under the number until lg: the registry column is too narrow for its names before that. */
const ROW = "grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 lg:grid-cols-[3rem_minmax(0,1.25fr)_minmax(0,1fr)_7rem] lg:gap-x-6";

/**
 * The published packages, on plain paper after agents & stack: a parts list with one row per
 * package and a link to each registry it is on. The list is there at once; versions, dates and
 * the verified checks stream in from the registries. On wide screens their release history runs
 * down both margins.
 */
export function SectionPackages() {
    const releases = getReleases();
    const registries = list(REGISTRIES_USED.map((registry) => REGISTRIES[registry].label));

    return (
        <section id="packages" aria-labelledby="packages-h" className="relative scroll-mt-20 border-b border-border dock:-mx-12 sm:dock:-mx-18">
            <SideRulers edges="top" follow />
            <Suspense fallback={null}>
                <ReleaseLogs />
            </Suspense>
            <div className="dock:px-12 sm:dock:px-18">
                <Reveal className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 sm:py-16">
                    <header className="flex flex-col gap-4">
                        <GroupHeading id="packages-h" label="packages" count={PACKAGES.length} className="reveal reveal-wipe mb-0" />
                        <p className="reveal reveal-wipe font-display text-[clamp(1.75rem,4.5vw,2.5rem)] uppercase leading-[1.05] text-foreground" style={at(1)}>
                            Built for my work, <span className="text-primary">shared with yours.</span>
                        </p>
                        <p className="reveal max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base" style={at(2)}>
                            Open-source tools on {registries}. Versions are read live from each registry.
                        </p>
                    </header>

                    <div className="reveal relative min-w-0 border border-border bg-background/70 backdrop-blur-sm" style={at(3)}>
                        <Brackets size={10} />
                        <TitleStrip
                            className="bg-transparent backdrop-blur-none [&>div]:max-w-none"
                            cells={[
                                ["dwg", "pkg-001"],
                                ["title", "parts list"],
                                ["parts", pad2(PACKAGES.length)],
                                ["registries", pad2(REGISTRIES_USED.length)],
                            ]}
                        />
                        <PartsList releases={releases} />
                    </div>
                </Reveal>
            </div>
        </section>
    );
}

type Releases = Promise<Map<string, Release[]>>;

/** The newest release over all of a package's registries. */
async function LatestRelease({ releases, listings }: { releases: Releases; listings: Listing[] }) {
    const map = await releases;
    const latest = listings
        .map(({ href }) => map.get(href)?.[0])
        .filter((release): release is Release => Boolean(release))
        .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0];
    return latest ? <time dateTime={latest.date}>{latest.date.slice(0, 10)}</time> : <>—</>;
}

/** The latest version on one registry, with its verified check; the kind of package where there is no version to read. */
async function ListingVersion({ releases, listing }: { releases: Releases; listing: Listing }) {
    const release = (await releases).get(listing.href)?.[0];
    if (!release) return <span className="truncate text-muted-foreground">{REGISTRIES[listing.registry].kind}</span>;
    return (
        <span className="flex items-center gap-1.5">
            <span className="tabular-nums text-foreground transition-colors group-hover:text-primary">v{release.version}</span>
            {release.verified && (
                <span title="Verified: published with signed build provenance" className="text-primary">
                    <IconRosetteDiscountCheckFilled aria-hidden="true" size={14} />
                    <span className="sr-only">verified</span>
                </span>
            )}
        </span>
    );
}

function PartsList({ releases }: { releases: Releases }) {
    return (
        <div className="font-mono">
            <div aria-hidden="true" className={cn(ROW, "hidden border-b border-border bg-hatch px-4 py-2.5 sm:px-5 lg:grid", LABEL, "text-[10px]")}>
                <span>no.</span>
                <span>package</span>
                <span>published on</span>
                <span className="text-right">latest</span>
            </div>
            <ol aria-label="Packages">
                {PACKAGES.map(({ name, description, listings }, i) => (
                    <li
                        key={name}
                        style={at(i + 4)}
                        className={cn(ROW, "reveal reveal-left gap-y-3 border-b border-dashed border-border px-4 py-5 transition-colors last:border-b-0 hover:bg-muted/20 sm:px-5")}
                    >
                        <span aria-hidden="true" className="row-span-3 pt-0.5 text-xs tabular-nums text-primary lg:row-span-1">{pad2(i + 1)}</span>

                        <div className="flex min-w-0 flex-col gap-1.5">
                            <h3 className="truncate text-sm text-foreground" title={name}>{name}</h3>
                            <p className="font-sans text-xs leading-relaxed text-muted-foreground">{description}</p>
                        </div>

                        <ul aria-label={`${name} is published on`} className="col-start-2 flex min-w-0 flex-col sm:max-w-md lg:col-start-auto lg:max-w-none">
                            {listings.map((listing) => (
                                <li key={listing.href} className="border-t border-dashed border-border first:border-t-0">
                                    <a
                                        href={listing.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title={listing.id}
                                        className="group flex h-9 items-center justify-between gap-3 text-[11px] focus-visible:text-primary"
                                    >
                                        <span className="flex shrink-0 items-center gap-1">
                                            <RegistryLogo registry={listing.registry} className="-my-1.5 size-7" />
                                            <span className="whitespace-nowrap uppercase tracking-widest text-muted-foreground transition-colors group-hover:text-foreground">
                                                {REGISTRIES[listing.registry].label}
                                            </span>
                                        </span>
                                        <span className="flex min-w-0 items-center gap-2">
                                            <Suspense fallback={<span className="text-muted-foreground">…</span>}>
                                                <ListingVersion releases={releases} listing={listing} />
                                            </Suspense>
                                            <span aria-hidden="true" className="text-muted-foreground transition-colors group-hover:text-primary">↗</span>
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>

                        <p className="col-start-2 flex items-center gap-2 text-[11px] tabular-nums text-muted-foreground lg:col-start-auto lg:block lg:pt-0.5 lg:text-right">
                            <span className="text-[10px] uppercase tracking-[0.2em] lg:sr-only">latest</span>
                            <Suspense fallback="…">
                                <LatestRelease releases={releases} listings={listings} />
                            </Suspense>
                        </p>
                    </li>
                ))}
            </ol>
        </div>
    );
}
