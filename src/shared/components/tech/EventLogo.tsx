"use client";

import { Suspense, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
    getEventLogo,
    parseLogoEvent,
    resolveLogoEvent,
    type LogoEvent,
} from "@/shared/libs/event-logo";

const REFRESH_MS = 60 * 60 * 1000; // re-check hourly so midnight transitions apply without reload

function subscribeEventClock(onStoreChange: () => void): () => void {
    const timer = setInterval(onStoreChange, REFRESH_MS);
    const onVisibility = () => {
        if (!document.hidden) onStoreChange();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
        clearInterval(timer);
        document.removeEventListener("visibilitychange", onVisibility);
    };
}

function resolveServerEvent(override?: string | null): LogoEvent {
    return (
        parseLogoEvent(override) ??
        parseLogoEvent(process.env.NEXT_PUBLIC_LOGO_EVENT) ??
        "default"
    );
}

/**
 * Resolves the active logo event on the client in Cambodia time (`Asia/Phnom_Penh`),
 * honoring `?event=` query overrides and `NEXT_PUBLIC_LOGO_EVENT`.
 * Uses `useSyncExternalStore` so static prerenders never mismatch on hydration.
 */
export function useActiveLogoEvent(explicitEvent?: LogoEvent): LogoEvent {
    const searchParams = useSearchParams();
    const queryOverride = explicitEvent ?? searchParams.get("event");

    return useSyncExternalStore(
        subscribeEventClock,
        () => resolveLogoEvent(new Date(), queryOverride),
        () => resolveServerEvent(queryOverride),
    );
}

/** Pure themed SVG pair rendered via `dark:hidden` / `hidden dark:block` (zero theme flash). */
export function EventLogoMark({
    event,
    alt,
    className = "size-8",
}: {
    event: LogoEvent;
    alt?: string;
    className?: string;
}) {
    const meta = getEventLogo(event);
    const imgClass = `${className} shrink-0 select-none object-contain`;
    const resolvedAlt = alt ?? meta.alt;

    return (
        <span data-logo-event={meta.event} className="inline-flex items-center justify-center">
            <Image
                src={meta.lightSrc}
                alt={resolvedAlt}
                width={512}
                height={512}
                unoptimized
                fetchPriority="high"
                draggable={false}
                className={`block dark:hidden ${imgClass}`}
            />
            <Image
                src={meta.darkSrc}
                alt={resolvedAlt}
                width={512}
                height={512}
                unoptimized
                fetchPriority="high"
                draggable={false}
                className={`hidden dark:block ${imgClass}`}
            />
        </span>
    );
}

function EventLogoLinkInner({
    event,
    className = "",
    logoClassName = "size-8",
}: {
    event?: LogoEvent;
    className?: string;
    logoClassName?: string;
}) {
    const activeEvent = useActiveLogoEvent(event);
    const meta = getEventLogo(activeEvent);
    const title = activeEvent === "default" ? meta.label : `${meta.label} — PPhat`;

    return (
        <Link
            href="/"
            aria-label={title}
            title={title}
            data-logo-event={meta.event}
            className={className}
        >
            <EventLogoMark event={activeEvent} className={logoClassName} />
        </Link>
    );
}

/**
 * Clickable home link displaying the active seasonal event logo (or default logo).
 * Wrapped in an internal `Suspense` boundary so `useSearchParams` is safe on prerendered routes.
 */
export function EventLogoLink({
    event,
    className = "",
    logoClassName = "size-8",
}: {
    event?: LogoEvent;
    className?: string;
    logoClassName?: string;
}) {
    const fallbackEvent = resolveServerEvent(event);
    const fallbackMeta = getEventLogo(fallbackEvent);

    return (
        <Suspense
            fallback={
                <Link
                    href="/"
                    aria-label={fallbackMeta.label}
                    title={fallbackMeta.label}
                    data-logo-event={fallbackMeta.event}
                    className={className}
                >
                    <EventLogoMark event={fallbackEvent} className={logoClassName} />
                </Link>
            }
        >
            <EventLogoLinkInner
                event={event}
                className={className}
                logoClassName={logoClassName}
            />
        </Suspense>
    );
}
