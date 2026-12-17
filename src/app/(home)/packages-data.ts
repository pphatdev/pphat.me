import { cache } from 'react';

export type Registry = 'npm' | 'github' | 'docker' | 'action' | 'jsr';

export interface Release {
    version: string;
    /** ISO date. */
    date: string;
    /** The release carries signed build provenance, as reported by its registry. */
    verified: boolean;
}

/** One registry's page for a package. */
export interface Listing {
    registry: Registry;
    /** The package's name on that registry. */
    id: string;
    href: string;
}

export interface Package {
    /** Its short name, the same on every registry. */
    name: string;
    description: string;
    listings: Listing[];
}

const npm = (id: string): Listing => ({ registry: 'npm', id, href: `https://www.npmjs.com/package/${id}` });
const jsr = (id: string): Listing => ({ registry: 'jsr', id, href: `https://jsr.io/${id}` });
const container = (id: string): Listing => ({ registry: 'github', id, href: `https://github.com/pphatdev/${id}/pkgs/container/${id}` });
const docker = (id: string): Listing => ({ registry: 'docker', id, href: `https://hub.docker.com/r/${id}` });
const action = (id: string): Listing => ({ registry: 'action', id, href: `https://github.com/marketplace/actions/${id}` });

/** Each registry's name, and what a release there is called when there is no version to show. */
export const REGISTRIES: Record<Registry, { label: string; kind: string }> = {
    npm: { label: 'npm', kind: 'npm package' },
    jsr: { label: 'jsr', kind: 'jsr package' },
    github: { label: 'github packages', kind: 'container' },
    docker: { label: 'docker hub', kind: 'docker image' },
    action: { label: 'github actions', kind: 'action' },
};

/** The published packages, in display order, each once. Versions come live from npm, Docker Hub and JSR. */
export const PACKAGES: Package[] = [
    {
        name: 'registry',
        description: 'CLI to download and manage custom UI components and icons in front-end projects.',
        listings: [npm('@pphatdev/registry')],
    },
    {
        name: 'format-datetime',
        description: 'Formats dates and times into localized strings, with custom patterns and Khmer numerals.',
        listings: [npm('@pphatdev/format-datetime'), jsr('@pphatdev/format-datetime')],
    },
    {
        name: 'github-stats',
        description: 'Dynamic SVG cards of GitHub user statistics for README files.',
        listings: [container('github-stats'), docker('pphatdev/github-stats')],
    },
    {
        name: 'opengeo-cambodia',
        description: 'Open API for Cambodia geography: provinces, districts, communes and villages.',
        listings: [container('opengeo-cambodia')],
    },
    {
        name: 'telegram-bot-alert-action',
        description: 'Sends build, deploy, release and CI status alerts to Telegram.',
        listings: [action('telegram-bot-alert-action')],
    },
    {
        name: 'currency-format',
        description: 'Formats numbers as currency with precision, thousands separator and symbol options.',
        listings: [jsr('@pphatdev/currency-format')],
    },
    {
        name: 'user-form-protection',
        description: 'Input validation and formatting for web forms: English, Khmer, numbers and Cambodian phone numbers.',
        listings: [jsr('@pphatdev/user-form-protection')],
    },
    {
        name: 'sessions',
        description: 'TypeScript helpers to set, get, update and clear browser session storage.',
        listings: [npm('@sophat/sessions')],
    },
    {
        name: 'cookies',
        description: 'Utility functions to set, get, update and remove browser cookies.',
        listings: [npm('@sophat/cookies')],
    },
    {
        name: 'sidebar',
        description: 'Sidebar UI built for Tailwind CSS.',
        listings: [npm('@sophat/sidebar')],
    },
];

/** Every registry page, in display order. */
export const LISTINGS = PACKAGES.flatMap(({ listings }) => listings);

/** The registries in use, in the order they first appear. */
export const REGISTRIES_USED = [...new Set(LISTINGS.map(({ registry }) => registry))];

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
    await Promise.all(LISTINGS.map(async ({ registry, id, href }) => {
        try {
            const history = await READERS[registry]?.(id);
            if (history?.length) releases.set(href, history);
        } catch (error) {
            console.error(`Failed to load the ${registry} releases of ${id}:`, error);
        }
    }));
    return releases;
});
