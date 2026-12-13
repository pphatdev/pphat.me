'use client';
import React, { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** `$ find` box: writes `?q=` after a 300ms pause, keeps the other params (the tag), drops the page. */
export function ProjectSearch() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const initialSearch = searchParams?.get('q') || "";

    const [searchQuery, setSearchQuery] = useState(initialSearch);

    useEffect(() => {
        const handler = setTimeout(() => {
            const params = new URLSearchParams(window.location.search);
            if (searchQuery === (params.get('q') || "")) return;
            if (searchQuery) params.set('q', searchQuery);
            else params.delete('q');
            params.delete('page');
            const qs = params.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        }, 300);
        return () => clearTimeout(handler);
    }, [searchQuery, pathname, router]);

    return (
        <div role="search" className="flex w-full items-center border bg-card font-mono text-sm focus-within:border-primary">
            <label htmlFor="project-search" className="shrink-0 pl-3 text-primary">$ find</label>
            <input
                id="project-search"
                type="search"
                placeholder="title, keyword…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-11 min-w-0 flex-1 bg-transparent px-2.5 outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
                <button type="button" onClick={() => setSearchQuery("")} className="px-3 text-xs text-muted-foreground hover:text-foreground">
                    clear
                </button>
            )}
        </div>
    );
}
