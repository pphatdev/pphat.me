import { Suspense } from "react";
import { ProjectHero } from "./hero";
import { ProjectFillers, ProjectTile } from "@/shared/components/ui/project-tile";
import { Brackets } from "@/shared/components/tech/Brackets";
import { Spinner } from "@/shared/components/ui/loading";
import Link from "next/link";
import { upstream, parseUpstream } from "@/app/api/lib/client";
import { IProjectListResponse } from "@/shared/interfaces/projects";
import { Metadata } from "next";
import { openGraphBase } from "@/shared/seo/site";

const description = "Projects by LEAT Sophat: web applications, e-commerce platforms, digital libraries, and design work built with React, Next.js, and TypeScript.";

export const metadata: Metadata = {
    title: "Projects",
    description,
    alternates: { canonical: "/projects" },
    openGraph: { ...openGraphBase, title: "Projects | LEAT Sophat", description, url: "/projects" },
};

// with the featured first tile (four cells at lg) the first sheet fills five even rows
const PAGE_SIZE = 12;

const pad2 = (n: number) => String(n).padStart(2, "0");

type Props = {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

async function ProjectsContent({ searchParams }: Props) {
    const params = await searchParams;
    const initialSearch = typeof params.q === 'string' ? params.q : "";
    const currentPage = Math.max(1, (typeof params.page === 'string' ? parseInt(params.page, 10) : 1) || 1);

    // Fetch projects server-side
    const query = new URLSearchParams();
    if (currentPage > 1) query.append('page', currentPage.toString());
    query.append('limit', String(PAGE_SIZE));
    if (initialSearch) query.append('search', initialSearch);

    let projects: IProjectListResponse | null = null;
    let error: string | null = null;

    try {
        const response = await upstream(`/v1/api/projects?${query.toString()}`, {
            method: 'GET',
            next: { tags: ['projects'], revalidate: 3600 }
        });

        const { ok, data } = await parseUpstream<IProjectListResponse>(response);
        if (ok) {
            projects = data;
        } else {
            error = (data as unknown as { message?: string }).message || 'Failed to load projects';
        }
    } catch (err) {
        error = 'An error occurred while fetching projects';
        console.error(err);
    }

    const totalPages = projects?.pagination?.totalPages || 1;
    const items = projects?.data ?? [];

    const getPageUrl = (pageNumber: number) => {
        const q = new URLSearchParams();
        if (initialSearch) q.set('q', initialSearch);
        if (pageNumber > 1) q.set('page', pageNumber.toString());
        return `?${q.toString()}`;
    };

    const offset = (currentPage - 1) * PAGE_SIZE;
    // only the unfiltered first sheet leads with a featured project
    const featured = currentPage === 1 && !initialSearch && items.length > 1;
    const pager = "border px-3.5 py-2 font-mono text-xs";

    return (
        <section aria-label="Projects" className="mt-12 pb-16">
            {error && <p className="border border-destructive/40 p-4 font-mono text-sm text-destructive">error: {error}</p>}

            {projects?.data && items.length === 0 && (
                <div className="flex min-h-64 flex-col items-start justify-center gap-2 border bg-hatch p-8">
                    <p className="font-mono text-xs text-muted-foreground">{"✗ 0 matches"}</p>
                    <h2 className="text-xl font-bold">No projects found</h2>
                    <p className="max-w-md text-sm text-muted-foreground">
                        {initialSearch ? `Nothing matches "${initialSearch}". Try another word.` : "There are no projects to show yet."}
                    </p>
                </div>
            )}

            {items.length > 0 && (
                <div className="relative border border-border">
                    <Brackets size={10} inset={-1} />
                    <ul aria-label="Projects" className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
                        {items.map((project, index) => (
                            <ProjectTile key={project.id ?? project.slug} project={project} index={offset + index} featured={featured && index === 0} />
                        ))}
                        <ProjectFillers count={items.length} featured={featured} />
                    </ul>
                    <p className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70 sm:px-6">
                        <span className="tabular-nums">
                            {pad2(offset + 1)}–{pad2(offset + items.length)}
                            {projects?.pagination?.total !== undefined && <> of {pad2(projects.pagination.total)}</>}
                        </span>
                        {initialSearch && <span>matching &ldquo;{initialSearch}&rdquo;</span>}
                    </p>
                </div>
            )}

            {totalPages > 1 && (
                <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-4">
                    {currentPage > 1 ? (
                        <Link href={getPageUrl(currentPage - 1)} scroll={false} className={`${pager} hover:border-primary hover:text-primary`}>← prev</Link>
                    ) : <span className={`${pager} text-muted-foreground opacity-50`} aria-hidden="true">← prev</span>}
                    <span className="font-mono text-xs text-muted-foreground">
                        sheet {pad2(currentPage)} / {pad2(totalPages)}
                    </span>
                    {currentPage < totalPages ? (
                        <Link href={getPageUrl(currentPage + 1)} scroll={false} className={`${pager} hover:border-primary hover:text-primary`}>next →</Link>
                    ) : <span className={`${pager} text-muted-foreground opacity-50`} aria-hidden="true">next →</span>}
                </nav>
            )}
        </section>
    );
}

export default function Projects({ searchParams }: Props) {
    return (
        <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <Suspense fallback={<div className="mt-10 min-h-72 border" />}>
                <ProjectHero />
            </Suspense>
            <Suspense fallback={<div className="flex min-h-96 items-center justify-center"><Spinner variant="bars" /></div>}>
                <ProjectsContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}
