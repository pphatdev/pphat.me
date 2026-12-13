import { Metadata } from 'next';
import Link from 'next/link';
import { Brackets, Readouts, TitleStrip } from '@/shared/components/ui/tech';
import menu from '@/shared/data/menu.json';
import { MissingPath } from './missing-path';

export const metadata: Metadata = {
    title: `404 - Page Not Found`,
    description: 'The page you were looking for does not exist or has been moved.',
    // Never index error pages.
    robots: { index: false, follow: true },
};

const pad2 = (n: number) => String(n).padStart(2, '0');

/** 404 is an error sheet: what went wrong and the path asked for on the left, where to go next on the right. */
export default function NotFound() {
    const pages = menu.navbar;

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-16">
            <div className="relative border bg-background bg-dot-grid">
                <Brackets size={10} />
                <TitleStrip cells={[['dwg', 'err-404'], ['title', 'page not found'], ['sheet', '— / —']]} status="missing" pulse={false} />

                <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
                    <div className="flex min-w-0 flex-col gap-6">
                        <p className="font-mono text-[13px] text-primary">{'// error · 404'}</p>
                        <h1 className="font-display text-5xl uppercase leading-[1.05] sm:text-7xl">
                            Page not <span className="text-primary">found.</span>
                        </h1>
                        <p className="max-w-lg text-base leading-relaxed text-foreground/80 sm:text-[17px]">
                            There&apos;s no sheet at this address. It may have moved, or the link has a typo.
                        </p>
                        <div className="max-w-lg">
                            <MissingPath />
                        </div>
                        <div className="flex flex-wrap gap-2.5 font-mono text-xs uppercase tracking-widest">
                            <Link href="/" className="flex h-10 items-center gap-3 bg-foreground px-4 font-bold text-background transition-opacity hover:opacity-85">
                                back home <span aria-hidden="true">→</span>
                            </Link>
                            <Link href="/posts" className="group relative flex h-10 items-center gap-3 overflow-hidden border border-border bg-background px-4 text-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background">
                                <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                                <span className="relative">read the journal</span>
                                <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                            </Link>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-col gap-6 self-end">
                        {/* the code itself, huge and faint, above the readouts */}
                        <div className="flex flex-col gap-4">
                            <span aria-hidden="true" className="select-none self-end font-display text-[6rem] leading-[0.8] text-foreground/10 sm:text-[8rem]">404</span>
                            <Readouts
                                size="md"
                                items={[
                                    { label: 'code', value: <span className="text-destructive">404</span> },
                                    { label: 'status', value: 'not found' },
                                    { label: 'index', value: 'noindex' },
                                    { label: 'pages', value: pad2(pages.length) },
                                ]}
                            />
                        </div>

                        <nav aria-label="Where to next">
                            <p className="border-b border-foreground pb-2.5 font-mono text-xs text-muted-foreground">{'// where to next'}</p>
                            <ul className="font-mono text-sm">
                                {pages.map((page, i) => (
                                    <li key={page.link}>
                                        <Link href={page.link} className="group flex items-center gap-3 border-b border-dashed border-border py-2.5 text-muted-foreground transition-colors hover:text-foreground">
                                            <span className="tabular-nums text-xs text-primary">{pad2(i + 1)}</span>
                                            <span className="lowercase text-foreground">{page.name}</span>
                                            <span className="text-xs">{page.link}</span>
                                            <span aria-hidden="true" className="ml-auto transition-transform group-hover:translate-x-0.5">→</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    </div>
                </div>
            </div>
        </main>
    );
}
