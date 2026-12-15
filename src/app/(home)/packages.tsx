import { Suspense } from "react";
import { IconRosetteDiscountCheckFilled } from "@tabler/icons-react";
import { LABEL } from "@/shared/components/ui/tech";
import { getReleases, PACKAGE_GROUPS, type Release } from "./packages-data";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

const TOTAL = PACKAGE_GROUPS.reduce((sum, { packages }) => sum + packages.length, 0);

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
                <p className="font-mono text-[11px] tabular-nums text-muted-foreground">{TOTAL} published</p>
            </div>
            <PackageGroups releases={getReleases()} />
        </section>
    );
}

type Releases = Promise<Map<string, Release>>;

async function VerifiedCheck({ releases, href }: { releases: Releases; href: string }) {
    if (!(await releases).get(href)?.verified) return null;
    return (
        <span title="Verified: published with signed build provenance" className="shrink-0 text-primary">
            <IconRosetteDiscountCheckFilled aria-hidden="true" size={15} />
            <span className="sr-only">verified</span>
        </span>
    );
}

async function ReleaseLine({ releases, href, kind }: { releases: Releases; href: string; kind: string }) {
    const release = (await releases).get(href);
    if (!release) return kind;
    return <>v{release.version} · <time dateTime={release.date}>{release.date.slice(0, 10)}</time></>;
}

/** Each group plays in as it scrolls into view: its name is plotted, then its cells slide in from the left. */
function PackageGroups({ releases }: { releases: Releases }) {
    return PACKAGE_GROUPS.map(({ registry, label, kind, packages }) => (
        <section key={registry} aria-label={label} className="border-t border-border font-mono">
            <Reveal>
                <div className="flex items-center justify-between gap-4 bg-hatch px-4 py-2 text-[11px] uppercase tracking-widest sm:px-5">
                    <h4 className="reveal reveal-wipe text-primary">{label}</h4>
                    <span className="tabular-nums text-muted-foreground">{String(packages.length).padStart(2, "0")}</span>
                </div>
                {/* each cell draws its own hairline; an odd last one takes the whole row */}
                <ul className="grid grid-cols-1 gap-px overflow-hidden pt-px sm:grid-cols-2">
                    {packages.map(({ name, description, href }, i) => (
                        <li key={href} className="min-w-0 overflow-hidden shadow-[0_0_0_1px_hsl(var(--border))] sm:last:odd:col-span-2">
                            <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={at(i + 1)}
                                className="reveal reveal-left group flex h-full flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-muted/25 focus-visible:bg-muted/25 sm:px-5"
                            >
                                <span className="flex items-center gap-1.5">
                                    <span className="min-w-0 truncate text-xs text-foreground transition-colors group-hover:text-primary">{name}</span>
                                    <Suspense fallback={null}>
                                        <VerifiedCheck releases={releases} href={href} />
                                    </Suspense>
                                    <span aria-hidden="true" className="ml-auto text-xs text-muted-foreground transition-colors group-hover:text-primary">↗</span>
                                </span>
                                <span className="line-clamp-2 font-sans text-xs leading-relaxed text-muted-foreground">{description}</span>
                                <span className="mt-auto text-[10px] tabular-nums text-muted-foreground">
                                    <Suspense fallback={kind}>
                                        <ReleaseLine releases={releases} href={href} kind={kind} />
                                    </Suspense>
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            </Reveal>
        </section>
    ));
}
