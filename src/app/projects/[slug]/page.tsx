import "../../../shared/styles/code-block-node.css"
import Link from 'next/link';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';

import { safeSegment, upstream } from '@/app/api/lib/client';
import { authorAvatar, authorHeadline, authorHref } from '@/shared/libs/author';
import { getSkill } from '@/shared/libs/brands';
import { slugFromNavigation } from '@/shared/libs/content';
import { SITE_NAME, SITE_OG_IMAGE } from '@/shared/seo/site';
import { isoDate, itemKeywords } from '@/shared/seo/content';
import { getOrigin } from '@/shared/seo/origin';
import { appName } from '@/shared/data';

import { Brackets, Readouts, TitleStrip } from '@/shared/components/ui/tech';
import { formatDate } from '@/shared/components/ui/post-tile';
import { Spinner } from '@/shared/components/ui/loading';
import { getMarkdownHeadings, MarkdownRenderer } from '@/shared/extension/markdown/renderer';
import { CreditGroup, type Credit } from '../../posts/[slug]/credits';
import { PostCoverImage } from './cover';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar';
import { Contributor, IProjectDetailResponse } from '@/shared/interfaces/projects';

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
 * left and the text inverts; the ↗ nudges up-right. Without a link it still holds its place,
 * dashed and dimmed, so every case study shows where its source and demo would be.
 */
function ExternalAction({ href, children, missing }: { href: string | null; children: React.ReactNode; missing: string }) {
    if (!href) {
        return (
            <span
                title={missing}
                className='flex h-10 cursor-not-allowed items-center justify-between gap-2 border border-dashed border-border px-3.5 font-mono text-xs uppercase tracking-widest text-muted-foreground/60'
            >
                <span>{children}<span className='sr-only'>: {missing}</span></span>
                <span aria-hidden='true' className='text-[10px]'>n/a</span>
            </span>
        );
    }
    return (
        <a
            href={href}
            target='_blank'
            rel='noopener noreferrer'
            className='group relative flex h-10 items-center justify-between gap-2 overflow-hidden border border-border bg-background px-3.5 font-mono text-xs uppercase tracking-widest text-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background'
        >
            <span aria-hidden='true' className='absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none' />
            <span className='relative'>{children}</span>
            <span aria-hidden='true' className='relative transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5'>↗</span>
        </a>
    );
}

/** Each half of the tag track repeats until it's at least this many chips (wider than the sheet). */
const TAG_MIN_ITEMS = 12;

/**
 * The project's tags as a full-width band under the cover, drifting right → left like the
 * home stack rows (`marquee`, globals.css): topics marked `#`, then technologies with their logo.
 * Each chip searches /projects. Pauses on hover and keyboard focus; reduced motion stops it and
 * lets the band scroll by hand. The repeats are hidden from assistive tech and the tab order.
 */
function TagBand({ tags }: { tags: { id: number; tag: string }[] }) {
    if (!tags.length) return null;
    const withLogo = tags.map((t) => ({ ...t, svg: getSkill(t.tag).svg }));
    const items = [...withLogo.filter((t) => !t.svg), ...withLogo.filter((t) => t.svg)];
    const half = [...items];
    while (half.length < TAG_MIN_ITEMS) half.push(...items);

    return (
        <div role='region' aria-label='Tags' className='relative border-b border-dashed border-border bg-background/70 backdrop-blur-sm'>
            <div className='marquee-row flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]'>
                <ul
                    className='marquee-track flex w-max shrink-0'
                    // longhands, not the `animation` shorthand, so the hover/focus pause rule wins
                    style={{
                        animationName: 'marquee',
                        animationDuration: `${half.length * 3.6}s`,
                        animationTimingFunction: 'linear',
                        animationIterationCount: 'infinite',
                    }}
                >
                    {[...half, ...half].map((t, i) => {
                        const repeat = i >= items.length;
                        return (
                            <li key={i} aria-hidden={repeat || undefined} className='flex shrink-0 border-r border-dashed border-border'>
                                <Link
                                    href={`/projects?q=${encodeURIComponent(t.tag)}`}
                                    tabIndex={repeat ? -1 : undefined}
                                    className='group flex h-11 items-center gap-2 px-5 font-mono text-[12px] lowercase text-muted-foreground transition-colors hover:bg-muted/25 hover:text-foreground focus-visible:bg-muted/25 focus-visible:text-foreground'
                                >
                                    {t.svg ? (
                                        // trusted inline SVG from the build-time brands snapshot (libs/brands.ts)
                                        <span aria-hidden='true' className='-mx-0.5 size-5 shrink-0 [&>svg]:size-full [&_[opacity="0.1"]]:hidden' dangerouslySetInnerHTML={{ __html: t.svg }} />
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
        </div>
    );
}

/**
 * Who built it, at the foot of the write-up: one row per contributor in a framed sheet, with a
 * square portrait (grey until hovered), name, headline, bio and a link to their profile.
 */
function AuthorSheet({ people }: { people: Contributor[] }) {
    const rows = people.filter((p) => !!p.name);
    if (!rows.length) return null;

    return (
        <section aria-labelledby='authors-h' className='relative mt-14 border border-border bg-background'>
            <Brackets size={8} inset={-1} />
            <h2 id='authors-h' className='flex h-9 items-center gap-3 border-b border-dashed border-border px-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground'>
                <span><span aria-hidden='true' className='text-primary'>{'// '}</span>built by</span>
                <span className='h-px flex-1 bg-border' aria-hidden='true' />
                <span aria-hidden='true' className='tabular-nums text-muted-foreground/60'>{pad2(rows.length)}</span>
            </h2>
            <ul className='divide-y divide-dashed divide-border'>
                {rows.map((person, i) => {
                    const href = authorHref(person);
                    const headline = authorHeadline(person);
                    const initials = person.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
                    return (
                        <li key={person.id ?? i} className='group flex gap-4 p-4 sm:gap-5 sm:p-5'>
                            <Avatar className='size-16 shrink-0 rounded-none border border-border sm:size-20'>
                                <AvatarImage
                                    src={authorAvatar(person)}
                                    alt=''
                                    referrerPolicy='no-referrer'
                                    className='grayscale transition-[filter] duration-500 group-hover:grayscale-0 motion-reduce:transition-none'
                                />
                                <AvatarFallback className='rounded-none bg-muted font-mono text-sm text-muted-foreground'>{initials}</AvatarFallback>
                            </Avatar>
                            <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                                <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
                                    <p className='text-lg font-bold leading-tight text-foreground'>{person.name}</p>
                                    {href && (
                                        <a href={href} target='_blank' rel='noopener noreferrer' className='font-mono text-[10px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary'>
                                            profile <span aria-hidden='true'>↗</span>
                                            <span className='sr-only'> of {person.name}</span>
                                        </a>
                                    )}
                                </div>
                                {headline && <p className='font-mono text-[11px] uppercase tracking-widest text-muted-foreground'>{headline}</p>}
                                {person.bio && <p className='text-sm leading-relaxed text-muted-foreground'>{person.bio}</p>}
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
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
                {/* the cover opens the sheet, edge to edge under the title strip */}
                {data.thumbnail && (
                    <figure className='relative aspect-video overflow-hidden border-b border-border bg-muted md:aspect-21/9'>
                        <PostCoverImage src={data.thumbnail} alt={data.title} className='aspect-auto rounded-none object-top ring-0' />
                    </figure>
                )}
                {/* the tags run under the cover */}
                <TagBand tags={data.tags ?? []} />
                {/* title on the left; on lg a spec panel on the right: readouts, then the actions */}
                <div className='grid gap-10 bg-background/60 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12'>
                    <div className='flex min-w-0 flex-col gap-5'>
                        <h1 className='text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl'>{data.title}</h1>
                        {data.description && (
                            <p className='max-w-2xl text-lg leading-relaxed text-foreground/80'>{data.description}</p>
                        )}
                        {contributors.length > 0 && (
                            <div className='mt-auto border-t border-dashed border-border pt-5 text-sm text-muted-foreground'>
                                <CreditGroup label={contributors.length > 1 ? 'Contributors' : 'Contributor'} people={contributors} />
                            </div>
                        )}
                    </div>

                    <div className='flex flex-col gap-3 self-end'>
                        <Readouts
                            size='sm'
                            items={[
                                { label: 'started', value: started ? <time dateTime={isoDate(data.createdAt)}>{started}</time> : '—' },
                                { label: 'updated', value: updated ? <time dateTime={isoDate(data.updatedAt)}>{updated}</time> : '—' },
                                { label: 'status', value: status },
                                stack.length
                                    ? { label: 'stack', value: `${pad2(stack.length)} tools` }
                                    : { label: 'sections', value: headings.length ? pad2(headings.length) : '—' },
                            ]}
                        />
                        <div className='grid grid-cols-2 gap-2'>
                            <ExternalAction href={repoUrl} missing='source not public'>source</ExternalAction>
                            <ExternalAction href={demoUrl} missing='no live demo'>live demo</ExternalAction>
                        </div>
                    </div>
                </div>
            </header>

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
                    <AuthorSheet people={data.contributors ?? []} />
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
