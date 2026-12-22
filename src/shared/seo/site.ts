import { appName } from '@/shared/data';

/**
 * Canonical site settings used for metadata, robots.txt, structured data and
 * the sitemap. Always the production domain, never the request host, so
 * preview deployments (*.pages.dev / *.workers.dev) don't advertise themselves as canonical.
 *
 * NEXT_PUBLIC_SITE_URL can override it (e.g. for a staging domain).
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://pphat.me').replace(/\/$/, '');

export const SITE_NAME = appName;

export const SITE_EMAIL = 'info.sophat@gmail.com';

export const SITE_TITLE = `${appName} | Senior Front-end Developer & UI/UX Designer`;

export const SITE_DESCRIPTION =
    'Portfolio and blog of LEAT Sophat (PPhat), a Senior Front-end Developer and UI/UX Designer from Phnom Penh, Cambodia. Projects, articles, and experience in React, Next.js, TypeScript, and Tailwind CSS.';

export const SITE_KEYWORDS = [
    'LEAT Sophat',
    'Leat Sophat',
    'PPhat',
    'pphatdev',
    'Front-end Developer',
    'UI/UX Designer',
    'Cambodia',
    'Phnom Penh',
    'React',
    'Next.js',
    'TypeScript',
    'Tailwind CSS',
    'Portfolio',
    'Blog',
];

export interface OgImageMeta {
    url: string;
    width: number;
    height: number;
    type?: string;
    alt: string;
}

/** Standard 1200×630 (1.91:1) v2.0 blueprint social preview cards per section. */
export const OG_IMAGES = {
    home: {
        url: '/assets/cover/og-home.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: `${appName} — Senior Front-end Developer & UI/UX Designer`,
    },
    posts: {
        url: '/assets/cover/og-posts.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: `Journal & Notes by ${appName} — React, Next.js, TypeScript & UI/UX`,
    },
    projects: {
        url: '/assets/cover/og-projects.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: `Projects & Case Studies by ${appName}`,
    },
    about: {
        url: '/assets/cover/og-about.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: `About ${appName} (PPhat) — Front-end Developer & UI/UX Designer in Phnom Penh`,
    },
    brand: {
        url: '/assets/cover/og-brand.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: `Brand & Logos by ${appName} (PPhat) — Khmer Lo Sor (ល+ស) marks & Cambodia seasonal event logos`,
    },
    contact: {
        url: '/assets/cover/og-contact.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: `Contact ${appName} — Open for projects and collaboration`,
    },
} as const satisfies Record<string, OgImageMeta>;

/** Default social preview image (1200×630 blueprint cover). */
export const SITE_OG_IMAGE: OgImageMeta = OG_IMAGES.home;

export const SOCIAL_PROFILES = [
    'https://github.com/pphatdev',
    'https://www.linkedin.com/in/pphatdev',
    'https://x.com/pphatdev',
];

export const ORG_NAME = 'PPhat Labs';

export const ORG_ALTERNATE_NAMES = ["PPhat's Labs", 'pphatlabs'];

export const ORG_DESCRIPTION =
    'Independent front-end engineering, UI/UX design, and open-source software studio founded by LEAT Sophat in Phnom Penh, Cambodia.';

/** 512×512 dark mark on transparent background: meets Google's ≥112×112 and light-background logo guidelines. */
export const ORG_LOGO = {
    url: '/assets/logo/logo-transparent-light-mode.png',
    width: 512,
    height: 512,
} as const;

export const ORG_SOCIAL_PROFILES = [
    'https://github.com/pphatlabs',
];

export const TWITTER_HANDLE = '@pphatdev';

/**
 * Shared Open Graph fields. A page's `openGraph` replaces the layout's object
 * entirely (no deep merge), so pages spread this and override title/description/url/images.
 */
export const openGraphBase = {
    type: 'website' as const,
    locale: 'en_US',
    siteName: SITE_NAME,
    images: [SITE_OG_IMAGE],
};

/**
 * Shared Twitter/X card fields. Like `openGraph`, a page's `twitter` replaces the
 * layout's object wholesale, so pages spread this to keep `site` and `creator` intact.
 */
export const twitterBase = {
    card: 'summary_large_image' as const,
    site: TWITTER_HANDLE,
    creator: TWITTER_HANDLE,
};

/** Resolve a post/project thumbnail URL for OG/Twitter, falling back to a section cover. */
export function resolveSocialImage(
    thumbnail: string | null | undefined,
    alt: string,
    fallback: OgImageMeta = SITE_OG_IMAGE,
): { og: { url: string; alt: string; width?: number; height?: number; type?: string }; twitter: { url: string; alt: string } } {
    const trimmed = thumbnail?.trim();
    if (!trimmed) {
        return {
            og: { ...fallback, alt: alt || fallback.alt },
            twitter: { url: fallback.url, alt: alt || fallback.alt },
        };
    }
    return {
        og: { url: trimmed, alt },
        twitter: { url: trimmed, alt },
    };
}
