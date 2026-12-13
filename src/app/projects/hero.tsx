'use client';
import React, { useState, useEffect } from "react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { Brackets, TitleStrip } from "@/shared/components/ui/tech"

export const ProjectHero = React.memo(() => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const initialSearch = searchParams?.get('q') || "";

    const [searchQuery, setSearchQuery] = useState(initialSearch);
    const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);

    // Debounce search query
    useEffect(() => {
        const handler = setTimeout(() => {
            if (searchQuery !== debouncedSearch) {
                setDebouncedSearch(searchQuery);
            }
        }, 300);
        return () => clearTimeout(handler);
    }, [searchQuery, debouncedSearch]);

    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    // Update URL when debouncedSearch changes
    useEffect(() => {
        if (!isMounted) return;

        const params = new URLSearchParams(window.location.search);
        const currentQ = params.get('q') || "";
        
        if (debouncedSearch === currentQ) return; // Prevent infinite loops

        if (debouncedSearch) {
            params.set('q', debouncedSearch);
        } else {
            params.delete('q');
        }
        
        // Reset to page 1 on new search
        params.delete('page');

        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, [debouncedSearch, pathname, router, isMounted]);

    const handleInputChange = React.useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value);
    }, []);

    const onClearSearch = React.useCallback(() => {
        setSearchQuery("");
    }, []);

    return (
        <header className="relative mt-6 border bg-background bg-dot-grid sm:mt-10">
            <Brackets size={10} />
            <TitleStrip cells={[["dwg", "prj-000"], ["title", "project index"], ["sheet", "01 / 01"]]} status="shipped" />
            <div className="flex flex-wrap items-end justify-between gap-8 p-6 sm:p-12">
                <div className="max-w-2xl">
                    <p className="mb-2.5 font-mono text-[13px] text-primary">{"// work · index"}</p>
                    <h1 className="font-display text-5xl uppercase sm:text-7xl">Projects</h1>
                    <p className="mt-4 text-base leading-relaxed text-foreground/80 sm:text-[17px]">
                        Products, tools and sites I&apos;ve designed and built, from CLIs to client websites. Each one has a case study.
                    </p>
                </div>
                <div role="search" className="flex w-full items-center border bg-card font-mono text-sm focus-within:border-primary sm:max-w-xs">
                    <label htmlFor="project-search" className="shrink-0 pl-3 text-primary">$ find</label>
                    <input
                        id="project-search"
                        type="search"
                        placeholder="title, keyword…"
                        value={searchQuery}
                        onChange={handleInputChange}
                        className="h-11 min-w-0 flex-1 bg-transparent px-2.5 outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
                    />
                    {searchQuery && (
                        <button type="button" onClick={onClearSearch} className="px-3 text-xs text-muted-foreground hover:text-foreground">
                            clear
                        </button>
                    )}
                </div>
            </div>
        </header>
    )
});

ProjectHero.displayName = 'ProjectHero';