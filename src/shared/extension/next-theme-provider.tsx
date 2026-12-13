'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { type ThemeProviderProps } from 'next-themes';

// Inline scripts only run from the server HTML. When React renders the root
// layout in the browser (a 404 thrown before the shell streams makes Next
// client-render the whole document), React would create them as dead nodes and
// warn "Encountered a script tag while rendering React component". Typing them
// text/plain on the client marks them as data blocks: same no-op, no warning.
// next-themes already flags its script suppressHydrationWarning, and so do we.
const scriptType = typeof window === 'undefined' ? 'text/javascript' : 'text/plain';

// The deployed bundle (OpenNext's esbuild pass, keepNames) rewrites next-themes'
// stringified theme-init function with __name(fn, "fn") calls but not the
// helper, so the blocking script would throw "__name is not defined" before
// hydration. Define it first; render this in <head>, ahead of the provider.
const NAME_SHIM = 'var __name=function(t,n){try{Object.defineProperty(t,"name",{value:n,configurable:true})}catch(e){}return t};var __name2=__name;';

export function NameShim() {
    return <script suppressHydrationWarning type={scriptType} dangerouslySetInnerHTML={{ __html: NAME_SHIM }} />;
}

export function ThemeProvider({ children, scriptProps, ...props }: ThemeProviderProps) {
    return (
        <NextThemesProvider {...props} scriptProps={{ ...scriptProps, type: scriptType }}>
            {children}
        </NextThemesProvider>
    );
}
