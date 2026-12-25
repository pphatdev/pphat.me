import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { securityHeaders } from "./security-headers.mjs";

const isDev = process.env.NODE_ENV !== 'production';

// Preview builds (Workers Builds on any branch but master) read the API from
// NEXT_PUBLIC_APP_API_PREVIEW when it is set. NEXT_PUBLIC_* values are inlined
// at build time, so this has to be a build variable, not a wrangler `vars` entry.
const ciBranch = process.env.WORKERS_CI_BRANCH;
const isPreviewBuild = Boolean(ciBranch) && ciBranch !== 'master';
const previewApi = process.env.NEXT_PUBLIC_APP_API_PREVIEW || 'https://blog-api.pphatdev.workers.dev';

const nextConfig: NextConfig = {
    ...(isPreviewBuild && previewApi ? { env: { NEXT_PUBLIC_APP_API: previewApi } } : {}),
    allowedDevOrigins: ['127.0.0.1', '172.26.17.136'],
    poweredByHeader: false,
    // dev only: the nav rail now sits in the bottom-left corner, so keep Next's indicator out of its way
    devIndicators: { position: 'top-left' },
    async headers() {
        return [
            {
                source: '/:path*',
                headers: securityHeaders({ dev: isDev }),
            },
            {
                // Home renders per request, for which Next sends `no-store`; that also bars the page
                // from the back/forward cache. It holds nothing personal (the account menu loads in
                // the browser), so let browsers keep it and revalidate.
                source: '/',
                headers: [{ key: 'Cache-Control', value: 'private, no-cache, max-age=0, must-revalidate' }],
            },
        ];
    },
    // a page's Markdown twin, at the page's address plus .md (llmstxt.org)
    async rewrites() {
        return [
            { source: '/:page(about|contact|services).md', destination: '/:page/llms.txt' },
            { source: '/:section(posts|projects)/:slug.md', destination: '/:section/:slug/llms.txt' },
        ];
    },
    async redirects() {
        return [
            {
                // The API and older links call posts "articles"; posts live at /posts.
                // (/login is the blog's own reader sign-in, so it is no longer redirected.)
                source: '/articles/:path*',
                destination: '/posts/:path*',
                permanent: true,
            },
            {
                source: '/articles',
                destination: '/posts',
                permanent: true,
            },
            {
                // Feeds live at /blogs/{rss,atom}.xml and /projects/{rss,atom}.xml.
                // /feed.xml was the original blog feed; keep old subscribers working.
                source: '/:feed(feed|rss).xml',
                destination: '/blogs/rss.xml',
                permanent: true,
            },
            {
                source: '/atom.xml',
                destination: '/blogs/atom.xml',
                permanent: true,
            },
            {
                source: '/logos',
                destination: 'https://brand.pphat.dev',
                permanent: true,
            },
            {
                // The brand & logos sheet moved to its own site (the browser keeps any #anchor).
                source: '/brand',
                destination: 'https://brand.pphat.dev',
                permanent: true,
            },
            {
                source: '/brand/sitemap.xml',
                destination: 'https://brand.pphat.dev/sitemap.xml',
                permanent: true,
            },
            {
                source: '/brand.md',
                destination: 'https://brand.pphat.dev/llms.txt',
                permanent: true,
            },
            {
                source: '/brand/llms.txt',
                destination: 'https://brand.pphat.dev/llms.txt',
                permanent: true,
            },
            {
                source: '/assets/cover/og-brand.png',
                destination: 'https://brand.pphat.dev/assets/cover/og-brand.png',
                permanent: true,
            },
            {
                source: '/admin',
                destination: 'https://admin.pphat.me',
                permanent: true,
            },
        ];
    },
    images: {
        localPatterns: [
            {
                pathname: '/**',
                search: '',
            },
        ],
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'github.com',
            },
            {
                protocol: 'https',
                hostname: 'avatars.githubusercontent.com',
            },
            {
                // Post/project images hosted in the pphatdev/assets repo.
                protocol: 'https',
                hostname: 'raw.githubusercontent.com',
                pathname: '/pphatdev/**',
            },
            {
                protocol: 'https',
                hostname: 'pphat.me',
            },
        ],
    },
};


export default nextConfig;

// Gives `next dev` the Cloudflare bindings and .dev.vars. Only in dev: it
// starts a local Workers runtime (miniflare), which added ~15-20 s to every
// `next build` / `next start` and could fail CI builds with SQLITE_BUSY.
if (process.env.NODE_ENV === 'development') {
    initOpenNextCloudflareForDev();
}
