import { cache } from 'react';

export interface Package {
    name: string;
    description: string;
    href: string;
}

export type Registry = 'npm' | 'github' | 'docker' | 'action' | 'jsr';

export interface Release {
    version: string;
    /** ISO date. */
    date: string;
    /** The release carries signed build provenance, as reported by its registry. */
    verified: boolean;
}

const npm = (name: string, description: string): Package => ({ name, description, href: `https://www.npmjs.com/package/${name}` });
const jsr = (name: string, description: string): Package => ({ name, description, href: `https://jsr.io/${name}` });
const container = (name: string, description: string): Package => ({
    name,
    description,
    href: `https://github.com/pphatdev/${name}/pkgs/container/${name}`,
});

const GITHUB_STATS = 'Dynamic SVG cards of GitHub user statistics for README files.';
const FORMAT_DATETIME = 'Formats dates and times into localized strings, with custom patterns and Khmer numerals.';

export interface PackageGroup {
    registry: Registry;
    label: string;
    /** Stands in for a version when there is none to read. */
    kind: string;
    packages: Package[];
}

/** The published packages by registry, in display order. Versions come live from npm, Docker Hub and JSR. */
export const PACKAGE_GROUPS: PackageGroup[] = [
    {
        registry: 'npm',
        label: 'npm',
        kind: 'npm package',
        packages: [
            npm('@pphatdev/registry', 'CLI to download and manage custom UI components and icons in front-end projects.'),
            npm('@pphatdev/format-datetime', FORMAT_DATETIME),
            npm('@sophat/sessions', 'TypeScript helpers to set, get, update and clear browser session storage.'),
            npm('@sophat/cookies', 'Utility functions to set, get, update and remove browser cookies.'),
            npm('@sophat/sidebar', 'Sidebar UI built for Tailwind CSS.'),
        ],
    },
    {
        registry: 'github',
        label: 'github packages',
        kind: 'container image',
        packages: [
            container('github-stats', GITHUB_STATS),
            container('opengeo-cambodia', 'Open API for Cambodia geography: provinces, districts, communes and villages.'),
        ],
    },
    {
        registry: 'docker',
        label: 'docker hub',
        kind: 'docker image',
        packages: [
            {
                name: 'pphatdev/github-stats',
                description: GITHUB_STATS,
                href: 'https://hub.docker.com/r/pphatdev/github-stats',
            },
        ],
    },
    {
        registry: 'action',
        label: 'github actions',
        kind: 'marketplace action',
        packages: [
            {
                name: 'telegram-bot-alert-action',
                description: 'Sends build, deploy, release and CI status alerts to Telegram.',
                href: 'https://github.com/marketplace/actions/telegram-bot-alert-action',
            },
        ],
    },
    {
        registry: 'jsr',
        label: 'jsr',
        kind: 'jsr package',
        packages: [
            jsr('@pphatdev/format-datetime', FORMAT_DATETIME),
            jsr('@pphatdev/currency-format', 'Formats numbers as currency with precision, thousands separator and symbol options.'),
            jsr('@pphatdev/user-form-protection', 'Input validation and formatting for web forms: English, Khmer, numbers and Cambodian phone numbers.'),
        ],
    },
];

/** Releases are rare: refresh twice a day, and give up on a registry that stalls. */
const REVALIDATE = 43200;
const TIMEOUT_MS = 5000;

async function getJson<T>(url: string): Promise<T> {
    const response = await fetch(url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        next: { tags: ['packages'], revalidate: REVALIDATE },
    });
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return response.json() as Promise<T>;
}

interface NpmPackument {
    'dist-tags': { latest: string };
    time: Record<string, string>;
    versions: Record<string, { dist: { attestations?: { provenance?: unknown } } }>;
}

const newestFirst = (a: Release, b: Release) => Date.parse(b.date) - Date.parse(a.date);

async function npmReleases(name: string): Promise<Release[]> {
    const data = await getJson<NpmPackument>(`https://registry.npmjs.org/${name.replace('/', '%2F')}`);
    const latest = data['dist-tags'].latest;
    return Object.entries(data.versions)
        .map(([version, { dist }]) => ({ version, date: data.time[version], verified: Boolean(dist.attestations?.provenance) }))
        // `latest` leads even when an older line was patched after it
        .sort((a, b) => Number(b.version === latest) - Number(a.version === latest) || newestFirst(a, b));
}

interface JsrVersion {
    version: string;
    yanked: boolean;
    createdAt: string;
    /** Entry in the public Sigstore log, present when the release was published with provenance. */
    rekorLogId: string | null;
}

async function jsrReleases(name: string): Promise<Release[]> {
    const [scope, pkg] = name.slice(1).split('/');
    const { items } = await getJson<{ items: JsrVersion[] }>(`https://api.jsr.io/scopes/${scope}/packages/${pkg}/versions?limit=100`);
    return items
        .filter(({ yanked }) => !yanked)
        .map(({ version, createdAt, rekorLogId }) => ({ version, date: createdAt, verified: Boolean(rekorLogId) }))
        .sort(newestFirst);
}

interface DockerTag {
    name: string;
    last_updated: string;
}

/** The version tags (`latest` and commit tags skipped). Docker Hub reports no provenance. */
async function dockerReleases(name: string): Promise<Release[]> {
    const { results } = await getJson<{ results: DockerTag[] }>(
        `https://hub.docker.com/v2/repositories/${name}/tags?page_size=100&ordering=last_updated`,
    );
    return results
        .filter((tag) => /^v?\d+\.\d+\.\d+$/.test(tag.name))
        .map((tag) => ({ version: tag.name.replace(/^v/, ''), date: tag.last_updated, verified: false }))
        .sort(newestFirst);
}

/** How to read a package's releases, latest first; GitHub has no public version data for containers without a token. */
const READERS: Partial<Record<Registry, (name: string) => Promise<Release[]>>> = {
    npm: npmReleases,
    docker: dockerReleases,
    jsr: jsrReleases,
};

/**
 * Releases by package page, latest first; a package whose registry fails or has no reader is left
 * out. Read once per render: the package list and the side logs share it.
 */
export const getReleases = cache(async (): Promise<Map<string, Release[]>> => {
    const releases = new Map<string, Release[]>();
    await Promise.all(PACKAGE_GROUPS.flatMap(({ registry, packages }) => packages.map(async ({ name, href }) => {
        try {
            const history = await READERS[registry]?.(name);
            if (history?.length) releases.set(href, history);
        } catch (error) {
            console.error(`Failed to load the ${registry} releases of ${name}:`, error);
        }
    })));
    return releases;
});
