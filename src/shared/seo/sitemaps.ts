/**
 * The sitemaps: /sitemap-index.xml (in robots.txt) lists /sitemap.xml (every page),
 * /brand/sitemap.xml, /blogs/sitemap.xml and /projects/sitemap.xml. Built on request from
 * the API, not at deploy: the build has no API key, so files written there list no posts or projects.
 */
import { connection } from 'next/server';
import { upstream } from '@/app/api/lib/client';
import type { IArticle } from '@/shared/interfaces/articles';
import type { Project } from '@/shared/interfaces/projects';
import { parseApiDate } from './content';
import { BRAND_LOGO_PATHS, CORE_LOGO_PATHS } from './logos';
import { OG_IMAGES, SITE_URL } from './site';
import { absoluteUrl } from './structured-data';

interface Entry {
    path: string;
    /** Left out when unknown: a made-up date teaches crawlers to ignore them all. */
    updated?: Date | null;
    image?: string | null;
    images?: readonly (string | null | undefined)[];
}

/** The API's largest page. */
const PAGE_SIZE = 100;
const MAX_PAGES = 50;

/** Pages whose content is in the code. A new page goes here too. */
const PAGES: Entry[] = [
    { path: '/services' },
    { path: '/brand', image: OG_IMAGES.brand.url, images: BRAND_LOGO_PATHS },
    { path: '/about', image: OG_IMAGES.about.url, images: CORE_LOGO_PATHS },
    { path: '/contact', image: OG_IMAGES.contact.url },
];

const xml = (value: string) => value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** Every item of an API list, or an error: a partial list would tell crawlers the rest is gone. */
async function fetchAll<T>(path: string, tag: string): Promise<T[]> {
    const items: T[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
        const res = await upstream(`${path}${path.includes('?') ? '&' : '?'}limit=${PAGE_SIZE}&page=${page}`, { next: { tags: [tag], revalidate: 3600 } });
        if (!res.ok) throw new Error(`${path} returned ${res.status}`);
        const { data, pagination } = (await res.json()) as { data?: T[]; pagination?: { totalPages?: number } };
        if (!Array.isArray(data)) throw new Error(`${path} returned no list`);
        items.push(...data);
        if (!data.length || page >= (pagination?.totalPages ?? 1)) break;
    }
    return items;
}

const newest = (entries: Entry[]): Date | null => {
    const times = entries.map(({ updated }) => updated?.getTime() ?? 0);
    const latest = Math.max(0, ...times);
    return latest ? new Date(latest) : null;
};

/** The posts index, then every public post. */
async function postEntries(): Promise<Entry[]> {
    // only public posts, regardless of the API key's role
    const posts = (await fetchAll<IArticle>('/v1/api/articles?status=public', 'articles'))
        .filter((post) => post.published && post.slug)
        .map((post): Entry => ({
            path: `/posts/${encodeURIComponent(post.slug)}`,
            updated: parseApiDate(post.updatedAt) ?? parseApiDate(post.createdAt),
            image: post.thumbnail,
        }));
    return [{ path: '/posts', updated: newest(posts), image: OG_IMAGES.posts.url }, ...posts];
}

/** The projects index, then every published project. */
async function projectEntries(): Promise<Entry[]> {
    const projects = (await fetchAll<Project>('/v1/api/projects', 'projects'))
        .filter((project) => project.published && project.slug)
        .map((project): Entry => ({
            path: `/projects/${encodeURIComponent(project.slug)}`,
            updated: parseApiDate(project.updatedAt) ?? parseApiDate(project.createdAt),
            image: project.thumbnail,
        }));
    return [{ path: '/projects', updated: newest(projects), image: OG_IMAGES.projects.url }, ...projects];
}

/** The brand & logos sheet and every official primary + seasonal logo URL. */
async function brandEntries(): Promise<Entry[]> {
    return [{ path: '/brand', image: OG_IMAGES.brand.url, images: BRAND_LOGO_PATHS }];
}

async function allEntries(): Promise<Entry[]> {
    const [posts, projects] = await Promise.all([postEntries(), projectEntries()]);
    const listed = [...posts, ...projects];
    // the home page shows the latest of both
    return [{ path: '/', updated: newest(listed), image: OG_IMAGES.home.url, images: CORE_LOGO_PATHS }, ...PAGES, ...listed];
}

/** Every sitemap but the index, by its path. */
const SITEMAPS = {
    '/sitemap.xml': allEntries,
    '/brand/sitemap.xml': brandEntries,
    '/blogs/sitemap.xml': postEntries,
    '/projects/sitemap.xml': projectEntries,
};

function urlset(entries: Entry[]): string {
    const url = ({ path, updated, image, images }: Entry) => {
        const allImages = [
            ...new Set(
                [image, ...(images ?? [])]
                    .map((item) => item?.trim())
                    .filter((item): item is string => Boolean(item)),
            ),
        ];
        return [
            '  <url>',
            `    <loc>${xml(`${SITE_URL}${path}`)}</loc>`,
            updated ? `    <lastmod>${updated.toISOString()}</lastmod>` : '',
            ...allImages.map((img) => `    <image:image><image:loc>${xml(absoluteUrl(img))}</image:loc></image:image>`),
            '  </url>',
        ].filter(Boolean).join('\n');
    };

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
        ...entries.map(url),
        '</urlset>',
        '',
    ].join('\n');
}

function xmlResponse(body: string): Response {
    return new Response(body, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
        },
    });
}

/** A route handler for one sitemap. While the API fails it answers 503, so crawlers keep the copy they have. */
export function sitemapHandler(path: keyof typeof SITEMAPS) {
    return async function GET(): Promise<Response> {
        // never prerender: the build can't reach the API, and its 503 would be what gets served
        await connection();
        try {
            return xmlResponse(urlset(await SITEMAPS[path]()));
        } catch (error) {
            console.error(`Failed to build ${path}:`, error);
            return new Response('Sitemap temporarily unavailable', { status: 503, headers: { 'Retry-After': '300', 'Cache-Control': 'no-store' } });
        }
    };
}

export function sitemapIndex(): Response {
    return xmlResponse([
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...Object.keys(SITEMAPS).map((path) => `  <sitemap><loc>${xml(`${SITE_URL}${path}`)}</loc></sitemap>`),
        '</sitemapindex>',
        '',
    ].join('\n'));
}
