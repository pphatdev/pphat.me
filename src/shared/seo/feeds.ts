/**
 * RSS 2.0 and Atom 1.0 feeds for the blog and projects, served at
 * /blogs/{rss,atom}.xml and /projects/{rss,atom}.xml and advertised site-wide
 * via <link rel="alternate"> in seo/head.tsx.
 */
import { upstream } from '@/app/api/lib/client';
import type { IArticle } from '@/shared/interfaces/articles';
import type { Project } from '@/shared/interfaces/projects';
import { parseApiDate, publishedAt } from './content';
import { canonicalAuthor, postAuthors } from '@/shared/libs/author';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from './site';
import { absoluteUrl } from './structured-data';

const FEED_SIZE = 50;

interface FeedEntry {
    title: string;
    url: string;
    published: Date | null;
    updated: Date | null;
    author: string;
    summary?: string;
    categories: string[];
    image?: string;
}

interface Feed {
    title: string;
    description: string;
    /** HTML page the feed mirrors. */
    homeUrl: string;
    rssUrl: string;
    atomUrl: string;
    entries: FeedEntry[];
}

export type FeedSource = () => Promise<Feed | null>;

function xml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

/** Newest first; undated entries last. */
function byDateDesc(a: FeedEntry, b: FeedEntry): number {
    return (b.published?.getTime() ?? 0) - (a.published?.getTime() ?? 0);
}

/** Most recent change across the feed, for <lastBuildDate> / <updated>. */
function lastUpdated(entries: FeedEntry[]): Date {
    const times = entries.map((e) => (e.updated ?? e.published)?.getTime() ?? 0);
    const latest = Math.max(0, ...times);
    return latest ? new Date(latest) : new Date();
}

async function fetchList<T>(path: string): Promise<T[] | null> {
    const res = await upstream(path);
    if (!res.ok) return null;
    const { data } = (await res.json()) as { data?: T[] };
    return Array.isArray(data) ? data : [];
}

export const blogFeed: FeedSource = async () => {
    // Only public posts, regardless of the API key's role.
    const posts = await fetchList<IArticle>(`/v1/api/articles?status=public&limit=${FEED_SIZE}`);
    if (!posts) return null;
    return {
        title: `${SITE_NAME} Blog`,
        description: SITE_DESCRIPTION,
        homeUrl: `${SITE_URL}/posts`,
        rssUrl: `${SITE_URL}/blogs/rss.xml`,
        atomUrl: `${SITE_URL}/blogs/atom.xml`,
        entries: posts
            .filter((p) => p.published && p.slug)
            .map((p) => ({
                title: p.title,
                url: `${SITE_URL}/posts/${encodeURIComponent(p.slug)}`,
                published: parseApiDate(publishedAt(p)),
                updated: parseApiDate(p.updatedAt),
                author: postAuthors(p)[0]?.name || SITE_NAME,
                summary: p.description || undefined,
                categories: (p.tags ?? []).map((t) => t.tag),
                image: p.thumbnail ? absoluteUrl(p.thumbnail) : undefined,
            }))
            .sort(byDateDesc),
    };
};

export const projectFeed: FeedSource = async () => {
    const projects = await fetchList<Project>(`/v1/api/projects?limit=${FEED_SIZE}`);
    if (!projects) return null;
    return {
        title: `${SITE_NAME} Projects`,
        description: `Projects built by ${SITE_NAME}.`,
        homeUrl: `${SITE_URL}/projects`,
        rssUrl: `${SITE_URL}/projects/rss.xml`,
        atomUrl: `${SITE_URL}/projects/atom.xml`,
        entries: projects
            .filter((p) => p.published && p.slug)
            .map((p) => ({
                title: p.title,
                url: `${SITE_URL}/projects/${encodeURIComponent(p.slug)}`,
                published: parseApiDate(p.createdAt),
                updated: parseApiDate(p.updatedAt),
                author: (p.contributors?.[0] && canonicalAuthor(p.contributors[0]).name) || SITE_NAME,
                summary: p.description || undefined,
                categories: (p.tags ?? []).map((t) => t.tag),
                image: p.thumbnail ? absoluteUrl(p.thumbnail) : undefined,
            }))
            .sort(byDateDesc),
    };
};

function rss(feed: Feed): string {
    const item = (e: FeedEntry) => [
        '    <item>',
        `      <title>${xml(e.title)}</title>`,
        `      <link>${xml(e.url)}</link>`,
        `      <guid isPermaLink="true">${xml(e.url)}</guid>`,
        e.published ? `      <pubDate>${e.published.toUTCString()}</pubDate>` : '',
        `      <dc:creator>${xml(e.author)}</dc:creator>`,
        e.summary ? `      <description>${xml(e.summary)}</description>` : '',
        ...e.categories.map((c) => `      <category>${xml(c)}</category>`),
        e.image ? `      <media:content url="${xml(e.image)}" medium="image" />` : '',
        '    </item>',
    ].filter(Boolean).join('\n');

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">',
        '  <channel>',
        `    <title>${xml(feed.title)}</title>`,
        `    <link>${xml(feed.homeUrl)}</link>`,
        `    <atom:link href="${xml(feed.rssUrl)}" rel="self" type="application/rss+xml" />`,
        `    <description>${xml(feed.description)}</description>`,
        '    <language>en</language>',
        `    <lastBuildDate>${lastUpdated(feed.entries).toUTCString()}</lastBuildDate>`,
        ...feed.entries.map(item),
        '  </channel>',
        '</rss>',
        '',
    ].join('\n');
}

function atom(feed: Feed): string {
    const fallback = lastUpdated(feed.entries);
    const entry = (e: FeedEntry) => [
        '  <entry>',
        `    <title>${xml(e.title)}</title>`,
        `    <link rel="alternate" type="text/html" href="${xml(e.url)}" />`,
        `    <id>${xml(e.url)}</id>`,
        e.published ? `    <published>${e.published.toISOString()}</published>` : '',
        // <updated> is required on every Atom entry.
        `    <updated>${(e.updated ?? e.published ?? fallback).toISOString()}</updated>`,
        `    <author><name>${xml(e.author)}</name></author>`,
        e.summary ? `    <summary>${xml(e.summary)}</summary>` : '',
        ...e.categories.map((c) => `    <category term="${xml(c)}" />`),
        e.image ? `    <media:content url="${xml(e.image)}" medium="image" />` : '',
        '  </entry>',
    ].filter(Boolean).join('\n');

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" xml:lang="en">',
        `  <title>${xml(feed.title)}</title>`,
        `  <subtitle>${xml(feed.description)}</subtitle>`,
        `  <id>${xml(feed.homeUrl)}</id>`,
        `  <link rel="self" type="application/atom+xml" href="${xml(feed.atomUrl)}" />`,
        `  <link rel="alternate" type="text/html" href="${xml(feed.homeUrl)}" />`,
        `  <updated>${fallback.toISOString()}</updated>`,
        `  <author><name>${xml(SITE_NAME)}</name><uri>${xml(SITE_URL)}</uri></author>`,
        ...feed.entries.map(entry),
        '</feed>',
        '',
    ].join('\n');
}

const FORMATS = {
    rss: { render: rss, contentType: 'application/rss+xml; charset=utf-8' },
    atom: { render: atom, contentType: 'application/atom+xml; charset=utf-8' },
} as const;

/** Build a route handler that serves `source` in the given feed format. */
export function feedHandler(source: FeedSource, format: keyof typeof FORMATS) {
    return async function GET(): Promise<Response> {
        const feed = await source();
        if (!feed) {
            return new Response('Feed temporarily unavailable', { status: 503, headers: { 'Retry-After': '300' } });
        }
        const { render, contentType } = FORMATS[format];
        return new Response(render(feed), {
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
            },
        });
    };
}
