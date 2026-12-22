'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Readouts } from '@/shared/components/ui/tech';
import menu from '@/shared/data/menu.json';
import { cn } from '@/shared/libs/utils';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** The path as asked for, lowercased, without a trailing slash. */
const normalise = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path).toLowerCase();

/** The first segment as a nav link (`/projects/x` → `/projects`), or `/` at the root. */
const sectionOf = (path: string) => `/${normalise(path).split('/').filter(Boolean)[0] ?? ''}`;

/** Edit distance (insert, delete, substitute), one row at a time. */
function distance(a: string, b: string): number {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        const row = [i];
        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        prev = row;
    }
    return prev[b.length];
}

type Slugged = { slug?: string; published?: boolean };

async function slugs(url: string, base: string): Promise<string[]> {
    const res = await fetch(url);
    if (!res.ok) return [];
    const body = (await res.json()) as { data?: Slugged[] };
    // the projects list does not filter drafts; a draft would only 404 again
    return (body.data ?? []).filter((item) => item.slug && item.published !== false).map((item) => `${base}/${item.slug}`);
}

/** Every page a visitor can land on: the nav, the projects, the public posts. Fetched once per page load. */
let candidates: Promise<string[]> | null = null;
function loadCandidates(): Promise<string[]> {
    candidates ??= Promise.allSettled([slugs('/api/projects?limit=100', '/projects'), slugs('/api/articles?limit=100', '/posts')]).then(
        (results) => [...menu.navbar.map((page) => page.link), '/brand', ...results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))],
    );
    return candidates;
}

type Closest = { state: 'searching' } | { state: 'done'; match: string | null };

/**
 * The nearest real page to the path that was asked for: a typo (`/projects/maskifi`) or an old
 * route (`/blogs/x` for `/posts/x`). A match must be within a quarter of the path's length in edits
 * (at least 2), so an unrelated path suggests nothing.
 */
function useClosest(pathname: string): Closest {
    const [closest, setClosest] = useState<Closest>({ state: 'searching' });
    useEffect(() => {
        let live = true;
        const asked = normalise(pathname);
        loadCandidates()
            .then((pages) => {
                let best: string | null = null;
                let bestDistance = Infinity;
                for (const page of pages) {
                    const d = distance(asked, page.toLowerCase());
                    if (d > 0 && d < bestDistance) [best, bestDistance] = [page, d];
                }
                const limit = Math.max(2, Math.ceil(asked.length / 4));
                if (live) setClosest({ state: 'done', match: bestDistance <= limit ? best : null });
            })
            .catch(() => live && setClosest({ state: 'done', match: null }));
        return () => {
            live = false;
        };
    }, [pathname]);
    return closest;
}

/**
 * The 404's terminal: the path that was asked for and the answer, then a search for the nearest
 * real page, offered as a link. The result is announced politely.
 */
export function MissingPath() {
    const pathname = usePathname() || '/';
    const closest = useClosest(pathname);

    return (
        <div className="flex flex-col border border-border bg-code font-mono text-[13px] text-code-foreground">
            <p className="flex min-w-0 items-center gap-2 px-4 py-3">
                <span aria-hidden="true" className="shrink-0 text-code-accent">$</span>
                <span className="shrink-0 text-code-muted">open</span>
                <span className="min-w-0 truncate" title={pathname}>{pathname}</span>
                <span className="ml-auto shrink-0 text-destructive">✗ 404</span>
            </p>
            <div aria-live="polite" className="flex flex-col gap-2 border-t border-dashed border-code-border px-4 py-3">
                <p className="flex items-center gap-2">
                    <span aria-hidden="true" className="shrink-0 text-code-accent">$</span>
                    <span className="text-code-muted">find --closest</span>
                    {closest.state === 'searching' && <span className="ml-auto animate-pulse text-code-muted motion-reduce:animate-none">searching…</span>}
                </p>
                {closest.state === 'done' && (closest.match ? (
                    <Link href={closest.match} className="group flex min-w-0 items-center gap-2 text-code-foreground">
                        <span aria-hidden="true" className="shrink-0 text-code-accent">→</span>
                        <span className="shrink-0 text-code-muted">did you mean</span>
                        <span className="min-w-0 truncate underline decoration-code-accent/50 underline-offset-4 group-hover:decoration-code-accent">{closest.match}</span>
                        <span aria-hidden="true" className="ml-auto shrink-0 text-code-accent transition-transform group-hover:translate-x-0.5">✓ open</span>
                    </Link>
                ) : (
                    <p className="text-code-muted">
                        <span aria-hidden="true">→ </span>no close match; try the pages below
                    </p>
                ))}
            </div>
        </div>
    );
}

/** The 404's readouts: the code, then where the visitor was and the nearest page found. */
export function NotFoundReadouts() {
    const pathname = usePathname() || '/';
    const closest = useClosest(pathname);
    const match = closest.state === 'done' ? closest.match : null;

    return (
        <Readouts
            size="md"
            items={[
                { label: 'code', value: <span className="text-destructive">404</span> },
                { label: 'status', value: 'not found' },
                { label: 'section', value: <span className="block truncate">{sectionOf(pathname)}</span> },
                {
                    label: 'closest',
                    value: closest.state === 'searching'
                        ? <span className="text-muted-foreground">…</span>
                        : <span className={cn('block truncate', match ? 'text-primary' : 'text-muted-foreground')}>{match ? match.split('/').filter(Boolean).pop() ?? '/' : 'none'}</span>,
                },
            ]}
        />
    );
}

/** `// where to next`: the nav pages as numbered rows, the section the visitor was in marked. */
export function WhereNext() {
    const section = sectionOf(usePathname() || '/');

    return (
        <nav aria-label="Where to next">
            <p className="border-b border-foreground pb-2.5 font-mono text-xs text-muted-foreground">{'// where to next'}</p>
            <ul className="font-mono text-sm">
                {menu.navbar.map((page, i) => {
                    const here = page.link !== '/' && page.link === section;
                    return (
                        <li key={page.link}>
                            <Link
                                href={page.link}
                                className={cn(
                                    'group flex items-center gap-3 border-b border-dashed border-border py-2.5 pl-3 text-muted-foreground transition-colors hover:text-foreground',
                                    here && 'shadow-[inset_2px_0_0_hsl(var(--primary))]',
                                )}
                            >
                                <span className="tabular-nums text-xs text-primary">{pad2(i + 1)}</span>
                                <span className="lowercase text-foreground">{page.name}</span>
                                <span className="text-xs">{page.link}</span>
                                {here && <span className="text-[10px] uppercase tracking-widest text-primary">you were here</span>}
                                <span aria-hidden="true" className="ml-auto transition-transform group-hover:translate-x-0.5">→</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
