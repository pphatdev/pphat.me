import { Suspense } from "react";
import { BlogHero } from "./hero";
import { PostGrid, PostTile } from "@/shared/components/ui/post-tile";
import { Brackets } from "@/shared/components/tech/Brackets";
import { Spinner } from "@/shared/components/ui/loading";
import Link from "next/link";
import { upstream, parseUpstream } from "@/app/api/lib/client";
import { IArticleListResponse } from "@/shared/interfaces/articles";
import { Metadata } from "next";
import { openGraphBase } from "@/shared/seo/site";

const description = "Articles by LEAT Sophat on front-end development, UI/UX design, and the tools and lessons from building for the web.";

export const metadata: Metadata = {
    title: "Blog",
    description,
    alternates: { canonical: "/posts" },
    openGraph: { ...openGraphBase, title: "Blog | LEAT Sophat", description, url: "/posts" },
};

const PAGE_SIZE = 12;

type Props = {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

async function BlogsContent({ searchParams }: Props) {
    const params = await searchParams;
    const initialSearch = typeof params.q === 'string' ? params.q : "";
    const currentPage = Math.max(1, (typeof params.page === 'string' ? parseInt(params.page, 10) : 1) || 1);

    // Fetch articles server-side
    const query = new URLSearchParams();
    if (currentPage > 1) query.append('page', currentPage.toString());
    query.append('limit', String(PAGE_SIZE));
    // Never rely on the API key's role for visibility: only public articles.
    query.append('status', 'public');
    if (initialSearch) query.append('search', initialSearch);

    let articles: IArticleListResponse | null = null;
    let error: string | null = null;

    try {
        const response = await upstream(`/v1/api/articles?${query.toString()}`, {
            method: 'GET',
            next: { tags: ['articles', 'posts'], revalidate: 3600 }
        });

        const { ok, data } = await parseUpstream<IArticleListResponse>(response);
        if (ok) {
            articles = data;
        } else {
            error = (data as unknown as { message?: string }).message || 'Failed to load articles';
        }
    } catch (err) {
        error = 'An error occurred while fetching articles';
        console.error(err);
    }

    const totalPages = articles?.pagination?.totalPages || 1;

    const getPageUrl = (pageNumber: number) => {
        const q = new URLSearchParams();
        if (initialSearch) q.set('q', initialSearch);
        if (pageNumber > 1) q.set('page', pageNumber.toString());
        return `?${q.toString()}`;
    };

    const offset = (currentPage - 1) * PAGE_SIZE;
    const pager = "border px-3.5 py-2 font-mono text-xs";

    return (
        <section aria-label="Posts" className="mt-12">
            {error && <p className="border border-destructive/40 p-4 font-mono text-sm text-destructive">error: {error}</p>}

            {articles?.data && articles.data.length === 0 && (
                <div className="flex min-h-64 flex-col items-start justify-center gap-2 border bg-hatch p-8">
                    <p className="font-mono text-xs text-muted-foreground">{"✗ 0 matches"}</p>
                    <h2 className="text-xl font-bold">No posts found</h2>
                    <p className="max-w-md text-sm text-muted-foreground">
                        {initialSearch ? `Nothing matches "${initialSearch}". Try another word.` : "There are no posts to show yet."}
                    </p>
                </div>
            )}

            {articles?.data && articles.data.length > 0 && (
                <div className="relative border border-border">
                    <Brackets size={10} />
                    <PostGrid>
                        {articles.data.map((article, index) => (
                            <PostTile key={article.id || index} article={article} index={offset + index} />
                        ))}
                    </PostGrid>
                </div>
            )}

            {totalPages > 1 && (
                <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-4">
                    {currentPage > 1 ? (
                        <Link href={getPageUrl(currentPage - 1)} scroll={false} className={`${pager} hover:border-primary hover:text-primary`}>← newer</Link>
                    ) : <span className={`${pager} text-muted-foreground opacity-50`} aria-hidden="true">← newer</span>}
                    <span className="font-mono text-xs text-muted-foreground">
                        sheet {String(currentPage).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
                    </span>
                    {currentPage < totalPages ? (
                        <Link href={getPageUrl(currentPage + 1)} scroll={false} className={`${pager} hover:border-primary hover:text-primary`}>older →</Link>
                    ) : <span className={`${pager} text-muted-foreground opacity-50`} aria-hidden="true">older →</span>}
                </nav>
            )}
        </section>
    );
}

export default function Blogs({ searchParams }: Props) {
    return (
        <>
            <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
                <Suspense fallback={<div className="mt-10 min-h-72 border" />}>
                    <BlogHero />
                </Suspense>
                <Suspense fallback={<div className="flex min-h-96 items-center justify-center"><Spinner variant="bars" /></div>}>
                    <BlogsContent searchParams={searchParams} />
                </Suspense>
            </main>
        </>
    );
}
