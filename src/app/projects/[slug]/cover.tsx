"use client";

import Image from "next/image";
import { useState } from "react";
import { BrandGlyph } from "@/shared/components/tech/BrandMark";
import { shouldBypassOptimizer } from "@/shared/libs/image";
import { cn } from "@/shared/libs/utils";

/** Crisp blueprint-styled cover fallback when a post/project has no thumbnail or fails to load. */
export function CoverFallback({
    label,
    compact = false,
    className,
}: {
    label?: string;
    compact?: boolean;
    className?: string;
}) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                "relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-muted bg-dot-grid select-none",
                className,
            )}
        >
            <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.1),transparent_70%)]" />
            <span className="pointer-events-none absolute left-2 top-2 size-2 border-l border-t border-primary/50" />
            <span className="pointer-events-none absolute right-2 top-2 size-2 border-r border-t border-primary/50" />
            <span className="pointer-events-none absolute bottom-2 left-2 size-2 border-b border-l border-primary/50" />
            <span className="pointer-events-none absolute bottom-2 right-2 size-2 border-b border-r border-primary/50" />
            <BrandGlyph
                className={compact ? "h-5 opacity-45" : "h-8 opacity-45 sm:h-10"}
                body="fill-foreground"
                accent="fill-primary"
            />
            {!compact && label && (
                <span className="mt-2.5 max-w-[80%] truncate font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground/80">
                    <span className="text-primary">{"//"}</span> {label}
                </span>
            )}
        </span>
    );
}

interface PostCoverImageProps {
    src?: string | null;
    alt: string;
    className?: string;
    /** Prioritize above-the-fold LCP covers (detail banner, featured card); grid tiles stay lazy. */
    eager?: boolean;
    sizes?: string;
    /** Optional short label shown on the blueprint fallback when missing or failed. */
    fallbackLabel?: string;
    /** Compact fallback styling for small thumbnails (e.g. previous/next cards). */
    compactFallback?: boolean;
}

/**
 * Cover and thumbnail image component.
 * Renders immediately visible during SSR (never blocks LCP with `opacity-0`),
 * routes whitelisted hosts through Cloudflare Images optimization, and falls
 * back gracefully to a branded blueprint card if `src` is missing or fails.
 */
export function PostCoverImage({
    src,
    alt,
    className,
    eager = false,
    sizes = "(min-width: 1280px) 1232px, 100vw",
    fallbackLabel,
    compactFallback = false,
}: PostCoverImageProps) {
    // Track the specific src that failed so changing `src` automatically retries without an effect.
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const trimmed = src?.trim() || "";

    if (!trimmed || failedSrc === trimmed) {
        return <CoverFallback label={fallbackLabel} compact={compactFallback} />;
    }

    return (
        <span className="relative block h-full w-full overflow-hidden bg-muted">
            <Image
                src={trimmed}
                alt={alt}
                fill
                sizes={sizes}
                loading={eager ? "eager" : "lazy"}
                fetchPriority={eager ? "high" : "auto"}
                decoding={eager ? "sync" : "async"}
                unoptimized={shouldBypassOptimizer(trimmed)}
                className={cn("object-cover", className)}
                onError={() => setFailedSrc(trimmed)}
            />
        </span>
    );
}
