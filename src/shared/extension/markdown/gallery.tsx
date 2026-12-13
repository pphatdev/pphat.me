"use client";

import React from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { cn } from '@/shared/libs/utils';
import { Brackets } from '@/shared/components/tech/Brackets';
import { InGalleryContext } from './gallery-context';

interface MarkdownGalleryProps extends React.HTMLAttributes<HTMLDivElement> {
    children?: React.ReactNode;
    'data-columns'?: string;
    'data-captions'?: string;
    layout?: string;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

function getColumnsClass(columnsValue?: string): string {
    const columns = Number(columnsValue);
    if (columns >= 4) return 'sm:columns-2 lg:columns-4';
    if (columns === 3) return 'sm:columns-2 lg:columns-3';
    return 'sm:columns-2';
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Square mono control, as in the sheet strips. */
const CONTROL = 'inline-flex size-7 items-center justify-center border border-border bg-background font-mono text-xs text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-40';
const LIGHTBOX_CONTROL = 'inline-flex h-9 min-w-9 items-center justify-center border border-white/20 bg-black/50 px-3 font-mono text-[11px] uppercase tracking-widest text-white/80 transition-colors hover:border-white hover:text-white';

/**
 * `<div class="blog-gallery">` in a write-up. `data-layout="snap"`: a framed strip of figures
 * that scrolls sideways, with a counter, prev/next and a scroll gauge; otherwise a masonry of
 * figures (`data-columns` 2–4). `data-captions="true"` prints each image's alt as its caption.
 * Any figure opens the lightbox (← → to step, R to rotate, Esc to close).
 */
export function MarkdownGallery({
    children,
    className,
    'data-columns': dataColumns,
    'data-captions': dataCaptions,
    layout,
}: MarkdownGalleryProps) {
    const pathname = usePathname();
    const assetApiPath = React.useMemo(() => {
        const [section] = pathname.split('/').filter(Boolean);
        return section === 'projects' ? '/api/project' : '/api/post';
    }, [pathname]);
    const [selectedImage, setSelectedImage] = React.useState<{ src: string; alt: string; } | null>(null);
    const [currentIndex, setCurrentIndex] = React.useState<number>(0);
    const [imageLoading, setImageLoading] = React.useState(false);
    const [rotation, setRotation] = React.useState<number>(0);
    const showCaptions = dataCaptions === 'true';
    const [loadedMap, setLoadedMap] = React.useState<Record<number, boolean>>({});
    const [snapIndex, setSnapIndex] = React.useState(0);
    const [snapLast, setSnapLast] = React.useState(0);
    const [scrollProgress, setScrollProgress] = React.useState(0);
    const isSnapLayout = layout === 'snap' || layout === 'snap-x';
    const snapScrollerRef = React.useRef<HTMLDivElement>(null);
    const closeRef = React.useRef<HTMLButtonElement>(null);
    const openerRef = React.useRef<HTMLElement | null>(null);

    const currentSlug = React.useMemo(() => {
        const segments = pathname.split('/').filter(Boolean);
        return segments[segments.length - 1] || '';
    }, [pathname]);

    const resolveImageSrc = React.useCallback((value?: string) => {
        if (!value) return value;

        const trimmed = value.trim();
        if (
            trimmed.startsWith('http://')
            || trimmed.startsWith('https://')
            || trimmed.startsWith('//')
            || trimmed.startsWith('/')
            || trimmed.startsWith('data:')
            || trimmed.startsWith('blob:')
        ) {
            return trimmed;
        }

        if (!currentSlug) return trimmed;

        const asset = trimmed.replace(/^\.\//, '');
        return `${assetApiPath}?slug=${encodeURIComponent(currentSlug)}&asset=${encodeURIComponent(asset)}`;
    }, [assetApiPath, currentSlug]);

    const markLoaded = React.useCallback((index: number) => {
        setLoadedMap((prev) => (prev[index] ? prev : { ...prev, [index]: true }));
    }, []);

    const items = React.Children.toArray(children).filter((child) => {
        if (typeof child === 'string') return child.trim().length > 0;
        return React.isValidElement(child);
    });

    const getImageData = React.useCallback((item: React.ReactNode) => {
        type Props = { src?: string; alt?: string; children?: React.ReactNode };
        const find = (element: React.ReactElement<Props>): { src?: string; alt?: string } | null => {
            if (element.type === 'img' || element.props?.src) {
                return { src: resolveImageSrc(element.props.src), alt: element.props.alt };
            }
            for (const child of React.Children.toArray(element.props?.children)) {
                if (React.isValidElement<Props>(child)) {
                    const result = find(child);
                    if (result) return result;
                }
            }
            return null;
        };
        return React.isValidElement<Props>(item) ? find(item) : null;
    }, [resolveImageSrc]);

    // the lightbox asks image CDNs for a 1000px rendition
    const fullSize = (url: string): string => {
        try {
            const urlObj = new URL(url);
            urlObj.searchParams.set('w', '1000');
            urlObj.searchParams.set('width', '1000');
            return urlObj.toString();
        } catch {
            return url;
        }
    };

    const openImage = React.useCallback((item: React.ReactNode, index: number) => {
        const imageData = getImageData(item);
        if (!imageData?.src) return;
        setImageLoading(true);
        setCurrentIndex(index);
        setRotation(0);
        setSelectedImage({ src: fullSize(imageData.src), alt: imageData.alt || 'Image' });
    }, [getImageData]);

    const handleNext = React.useCallback(() => {
        const nextIndex = (currentIndex + 1) % items.length;
        openImage(items[nextIndex], nextIndex);
    }, [currentIndex, items, openImage]);

    const handlePrev = React.useCallback(() => {
        const prevIndex = (currentIndex - 1 + items.length) % items.length;
        openImage(items[prevIndex], prevIndex);
    }, [currentIndex, items, openImage]);

    const handleClose = React.useCallback(() => {
        setSelectedImage(null);
        setImageLoading(false);
        setRotation(0);
        openerRef.current?.focus();
    }, []);

    const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

    const handleDownload = async () => {
        if (!selectedImage) return;
        try {
            const response = await fetch(selectedImage.src);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = selectedImage.alt || 'image';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error downloading image:', error);
        }
    };

    const handleSnapScroll = React.useCallback((direction: 'prev' | 'next') => {
        const container = snapScrollerRef.current;
        if (!container) return;

        const nextTarget = direction === 'next'
            ? Math.min(snapIndex + 1, items.length - 1)
            : Math.max(snapIndex - 1, 0);

        const cards = container.querySelectorAll('figure');
        const targetCard = cards[nextTarget] as HTMLElement | undefined;
        if (targetCard) {
            container.scrollTo({ left: targetCard.offsetLeft, behavior: reducedMotion() ? 'auto' : 'smooth' });
            setSnapIndex(nextTarget);
        }
    }, [snapIndex, items.length]);

    // snap strip: which figure is nearest the middle, and how far along the strip is
    React.useEffect(() => {
        if (!isSnapLayout) return;
        const container = snapScrollerRef.current;
        if (!container) return;

        let rafId: number | null = null;
        const update = () => {
            const cards = Array.from(container.querySelectorAll('figure')) as HTMLElement[];
            if (cards.length === 0) return;

            const nextProgress = container.scrollWidth === 0
                ? 100
                : Math.min(((container.scrollLeft + container.clientWidth) / container.scrollWidth) * 100, 100);
            setScrollProgress((prev) => (Math.abs(prev - nextProgress) < 0.1 ? prev : nextProgress));

            // the figures whose middle is inside the strip: shown as "01–03 / 07"
            const rect = container.getBoundingClientRect();
            const visible = cards
                .map((card, index) => {
                    const r = card.getBoundingClientRect();
                    const mid = r.left + r.width / 2;
                    return mid >= rect.left && mid <= rect.right ? index : -1;
                })
                .filter((index) => index >= 0);
            const first = visible[0] ?? 0;
            const last = visible[visible.length - 1] ?? first;
            setSnapIndex((prev) => (prev === first ? prev : first));
            setSnapLast((prev) => (prev === last ? prev : last));
        };

        const onScroll = () => {
            if (rafId !== null) window.cancelAnimationFrame(rafId);
            rafId = window.requestAnimationFrame(update);
        };

        rafId = window.requestAnimationFrame(update);
        container.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);

        return () => {
            if (rafId !== null) window.cancelAnimationFrame(rafId);
            container.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, [isSnapLayout, items.length]);

    // lightbox: keys, scroll lock, focus on close button
    React.useEffect(() => {
        if (!selectedImage) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') handleClose();
            if (e.key === 'ArrowRight') handleNext();
            if (e.key === 'ArrowLeft') handlePrev();
            if (e.key === 'r' || e.key === 'R') handleRotate();
        };
        document.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [selectedImage, handleClose, handleNext, handlePrev]);

    const snapProgress = Math.max(0, Math.min(scrollProgress, 100));
    const captionOf = (item: React.ReactNode) =>
        React.isValidElement<{ alt?: string }>(item) ? item.props.alt : undefined;

    const figures = items.map((item, index) => {
        const caption = captionOf(item);
        return (
            <figure
                key={`gallery-item-${index}`}
                className={cn(
                    'group relative m-0 bg-background',
                    isSnapLayout ? 'w-56 flex-none snap-start sm:w-64 md:w-72' : 'mb-3 break-inside-avoid border border-border md:mb-4'
                )}
            >
                <span aria-hidden='true' className='absolute inset-y-0 left-0 z-10 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100' />
                <button
                    type='button'
                    onClick={(e) => { openerRef.current = e.currentTarget; openImage(item, index); }}
                    aria-label={`Open image ${index + 1} of ${items.length}${caption ? `: ${caption}` : ''}`}
                    className='block w-full cursor-zoom-in text-left outline-none'
                >
                    <span className={cn('relative block overflow-hidden bg-muted', isSnapLayout ? 'h-44 [&_img]:h-44 [&_img]:object-cover [&_img]:object-top' : 'min-h-24')}>
                        {!loadedMap[index] && <span aria-hidden='true' className='absolute inset-0 animate-pulse bg-muted motion-reduce:animate-none' />}
                        <span
                            className={cn(
                                'block transition-[opacity,transform] duration-500 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100',
                                loadedMap[index] ? 'opacity-100' : 'opacity-0'
                            )}
                            ref={(el) => {
                                if (el?.querySelector('img')?.complete) markLoaded(index);
                            }}
                            onLoad={() => markLoaded(index)}
                        >
                            <InGalleryContext.Provider value>{item}</InGalleryContext.Provider>
                        </span>
                    </span>
                </button>
                {(showCaptions && caption) || isSnapLayout ? (
                    <figcaption className='flex items-baseline gap-2 border-t border-dashed border-border px-3 py-2'>
                        <span className='shrink-0 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/60 tabular-nums'>fig {pad2(index + 1)}</span>
                        {showCaptions && caption && <span className='line-clamp-2 text-[13px] leading-snug text-muted-foreground'>{caption}</span>}
                    </figcaption>
                ) : null}
            </figure>
        );
    });

    const selectedCaption = captionOf(items[currentIndex]);

    return (
        <>
            {isSnapLayout ? (
                <div className={cn('not-prose relative my-8 border border-border', className)}>
                    <Brackets size={8} inset={-1} />
                    {items.length > 1 && (
                        <div className='flex h-10 items-center gap-3 border-b border-dashed border-border px-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground'>
                            <span><span className='text-primary'>{'//'}</span> gallery</span>
                            <span className='tabular-nums text-foreground'>
                                {pad2(snapIndex + 1)}{snapLast > snapIndex && <>–{pad2(snapLast + 1)}</>}
                                {' '}<span className='text-muted-foreground/60'>/ {pad2(items.length)}</span>
                            </span>
                            <span className='ml-auto flex gap-1'>
                                <button type='button' onClick={() => handleSnapScroll('prev')} className={CONTROL} aria-label='Scroll gallery back' disabled={snapIndex === 0}>←</button>
                                <button type='button' onClick={() => handleSnapScroll('next')} className={CONTROL} aria-label='Scroll gallery forward' disabled={snapProgress >= 99.5}>→</button>
                            </span>
                        </div>
                    )}
                    <div
                        ref={snapScrollerRef}
                        className='flex snap-x snap-mandatory gap-px overflow-x-auto bg-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
                    >
                        {figures}
                        {/* close the strip's last cell so the hairline background never shows as a block */}
                        <span aria-hidden='true' className='min-w-px flex-1 bg-background bg-hatch' />
                    </div>
                    {items.length > 1 && (
                        <div
                            className='h-px w-full bg-border'
                            role='progressbar'
                            aria-label='Gallery scroll position'
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(snapProgress)}
                        >
                            <div className='h-full bg-primary transition-[width] duration-300 motion-reduce:transition-none' style={{ width: `${snapProgress}%` }} />
                        </div>
                    )}
                </div>
            ) : (
                <div className={cn('not-prose my-8 columns-2 gap-x-3 md:gap-x-4', getColumnsClass(dataColumns), className)}>
                    {figures}
                </div>
            )}

            {/* portalled to <body>, above the shell's rails (z-50), out of any stacking context */}
            {selectedImage && createPortal(
                <div
                    role='dialog'
                    aria-modal='true'
                    aria-label={`Image ${currentIndex + 1} of ${items.length}`}
                    className='fixed inset-0 z-[60] flex flex-col bg-black/90 backdrop-blur-sm'
                    onClick={handleClose}
                >
                    <div className='flex items-center gap-3 border-b border-dashed border-white/15 px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-white/70' onClick={(e) => e.stopPropagation()}>
                        <span className='tabular-nums text-white'>fig {pad2(currentIndex + 1)} <span className='text-white/50'>/ {pad2(items.length)}</span></span>
                        <span className='ml-auto flex gap-1.5'>
                            <button type='button' onClick={handleDownload} className={LIGHTBOX_CONTROL} aria-label='Download image'>save</button>
                            <button type='button' onClick={handleRotate} className={LIGHTBOX_CONTROL} aria-label='Rotate image'>rotate</button>
                            <button ref={closeRef} type='button' onClick={handleClose} className={LIGHTBOX_CONTROL} aria-label='Close preview'>esc ✕</button>
                        </span>
                    </div>

                    <div className='relative flex min-h-0 flex-1 items-center justify-center p-4 sm:px-20'>
                        {items.length > 1 && (
                            <>
                                <button type='button' onClick={(e) => { e.stopPropagation(); handlePrev(); }} className={cn(LIGHTBOX_CONTROL, 'absolute left-4 top-1/2 z-10 -translate-y-1/2')} aria-label='Previous image'>←</button>
                                <button type='button' onClick={(e) => { e.stopPropagation(); handleNext(); }} className={cn(LIGHTBOX_CONTROL, 'absolute right-4 top-1/2 z-10 -translate-y-1/2')} aria-label='Next image'>→</button>
                            </>
                        )}
                        {imageLoading && (
                            <span aria-hidden='true' className='absolute font-mono text-[11px] uppercase tracking-widest text-white/60'>loading…</span>
                        )}
                        <Image
                            src={selectedImage.src}
                            alt={selectedImage.alt}
                            width={1920}
                            height={1080}
                            style={{ transform: `rotate(${rotation}deg)` }}
                            onClick={(e) => e.stopPropagation()}
                            className={cn(
                                'h-auto max-h-full w-auto max-w-full border border-white/15 object-contain transition-[opacity,transform] duration-300 motion-reduce:transition-none',
                                imageLoading ? 'opacity-0' : 'opacity-100'
                            )}
                            unoptimized={selectedImage.src.startsWith('http')}
                            onLoad={() => setImageLoading(false)}
                        />
                    </div>

                    {selectedCaption && (
                        <p className='border-t border-dashed border-white/15 px-4 py-3 text-center text-sm text-white/70' onClick={(e) => e.stopPropagation()}>
                            {selectedCaption}
                        </p>
                    )}
                </div>,
                document.body
            )}
        </>
    );
}
