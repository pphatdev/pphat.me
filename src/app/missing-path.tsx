'use client';

import { usePathname } from 'next/navigation';

/** The 404's terminal line: the path that was asked for, and the answer. */
export function MissingPath() {
    const pathname = usePathname() || '/';
    return (
        <p className="flex min-w-0 items-center gap-2 border border-border bg-code px-4 py-3 font-mono text-[13px] text-code-foreground">
            <span aria-hidden="true" className="shrink-0 text-code-accent">$</span>
            <span className="shrink-0 text-code-muted">open</span>
            <span className="min-w-0 truncate" title={pathname}>{pathname}</span>
            <span className="ml-auto shrink-0 text-destructive">✗ 404</span>
        </p>
    );
}
