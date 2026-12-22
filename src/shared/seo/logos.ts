import { EVENT_LOGOS, type LogoEvent } from '@/shared/libs/event-logo';
import { ORG_LOGO, ORG_NAME, SITE_NAME } from './site';

export type LogoSurface = 'light' | 'dark' | 'adaptive';
export type LogoFormat = 'svg' | 'png';
export type LogoCategory = 'primary' | 'seasonal';

export interface BrandLogoAsset {
    /** Stable anchor ID on `/brand` and `@id` fragment in JSON-LD. */
    id: string;
    /** Concise human-readable title for headings and `ImageObject.name`. */
    name: string;
    /** Descriptive `alt` text for Google Images and screen readers. */
    alt: string;
    /** Detailed caption for `ImageObject.description` and `llms.txt`. */
    description: string;
    /** Public path under `public/` (canonical image URL path). */
    src: string;
    /** Suggested filename when downloaded via `<a download>`. */
    downloadName: string;
    format: LogoFormat;
    mimeType: 'image/svg+xml' | 'image/png';
    width: number;
    height: number;
    /** Intended background surface for optimal contrast. */
    surface: LogoSurface;
    category: LogoCategory;
    event?: LogoEvent;
    /** Marks the primary Organization logo representative of the brand. */
    representative?: boolean;
}

export interface SeasonalLogoFamily {
    event: Exclude<LogoEvent, 'default'>;
    title: string;
    khmerTitle?: string;
    schedule: string;
    story: string;
    light: BrandLogoAsset;
    dark: BrandLogoAsset;
}

export const BRAND_KEYWORDS = [
    'PPhat logo',
    'LEAT Sophat logo',
    'Leat Sophat logo',
    'លាត សុផាត',
    'លាត សុផាត logo',
    'PPhat Labs logo',
    'pphatdev logo',
    'pphat.me logo',
    'PPhat brand kit',
    'PPhat Khmer New Year logo',
    'PPhat Pchum Ben logo',
    'PPhat Bon Om Touk logo',
    'PPhat Water Festival logo',
    'PPhat Christmas logo',
    'Khmer Lo Sor logo',
    'ល+ស logo',
];

export const PRIMARY_LOGOS: readonly BrandLogoAsset[] = [
    {
        id: 'logo-default-light-svg',
        name: 'PPhat Primary Logo (Light Surface SVG)',
        alt: `${SITE_NAME} (PPhat) primary Khmer Lo Sor (ល+ស) brand logo — ល for លាត (LEAT) and ស for សុផាត (Sophat) — in dark ink for light backgrounds`,
        description: `Official vector SVG brand mark of ${SITE_NAME} (PPhat / ${ORG_NAME}), combining ល for លាត (LEAT, last name) in the upper-left teal accent (#005770) and ស for សុផាត (Sophat, first name) in dark ink (#020020) for light surfaces.`,
        src: EVENT_LOGOS.default.lightSrc,
        downloadName: 'pphat-logo-light.svg',
        format: 'svg',
        mimeType: 'image/svg+xml',
        width: 512,
        height: 512,
        surface: 'light',
        category: 'primary',
        event: 'default',
    },
    {
        id: 'logo-default-dark-svg',
        name: 'PPhat Primary Logo (Dark Surface SVG)',
        alt: `${SITE_NAME} (PPhat) primary Khmer Lo Sor (ល+ស) brand logo — ល for លាត (LEAT) and ស for សុផាត (Sophat) — in light ink for dark backgrounds`,
        description: `Official vector SVG brand mark of ${SITE_NAME} (PPhat / ${ORG_NAME}), combining ល for លាត (LEAT, last name) in neutral grey (#6e6e6e) and ស for សុផាត (Sophat, first name) in light ink (#e6e6e6) for dark surfaces.`,
        src: EVENT_LOGOS.default.darkSrc,
        downloadName: 'pphat-logo-dark.svg',
        format: 'svg',
        mimeType: 'image/svg+xml',
        width: 512,
        height: 512,
        surface: 'dark',
        category: 'primary',
        event: 'default',
    },
    {
        id: 'logo-transparent-light-png',
        name: 'PPhat Official Logo (Light Surface Transparent PNG)',
        alt: `${SITE_NAME} (PPhat / ${ORG_NAME}) official 512×512 transparent PNG Khmer Lo Sor (ល+ស) logo for light backgrounds`,
        description: `512×512 transparent-background raster PNG of the ${SITE_NAME} (PPhat / ${ORG_NAME}) Khmer Lo Sor (ល+ស) monogram — ល for លាត (LEAT, last name) and ស for សុផាត (Sophat, first name) — in dark ink for light surfaces and search engine rich results.`,
        src: ORG_LOGO.url,
        downloadName: 'pphat-logo-transparent-light-512.png',
        format: 'png',
        mimeType: 'image/png',
        width: ORG_LOGO.width,
        height: ORG_LOGO.height,
        surface: 'light',
        category: 'primary',
        representative: true,
    },
    {
        id: 'logo-transparent-dark-png',
        name: 'PPhat Official Logo (Dark Surface Transparent PNG)',
        alt: `${SITE_NAME} (PPhat / ${ORG_NAME}) official 512×512 transparent PNG Khmer Lo Sor (ល+ស) logo for dark backgrounds`,
        description: `512×512 transparent-background raster PNG of the ${SITE_NAME} (PPhat / ${ORG_NAME}) Khmer Lo Sor (ល+ស) monogram — ល for លាត (LEAT, last name) and ស for សុផាត (Sophat, first name) — in light ink for dark surfaces and dark-mode embeds.`,
        src: '/assets/logo/logo-transparent-dark-mode.png',
        downloadName: 'pphat-logo-transparent-dark-512.png',
        format: 'png',
        mimeType: 'image/png',
        width: 512,
        height: 512,
        surface: 'dark',
        category: 'primary',
    },
    {
        id: 'logo-dot-matrix-svg',
        name: 'PPhat Dot-Matrix ល+ស Brand Glyph (SVG)',
        alt: `${SITE_NAME} (PPhat) 16×12 dot-matrix Khmer Lo Sor (ល+ស) brand glyph SVG used in the wordmark`,
        description: `16×12 dot-matrix vector SVG sampling the Khmer Lo Sor (ល+ស) monogram — ល for លាត (LEAT, last name) and ស for សុផាត (Sophat, first name) — paired with ./PPHAT in Bitcount Grid Double across the site wordmark.`,
        src: '/logo/logo.svg',
        downloadName: 'pphat-glyph-dot-matrix.svg',
        format: 'svg',
        mimeType: 'image/svg+xml',
        width: 160,
        height: 120,
        surface: 'light',
        category: 'primary',
    },
    {
        id: 'logo-adaptive-svg',
        name: 'PPhat Adaptive Favicon & Brand Mark (SVG)',
        alt: `${SITE_NAME} (PPhat) adaptive prefers-color-scheme Khmer Lo Sor (ល+ស) SVG brand icon`,
        description: `512×512 adaptive SVG Khmer Lo Sor (ល+ស) brand icon of ${SITE_NAME} (PPhat) with embedded prefers-color-scheme CSS rules that automatically switch between light and dark ink.`,
        src: '/logo/light.svg',
        downloadName: 'pphat-logo-adaptive.svg',
        format: 'svg',
        mimeType: 'image/svg+xml',
        width: 512,
        height: 512,
        surface: 'adaptive',
        category: 'primary',
    },
    {
        id: 'logo-solid-ink-svg',
        name: 'PPhat Solid Dark-Ink Brand Mark (SVG)',
        alt: `${SITE_NAME} (PPhat) solid dark-ink Khmer Lo Sor (ល+ស) brand mark SVG with inline fill attributes`,
        description: `512×512 standalone SVG Khmer Lo Sor (ល+ស) brand mark of ${SITE_NAME} (PPhat) using static inline fill attributes (#020020 and #005770) for tools and renderers without CSS stylesheet support.`,
        src: '/logo/dark.svg',
        downloadName: 'pphat-logo-solid-ink.svg',
        format: 'svg',
        mimeType: 'image/svg+xml',
        width: 512,
        height: 512,
        surface: 'light',
        category: 'primary',
    },
] as const;

export const SEASONAL_LOGO_FAMILIES: readonly SeasonalLogoFamily[] = [
    {
        event: 'khmer-new-year',
        title: 'Khmer New Year',
        khmerTitle: 'សួស្តីឆ្នាំថ្មី',
        schedule: 'Apr 10 – Apr 18 · Asia/Phnom_Penh',
        story: 'Celebrates Moha Songkran (Cambodian New Year) with a glowing traditional Khmer star lantern (គោមផ្កាយ) and festive garlands suspended from the ល+ស mark.',
        light: {
            id: 'logo-khmer-new-year-light-svg',
            name: 'PPhat Khmer New Year Logo — សួស្តីឆ្នាំថ្មី (Light Surface SVG)',
            alt: `${SITE_NAME} (PPhat) Khmer New Year seasonal logo (សួស្តីឆ្នាំថ្មី) with traditional Cambodian star lantern for light backgrounds`,
            description: `Seasonal Khmer New Year (សួស្តីឆ្នាំថ្មី) SVG logo for ${SITE_NAME} (PPhat), pairing the dark-ink ល+ស mark with a glowing Khmer star lantern for light surfaces.`,
            src: EVENT_LOGOS['khmer-new-year'].lightSrc,
            downloadName: 'pphat-logo-khmer-new-year-light.svg',
            format: 'svg',
            mimeType: 'image/svg+xml',
            width: 512,
            height: 512,
            surface: 'light',
            category: 'seasonal',
            event: 'khmer-new-year',
        },
        dark: {
            id: 'logo-khmer-new-year-dark-svg',
            name: 'PPhat Khmer New Year Logo — សួស្តីឆ្នាំថ្មី (Dark Surface SVG)',
            alt: `${SITE_NAME} (PPhat) Khmer New Year seasonal logo (សួស្តីឆ្នាំថ្មី) with glowing Cambodian star lantern for dark backgrounds`,
            description: `Seasonal Khmer New Year (សួស្តីឆ្នាំថ្មី) SVG logo for ${SITE_NAME} (PPhat), pairing the light-ink ល+ស mark with a glowing Khmer star lantern for dark surfaces.`,
            src: EVENT_LOGOS['khmer-new-year'].darkSrc,
            downloadName: 'pphat-logo-khmer-new-year-dark.svg',
            format: 'svg',
            mimeType: 'image/svg+xml',
            width: 512,
            height: 512,
            surface: 'dark',
            category: 'seasonal',
            event: 'khmer-new-year',
        },
    },
    {
        event: 'pchum-ben',
        title: 'Pchum Ben Festival',
        khmerTitle: 'បុណ្យភ្ជុំបិណ្ឌ',
        schedule: 'Kan Ben 1 – Pchum Ben (Sep–Oct lunar) · Asia/Phnom_Penh',
        story: 'Honours Cambodia’s 15-day ancestor festival with a golden Khmer pagoda roofline, lotus offerings, and warm dawn candlelight behind the ល+ស mark.',
        light: {
            id: 'logo-pchum-ben-light-svg',
            name: 'PPhat Pchum Ben Festival Logo — បុណ្យភ្ជុំបិណ្ឌ (Light Surface SVG)',
            alt: `${SITE_NAME} (PPhat) Pchum Ben Festival seasonal logo (បុណ្យភ្ជុំបិណ្ឌ) with Khmer pagoda and golden dawn aura for light backgrounds`,
            description: `Seasonal Pchum Ben Festival (បុណ្យភ្ជុំបិណ្ឌ) SVG logo for ${SITE_NAME} (PPhat), featuring a Khmer pagoda roof, lotus motifs, and warm dawn light on the dark-ink ល+ស mark.`,
            src: EVENT_LOGOS['pchum-ben'].lightSrc,
            downloadName: 'pphat-logo-pchum-ben-light.svg',
            format: 'svg',
            mimeType: 'image/svg+xml',
            width: 512,
            height: 512,
            surface: 'light',
            category: 'seasonal',
            event: 'pchum-ben',
        },
        dark: {
            id: 'logo-pchum-ben-dark-svg',
            name: 'PPhat Pchum Ben Festival Logo — បុណ្យភ្ជុំបិណ្ឌ (Dark Surface SVG)',
            alt: `${SITE_NAME} (PPhat) Pchum Ben Festival seasonal logo (បុណ្យភ្ជុំបិណ្ឌ) with Khmer pagoda and candlelight aura for dark backgrounds`,
            description: `Seasonal Pchum Ben Festival (បុណ្យភ្ជុំបិណ្ឌ) SVG logo for ${SITE_NAME} (PPhat), featuring a Khmer pagoda roof, lotus motifs, and warm candlelight on the light-ink ល+ស mark.`,
            src: EVENT_LOGOS['pchum-ben'].darkSrc,
            downloadName: 'pphat-logo-pchum-ben-dark.svg',
            format: 'svg',
            mimeType: 'image/svg+xml',
            width: 512,
            height: 512,
            surface: 'dark',
            category: 'seasonal',
            event: 'pchum-ben',
        },
    },
    {
        event: 'om-touk',
        title: 'Bon Om Touk Water Festival',
        khmerTitle: 'បុណ្យអុំទូក',
        schedule: 'Kadeuk Full Moon (Oct–Nov lunar) · Asia/Phnom_Penh',
        story: 'Marks Cambodia’s Royal Water Festival (បុណ្យអុំទូក បណ្តែតប្រទីប និងសំពះព្រះខែ អកអំបុក) with a Kadeuk full moon, river ripples, and racing dragon-boat prow across the ល+ស mark.',
        light: {
            id: 'logo-om-touk-light-svg',
            name: 'PPhat Bon Om Touk Water Festival Logo — បុណ្យអុំទូក (Light Surface SVG)',
            alt: `${SITE_NAME} (PPhat) Bon Om Touk Cambodian Water Festival seasonal logo (បុណ្យអុំទូក) with full moon and racing boat for light backgrounds`,
            description: `Seasonal Bon Om Touk Water Festival (បុណ្យអុំទូក) SVG logo for ${SITE_NAME} (PPhat), illustrating a Kadeuk full moon and traditional Khmer racing boat on the dark-ink ល+ស mark.`,
            src: EVENT_LOGOS['om-touk'].lightSrc,
            downloadName: 'pphat-logo-om-touk-light.svg',
            format: 'svg',
            mimeType: 'image/svg+xml',
            width: 512,
            height: 512,
            surface: 'light',
            category: 'seasonal',
            event: 'om-touk',
        },
        dark: {
            id: 'logo-om-touk-dark-svg',
            name: 'PPhat Bon Om Touk Water Festival Logo — បុណ្យអុំទូក (Dark Surface SVG)',
            alt: `${SITE_NAME} (PPhat) Bon Om Touk Cambodian Water Festival seasonal logo (បុណ្យអុំទូក) with glowing full moon and racing boat for dark backgrounds`,
            description: `Seasonal Bon Om Touk Water Festival (បុណ្យអុំទូក) SVG logo for ${SITE_NAME} (PPhat), illustrating a glowing Kadeuk full moon and traditional Khmer racing boat on the light-ink ល+ស mark.`,
            src: EVENT_LOGOS['om-touk'].darkSrc,
            downloadName: 'pphat-logo-om-touk-dark.svg',
            format: 'svg',
            mimeType: 'image/svg+xml',
            width: 512,
            height: 512,
            surface: 'dark',
            category: 'seasonal',
            event: 'om-touk',
        },
    },
    {
        event: 'christmas',
        title: 'Merry Christmas',
        schedule: 'Dec 01 – Dec 26 · Asia/Phnom_Penh',
        story: 'Dresses the upper hook of the ល+ស mark in a festive red-and-white Santa cap for December.',
        light: {
            id: 'logo-christmas-light-svg',
            name: 'PPhat Merry Christmas Logo (Light Surface SVG)',
            alt: `${SITE_NAME} (PPhat) Merry Christmas seasonal logo with Santa hat on the ល+ស mark for light backgrounds`,
            description: `Seasonal Christmas SVG logo for ${SITE_NAME} (PPhat), placing a festive red Santa cap over the dark-ink ល+ស brand mark for light surfaces.`,
            src: EVENT_LOGOS.christmas.lightSrc,
            downloadName: 'pphat-logo-christmas-light.svg',
            format: 'svg',
            mimeType: 'image/svg+xml',
            width: 512,
            height: 512,
            surface: 'light',
            category: 'seasonal',
            event: 'christmas',
        },
        dark: {
            id: 'logo-christmas-dark-svg',
            name: 'PPhat Merry Christmas Logo (Dark Surface SVG)',
            alt: `${SITE_NAME} (PPhat) Merry Christmas seasonal logo with Santa hat on the ល+ស mark for dark backgrounds`,
            description: `Seasonal Christmas SVG logo for ${SITE_NAME} (PPhat), placing a festive red Santa cap over the light-ink ល+ស brand mark for dark surfaces.`,
            src: EVENT_LOGOS.christmas.darkSrc,
            downloadName: 'pphat-logo-christmas-dark.svg',
            format: 'svg',
            mimeType: 'image/svg+xml',
            width: 512,
            height: 512,
            surface: 'dark',
            category: 'seasonal',
            event: 'christmas',
        },
    },
] as const;

export const SEASONAL_LOGOS: readonly BrandLogoAsset[] = SEASONAL_LOGO_FAMILIES.flatMap(
    (family) => [family.light, family.dark],
);

/** Every official PPhat brand and seasonal event logo asset (15 files total). */
export const BRAND_LOGOS: readonly BrandLogoAsset[] = [
    ...PRIMARY_LOGOS,
    ...SEASONAL_LOGOS,
];

/** Canonical relative paths for every PPhat brand and seasonal logo (for XML image sitemaps). */
export const BRAND_LOGO_PATHS: readonly string[] = BRAND_LOGOS.map((logo) => logo.src);

/** Core default brand logo paths attached to `/` and `/about` in `/sitemap.xml`. */
export const CORE_LOGO_PATHS: readonly string[] = [
    ORG_LOGO.url,
    '/assets/logo/logo-transparent-dark-mode.png',
    EVENT_LOGOS.default.lightSrc,
    EVENT_LOGOS.default.darkSrc,
    '/logo/logo.svg',
];
