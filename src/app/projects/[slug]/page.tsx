import "../../../shared/styles/code-block-node.css"
import Link from 'next/link';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';

import { safeSegment, upstream } from '@/app/api/lib/client';
import { authorAvatar, authorHref } from '@/shared/libs/author';
import { getSkill } from '@/shared/libs/brands';
import { slugFromNavigation } from '@/shared/libs/content';
import { SITE_NAME, SITE_OG_IMAGE } from '@/shared/seo/site';
import { isoDate, itemKeywords } from '@/shared/seo/content';
import { getOrigin } from '@/shared/seo/origin';
import { appName } from '@/shared/data';

import { Brackets, Readouts, Tag, TitleStrip } from '@/shared/components/ui/tech';
import { formatDate } from '@/shared/components/ui/post-tile';
import { Spinner } from '@/shared/components/ui/loading';
import { getMarkdownHeadings, MarkdownRenderer } from '@/shared/extension/markdown/renderer';
import { CreditGroup, type Credit } from '../../posts/[slug]/credits';
import { PostCoverImage } from './cover';
import { IProjectDetailResponse } from '@/shared/interfaces/projects';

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

    const origin = await getOrigin();

    return {
        title: `${data.title}`,
        description: data.description,
        // The project's own keywords from the API, else its tags.
        keywords: itemKeywords(data),
        alternates: {
            canonical: `/projects/${data.slug}`,
            types: { 'text/markdown': `/projects/${encodeURIComponent(data.slug)}/llms.txt` },
        },
        authors: data.contributors?.length
            ? data.contributors.map((author) => ({ name: author.name, url: author.url }))
            : [{ name: appName, url: origin }],
        // openGraph replaces the layout's object wholesale, so repeat site fields.
        openGraph: {
            title: `${data.title}`,
            description: data.description,
            type: 'website',
            url: `/projects/${data.slug}`,
            siteName: SITE_NAME,
            locale: 'en_US',
            images: data.thumbnail ? [{ url: data.thumbnail.toString() }] : [SITE_OG_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            title: `${data.title}`,
            description: data.description,
            images: [data.thumbnail ? data.thumbnail.toString() : SITE_OG_IMAGE.url],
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
 * Secondary sheet button (design.md §5): on hover and focus a foreground fill wipes in from the
 * left and the text inverts; the ↗ nudges up-right.
 */
function ExternalAction({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <a
            href={href}
            target='_blank'
            rel='noopener noreferrer'
            className='group relative inline-flex h-9 items-center gap-2 overflow-hidden border border-border bg-background px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background'
        >
            <span aria-hidden='true' className='absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none' />
            <span className='relative'>{children}</span>
            <span aria-hidden='true' className='relative transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5'>↗</span>
        </a>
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

    const contributors: Credit[] = (data.contributors ?? [])
        .filter((c) => !!c.name)
        .map((c, i) => ({ key: `c${c.id ?? i}`, name: c.name, avatar: authorAvatar(c), href: authorHref(c) ?? undefined }));

    return (
        <main className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
            <nav aria-label='Breadcrumb' className='mt-6 font-mono text-xs text-muted-foreground sm:mt-10'>
                <Link href='/' className='text-muted-foreground hover:text-foreground'>home</Link>
                {' / '}
                <Link href='/projects' className='text-muted-foreground hover:text-foreground'>projects</Link>
                {' / '}
                <span className='text-foreground' aria-current='page'>{data.slug}</span>
            </nav>

            <header className='relative mt-4 border bg-background bg-dot-grid'>
                <Brackets />
                <TitleStrip
                    status={status}
                    cells={[['dwg', 'prj'], ['title', 'case study'], ...(updated ? [['updated', updated] as [string, string]] : [])]}
                />
                <div className='flex flex-col gap-5 bg-background/60 p-6 sm:p-12'>
                    {(data.tags?.length ?? 0) > 0 && (
                        <ul className='flex flex-wrap gap-1.5' aria-label='Tags'>
                            {(data.tags ?? []).map((tag) => (
                                <li key={tag.id}>
                                    <Link href={`/projects?q=${encodeURIComponent(tag.tag)}`} className='block'>
                                        <Tag className='bg-card hover:border-primary'>{tag.tag}</Tag>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    <h1 className='max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl'>{data.title}</h1>
                    {data.description && (
                        <p className='max-w-3xl text-lg leading-relaxed text-foreground/80'>{data.description}</p>
                    )}
                    <Readouts
                        className='max-w-3xl'
                        items={[
                            { label: 'started', value: started ? <time dateTime={isoDate(data.createdAt)}>{started}</time> : '—' },
                            { label: 'status', value: status },
                            { label: 'stack', value: stack.length ? pad2(stack.length) : '—', note: stack.length ? 'tools' : undefined },
                            { label: 'updated', value: updated ? <time dateTime={isoDate(data.updatedAt)}>{updated}</time> : '—' },
                        ]}
                    />
                    {(contributors.length > 0 || repoUrl || demoUrl) && (
                        <div className='flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground'>
                            {contributors.length > 0
                                ? <CreditGroup label={contributors.length > 1 ? 'Contributors' : 'Contributor'} people={contributors} />
                                : <span />}
                            {(repoUrl || demoUrl) && (
                                <div className='flex flex-wrap gap-2'>
                                    {repoUrl && <ExternalAction href={repoUrl}>source</ExternalAction>}
                                    {demoUrl && <ExternalAction href={demoUrl}>live demo</ExternalAction>}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </header>

            {data.thumbnail && (
                <figure className='relative mt-6 aspect-video overflow-hidden border bg-muted md:aspect-21/9'>
                    <PostCoverImage src={data.thumbnail} alt={data.title} className='aspect-auto rounded-none object-top ring-0' />
                </figure>
            )}

            <div className='mt-14 flex flex-wrap gap-14'>
                {(stack.length > 0 || headings.length > 0) && (
                    <aside aria-label='Project details' className='w-full flex-[1_1_12rem] lg:max-w-60'>
                        <div className='flex flex-col gap-10 font-mono text-xs lg:sticky lg:top-8'>
                            {stack.length > 0 && (
                                <div>
                                    <p className='border-b border-foreground pb-2.5 text-muted-foreground'>{'// stack'}</p>
                                    <ul aria-label='Tech stack' className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1'>
                                        {stack.map((name) => {
                                            const { svg } = getSkill(name);
                                            return (
                                                <li key={name} className='flex items-center gap-2.5 border-b border-dashed py-2.5 text-muted-foreground'>
                                                    {svg ? (
                                                        // trusted inline SVG from the build-time brands snapshot (libs/brands.ts)
                                                        <span aria-hidden='true' className='size-4 shrink-0 [&>svg]:size-full [&_[opacity="0.1"]]:hidden' dangerouslySetInnerHTML={{ __html: svg }} />
                                                    ) : (
                                                        <span aria-hidden='true' className='flex size-4 shrink-0 items-center justify-center border border-border text-[8px] font-bold uppercase'>{name.slice(0, 1)}</span>
                                                    )}
                                                    <span className='truncate lowercase'>{name}</span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            )}
                            {headings.length > 0 && (
                                <nav aria-label='Contents' className='hidden lg:block'>
                                    <p className='border-b border-foreground pb-2.5 text-muted-foreground'>{'// contents'}</p>
                                    <ol>
                                        {headings.map((heading, index) => (
                                            <li key={heading.id}>
                                                <a href={`#${heading.id}`} className='flex gap-2.5 border-b border-dashed py-2.5 text-muted-foreground hover:text-foreground'>
                                                    <span className='text-primary'>{pad2(index + 1)}</span>
                                                    <span>{heading.text}</span>
                                                </a>
                                            </li>
                                        ))}
                                    </ol>
                                </nav>
                            )}
                        </div>
                    </aside>
                )}

                <article className='min-w-0 max-w-3xl flex-[999_1_32rem]'>
                    {content
                        ? <MarkdownRenderer content={content} />
                        : <p className='border bg-hatch p-8 font-mono text-xs text-muted-foreground'>{'// no write-up yet'}</p>}
                </article>
            </div>

            {(prevSlug || nextSlug) && (
                <nav aria-label='More projects' className='mt-20 grid border-l border-t sm:grid-cols-2'>
                    {prevSlug ? (
                        <Link href={`/projects/${encodeURIComponent(prevSlug)}`} className='border-b border-r bg-card p-6 font-mono text-sm text-foreground hover:text-primary'>
                            <span className='block text-[11px] text-muted-foreground'>← previous</span>
                            <span className='mt-2 block'>{prevSlug}</span>
                        </Link>
                    ) : <span className='hidden border-b border-r bg-hatch sm:block' aria-hidden='true' />}
                    {nextSlug ? (
                        <Link href={`/projects/${encodeURIComponent(nextSlug)}`} className='border-b border-r bg-card p-6 text-right font-mono text-sm text-foreground hover:text-primary'>
                            <span className='block text-[11px] text-muted-foreground'>next →</span>
                            <span className='mt-2 block'>{nextSlug}</span>
                        </Link>
                    ) : <span className='hidden border-b border-r bg-hatch sm:block' aria-hidden='true' />}
                </nav>
            )}
        </main>
    );
}
