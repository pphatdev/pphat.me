import "../../../shared/styles/code-block-node.css"
import Link from 'next/link';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React, { cache, Suspense } from 'react';

import { safeSegment, upstream } from '@/app/api/lib/client';
import { authorAvatar, authorHref } from '@/shared/libs/author';
import { getSkill } from '@/shared/libs/brands';
import { slugFromNavigation } from '@/shared/libs/content';
import { OG_IMAGES, resolveSocialImage, SITE_NAME, SITE_URL, twitterBase } from '@/shared/seo/site';
import { isoDate, itemKeywords } from '@/shared/seo/content';
import { JsonLd, projectStructuredData } from '@/shared/seo/structured-data';
import { appName } from '@/shared/data';

import { Brackets, Readouts, TitleStrip } from '@/shared/components/ui/tech';
import { SideRulers } from '@/shared/components/tech/SideRulers';
import { formatDate } from '@/shared/components/ui/post-tile';
import { Spinner } from '@/shared/components/ui/loading';
import { getMarkdownHeadings, MarkdownRenderer } from '@/shared/extension/markdown/renderer';
import { CreditGroup, type Credit } from '../../posts/[slug]/credits';
import { cn } from '@/shared/libs/utils';
import { PostCoverImage } from './cover';
import { ProjectContents } from './contents';
import type { IProjectDetailResponse, Project } from '@/shared/interfaces/projects';

interface Params {
    params: Promise<{
        slug: string;
    }>;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Only http(s) links from the API become buttons. */
function httpHref(value: string | null | undefined): string | null {
    if (!value) return null;
    try {
        const url = new URL(value);
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
    } catch {
        return null;
    }
}

/**
 * A title with break opportunities after `.` `-` `_` `/`, so a domain-like name in the display
 * face ("pphat.netlify.app") wraps at its dots rather than mid-word. The last word or segment
 * takes the accent, as headlines do (design.md §2).
 */
function breakable(title: string): React.ReactNode {
    const words = title.trim().split(/(?<=\s)/);
    const last = words.length > 1 ? words.pop()! : null;
    const withBreaks = (text: string) => text.split(/(?<=[.\-_/])/).map((part, i, all) => (
        <React.Fragment key={i}>{part}{i < all.length - 1 && <wbr />}</React.Fragment>
    ));
    if (last) return <>{withBreaks(words.join(''))}<span className='text-primary'>{withBreaks(last)}</span></>;
    // one word: accent its last dotted segment ("pphat.netlify.APP")
    const segments = title.split(/(?<=[.\-_/])/);
    if (segments.length < 2) return title;
    const tail = segments.pop()!;
    return <>{withBreaks(segments.join(''))}<span className='text-primary'>{tail}</span></>;
}

// cache(): generateMetadata, the page and ProjectContent share one request per render.
const getProjectDetail = cache(async (slug: string): Promise<IProjectDetailResponse | null> => {
    const segment = safeSegment(slug);
    if (!segment) return null;
    try {
        const response = await upstream(`/v1/api/projects/${segment}`, {
            method: 'GET',
        });

        // Only a real "not found" becomes a 404. Other failures throw, so an
        // API outage serves an error instead of telling crawlers the project is gone.
        if (response.status === 404) return null;
        if (!response.ok) {
            throw new Error(`Failed to fetch project ${slug}: HTTP ${response.status}`);
        }

        const data = (await response.json()) as IProjectDetailResponse;
        // The upstream detail endpoint does not filter drafts; never render them.
        if (!data?.data?.published) return null;
        return data;
    }
    catch (error) {
        console.error(`Error fetching project with slug ${slug}:`, error);
        throw error;
    }
});

export async function generateMetadata(props: Params): Promise<Metadata> {
    const params = await props.params;
    const project = await getProjectDetail(params.slug);
    const data = project?.data;

    if (!data) notFound();

    const canonical = `/projects/${encodeURIComponent(data.slug)}`;
    const social = resolveSocialImage(data.thumbnail, data.title, OG_IMAGES.projects);

    return {
        title: data.title,
        description: data.description,
        // The project's own keywords from the API, else its tags.
        keywords: itemKeywords(data),
        alternates: {
            canonical,
            types: { 'text/markdown': `${canonical}/llms.txt` },
        },
        authors: data.contributors?.length
            ? data.contributors.map((author) => ({ name: author.name, url: author.url }))
            : [{ name: appName, url: SITE_URL }],
        // openGraph replaces the layout's object wholesale, so repeat site fields.
        openGraph: {
            title: data.title,
            description: data.description,
            type: 'website',
            url: canonical,
            siteName: SITE_NAME,
            locale: 'en_US',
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

export default async function ProjectDetail(props: Params) {
    // Resolve the project before the Suspense shell streams, so a missing or
    // draft project gets a real 404 status. The fetch is memoized per request.
    const { slug } = await props.params;
    if (!(await getProjectDetail(slug))) notFound();

    return (
        <Suspense fallback={
            <div className="w-full min-h-screen flex flex-col">
                <div className="flex-1 flex justify-center items-center py-32">
                    <Spinner variant="bars" />
                </div>
            </div>
        }>
            <ProjectContent params={props.params} />
        </Suspense>
    );
}

/**
 * Sheet action button (design.md §5). `primary` is the filled accent button for the one action
 * that matters most; the rest are outlined, with a foreground fill wiping in from the left on
 * hover and focus. The ↗ nudges up-right. Without a link it still holds its place, dashed and
 * dimmed, so every case study shows where its source and demo would be.
 */
function ExternalAction({ href, children, missing, primary = false }: {
    href: string | null;
    children: React.ReactNode;
    missing: string;
    primary?: boolean;
}) {
    if (!href) {
        return (
            <span
                title={missing}
                className='flex h-11 cursor-not-allowed items-center gap-3.5 border border-dashed border-border px-5 font-mono text-xs uppercase tracking-widest text-muted-foreground/60'
            >
                <span>{children}<span className='sr-only'>: {missing}</span></span>
                <span aria-hidden='true' className='text-[10px]'>n/a</span>
            </span>
        );
    }
    if (primary) {
        return (
            <a
                href={href}
                target='_blank'
                rel='noopener noreferrer'
                className='group flex h-11 items-center gap-3.5 border border-primary bg-primary px-5 font-mono text-xs font-medium uppercase tracking-widest text-primary-foreground transition-colors duration-300 hover:border-foreground hover:bg-foreground hover:text-background focus-visible:border-foreground focus-visible:bg-foreground focus-visible:text-background'
            >
                <span>{children}</span>
                <span aria-hidden='true' className='transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5'>↗</span>
            </a>
        );
    }
    return (
        <a
            href={href}
            target='_blank'
            rel='noopener noreferrer'
            className='group relative flex h-11 items-center gap-3.5 overflow-hidden border border-border bg-background px-5 font-mono text-xs uppercase tracking-widest text-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background'
        >
            <span aria-hidden='true' className='absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none' />
            <span className='relative'>{children}</span>
            <span aria-hidden='true' className='relative transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5'>↗</span>
        </a>
    );
}

/**
 * One static band under the cover: `stack · NN`, the tech stack with logos, then the topic tags
 * marked `#`. Every chip searches /projects. Replaces both the drifting tag marquee and the
 * sidebar stack list, so nothing is listed twice.
 */
function StackBand({ stack, tags }: { stack: string[]; tags: { id: number; tag: string }[] }) {
    const stackNames = new Set(stack.map((s) => s.toLowerCase()));
    const topics = tags.filter((t) => !stackNames.has(t.tag.toLowerCase()));
    if (!stack.length && !topics.length) return null;

    const chip = 'group flex h-9 items-center gap-2 border border-border bg-card px-3.5 font-mono text-xs lowercase text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:border-foreground/40 focus-visible:text-foreground';

    return (
        <div className='flex flex-wrap items-center gap-2 border-t border-dashed border-border bg-background/70 px-6 py-4 backdrop-blur-sm sm:px-10'>
            {stack.length > 0 && (
                <span className='mr-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground'>
                    stack · <span className='tabular-nums'>{pad2(stack.length)}</span>
                </span>
            )}
            <ul aria-label='Tech stack and topics' className='contents'>
                {stack.map((name) => {
                    const { svg } = getSkill(name);
                    return (
                        <li key={`s-${name}`} className='flex'>
                            <Link href={`/projects?q=${encodeURIComponent(name)}`} className={chip}>
                                {svg ? (
                                    // trusted inline SVG from the build-time brands snapshot (libs/brands.ts)
                                    <span aria-hidden='true' className='size-4 shrink-0 [&>svg]:size-full [&_[opacity="0.1"]]:hidden' dangerouslySetInnerHTML={{ __html: svg }} />
                                ) : (
                                    <span aria-hidden='true' className='flex size-4 shrink-0 items-center justify-center border border-border text-[8px] font-bold uppercase'>{name.slice(0, 1)}</span>
                                )}
                                <span className='whitespace-nowrap'>{name}</span>
                            </Link>
                        </li>
                    );
                })}
                {topics.map((t) => {
                    // a tag that names a technology gets its logo, the rest read as `#topic`
                    const { svg } = getSkill(t.tag);
                    return (
                        <li key={`t-${t.id}`} className='flex'>
                            <Link href={`/projects?q=${encodeURIComponent(t.tag)}`} className={chip}>
                                {svg ? (
                                    // trusted inline SVG from the build-time brands snapshot (libs/brands.ts)
                                    <span aria-hidden='true' className='size-4 shrink-0 [&>svg]:size-full [&_[opacity="0.1"]]:hidden' dangerouslySetInnerHTML={{ __html: svg }} />
                                ) : (
                                    <span aria-hidden='true' className='text-primary/70 transition-colors group-hover:text-primary'>#</span>
                                )}
                                <span className='whitespace-nowrap'>{t.tag}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

/** A neighbouring project for the previous/next cards; a failed or missing one is just skipped. */
async function getNeighbour(slug: string | null): Promise<Project | null> {
    if (!slug) return null;
    try {
        return (await getProjectDetail(slug))?.data ?? null;
    } catch {
        return null;
    }
}

/** Previous/next card: cover thumbnail, direction, title and one line of description. */
function NeighbourCard({ slug, project, direction }: { slug: string; project: Project | null; direction: 'prev' | 'next' }) {
    const next = direction === 'next';
    return (
        <Link
            href={`/projects/${encodeURIComponent(slug)}`}
            className={cn('group flex items-center gap-5 bg-card p-5 text-foreground transition-colors hover:bg-muted/25', next && 'flex-row-reverse text-right')}
        >
            <span className='relative aspect-video w-28 shrink-0 overflow-hidden border border-border bg-muted sm:w-32'>
                <PostCoverImage
                    src={project?.thumbnail}
                    alt=''
                    sizes='128px'
                    compactFallback
                    className='object-top'
                />
            </span>
            <span className='min-w-0 flex-1'>
                <span className='block font-mono text-[10px] uppercase tracking-widest text-muted-foreground'>
                    {next ? 'next →' : '← previous'}
                </span>
                <span className='mt-1.5 block truncate font-semibold transition-colors group-hover:text-primary'>{project?.title ?? slug}</span>
                {project?.description && (
                    <span className='mt-1 line-clamp-1 text-sm text-muted-foreground'>{project.description}</span>
                )}
            </span>
        </Link>
    );
}

async function ProjectContent({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const project = await getProjectDetail(slug);
    if (!project?.data) notFound();

    const data = project.data;
    const details = data.details;
    const prevSlug = slugFromNavigation(project.navigation?.prev);
    const nextSlug = slugFromNavigation(project.navigation?.next);
    const [prev, next] = await Promise.all([getNeighbour(prevSlug), getNeighbour(nextSlug)]);

    const content = details?.content ?? '';
    // write-ups split into `#` sections when they have no `##` ones
    const h2 = getMarkdownHeadings(content);
    const headings = h2.length ? h2 : getMarkdownHeadings(content, 1);
    const stack = details?.techStack ?? [];
    const status = details?.status?.toLowerCase() || 'shipped';
    const started = formatDate(data.createdAt);
    const updated = formatDate(data.updatedAt);
    const repoUrl = httpHref(details?.repoUrl);
    const demoUrl = httpHref(details?.demoUrl);
    const words = content.trim() ? content.trim().split(/\s+/).length : 0;
    const readMins = words ? Math.max(1, Math.round(words / 220)) : 0;

    const contributors: Credit[] = (data.contributors ?? [])
        .filter((c) => !!c.name)
        .map((c, i) => ({ key: `c${c.id ?? i}`, name: c.name, avatar: authorAvatar(c), href: authorHref(c) ?? undefined }));

    return (
        <>
        <JsonLd data={projectStructuredData(data, itemKeywords(data))} />
        <main id='top' className='mx-auto w-full max-w-7xl px-4 sm:px-6'>
            <nav aria-label='Breadcrumb' className='mt-6 font-mono text-xs text-muted-foreground sm:mt-10'>
                <Link href='/' className='text-muted-foreground hover:text-foreground'>home</Link>
                {' / '}
                <Link href='/projects' className='text-muted-foreground hover:text-foreground'>projects</Link>
                {' / '}
                <span className='text-foreground' aria-current='page'>{data.slug}</span>
            </nav>

            <header className='relative mt-4 border bg-background'>
                <Brackets />
                <TitleStrip
                    status={status}
                    cells={[
                        ['dwg', 'prj'],
                        ['type', 'case study'],
                        ...(readMins ? [['read', `${pad2(readMins)} min`] as [string, string]] : []),
                    ]}
                />
                {/* title, description and actions first; on lg the spec panel beside them */}
                <div className='flex flex-wrap gap-10 bg-dot-grid p-6 sm:p-10 lg:gap-12'>
                    <div className='flex min-w-0 flex-[999_1_32rem] flex-col gap-5'>
                        <p className='font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground'>
                            <span className='text-primary'>{'//'}</span> case study
                        </p>
                        <h1 className='font-display text-[clamp(2.25rem,5.5vw,4.25rem)] uppercase leading-[1.02] text-foreground [overflow-wrap:break-word] [text-wrap:balance]'>{breakable(data.title)}</h1>
                        {data.description && (
                            <p className='max-w-2xl text-lg leading-relaxed text-foreground/80'>{data.description}</p>
                        )}
                        <div className='mt-1 flex flex-wrap gap-2.5'>
                            <ExternalAction href={demoUrl} missing='no live demo' primary>live demo</ExternalAction>
                            <ExternalAction href={repoUrl} missing='source not public'>source</ExternalAction>
                        </div>
                    </div>

                    <div className='flex flex-[1_1_20rem] flex-col gap-3 self-end'>
                        <Readouts
                            size='md'
                            items={[
                                { label: 'status', value: <span className='text-primary'>{status}</span> },
                                { label: 'sections', value: headings.length ? pad2(headings.length) : '—' },
                                { label: 'started', value: started ? <time dateTime={isoDate(data.createdAt)}>{started}</time> : '—' },
                                { label: 'updated', value: updated ? <time dateTime={isoDate(data.updatedAt)}>{updated}</time> : '—' },
                            ]}
                        />
                        {contributors.length > 0 && (
                            <div className='border border-border bg-background/70 px-4 py-3 text-sm text-muted-foreground backdrop-blur-sm'>
                                <CreditGroup label='Built by' people={contributors} />
                            </div>
                        )}
                    </div>
                </div>
                {/* the cover follows the intro, edge to edge */}
                {data.thumbnail && (
                    <figure className='relative aspect-video overflow-hidden border-t border-border bg-muted md:aspect-21/9'>
                        <PostCoverImage
                            src={data.thumbnail}
                            alt={data.title}
                            eager
                            sizes='(min-width: 1280px) 1232px, 100vw'
                            fallbackLabel={data.tags?.[0]?.tag ?? 'case study'}
                            className='object-top'
                        />
                    </figure>
                )}
                <StackBand stack={stack} tags={data.tags ?? []} />
            </header>

            <div className='mt-16 flex flex-wrap gap-16'>
                {headings.length > 0 && (
                    <aside aria-label='Project details' className='hidden flex-[1_1_13rem] lg:block lg:max-w-64'>
                        <div className='font-mono text-xs lg:sticky lg:top-8'>
                            <ProjectContents headings={headings} articleId='write-up' />
                        </div>
                    </aside>
                )}

                <article id='write-up' className='relative min-w-0 max-w-3xl flex-[999_1_32rem]'>
                    {/* a numbered ruler down the gap between the contents rail and the write-up, the
                        write-up's full height; it follows the page scroll, its numbers reading the scroll
                        position in px. Only beside the rail (lg, with sections). */}
                    {headings.length > 0 && (
                        <div aria-hidden='true' className='pointer-events-none absolute inset-y-0 right-full hidden w-16 lg:block'>
                            <SideRulers edges='left' follow />
                        </div>
                    )}
                    {content
                        ? <MarkdownRenderer content={content} />
                        : <p className='border bg-hatch p-8 font-mono text-xs text-muted-foreground'>{'// no write-up yet'}</p>}
                </article>
            </div>

            {(prevSlug || nextSlug) && (
                <nav aria-label='More projects' className='mt-24 grid gap-px border border-border bg-border sm:grid-cols-2'>
                    {prevSlug
                        ? <NeighbourCard slug={prevSlug} project={prev} direction='prev' />
                        : <span className='hidden bg-hatch sm:block' aria-hidden='true' />}
                    {nextSlug
                        ? <NeighbourCard slug={nextSlug} project={next} direction='next' />
                        : <span className='hidden bg-hatch sm:block' aria-hidden='true' />}
                </nav>
            )}
        </main>
        </>
    );
}
