import { Suspense } from "react";
import { PostsHero } from "./hero";
import { formatDate, PostFillers, PostGrid, PostTile } from "@/shared/components/ui/post-tile";
import { Brackets } from "@/shared/components/tech/Brackets";
import { Spinner } from "@/shared/components/ui/loading";
import Link from "next/link";
import { upstream, parseUpstream } from "@/app/api/lib/client";
import { IArticle, IArticleListResponse } from "@/shared/interfaces/articles";
import { hasTag, tagKey, tallyTags } from "@/shared/libs/tags";
import { Metadata } from "next";
import { OG_IMAGES, openGraphBase, SITE_URL, twitterBase } from "@/shared/seo/site";
import { collectionPageStructuredData, JsonLd } from "@/shared/seo/structured-data";

const description = "Articles by LEAT Sophat on front-end development, UI/UX design, and the tools and lessons from building for the web.";

export const metadata: Metadata = {
    title: "Blog",
    description,
    alternates: {
        canonical: "/posts",
        types: {
            "application/rss+xml": "/blogs/rss.xml",
            "application/atom+xml": "/blogs/atom.xml",
        },
    },
    openGraph: {
        ...openGraphBase,
        title: "Blog | LEAT Sophat",
        description,
        url: "/posts",
        images: [OG_IMAGES.posts],
    },
    twitter: {
        ...twitterBase,
        title: "Blog | LEAT Sophat",
        description,
        images: [{ url: OG_IMAGES.posts.url, alt: OG_IMAGES.posts.alt }],
    },
};

// the featured first post takes a row of its own, so the first sheet still ends on full rows
const PAGE_SIZE = 12;

const pad2 = (n: number) => String(n).padStart(2, "0");

// Tags are counted and filtered here, over the whole public catalogue, as on /projects:
// the API's `search` does not look at tags.
const CATALOGUE_LIMIT = 100;

async function getArticles(search: string, page: number, limit: number): Promise<{ data: IArticleListResponse | null; error: string | null }> {
    const query = new URLSearchParams();
    if (page > 1) query.append('page', page.toString());
    query.append('limit', String(limit));
    // Never rely on the API key's role for visibility: only public articles.
    query.append('status', 'public');
    if (search) query.append('search', search);
    try {
        const response = await upstream(`/v1/api/articles?${query.toString()}`, {
            method: 'GET',
            next: { tags: ['articles', 'posts'], revalidate: 3600 }
        });
        const { ok, data } = await parseUpstream<IArticleListResponse>(response);
        if (ok) return { data, error: null };
        return { data: null, error: (data as unknown as { message?: string }).message || 'Failed to load articles' };
    } catch (err) {
        console.error(err);
        return { data: null, error: 'An error occurred while fetching articles' };
    }
}

/** The newest of the dates, as the readouts print dates. */
const newest = (dates: string[]) => {
    const times = dates.map((d) => new Date(d).getTime()).filter((t) => !Number.isNaN(t));
    return times.length ? formatDate(new Date(Math.max(...times)).toISOString()) : null;
};

type Props = {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

async function BlogsContent({ searchParams }: Props) {
    const params = await searchParams;
    const initialSearch = typeof params.q === 'string' ? params.q : "";
    const currentPage = Math.max(1, (typeof params.page === 'string' ? parseInt(params.page, 10) : 1) || 1);

    const tagParam = typeof params.tag === 'string' ? tagKey(params.tag) : "";
    const active = tagParam || null;

    const catalogueRes = await getArticles("", 1, CATALOGUE_LIMIT);
    const catalogue: IArticle[] = catalogueRes.data?.data ?? [];
    const tags = tallyTags(catalogue);

    let articles: IArticleListResponse | null;
    let error: string | null;
    if (active) {
        // a tag narrows the whole result set, so page it here
        const source = initialSearch ? await getArticles(initialSearch, 1, CATALOGUE_LIMIT) : catalogueRes;
        const matched = (source.data?.data ?? []).filter((article) => hasTag(article, active));
        const totalPages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
        error = source.error;
        articles = source.data && {
            ...source.data,
            data: matched.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
            pagination: { ...source.data.pagination, page: currentPage, limit: PAGE_SIZE, total: matched.length, totalPages },
        };
    } else {
        ({ data: articles, error } = await getArticles(initialSearch, currentPage, PAGE_SIZE));
    }
    const activeLabel = active ? tags.find((t) => t.key === active)?.label ?? active : null;

    const totalPages = articles?.pagination?.totalPages || 1;
    const items = articles?.data ?? [];

    const getPageUrl = (pageNumber: number) => {
        const q = new URLSearchParams();
        if (initialSearch) q.set('q', initialSearch);
        if (active) q.set('tag', active);
        if (pageNumber > 1) q.set('page', pageNumber.toString());
        return `?${q.toString()}`;
    };

    const offset = (currentPage - 1) * PAGE_SIZE;
    // only the unfiltered first sheet leads with the newest post
    const featured = currentPage === 1 && !initialSearch && !active && items.length > 0;
    const pager = "border px-3.5 py-2 font-mono text-xs";

    return (
        <>
            <JsonLd
                data={collectionPageStructuredData({
                    name: "Blog",
                    path: "/posts",
                    description,
                    image: OG_IMAGES.posts.url,
                    items: items.map((a) => ({
                        name: a.title,
                        url: `${SITE_URL}/posts/${encodeURIComponent(a.slug)}`,
                    })),
                })}
            />
            <PostsHero
                total={catalogueRes.data ? (catalogueRes.data.pagination?.total ?? catalogue.length) : null}
                tags={tags}
                active={active}
                query={initialSearch}
                shown={articles?.pagination?.total ?? null}
                updated={newest(catalogue.map((a) => a.createdAt))}
                page={currentPage}
                pages={totalPages}
                covers={catalogue.map((a) => a.thumbnail).filter((t): t is string => Boolean(t)).slice(0, 12)}
            />
            <section aria-label="Posts" className="mt-12 pb-16">
                {error && <p className="border border-destructive/40 p-4 font-mono text-sm text-destructive">error: {error}</p>}

                {articles?.data && items.length === 0 && (
                    <div className="flex min-h-64 flex-col items-start justify-center gap-2 border bg-hatch p-8">
                        <p className="font-mono text-xs text-muted-foreground">{"✗ 0 matches"}</p>
                        <h2 className="text-xl font-bold">No posts found</h2>
                        <p className="max-w-md text-sm text-muted-foreground">
                            {initialSearch || activeLabel
                                ? `Nothing matches ${[initialSearch && `"${initialSearch}"`, activeLabel && `#${activeLabel}`].filter(Boolean).join(" in ")}. Try another word or topic.`
                                : "There are no posts to show yet."}
                        </p>
                    </div>
                )}

                {items.length > 0 && (
                    <div className="relative border border-border">
                        <Brackets size={10} inset={-1} />
                        <PostGrid>
                            {items.map((article, index) => (
                                <PostTile key={article.id || article.slug} article={article} index={offset + index} featured={featured && index === 0} />
                            ))}
                            <PostFillers count={items.length - (featured ? 1 : 0)} />
                        </PostGrid>
                        <p className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground sm:px-6">
                            <span className="tabular-nums">
                                {pad2(offset + 1)}–{pad2(offset + items.length)}
                                {articles?.pagination?.total !== undefined && <> of {pad2(articles.pagination.total)}</>}
                            </span>
                            {(initialSearch || activeLabel) && (
                                <span>
                                    {initialSearch && <>matching &ldquo;{initialSearch}&rdquo;</>}
                                    {initialSearch && activeLabel && " · "}
                                    {activeLabel && <>tagged #{activeLabel}</>}
                                </span>
                            )}
                        </p>
                    </div>
                )}

                {totalPages > 1 && (
                    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-4">
                        {currentPage > 1 ? (
                            <Link href={getPageUrl(currentPage - 1)} scroll={false} className={`${pager} hover:border-primary hover:text-primary`}>← newer</Link>
                        ) : <span className={`${pager} border-dashed text-muted-foreground`} aria-hidden="true">← newer</span>}
                        <span className="font-mono text-xs text-muted-foreground">
                            sheet {pad2(currentPage)} / {pad2(totalPages)}
                        </span>
                        {currentPage < totalPages ? (
                            <Link href={getPageUrl(currentPage + 1)} scroll={false} className={`${pager} hover:border-primary hover:text-primary`}>older →</Link>
                        ) : <span className={`${pager} border-dashed text-muted-foreground`} aria-hidden="true">older →</span>}
                    </nav>
                )}
            </section>
        </>
    );
}

export default function Blogs({ searchParams }: Props) {
    return (
        <main className="mx-auto w-full max-w-7xl px-4 sm:px-6">
            <Suspense fallback={<>
                <div className="mt-6 min-h-72 border sm:mt-10" />
                <div className="flex min-h-96 items-center justify-center"><Spinner variant="bars" /></div>
            </>}>
                <BlogsContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}
