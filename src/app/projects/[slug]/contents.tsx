"use client";

import { useEffect, useState } from 'react';
import { cn } from '@/shared/libs/utils';

const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * The write-up's `// contents` rail: a hairline progress bar for how far the article has been
 * read, then the numbered sections with the one in view marked by a primary edge.
 * Works without JS as a plain list of anchors.
 */
export function ProjectContents({ headings, articleId }: {
    headings: { id: string; text: string }[];
    articleId: string;
}) {
    const [active, setActive] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const targets = headings
            .map((h) => document.getElementById(h.id))
            .filter((el): el is HTMLElement => !!el);
        if (!targets.length) return;

        // the last heading above the top third of the viewport is the current section
        const observer = new IntersectionObserver(
            () => {
                const line = window.innerHeight / 3;
                let current: string | null = null;
                for (const el of targets) {
                    if (el.getBoundingClientRect().top <= line) current = el.id;
                    else break;
                }
                setActive(current ?? targets[0].id);
            },
            { rootMargin: '0px 0px -66% 0px', threshold: [0, 1] },
        );
        targets.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [headings]);

    useEffect(() => {
        const article = document.getElementById(articleId);
        if (!article) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            const rect = article.getBoundingClientRect();
            const span = rect.height - window.innerHeight * 0.6;
            const read = span > 0 ? (window.innerHeight * 0.4 - rect.top) / span : rect.top < 0 ? 1 : 0;
            setProgress(Math.min(1, Math.max(0, read)));
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, [articleId]);

    return (
        <nav aria-label='Contents' className='hidden lg:block'>
            <p className='border-b border-foreground pb-2.5 text-muted-foreground'>{'// contents'}</p>
            <div
                role='progressbar'
                aria-label='Reading progress'
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
                className='h-0.5 bg-border'
            >
                <div className='h-full origin-left bg-primary' style={{ transform: `scaleX(${progress})` }} />
            </div>
            <ol>
                {headings.map((heading, index) => {
                    const current = heading.id === active;
                    return (
                        <li key={heading.id}>
                            <a
                                href={`#${heading.id}`}
                                aria-current={current ? 'location' : undefined}
                                className={cn(
                                    'flex gap-2.5 border-b border-dashed py-2.5 pl-3 transition-[color,box-shadow] duration-200 hover:text-foreground',
                                    current ? 'text-foreground shadow-[inset_2px_0_0_hsl(var(--primary))]' : 'text-muted-foreground',
                                )}
                            >
                                <span className={current ? 'text-primary' : 'text-muted-foreground/60'}>{pad2(index + 1)}</span>
                                <span>{heading.text}</span>
                            </a>
                        </li>
                    );
                })}
            </ol>
            <a
                href='#top'
                className='mt-6 flex justify-between border border-dashed border-border p-3 text-muted-foreground hover:border-foreground hover:text-foreground'
            >
                back to top <span aria-hidden='true'>↑</span>
            </a>
        </nav>
    );
}
