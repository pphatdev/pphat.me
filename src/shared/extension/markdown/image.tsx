"use client";

import React from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useInGallery } from './gallery-context';

interface MarkdownImageProps {
    src?: string;
    alt?: string;
    className?: string;
    fallbackSrc?: string;
}

const DEFAULT_FALLBACK_SRC = '/assets/placeholder/placeholder.svg';

export function MarkdownImage({ src, alt, className, fallbackSrc = DEFAULT_FALLBACK_SRC }: MarkdownImageProps) {
    const pathname = usePathname();
    const inGallery = useInGallery();
    const assetApiPath = React.useMemo(() => {
        const [section] = pathname.split('/').filter(Boolean);
        return section === 'projects' ? '/api/project' : '/api/post';
    }, [pathname]);

    const currentSlug = React.useMemo(() => {
        const segments = pathname.split('/').filter(Boolean);
        return segments[segments.length - 1] || '';
    }, [pathname]);

    const resolveImageSrc = React.useCallback((value?: string) => {
        if (!value) {
            return fallbackSrc;
        }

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

        if (!currentSlug) {
            return trimmed;
        }

        const asset = trimmed.replace(/^\.\//, '');
        return `${assetApiPath}?slug=${encodeURIComponent(currentSlug)}&asset=${encodeURIComponent(asset)}`;
    }, [assetApiPath, currentSlug, fallbackSrc]);

    // the source that failed to load; a new `src` is tried again
    const [failed, setFailed] = React.useState<string | null>(null);
    const resolved = resolveImageSrc(src);
    const currentSrc = failed === resolved ? fallbackSrc : resolved;

    const handleError = () => {
        if (resolved !== fallbackSrc) setFailed(resolved);
    };

    return (
        <Image
            src={currentSrc}
            alt={alt || 'Image'}
            width={800}
            height={450}
            onError={handleError}
            loading="lazy"
            unoptimized
            className={[
                inGallery
                    ? 'm-0! block w-full h-auto'
                    // Cap tall (portrait) photos at 70% of the viewport; width follows the
                    // aspect ratio and the square hairline frame hugs the image, centred.
                    : 'mx-auto block h-auto max-h-[70vh] w-auto max-w-full border border-border bg-muted/40 object-contain mt-0!',
                className,
            ].filter(Boolean).join(' ')}
        />
    );
}