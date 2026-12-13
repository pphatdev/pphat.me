import "../../../shared/styles/code-block-node.css"
import Link from 'next/link';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { Brackets, Readouts, TitleStrip } from '@/shared/components/ui/tech';
import { SideRulers } from '@/shared/components/tech/SideRulers';
import { formatDate } from '@/shared/components/ui/post-tile';
import { cn } from '@/shared/libs/utils';
import { ViewTracker } from './view-tracker';
import { Reactions } from './reactions';
import { Comments } from './comments';
import { Credits } from './credits';
import { getMarkdownHeadings, MarkdownRenderer } from '@/shared/extension/markdown/renderer';
import { PostCoverImage } from '../../projects/[slug]/cover'; // Reusing cover component
import { IArticleDetailResponse } from '@/shared/interfaces/articles';
import { appName } from '@/shared/data';
import { ADMIN_URL } from '@/shared/libs/constants';
import { slugFromNavigation } from '@/shared/libs/content';
import { OG_IMAGES, resolveSocialImage, SITE_NAME, SITE_URL, twitterBase } from '@/shared/seo/site';
import { isoDate, itemKeywords } from '@/shared/seo/content';
import { JsonLd, postStructuredData } from '@/shared/seo/structured-data';

interface Params {
    params: Promise<{
        slug: string;
    }>;
}

export async function generateMetadata(props: Params): Promise<Metadata> {
    const params = await props.params;
    const article = await getArticleDetail(params.slug);
    const data = article?.data;

    if (!data) notFound();

    const canonical = `/posts/${encodeURIComponent(data.slug)}`;
    const social = resolveSocialImage(data.thumbnail, data.title, OG_IMAGES.posts);
    const ogAuthors = data.authors?.length
        ? data.authors.map((author) => author.name)
        : data.owner?.name
            ? [data.owner.name]
            : [SITE_NAME];

    return {
        title: data.title,
        description: data.description,
        // The post's own keywords from the API, else its tags.
        keywords: itemKeywords(data),
        alternates: {
            canonical,
            types: { 'text/markdown': `${canonical}/llms.txt` },
        },
        // Author profiles, else the post's owner (a member's own post), else the site.
        authors: data.authors?.length
            ? data.authors.map((author) => ({ name: author.name, url: author.url }))
            : data.owner?.name
                ? [{ name: data.owner.name }]
                : [{ name: appName, url: SITE_URL }],
        // openGraph replaces the layout's object wholesale, so repeat site fields.
        openGraph: {
            title: data.title,
            description: data.description,
            type: 'article',
            url: canonical,
            siteName: SITE_NAME,
            locale: 'en_US',
            publishedTime: isoDate(data.createdAt),
            modifiedTime: isoDate(data.updatedAt),
            authors: ogAuthors,
            tags: data.tags?.map((tag) => tag.tag),
            section: data.tags?.[0]?.tag,
            images: [social.og],
        },
        twitter: {
            ...twitterBase,
            title: data.title,
            description: data.description,
            images: [social.twitter],
        },
    };
}

import { safeSegment, upstream } from '@/app/api/lib/client';

// cache(): generateMetadata, the page and BlogContent share one request per render.
const getArticleDetail = cache(async (slug: string): Promise<IArticleDetailResponse | null> => {
    const segment = safeSegment(slug);
    if (!segment) return null;
    try {
        const response = await upstream(`/v1/api/articles/${segment}`, {
            method: 'GET',
        });

        // Only a real "not found" becomes a 404. Other failures throw, so an
        // API outage serves an error instead of telling crawlers the post is gone.
        if (response.status === 404) return null;
        if (!response.ok) {
            throw new Error(`Failed to fetch article ${slug}: HTTP ${response.status}`);
        }

        const data = (await response.json()) as IArticleDetailResponse;
        // The upstream detail endpoint does not filter drafts; never render them.
        if (!data?.data?.published) return null;
        return data;
    }
    catch (error) {
        console.error(`Error fetching article with slug ${slug}:`, error);
        throw error;
    }
});

import { cache, Suspense } from 'react';
import { Spinner } from '@/shared/components/ui/loading';

export default async function BlogDetail(props: Params) {
    // Resolve the post before the Suspense shell streams, so a missing post
    // gets a real 404 status rather than a 200 with noindex. The fetch is
    // memoized per request, so BlogContent reuses this response.
    const { slug } = await props.params;
    if (!(await getArticleDetail(slug))) notFound();

    return (
        <Suspense fallback={
            <div className="w-full min-h-screen flex flex-col">
                <div className="flex-1 flex justify-center items-center py-32">
                    <Spinner variant="bars" />
                </div>
            </div>
        }>
            <BlogContent params={props.params} />
        </Suspense>
    );
}

async function BlogContent({ params }: { params: Promise<{ slug: string }> }) {
    const resolvedParams = await params;
    const articleRes = await getArticleDetail(resolvedParams.slug);

    if (!articleRes || !articleRes.data) notFound();

    const data = articleRes.data;
    const prevSlug = slugFromNavigation(articleRes.navigation?.prev);
    const nextSlug = slugFromNavigation(articleRes.navigation?.next);

    // Posts written with # headings get their h1s listed, as the counter numbers them.
    const h2 = getMarkdownHeadings(data.content ?? '');
    const headings = h2.length ? h2 : getMarkdownHeadings(data.content ?? '', 1);
    const published = formatDate(data.createdAt);
    const updated = formatDate(data.updatedAt);
    // Khmer stacks vowels and subscripts above and below the line: give it room, and tag it for screen readers.
    const khmerTitle = /[\u1780-\u17FF]/.test(data.title);
    const editHref = `${ADMIN_URL}/articles/${encodeURIComponent(data.slug)}`;

    return (
        <>
            <JsonLd data={postStructuredData(data, itemKeywords(data))} />
            <main className='mx-auto w-full max-w-7xl px-4 sm:px-6'>
                <nav aria-label='Breadcrumb' className='mt-6 font-mono text-xs text-muted-foreground sm:mt-10'>
                    <Link href='/' className='text-muted-foreground hover:text-foreground'>home</Link>
                    {' / '}
                    <Link href='/posts' className='text-muted-foreground hover:text-foreground'>posts</Link>
                    {' / '}
                    <span className='text-foreground' aria-current='page'>{data.slug}</span>
                </nav>

                <header className='relative mt-4 border bg-background bg-dot-grid'>
                    <Brackets />
                    <TitleStrip
                        status='published'
                        cells={[['doc', 'pst'], ['title', 'journal entry'], ...(updated ? [['updated', updated] as [string, string]] : [])]}
                    />
                    {/* the cover opens the sheet, edge to edge under the title strip */}
                    {data.thumbnail && (
                        <figure className='relative aspect-video overflow-hidden border-b border-border bg-muted md:aspect-21/9'>
                            <PostCoverImage
                                src={data.thumbnail}
                                alt={data.title}
                                eager
                                sizes='(min-width: 1280px) 1232px, 100vw'
                                fallbackLabel={data.tags?.[0]?.tag ?? 'journal'}
                                className='object-center'
                            />
                        </figure>
                    )}
                    {/* the tags run under the cover, one cell each */}
                    {(data.tags?.length ?? 0) > 0 && (
                        <ul aria-label='Tags' className='flex overflow-x-auto border-b border-dashed border-border bg-background/70 backdrop-blur-sm'>
                            {(data.tags ?? []).map((tag) => (
                                <li key={tag.id} className='flex shrink-0 border-r border-dashed border-border'>
                                    <Link
                                        href={`/posts?tag=${encodeURIComponent(tag.tag)}`}
                                        className='group flex h-11 items-center gap-2 px-5 font-mono text-[12px] lowercase text-muted-foreground transition-colors hover:bg-muted/25 hover:text-foreground focus-visible:bg-muted/25 focus-visible:text-foreground'
                                    >
                                        <span aria-hidden='true' className='text-primary/70 transition-colors group-hover:text-primary'>#</span>
                                        <span className='whitespace-nowrap'>{tag.tag}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    {/* title on the left; on lg a spec panel on the right: readouts, then the edit action */}
                    <div className='grid gap-10 bg-background/60 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12'>
                        <div className='flex min-w-0 flex-col gap-5'>
                            <h1 lang={khmerTitle ? 'km' : undefined} className={cn('font-display text-[clamp(1.75rem,4vw,3rem)] uppercase text-foreground [overflow-wrap:break-word] [text-wrap:balance]', khmerTitle ? 'leading-[1.4]' : 'leading-[1.1]')}>{data.title}</h1>
                            {data.description && (
                                <p className='max-w-2xl text-lg leading-relaxed text-foreground/80'>{data.description}</p>
                            )}
                            <div className='mt-auto border-t border-dashed border-border pt-5 text-sm text-muted-foreground'>
                                <Credits article={data} />
                            </div>
                        </div>

                        <div className='flex flex-col gap-3 self-end'>
                            <Readouts
                                size='md'
                                items={[
                                    { label: 'published', value: published ? <time dateTime={data.createdAt}>{published}</time> : '—' },
                                    { label: 'updated', value: updated ? <time dateTime={data.updatedAt}>{updated}</time> : '—' },
                                    { label: 'reading', value: data.stats?.readingMins !== undefined ? `${data.stats.readingMins} min` : '—' },
                                    { label: 'sections', value: headings.length ? String(headings.length).padStart(2, '0') : '—' },
                                ]}
                            />
                            <a
                                href={editHref}
                                target='_blank'
                                rel='noopener noreferrer nofollow'
                                className='group relative flex h-10 items-center justify-between gap-2 overflow-hidden border border-border bg-background px-3.5 font-mono text-xs uppercase tracking-widest text-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background'
                            >
                                <span aria-hidden='true' className='absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none' />
                                <span className='relative'>edit post</span>
                                <span aria-hidden='true' className='relative transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5'>↗</span>
                            </a>
                        </div>
                    </div>
                </header>

                {/* Records the read for stats; the count isn't shown on the post. */}
                <ViewTracker slug={data.slug} />

                <div className='mt-14 flex flex-wrap gap-14'>
                    {headings.length > 0 && (
                        <aside aria-label='Contents' className='hidden max-w-60 flex-[1_1_12rem] lg:block'>
                            <div className='sticky top-8 font-mono text-xs'>
                                <p className='border-b border-foreground pb-2.5 text-muted-foreground'>{'// contents'}</p>
                                <ol>
                                    {headings.map((heading, index) => (
                                        <li key={heading.id}>
                                            <a href={`#${heading.id}`} className='flex gap-2.5 border-b border-dashed py-2.5 text-muted-foreground hover:text-foreground'>
                                                <span className='text-primary'>{String(index + 1).padStart(2, '0')}</span>
                                                <span>{heading.text}</span>
                                            </a>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </aside>
                    )}

                    <article className='relative min-w-0 max-w-3xl flex-[999_1_32rem]'>
                        {/* a numbered ruler down the gap between the contents rail and the post, the post's
                            full height; it follows the page scroll, its numbers reading the scroll position
                            in px. Only beside the rail (lg, with sections), as on project pages. */}
                        {headings.length > 0 && (
                            <div aria-hidden='true' className='pointer-events-none absolute inset-y-0 right-full hidden w-14 lg:block'>
                                <SideRulers edges='left' follow />
                            </div>
                        )}
                        <MarkdownRenderer content={data.content} />
                        <div className='mt-12 border-t border-dashed pt-8'>
                            <Reactions slug={data.slug} />
                        </div>
                        <Comments slug={data.slug} />
                    </article>
                </div>

                {(prevSlug || nextSlug) && (
                    <nav aria-label='More posts' className='mt-20 grid border-l border-t sm:grid-cols-2'>
                        {prevSlug ? (
                            <Link href={`/posts/${encodeURIComponent(prevSlug)}`} className='border-b border-r bg-card p-6 font-mono text-sm text-foreground hover:text-primary'>
                                <span className='block text-[11px] text-muted-foreground'>← previous</span>
                                <span className='mt-2 block'>{prevSlug}</span>
                            </Link>
                        ) : <span className='hidden border-b border-r bg-hatch sm:block' aria-hidden='true' />}
                        {nextSlug ? (
                            <Link href={`/posts/${encodeURIComponent(nextSlug)}`} className='border-b border-r bg-card p-6 text-right font-mono text-sm text-foreground hover:text-primary'>
                                <span className='block text-[11px] text-muted-foreground'>next →</span>
                                <span className='mt-2 block'>{nextSlug}</span>
                            </Link>
                        ) : <span className='hidden border-b border-r bg-hatch sm:block' aria-hidden='true' />}
                    </nav>
                )}
            </main>


        </>
    );
}
