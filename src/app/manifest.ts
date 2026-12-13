import type { MetadataRoute } from 'next/types';
import { appName } from '@/shared/data';
import { OG_IMAGES, SITE_DESCRIPTION } from '@/shared/seo/site';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: appName,
        short_name: 'PPhat',
        description: SITE_DESCRIPTION,
        start_url: '/',
        id: '/',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'fullscreen', 'minimal-ui'],
        background_color: '#0c1014',
        theme_color: '#097d5b',
        orientation: 'any',
        scope: '/',
        lang: 'en-US',
        dir: 'ltr',
        categories: ['personal', 'portfolio', 'blog', 'web development', 'programming', 'software engineering'],
        prefer_related_applications: false,
        related_applications: [],
        icons: [
            { src: '/logo/light.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
            { src: '/assets/icons/favicon-16x16.png', sizes: '16x16', type: 'image/png', purpose: 'any' },
            { src: '/assets/icons/favicon-32x32.png', sizes: '32x32', type: 'image/png', purpose: 'any' },
            { src: '/assets/icons/favicon.ico', sizes: '48x48', type: 'image/x-icon', purpose: 'any' },
            { src: '/assets/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
            { src: '/assets/icons/android-chrome-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/assets/icons/android-chrome-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
        screenshots: [
            { src: OG_IMAGES.home.url, sizes: '1200x630', type: 'image/png', form_factor: 'wide', label: 'pphat.me — Portfolio & Journal' },
            { src: OG_IMAGES.projects.url, sizes: '1200x630', type: 'image/png', form_factor: 'wide', label: 'pphat.me — Projects & Case Studies' },
            { src: OG_IMAGES.posts.url, sizes: '1200x630', type: 'image/png', form_factor: 'wide', label: 'pphat.me — Engineering Journal' },
        ],
    };
}
