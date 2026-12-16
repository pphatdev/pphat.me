import { getReleases, PACKAGE_GROUPS, type Registry, type Release } from "./packages-data";
import { LogDrum } from "./log-drum";
import { RegistryLogo } from "./packages";

interface Entry extends Release {
    name: string;
    registry: Registry;
}

/** The most recent releases kept, over both logs. */
const ENTRIES = 80;
/** A log repeats until it has at least this many lines, enough to wrap its drum. */
const LOG_MIN = 40;

/** One log, wound on a drum that the page's scroll turns; the line at the front lights up. */
function Log({ entries, reverse }: { entries: Entry[]; reverse: boolean }) {
    const lines = [...entries];
    while (lines.length < LOG_MIN) lines.push(...entries);

    return (
        <LogDrum reverse={reverse}>
            {lines.map(({ registry, name, version, date }, i) => (
                <li
                    key={i}
                    className="group flex flex-col justify-center gap-1 border-y border-transparent px-3 font-mono text-[10px] text-muted-foreground transition-colors duration-300 data-front:border-primary/40 data-front:bg-primary/5"
                >
                    <span className="flex min-w-0 items-center">
                        <RegistryLogo registry={registry} className="-my-2 -ml-1.5 mr-0.5 size-6" />
                        {/* without its scope, which would take most of the line */}
                        <span title={name} className="truncate text-foreground transition-colors duration-300 group-data-front:text-primary">{name.split("/").pop()}</span>
                    </span>
                    <span className="flex justify-between gap-2 whitespace-nowrap tabular-nums">
                        <span className="text-primary">v{version}</span>
                        {date.slice(0, 10)}
                    </span>
                </li>
            ))}
        </LogDrum>
    );
}

/**
 * The packages' real release history, newest first, as two logs turning opposite ways in the
 * margins beside the author sheet; only where those margins fit a line. Decorative: the sheet
 * lists every package with its latest release. Goes in a `relative` full-width section.
 */
export async function ReleaseLogs() {
    const releases = await getReleases();
    const entries = PACKAGE_GROUPS
        .flatMap(({ registry, packages }) => packages.flatMap(({ name, href }) => (releases.get(href) ?? []).map((release): Entry => ({ ...release, name, registry }))))
        .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
        .slice(0, ENTRIES);
    if (entries.length < 2) return null;

    // dealt alternately, so each log runs through the whole history. The width is what is left
    // between the docked rail (4.5rem) and the sheet (80rem, less its 1.5rem padding), less a gap.
    return [0, 1].map((side) => (
        <div
            key={side}
            aria-hidden="true"
            className={`absolute bottom-0 top-9 hidden w-[calc((100%-80rem)/2-4.5rem)] max-w-56 border-x border-border min-[1660px]:block ${side ? "right-0 dock:right-18" : "left-0 dock:left-18"}`}
        >
            <Log entries={entries.filter((_, i) => i % 2 === side)} reverse={side === 1} />
        </div>
    ));
}
