"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { cn } from "@/shared/libs/utils";

const PLACEHOLDER = '/assets/placeholder/rectangle.png';

interface PostCoverImageProps {
    src: string;
    alt: string;
    className?: string;
}

const noop = () => () => {};

/** Cover image that fades in once loaded; falls back to a placeholder if `src` fails. */
export function PostCoverImage({ src, alt, className }: PostCoverImageProps) {
    // false on the server and during hydration, true after: no setState-in-effect
    const mounted = useSyncExternalStore(noop, () => true, () => false);
    const [loaded, setLoaded] = useState(false);
    // the src that failed, so a new src is tried again without resetting state in an effect
    const [failed, setFailed] = useState<string | null>(null);
    const imgSrc = !src || failed === src ? PLACEHOLDER : src;

    return (
        <div className="relative h-full">
            {/* Skeleton shimmer shown while loading */}
            <div
                className={cn(
                    "absolute inset-0 bg-foreground/5 animate-pulse transition-opacity duration-500",
                    loaded ? "opacity-0 pointer-events-none" : "opacity-100"
                )}
                aria-hidden="true"
            />

            <Image
                src={imgSrc}
                alt={alt}
                width={800}
                height={550}
                priority
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1024px"
                className={cn(
                    "w-full h-full object-cover max-sm:rounded-t-none aspect-video object-bottom transition-all duration-700 ease-out ring outline-offset-2 ring-foreground/10 rounded-2xl",
                    mounted
                        ? loaded ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-6"
                        : "opacity-0",
                    className
                )}
                unoptimized={imgSrc.startsWith("http")}
                onLoad={() => setLoaded(true)}
                onError={() => {
                    setFailed(src);
                    setLoaded(true);
                }}
            />

        </div>
    );
}
