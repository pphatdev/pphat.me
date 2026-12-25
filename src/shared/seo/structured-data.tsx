import { appName, appPositions } from '@/shared/data';
import {
    OG_IMAGES,
    ORG_ALTERNATE_NAMES,
    ORG_DESCRIPTION,
    ORG_LOGO,
    ORG_NAME,
    ORG_SOCIAL_PROFILES,
    SITE_DESCRIPTION,
    SITE_EMAIL,
    SITE_TITLE,
    SITE_URL,
    SOCIAL_PROFILES,
} from './site';
import { isoDate, publishedAt } from './content';
import { coverImages } from './covers';
import { authorHref, canonicalAuthor, isSiteOwner, postAuthors, type AuthorLike } from '@/shared/libs/author';
import { BRAND_LOGOS, type BrandLogoAsset } from './logos';

/**
 * The site's owner, named and linked wherever they are referenced: Google reads an author's name and
 * profile page from the article itself. The `@id` ties it to the full Person in SiteStructuredData.
 */
const OWNER = { '@type': 'Person', '@id': `${SITE_URL}/#person`, name: appName, url: `${SITE_URL}/about` };

/** Google image-license metadata shared by every logo ImageObject; Search Console warns when any field is missing. */
const LOGO_RIGHTS = {
    creator: OWNER,
    creditText: `${appName} (PPhat)`,
    copyrightNotice: `© ${appName} (${ORG_NAME})`,
    license: `${SITE_URL}/brand#usage`,
    acquireLicensePage: `${SITE_URL}/contact`,
};

/**
 * The publishing organization, named and given its logo wherever it is referenced as publisher.
 * The `@id` ties it to the full Organization on the home page (per Google's Organization guide).
 */
const ORG = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: ORG_NAME,
    url: SITE_URL,
    logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}${ORG_LOGO.url}`,
        contentUrl: `${SITE_URL}${ORG_LOGO.url}`,
        caption: `${ORG_NAME} (${appName}) official logo`,
        width: ORG_LOGO.width,
        height: ORG_LOGO.height,
        ...LOGO_RIGHTS,
    },
};

/** Everyone credited, one Person each; the owner alone when nobody is. */
function people(credited: AuthorLike[]) {
    if (!credited.length) return [OWNER];
    return credited.map((person) => {
        if (isSiteOwner(person)) return OWNER;
        return { '@type': 'Person', name: person.name, url: authorHref(person) ?? undefined };
    });
}

const KHMER_RE = /[\u1780-\u17FF]/;

/**
 * Site-wide JSON-LD: who the site is about (Person) and the site itself
 * (WebSite + SearchAction). Helps search engines build rich author & sitelinks data.
 */
export function SiteStructuredData() {
    const graph = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                ...OWNER,
                alternateName: ['Leat Sophat', 'PPhat', 'pphatdev'],
                email: `mailto:${SITE_EMAIL}`,
                description: SITE_DESCRIPTION,
                image: {
                    '@type': 'ImageObject',
                    url: `${SITE_URL}/assets/gallery/WEBP/IMG_1915.webp`,
                    width: 1110,
                    height: 1110,
                },
                jobTitle: appPositions[0].replace(/\.$/, ''),
                worksFor: {
                    '@type': 'Organization',
                    name: 'TURBOTECH',
                    url: 'https://turbotech.com.kh/',
                },
                affiliation: { '@id': ORG['@id'] },
                knowsAbout: [
                    'Front-end Development',
                    'UI/UX Design',
                    'React',
                    'Next.js',
                    'TypeScript',
                    'Tailwind CSS',
                    'Laravel',
                    'Design Systems',
                    'Web Performance',
                ],
                address: {
                    '@type': 'PostalAddress',
                    addressLocality: 'Phnom Penh',
                    addressCountry: 'KH',
                },
                sameAs: SOCIAL_PROFILES,
            },
            {
                '@type': 'WebSite',
                '@id': `${SITE_URL}/#website`,
                url: SITE_URL,
                name: appName,
                alternateName: ['pphat.me', 'PPhat', ORG_NAME],
                description: SITE_DESCRIPTION,
                inLanguage: ['en', 'km'],
                publisher: ORG,
                potentialAction: {
                    '@type': 'SearchAction',
                    target: {
                        '@type': 'EntryPoint',
                        urlTemplate: `${SITE_URL}/posts?q={search_term_string}`,
                    },
                    'query-input': 'required name=search_term_string',
                },
            },
        ],
    };

    return <JsonLd data={graph} />;
}

/**
 * Class names shared by page markup and `SpeakableSpecification.cssSelector`, so selectors
 * stay pinned to visible headline/summary blocks (~20–30s of spoken text).
 */
export const SPEAKABLE = {
    headline: 'speakable-headline',
    summary: 'speakable-summary',
} as const;

/**
 * SpeakableSpecification (Google Beta): only attach to `Article` (incl. `BlogPosting`) or
 * `WebPage` subtypes, targeting concise, visible headline/summary elements.
 */
function speakable(cssSelector: string[]) {
    return {
        '@type': 'SpeakableSpecification',
        cssSelector,
    };
}

function organizationNode() {
    return {
        ...ORG,
        alternateName: ORG_ALTERNATE_NAMES,
        description: ORG_DESCRIPTION,
        image: {
            '@type': 'ImageObject',
            url: `${SITE_URL}${OG_IMAGES.home.url}`,
            width: OG_IMAGES.home.width,
            height: OG_IMAGES.home.height,
        },
        email: SITE_EMAIL,
        founder: OWNER,
        address: {
            '@type': 'PostalAddress',
            addressLocality: 'Phnom Penh',
            addressCountry: 'KH',
        },
        contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            email: SITE_EMAIL,
            url: `${SITE_URL}/contact`,
            availableLanguage: ['English', 'Khmer'],
        },
        sameAs: ORG_SOCIAL_PROFILES,
    };
}

/**
 * Full Organization JSON-LD for the home page, following Google's Organization guide:
 * placed once on `/` rather than every page, and linked from site-wide publisher references via `@id`.
 */
export function organizationStructuredData() {
    return {
        '@context': 'https://schema.org',
        ...organizationNode(),
    };
}

/** Home page JSON-LD: full Organization + WebPage with Speakable targeting the hero intro. */
export function homeStructuredData() {
    return {
        '@context': 'https://schema.org',
        '@graph': [
            organizationNode(),
            {
                '@type': 'WebPage',
                '@id': `${SITE_URL}/#webpage`,
                url: SITE_URL,
                name: SITE_TITLE,
                description: SITE_DESCRIPTION,
                inLanguage: 'en',
                isPartOf: { '@id': `${SITE_URL}/#website` },
                about: { '@id': OWNER['@id'] },
                publisher: { '@id': ORG['@id'] },
                primaryImageOfPage: `${SITE_URL}${OG_IMAGES.home.url}`,
                speakable: speakable([`.${SPEAKABLE.summary}`]),
            },
        ],
    };
}

/** Render any JSON-LD object; "<" is escaped so content can't close the tag. */
export function JsonLd({ data }: { data: object }) {
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
        />
    );
}

/** Resolve a possibly relative URL against the canonical site. */
export function absoluteUrl(value: string): string {
    try {
        return new URL(value, `${SITE_URL}/`).toString();
    } catch {
        return SITE_URL;
    }
}

function breadcrumbs(items: { name: string; url: string }[]) {
    return {
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: item.name,
            item: item.url,
        })),
    };
}

interface PostLike {
    title: string;
    slug: string;
    description?: string | null;
    thumbnail?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
    content?: string | null;
    tags?: { tag: string }[] | null;
    publishAt?: string | null;
    authors?: AuthorLike[] | null;
    owner?: { id?: string; name: string | null; avatar?: string | null } | null;
    contributors?: { id: string; name: string | null; avatar: string | null }[] | null;
    stats?: { readingMins?: number } | null;
}

/**
 * BlogPosting + BreadcrumbList for a post page. Lets search engines show the
 * headline, date, author, cover image, language and Home › Blog › Post trail.
 */
export function postStructuredData(post: PostLike, keywords: string[]) {
    const url = `${SITE_URL}/posts/${encodeURIComponent(post.slug)}`;
    const imageUrl = absoluteUrl(post.thumbnail?.trim() || OG_IMAGES.posts.url);
    // the same people the page credits, see Credits
    const contributors = (post.contributors ?? [])
        .filter((c) => c.name && c.id !== post.owner?.id)
        .map((c) => ({ name: c.name as string, avatarUrl: c.avatar }));
    const published = isoDate(publishedAt(post));
    const words = post.content ? post.content.trim().split(/\s+/).filter(Boolean).length : undefined;
    const inLanguage = KHMER_RE.test(post.title) ? 'km' : 'en';

    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'BlogPosting',
                '@id': `${url}#article`,
                mainEntityOfPage: { '@type': 'WebPage', '@id': url },
                url,
                headline: post.title,
                description: post.description || undefined,
                image: [imageUrl, ...coverImages(post)],
                thumbnailUrl: imageUrl,
                datePublished: published,
                dateModified: isoDate(post.updatedAt) ?? published,
                author: people(postAuthors(post)),
                contributor: contributors.length ? people(contributors) : undefined,
                publisher: ORG,
                isPartOf: { '@id': `${SITE_URL}/#website` },
                inLanguage,
                keywords: keywords.length ? keywords.join(', ') : undefined,
                articleSection: post.tags?.[0]?.tag || undefined,
                wordCount: words,
                timeRequired: post.stats?.readingMins ? `PT${post.stats.readingMins}M` : undefined,
                speakable: speakable([
                    `.${SPEAKABLE.headline}`,
                    ...(post.description?.trim() ? [`.${SPEAKABLE.summary}`] : []),
                ]),
            },
            breadcrumbs([
                { name: 'Home', url: SITE_URL },
                { name: 'Blog', url: `${SITE_URL}/posts` },
                { name: post.title, url },
            ]),
        ],
    };
}

interface ProjectLike {
    title: string;
    slug: string;
    description?: string | null;
    thumbnail?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
    contributors?: AuthorLike[] | null;
    details?: {
        repoUrl?: string | null;
        demoUrl?: string | null;
        techStack?: string[] | null;
    } | null;
}

/**
 * SoftwareSourceCode / CreativeWork + BreadcrumbList for a project case-study page.
 */
export function projectStructuredData(project: ProjectLike, keywords: string[]) {
    const url = `${SITE_URL}/projects/${encodeURIComponent(project.slug)}`;
    const imageUrl = absoluteUrl(project.thumbnail?.trim() || OG_IMAGES.projects.url);
    const authors = people((project.contributors ?? []).map(canonicalAuthor));
    const hasRepo = Boolean(project.details?.repoUrl && /^https?:\/\//i.test(project.details.repoUrl));
    const demoUrl = project.details?.demoUrl && /^https?:\/\//i.test(project.details.demoUrl)
        ? project.details.demoUrl
        : undefined;
    const techStack = project.details?.techStack?.filter(Boolean) ?? [];

    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': hasRepo ? 'SoftwareSourceCode' : 'CreativeWork',
                '@id': `${url}#project`,
                mainEntityOfPage: {
                    '@type': 'WebPage',
                    '@id': url,
                    speakable: speakable([
                        `.${SPEAKABLE.headline}`,
                        ...(project.description?.trim() ? [`.${SPEAKABLE.summary}`] : []),
                    ]),
                },
                name: project.title,
                headline: project.title.slice(0, 110),
                description: project.description || undefined,
                url,
                image: [imageUrl],
                thumbnailUrl: imageUrl,
                datePublished: isoDate(project.createdAt),
                dateModified: isoDate(project.updatedAt) ?? isoDate(project.createdAt),
                author: authors,
                creator: authors,
                publisher: ORG,
                isPartOf: { '@id': `${SITE_URL}/#website` },
                inLanguage: KHMER_RE.test(project.title) ? 'km' : 'en',
                keywords: keywords.length ? keywords.join(', ') : undefined,
                ...(hasRepo ? { codeRepository: project.details!.repoUrl } : {}),
                ...(demoUrl ? { sameAs: demoUrl } : {}),
                ...(techStack.length ? { programmingLanguage: techStack } : {}),
            },
            breadcrumbs([
                { name: 'Home', url: SITE_URL },
                { name: 'Projects', url: `${SITE_URL}/projects` },
                { name: project.title, url },
            ]),
        ],
    };
}

export interface FaqItem {
    question: string;
    answer: string;
    links?: { label: string; href: string }[];
}

/**
 * FAQPage node for publisher-written multi-question FAQs. Per Google's guidelines,
 * QAPage is reserved for single-question pages with user-submitted answers; FAQs use FAQPage
 * and must mirror the exact visible Q&As rendered on the page.
 */
function faqPageNode(items: FaqItem[], path: string) {
    const url = `${SITE_URL}${path}`;
    return {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        url: `${url}#faq`,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: items.map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: answer,
            },
        })),
    };
}

/** Standalone FAQPage JSON-LD helper when a page emits FAQ markup on its own. */
export function faqPageStructuredData(items: FaqItem[], path: string) {
    return {
        '@context': 'https://schema.org',
        ...faqPageNode(items, path),
    };
}

/** ProfilePage + optional FAQPage + BreadcrumbList for /about. */
export function profilePageStructuredData(description: string, faqs: FaqItem[] = []) {
    const url = `${SITE_URL}/about`;
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'ProfilePage',
                '@id': `${url}#page`,
                url,
                name: `About ${appName}`,
                description,
                primaryImageOfPage: absoluteUrl(OG_IMAGES.about.url),
                mainEntity: OWNER,
                isPartOf: { '@id': `${SITE_URL}/#website` },
                speakable: speakable([`.${SPEAKABLE.summary}`]),
            },
            ...(faqs.length ? [faqPageNode(faqs, '/about')] : []),
            breadcrumbs([
                { name: 'Home', url: SITE_URL },
                { name: 'About', url },
            ]),
        ],
    };
}

/** ContactPage + BreadcrumbList for /contact. */
export function contactPageStructuredData(description: string) {
    const url = `${SITE_URL}/contact`;
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'ContactPage',
                '@id': `${url}#page`,
                url,
                name: `Contact ${appName}`,
                description,
                primaryImageOfPage: absoluteUrl(OG_IMAGES.contact.url),
                mainEntity: OWNER,
                isPartOf: { '@id': `${SITE_URL}/#website` },
            },
            breadcrumbs([
                { name: 'Home', url: SITE_URL },
                { name: 'Contact', url },
            ]),
        ],
    };
}

/** ImageObject node with Google Image metadata (creator, credit, license) for a brand or seasonal logo. */
function brandLogoImageObject(logo: BrandLogoAsset) {
    const fileUrl = `${SITE_URL}${logo.src}`;
    return {
        '@type': 'ImageObject',
        '@id': `${SITE_URL}/brand#${logo.id}`,
        name: logo.name,
        caption: logo.alt,
        description: logo.description,
        url: fileUrl,
        contentUrl: fileUrl,
        encodingFormat: logo.mimeType,
        width: logo.width,
        height: logo.height,
        inLanguage: logo.event && logo.event !== 'default' && logo.event !== 'christmas' ? ['en', 'km'] : 'en',
        ...LOGO_RIGHTS,
        ...(logo.representative ? { representativeOfPage: true } : {}),
    };
}

/** ImageGallery + ImageObject nodes + BreadcrumbList for /brand so every logo is indexed by Google Images. */
export function brandPageStructuredData(description: string) {
    const url = `${SITE_URL}/brand`;
    const media = BRAND_LOGOS.map(brandLogoImageObject);

    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'ImageGallery',
                '@id': `${url}#page`,
                url,
                name: `Brand & Logos — ${appName} (PPhat)`,
                description,
                inLanguage: ['en', 'km'],
                isPartOf: { '@id': `${SITE_URL}/#website` },
                about: [{ '@id': OWNER['@id'] }, { '@id': ORG['@id'] }],
                creator: OWNER,
                publisher: { '@id': ORG['@id'] },
                image: `${SITE_URL}${OG_IMAGES.brand.url}`,
                primaryImageOfPage: { '@id': `${url}#logo-transparent-light-png` },
                speakable: speakable([`.${SPEAKABLE.headline}`, `.${SPEAKABLE.summary}`]),
                associatedMedia: media,
                mainEntity: {
                    '@type': 'ItemList',
                    numberOfItems: BRAND_LOGOS.length,
                    itemListElement: BRAND_LOGOS.map((logo, i) => ({
                        '@type': 'ListItem',
                        position: i + 1,
                        name: logo.name,
                        url: `${SITE_URL}${logo.src}`,
                        item: { '@id': `${url}#${logo.id}` },
                    })),
                },
            },
            breadcrumbs([
                { name: 'Home', url: SITE_URL },
                { name: 'Brand & Logos', url },
            ]),
        ],
    };
}

/** CollectionPage + BreadcrumbList for /posts and /projects index pages. */
export function collectionPageStructuredData({
    name,
    path,
    description,
    image,
    items = [],
    speakableSelectors = [],
}: {
    name: string;
    path: string;
    description: string;
    image: string;
    items?: { name: string; url: string }[];
    speakableSelectors?: string[];
}) {
    const url = `${SITE_URL}${path}`;
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'CollectionPage',
                '@id': `${url}#page`,
                url,
                name,
                description,
                primaryImageOfPage: absoluteUrl(image),
                isPartOf: { '@id': `${SITE_URL}/#website` },
                ...(speakableSelectors.length ? { speakable: speakable(speakableSelectors) } : {}),
                ...(items.length
                    ? {
                        mainEntity: {
                            '@type': 'ItemList',
                            numberOfItems: items.length,
                            itemListElement: items.map((item, i) => ({
                                '@type': 'ListItem',
                                position: i + 1,
                                name: item.name,
                                url: item.url,
                            })),
                        },
                    }
                    : {}),
            },
            breadcrumbs([
                { name: 'Home', url: SITE_URL },
                { name, url },
            ]),
        ],
    };
}
