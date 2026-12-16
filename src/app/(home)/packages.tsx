import { Suspense } from "react";
import { IconRosetteDiscountCheckFilled } from "@tabler/icons-react";
import { BrandIcon } from "@/shared/components/ui/brand-icon";
import { LABEL } from "@/shared/components/ui/tech";
import { getSkill } from "@/shared/libs/brands";
import { cn } from "@/shared/libs/utils";
import { getReleases, PACKAGE_GROUPS, type Registry, type Release } from "./packages-data";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

export const PACKAGE_COUNT = PACKAGE_GROUPS.reduce((sum, { packages }) => sum + packages.length, 0);

/** Each registry's logo file and brand colour (JSR's yellow is lost on white: its navy stands in). */
const LOGOS: Record<Registry, { file: string; color: string }> = {
    npm: { file: "npm", color: "text-[#CB3837]" },
    github: { file: "github", color: "text-foreground" },
    docker: { file: "docker", color: "text-[#2496ED]" },
    action: { file: "githubactions", color: "text-[#2088FF]" },
    jsr: { file: "jsr", color: "text-[#083344] dark:text-[#F7DF1E]" },
};

/** The registry's logo, beside its group's name and in the side logs. The mark fills about half of its box, hence the negative margins. */
export function RegistryLogo({ registry, className }: { registry: Registry; className?: string }) {
    const { file, color } = LOGOS[registry];
    const { icon } = getSkill(file);
    return icon ? <BrandIcon icon={icon} className={cn("-my-2 -ml-2 size-8 shrink-0", color, className)} /> : null;
}

/**
 * The author sheet's foot: the published packages, one group per registry. The list is there
 * at once; versions and the verified checks stream in from the registries.
 */
export function Packages() {
    return (
        <section aria-labelledby="packages-h" className="border-t border-border">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
                <h3 id="packages-h" className={LABEL}>
                    <span className="text-primary">{"//"}</span> packages
                </h3>
                <p className="font-mono text-[11px] tabular-nums text-muted-foreground">{PACKAGE_GROUPS.length} registries</p>
            </div>
            <PackageGroups releases={getReleases()} />
        </section>
    );
}

type Releases = Promise<Map<string, Release[]>>;

async function VerifiedCheck({ releases, href }: { releases: Releases; href: string }) {
    if (!(await releases).get(href)?.[0].verified) return null;
    return (
        <span title="Verified: published with signed build provenance" className="shrink-0 text-primary">
            <IconRosetteDiscountCheckFilled aria-hidden="true" size={15} />
            <span className="sr-only">verified</span>
        </span>
    );
}

async function ReleaseLine({ releases, href, kind }: { releases: Releases; href: string; kind: string }) {
    const release = (await releases).get(href)?.[0];
    if (!release) return kind;
    return <>v{release.version} · <time dateTime={release.date}>{release.date.slice(0, 10)}</time></>;
}

/**
 * Where each registry sits: npm and JSR take a whole band, the three between them share one at xl. `cells`
 * lays out its packages so every row is full (npm: five across at xl, three over two at lg).
 */
const PLACES: Record<Registry, { group: string; cells: string; cell?: string }> = {
    npm: {
        group: "sm:col-span-2 xl:col-span-4",
        cells: "sm:grid-cols-2 lg:grid-cols-6 xl:grid-cols-5",
        cell: "sm:max-lg:last:col-span-2 lg:max-xl:col-span-2 lg:max-xl:nth-[n+4]:col-span-3",
    },
    github: { group: "sm:col-span-2", cells: "sm:grid-cols-2" },
    docker: { group: "", cells: "" },
    action: { group: "", cells: "" },
    jsr: {
        group: "sm:col-span-2 xl:col-span-4",
        cells: "sm:grid-cols-2 lg:grid-cols-3",
        cell: "sm:max-lg:last:col-span-2",
    },
};

/**
 * Each group plays in as it scrolls into view: its name is plotted, then its cells slide in from
 * the left.
 */
function PackageGroups({ releases }: { releases: Releases }) {
    return (
        <div className="grid grid-cols-1 gap-px pt-px font-mono sm:grid-cols-2 xl:grid-cols-4">
            {PACKAGE_GROUPS.map(({ registry, label, kind, packages }) => (
                <section key={registry} aria-label={label} className={cn("flex min-w-0 flex-col shadow-[0_0_0_1px_hsl(var(--border))]", PLACES[registry].group)}>
                    <Reveal className="flex grow flex-col">
                        {/* stays in view while its packages scroll by: under the top bar, or at the very top where the nav is docked */}
                        <div className="sticky top-15 z-10 flex items-center justify-between gap-4 border-b border-border bg-background bg-hatch px-4 py-2 text-[11px] uppercase tracking-widest sm:top-16 sm:px-5 dock:top-0">
                            <h4 className="reveal reveal-wipe flex items-center gap-1 text-primary">
                                <RegistryLogo registry={registry} />
                                {label}
                            </h4>
                            <span className="tabular-nums text-muted-foreground">{String(packages.length).padStart(2, "0")}</span>
                        </div>
                        {/* each cell draws its own hairline */}
                        <ul className={cn("grid grow grid-cols-1 gap-px overflow-hidden", PLACES[registry].cells)}>
                            {packages.map(({ name, description, href }, i) => (
                                <li key={href} className={cn("min-w-0 overflow-hidden shadow-[0_0_0_1px_hsl(var(--border))]", PLACES[registry].cell)}>
                                    <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={at(i + 1)}
                                        className="reveal reveal-left group flex h-full flex-col gap-2 px-4 py-4 transition-colors hover:bg-muted/25 focus-visible:bg-muted/25 sm:px-5"
                                    >
                                        <span className="flex items-center gap-1.5">
                                            <span title={name} className="min-w-0 truncate text-xs text-foreground transition-colors group-hover:text-primary">{name}</span>
                                            <Suspense fallback={null}>
                                                <VerifiedCheck releases={releases} href={href} />
                                            </Suspense>
                                        </span>
                                        <span className="font-sans text-xs leading-relaxed text-muted-foreground">{description}</span>
                                        <span className="mt-auto flex items-center justify-between gap-2 pt-1 text-[10px] tabular-nums text-muted-foreground">
                                            <span>
                                                <Suspense fallback={kind}>
                                                    <ReleaseLine releases={releases} href={href} kind={kind} />
                                                </Suspense>
                                            </span>
                                            <span aria-hidden="true" className="text-xs transition-colors group-hover:text-primary">↗</span>
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </Reveal>
                </section>
            ))}
        </div>
    );
}
