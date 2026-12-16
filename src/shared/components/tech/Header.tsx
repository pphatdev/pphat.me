"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { GithubIcon } from "./github-icon";
import { Brackets } from "./Brackets";
import { EventLogoLink } from "./EventLogo";
import { AccountMenu } from "@/shared/components/layouts/account-menu";

/** `dockHidden`: left off the rail on docked screens, where the right dock (RightDock) has it. */
const links: { label: string; href: string; exact?: boolean; dockHidden?: boolean }[] = [
    { label: "Home", href: "/", exact: true },
    { label: "Services", href: "/services" },
    { label: "Posts", href: "/posts" },
    { label: "Projects", href: "/projects" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact", dockHidden: true },
];

/** One-word note beside each route in the phone menu. */
const NOTES: Record<string, string> = { "/": "Start", "/services": "Hire me", "/posts": "Writing", "/projects": "Work", "/about": "Profile", "/contact": "Say hi" };

const GITHUB_URL = "https://github.com/pphatdev";
const RSS_URL = "/blogs/rss.xml";
const index = (i: number) => String(i + 1).padStart(2, "0");
/** Dock rail: the hairline segment drawn in each gap between labels (hidden on the bar). */
const SEG = "hidden dock:block self-center w-5 [@media(max-height:45rem)]:w-2.5 h-px bg-border";
const SEG_SM = "hidden dock:block self-center w-2 h-px bg-border";
/*
 * Rail ⇄ bar morph runs in two steps: swing (rotate + top) and slide (left + translate).
 * Base timings below are scaled per move by the scroll speed (see `speedScale`).
 */
const EASE = "cubic-bezier(0.65,0,0.35,1)";
const SWING_MS = 450;
const SLIDE_MS = 500;
const swing = (ms: number, delay: number) => `top ${ms}ms ${EASE} ${delay}ms, rotate ${ms}ms ${EASE} ${delay}ms`;
const slide = (ms: number, delay: number) => `left ${ms}ms ${EASE} ${delay}ms, translate ${ms}ms ${EASE} ${delay}ms`;

/**
 * Duration multiplier from scroll speed (px/ms): a page that has stopped or is
 * drifting gets a relaxed move (1.3×); a normal wheel scroll (~1 px/ms) about the
 * base speed; a fast fling or section jump (≥ 6 px/ms) the quickest move (0.35×).
 */
const speedScale = (v: number) => Math.min(1.3, Math.max(0.35, 1.3 / (1 + 0.35 * v)));

/**
 * Recent scroll speed in px/ms (smoothed; 0 once the page has been still for 250ms). Only tracked
 * while `enabled` (the nav can move): reading scrollY in a scroll event forces a layout flush.
 */
function useScrollSpeed(enabled: boolean) {
    const s = useRef({ y: 0, t: 0, v: 0 });
    useEffect(() => {
        if (!enabled) return;
        const st = s.current;
        st.y = window.scrollY;
        st.t = performance.now();
        const onScroll = () => {
            const now = performance.now();
            const dt = Math.max(1, now - st.t);
            const v = Math.abs(window.scrollY - st.y) / dt;
            st.v = dt > 200 ? v : st.v * 0.6 + v * 0.4;
            st.y = window.scrollY;
            st.t = now;
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, [enabled]);
    return useCallback(() => (performance.now() - s.current.t > 250 ? 0 : s.current.v), []);
}

type Mode = "left" | "top" | "right";

/** Pages that dock the nav on the left rail only while their `#hero` is on screen (none here). */
const LEFT_RAIL_PAGES: string[] = [];
/** Pages (and their sub-pages) that keep the nav on the left rail the whole way down: every page. */
const ALWAYS_LEFT_PAGES = ["/"];

/** Home sections that park the nav on the right rail while they span the middle of the screen. */
const RIGHT_RAIL_SECTIONS = ["playground", "faq", "footer"];

/**
 * Where the home nav sits, from the scroll position:
 *  - left:  the hero is still on screen (its bottom edge is below the bar).
 *  - right: a right-rail section (playground, FAQ handbook or footer) spans the
 *           middle of the screen.
 *  - top:   anywhere else.
 */
function useNavMode(enabled: boolean, rightRail: boolean): Mode {
    const [mode, setMode] = useState<Mode>("left");
    useEffect(() => {
        if (!enabled) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            const hero = document.getElementById("hero")?.getBoundingClientRect();
            const mid = window.innerHeight / 2;
            const onRight = rightRail && RIGHT_RAIL_SECTIONS.some(id => {
                const r = document.getElementById(id)?.getBoundingClientRect();
                return !!r && r.top <= mid && r.bottom >= mid;
            });
            if (hero && hero.bottom > 80) setMode("left");
            else if (onRight) setMode("right");
            else setMode("top");
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, [enabled, rightRail]);
    return enabled ? mode : "top";
}

/**
 * Phone menu (below `md`): open state keyed to the page it was opened on, so following
 * a link closes it without an effect. Escape or a press outside the header closes it too;
 * while open the page behind does not scroll.
 */
function usePhoneMenu(pathname: string | null) {
    const [openOn, setOpenOn] = useState<string | null>(null);
    const open = openOn !== null && openOn === pathname;
    const ref = useRef<HTMLElement>(null);
    const close = useCallback(() => setOpenOn(null), []);
    const toggle = useCallback(() => setOpenOn(o => (o === pathname ? null : pathname)), [pathname]);
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") close();
        };
        const onDown = (e: PointerEvent) => {
            if (!ref.current?.contains(e.target as Node)) close();
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown);
        // Hold the page still behind the open sheet (it may run to the foot of a short screen).
        const root = document.documentElement;
        const overflow = root.style.overflow;
        root.style.overflow = "hidden";
        return () => {
            root.style.overflow = overflow;
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onDown);
        };
    }, [open, close]);
    return { open, toggle, ref };
}

/** Time one move takes (slide + swing, overlapped). */
const MOVE_MS = SLIDE_MS + SWING_MS - 50;
/** How long a new position must hold before the bar reacts (skips sections scrolled straight past). */
const SETTLE_MS = 140;

/**
 * Turns the scroll-driven target into a calm sequence of moves:
 *  - waits until the target has held for SETTLE_MS,
 *  - never starts a move while the previous one is still running,
 *  - goes left ⇄ right through the top bar, so the pivot only changes while flat.
 * Fast scrolling or jumping to a section therefore plays whole moves, one after another.
 */
function useSequencedMode(target: Mode, getSpeed: () => number) {
    const [move, setMove] = useState<{ mode: Mode; k: number }>({ mode: target, k: 1 });
    const busyUntil = useRef(0);
    const shown = move.mode;
    useEffect(() => {
        if (shown === target) return;
        const next: Mode = shown !== "top" && target !== "top" ? "top" : target;
        const wait = Math.max(SETTLE_MS * speedScale(getSpeed()), busyUntil.current - Date.now());
        const t = setTimeout(() => {
            // Speed is read as the move starts, so it matches how the page is moving now.
            const k = speedScale(getSpeed());
            busyUntil.current = Date.now() + MOVE_MS * k;
            setMove({ mode: next, k });
        }, wait);
        return () => clearTimeout(t);
    }, [target, shown, getSpeed]);
    return move;
}

/** Layout width of the bar (unaffected by rotation), used to place the rails. */
function useWidth<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    const [width, setWidth] = useState<number | null>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return [ref, width] as const;
}

/**
 * Follows `mode`, but switches only after a short fade so the icon group and the
 * indicator can change places while invisible.
 */
function useLayout(mode: Mode) {
    const [layout, setLayout] = useState(mode);
    const [fading, setFading] = useState(false);
    useEffect(() => {
        if (layout === mode) {
            const t = setTimeout(() => setFading(false), 0);
            return () => clearTimeout(t);
        }
        const fadeOut = setTimeout(() => setFading(true), 0);
        const swap = setTimeout(() => {
            setLayout(mode);
            setFading(false);
        }, 160);
        return () => {
            clearTimeout(fadeOut);
            clearTimeout(swap);
        };
    }, [mode, layout]);
    return { layout, fading };
}

/*
 * Positions (dock only for the rails). Both rails are the bar turned -90°, so text
 * reads bottom → top. Left rail pivots on the bar's top-left corner, right rail on
 * its bottom-right corner, so each swings out of the matching top corner.
 */
/*
 * Every position is rounded to a whole pixel (CSS `round()`), and the bar's width is kept
 * even (see `evenWidth`), so rotated text never lands on a half pixel and stays crisp.
 */
const PLACE: Record<Mode, string> = {
    top: "",
    // left rail: turned about its top-left corner, so `top` is where it ends, in the bottom-left
    // corner (icons lowest, the links reading up). 33px up puts the theme icon's centre on the
    // hero's horizontal rule above the stack rows (one 49px stack row above the fold), so the
    // rail and that line cross at the icon.
    left: "dock:left-0 sm:dock:left-6 dock:top-[round(calc(100vh-33px),1px)] dock:-rotate-90 dock:translate-x-0",
    right: "dock:left-[round(calc(100%-var(--nav-w)),1px)] sm:dock:left-[round(calc(100%-24px-var(--nav-w)),1px)] dock:top-[round(calc(50vh-48px-var(--nav-w)/2),1px)] dock:-rotate-90 dock:translate-x-0",
};

/**
 * Navigation: one bar that moves between three positions.
 *  - top:   horizontal, centred at the top of the screen (every page, every size).
 *  - left:  every page (ALWAYS_LEFT_PAGES): a rail in the bottom-left corner, 24px from the left and bottom edges.
 *  - right: home, from the playground through the footer: a rail 24px
 *           from the right edge.
 * Rails exist on every screen at least 680px tall (`dock` variant); shorter ones get the bar.
 * Below `sm` the rails sit flush with the screen edges.
 * The left rail reads bottom → top (About at the top, Home, then theme, GitHub + RSS).
 * The right rail is the same rail flipped 180°: it reads top → bottom (Home at the
 * top, About, then theme, GitHub + RSS). Each keeps the indicator on its outer edge, and
 * the icons counter-rotate to stay upright.
 * Into a rail: slide to that top corner, then swing down. Out of a rail: the same
 * steps backwards. On the right the menu links flip 180° instantly mid-swing.
 * Below `md` (never docked) the links don't fit: the bar spans the screen and folds them
 * into a menu button (showing the current page) that drops a full-height numbered sheet.
 * Follows the site theme, except over the home hero (always dark), where it takes the `dark` class.
 */
export default function Header() {
    const pathname = usePathname();
    const isHome = pathname === "/";
    const railPage = LEFT_RAIL_PAGES.includes(pathname ?? "");
    const alwaysLeft = ALWAYS_LEFT_PAGES.some(p => pathname === p || pathname?.startsWith(p.endsWith("/") ? p : `${p}/`));
    const getSpeed = useScrollSpeed(!alwaysLeft);
    const scrollMode = useNavMode(railPage, isHome);
    const { mode, k } = useSequencedMode(alwaysLeft ? "left" : scrollMode, getSpeed);
    const [navRef, navWidth] = useWidth<HTMLElement>();
    // An odd width would put half the bar (centering, rail placement) on a half pixel.
    const evenWidth = navWidth === null ? undefined : navWidth + (navWidth % 2);
    const { layout, fading } = useLayout(mode);
    // The home hero is always dark; everywhere else the bar follows the light/dark theme.
    // This site has no always-dark hero: the bar follows the theme everywhere.
    const onDarkHero = false;
    const isActive = (l: (typeof links)[number]) => (l.exact ? pathname === l.href : pathname?.startsWith(l.href));
    const current = links.findIndex(isActive);
    const { open: menuOpen, toggle: toggleMenu, ref: menuRef } = usePhoneMenu(pathname);

    // The pivot follows the last rail side, so it only changes while the bar is flat.
    const [side, setSide] = useState<"left" | "right">("left");
    if (mode !== "top" && mode !== side) setSide(mode);

    const rail = mode !== "top";
    const flip = mode === "right";
    /* Step timing, scaled by scroll speed (k). Into a rail: slide → swing. Back to the top: swing → slide. */
    const swingMs = Math.round(SWING_MS * k);
    const slideMs = Math.round(SLIDE_MS * k);
    const swingDelay = rail ? Math.round((SLIDE_MS - 50) * k) : 0;
    const slideDelay = rail ? 0 : Math.round((SWING_MS - 70) * k);
    const ready = navWidth !== null;
    const transition = ready ? `${slide(slideMs, slideDelay)}, ${swing(swingMs, swingDelay)}` : "none";
    /*
     * The right rail's links flip 180° with no animation of their own: a 0s
     * transition delayed to mid-swing, so they switch while the bar is diagonal.
     */
    const flipStyle = { transition: ready ? `rotate 0s linear ${swingDelay + Math.round(swingMs / 2)}ms` : "none" };
    // Icons stay upright: their wrapper undoes the swing.
    const upright = rail ? "dock:rotate-90" : "";
    const uprightStyle = { transition: ready ? `rotate ${swingMs}ms ${EASE} ${swingDelay}ms` : "none" };

    /* Rail layout (dock only): icons at the bar's start; indicator on the outer edge. */
    const swapFade = `transition-opacity duration-150 ${fading ? "dock:opacity-0" : ""}`;
    // Rails: icons move to the bar's start so they end up at the bottom;
    // the event brand logo moves to the bar's end so it stands upright at the top of the rail.
    const groupOrder = layout !== "top" ? "dock:-order-2" : "";
    const dividerOrder = layout !== "top" ? "dock:-order-1" : "";
    const brandDividerOrder = layout !== "top" ? "dock:order-1" : "";
    const brandOrder = layout !== "top" ? "dock:order-2" : "";
    // Links' top edge faces outward on both rails (left: bar turned -90°; right: link group also flipped 180°).
    const edge = layout !== "top" ? "bottom-0 dock:top-0 dock:bottom-auto" : "bottom-0";

    return (
        <div className="dock-left fixed inset-0 z-50 pointer-events-none animate-[nav-enter_0.8s_cubic-bezier(0.16,1,0.3,1)_0.15s_both] motion-reduce:animate-none">
            {/* Phone menu backdrop: dims and blurs the page; a press on it closes the menu (outside the header) */}
            <div
                aria-hidden
                className={`md:hidden absolute inset-0 bg-background/60 backdrop-blur-sm transition-[opacity,visibility] duration-300 motion-reduce:transition-none ${menuOpen ? "opacity-100 visible pointer-events-auto" : "opacity-0 invisible"}`}
            />
            {/* First load: the menu slides in from the left (screen space, so it works for the rail and the bar). */}
            <header
                ref={menuRef}
                className={`fixed z-50 pointer-events-auto left-[round(50%,1px)] top-3 sm:top-4 -translate-x-1/2 max-md:left-3 max-md:right-3 max-md:translate-x-0 ${side === "right" ? "origin-bottom-right" : "origin-top-left"} motion-reduce:transition-none! ${PLACE[mode]}`}
                style={{ transition, "--nav-w": `${evenWidth ?? 420}px` } as React.CSSProperties}
            >
                <nav
                    ref={navRef}
                    aria-label="Main"
                    style={evenWidth ? { minWidth: evenWidth } : undefined}
                    className={`${onDarkHero ? "dark" : ""} relative h-12 flex items-stretch max-md:w-full whitespace-nowrap bg-card/95 text-foreground border border-border backdrop-blur-xl shadow-lg shadow-black/10 dark:shadow-black/30 dock:bg-transparent dock:border-transparent dock:backdrop-blur-none dock:shadow-none transition-colors duration-300 font-mono`}
                >
                    {/*
                     * Bar: boxed, with corner brackets. Dock rail: no box; one hairline through the labels' centre,
                     * drawn as segments in the gaps (SEG) plus a screen-height run off each end, so nothing masks the page.
                     */}
                    <span className="contents dock:hidden">
                        <Brackets size={8} inset={-1} />
                    </span>
                    <span aria-hidden className="hidden dock:block absolute right-full mr-1 top-1/2 w-[100vh] h-px bg-border" />
                    <span aria-hidden className="hidden dock:block absolute left-full ml-1 top-1/2 w-[100vh] h-px bg-border" />

                    {/* Seasonal brand logo: left end of the bar, or upright at the top of the docked rail */}
                    <div className={`flex items-center justify-center shrink-0 ${brandOrder} ${swapFade}`}>
                        <span className={`flex motion-reduce:transition-none! ${upright}`} style={uprightStyle}>
                            <EventLogoLink
                                className="group flex items-center justify-center h-12 px-2 sm:px-2.5 dock:w-12 dock:px-0 hover:bg-muted/40 dock:hover:bg-transparent transition-colors"
                                logoClassName="size-8 sm:size-9 dock:size-8 transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none"
                            />
                        </span>
                    </div>
                    <span className={`w-px my-3 bg-border dock:w-5 dock:h-px dock:my-0 dock:self-center ${brandDividerOrder} ${swapFade}`} aria-hidden />

                    {/* Phone: one button stands in for the links, labelled with the current page */}
                    <button
                        type="button"
                        onClick={toggleMenu}
                        aria-expanded={menuOpen}
                        aria-controls="phone-menu"
                        className="md:hidden flex-1 inline-flex items-center gap-2.5 px-3 text-[11px] font-bold uppercase tracking-widest text-foreground hover:bg-muted/30 transition-colors"
                    >
                        <span aria-hidden className="relative w-3.5 h-2.5">
                            <span className={`absolute left-0 w-full h-px bg-current transition-[top,rotate] duration-200 ${menuOpen ? "top-1/2 rotate-45" : "top-0"}`} />
                            <span className={`absolute left-0 w-full h-px bg-current transition-[top,rotate] duration-200 ${menuOpen ? "top-1/2 -rotate-45" : "top-full"}`} />
                        </span>
                        {current >= 0 ? (
                            <>
                                <span className="text-[9px] tabular-nums text-primary">{index(current)}</span>
                                {links[current].label}
                            </>
                        ) : (
                            "Menu"
                        )}
                        <span className="sr-only">{menuOpen ? ", close menu" : ", open menu"}</span>
                    </button>

                    {/* Menu links: on the right rail only this group is flipped 180° (instantly, mid-swing), so it reads top → bottom */}
                    <div
                        className={`hidden md:flex items-stretch motion-reduce:transition-none! ${flip ? "dock:rotate-180" : ""}`}
                        style={flipStyle}
                    >
                        {links.map((link, i) => {
                            const active = isActive(link);
                            return (
                                <Fragment key={link.href}>
                                {i > 0 && !link.dockHidden && <span aria-hidden className={SEG} />}
                                <Link
                                    href={link.href}
                                    aria-current={active ? "page" : undefined}
                                    className={`group relative inline-flex items-center gap-1.5 px-3 lg:px-4 dock:px-2 ${link.dockHidden ? "dock:hidden" : ""} text-[11px] font-bold uppercase tracking-widest transition-colors duration-200 ${active ? "text-foreground bg-muted/60 dock:bg-transparent" : "text-muted-foreground hover:text-foreground hover:bg-muted/30 dock:hover:bg-transparent"}`}
                                >
                                    <span className={`hidden lg:inline dock:inline text-[9px] tabular-nums ${active ? "text-primary" : "text-muted-foreground"}`}>{index(i)}</span>
                                    {link.label}
                                    {/* bottom edge on the bar; top edge (= the rail's left edge) in rail layout */}
                                    <span
                                        aria-hidden
                                        className={`dock:hidden absolute inset-x-2 ${edge} h-0.5 origin-left transition-[scale,opacity] duration-300 ${fading ? "dock:opacity-0" : ""} ${active ? "bg-primary scale-x-100" : "bg-muted-foreground/50 scale-x-0 group-hover:scale-x-100"}`}
                                    />
                                </Link>
                                </Fragment>
                            );
                        })}
                    </div>

                    <span className={`w-px my-3 bg-border dock:w-5 dock:h-px dock:my-0 dock:self-center ${dividerOrder} ${swapFade}`} aria-hidden />

                    <div className={`flex items-center gap-0.5 px-1.5 dock:gap-0 dock:px-0 ${groupOrder} ${swapFade}`}>
                        {/* on phones the theme toggle is in the menu sheet */}
                        <span className={`max-md:hidden flex motion-reduce:transition-none! ${upright}`} style={uprightStyle}>
                            <ThemeToggle className="w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-muted/50 dock:hover:bg-transparent" />
                        </span>
                        <span aria-hidden className={SEG_SM} />
                        {/* on phones GitHub is in the menu sheet */}
                        <span className={`max-md:hidden flex motion-reduce:transition-none! ${upright}`} style={uprightStyle}>
                            <a
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-muted/50 dock:hover:bg-transparent transition-colors"
                                title="GitHub"
                                aria-label="GitHub repository"
                            >
                                {/* the mark is padded inside its viewBox (about 54% of the box), so the box is large; its faint badge square is hidden */}
                                <GithubIcon width={32} height={32} className="[&_[opacity='0.1']]:hidden" />
                            </a>
                        </span>
                        {/* bar only: once docked, RSS and the account menu sit on the right dock; on phones RSS is in the menu */}
                        <span className="flex items-center gap-0.5 dock:hidden">
                            <a
                                href={RSS_URL}
                                className="hidden md:flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-muted/50 dock:hover:bg-transparent transition-colors"
                                title="RSS feed"
                                aria-label="RSS feed"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 11a9 9 0 0 1 9 9" /><path d="M4 4a16 16 0 0 1 16 16" /><circle cx="5" cy="19" r="1" /></svg>
                            </a>
                            <AccountMenu className="text-[11px]" />
                        </span>
                    </div>
                </nav>

                {/*
                 * Phone menu: a sheet that drops from the bar, as tall as its contents (capped to the
                 * screen, scrolling past it): an index strip with the current path, big numbered
                 * routes on hairlines, each with a one-word note, then a strip of utilities.
                 */}
                <div
                    id="phone-menu"
                    className={`md:hidden absolute inset-x-0 top-full mt-2 max-h-[calc(100dvh-5rem)] sm:max-h-[calc(100dvh-5.5rem)] flex flex-col bg-card border border-border shadow-2xl shadow-black/20 dark:shadow-black/50 font-mono transition-[opacity,translate,visibility] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${menuOpen ? "opacity-100 translate-y-0 visible" : "opacity-0 -translate-y-2 invisible"}`}
                >
                    <Brackets size={8} inset={-1} />
                    <div className="flex shrink-0 items-center justify-between gap-4 px-4 h-9 text-[9px] uppercase tracking-widest text-muted-foreground border-b border-dashed border-border">
                        <span className="min-w-0 truncate">
                            <span className="text-primary">{"//"}</span> index <span aria-hidden>·</span> pphat.me<span className="text-primary">{pathname === "/" ? "/" : pathname}</span>
                        </span>
                        <span className="shrink-0 tabular-nums">{index(links.length - 1)} routes</span>
                    </div>

                    <div className="min-h-0 overflow-y-auto overscroll-contain">
                    <ul className="relative bg-card">
                        {links.map((l, i) => {
                            const active = i === current;
                            return (
                                <li
                                    key={l.href}
                                    className={`border-b border-border last:border-b-0 transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${menuOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}
                                    style={{ transitionDelay: menuOpen ? `${60 + i * 40}ms` : "0ms" }}
                                >
                                    <Link
                                        href={l.href}
                                        tabIndex={menuOpen ? undefined : -1}
                                        aria-current={active ? "page" : undefined}
                                        className={`group relative grid grid-cols-[2rem_1fr_auto] items-baseline gap-x-2 px-4 py-3.5 transition-colors ${active ? "bg-muted/50" : "hover:bg-muted/30 active:bg-muted/50"}`}
                                    >
                                        {active && <span aria-hidden className="absolute left-0 inset-y-0 w-0.5 bg-primary" />}
                                        <span className={`text-[10px] tabular-nums ${active ? "text-primary" : "text-muted-foreground"}`}>{index(i)}</span>
                                        <span className={`text-2xl font-bold uppercase tracking-tight leading-none transition-colors ${active ? "text-foreground" : "text-foreground/70 group-hover:text-foreground"}`}>
                                            {l.label}
                                        </span>
                                        <span className="flex items-center gap-2 text-[9px] uppercase tracking-widest text-muted-foreground">
                                            {active ? <span className="text-primary">● here</span> : NOTES[l.href]}
                                            <span aria-hidden className="text-xs transition-transform group-hover:translate-x-0.5">→</span>
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                    </div>

                    {/* Utilities: theme, GitHub and RSS as one strip of labelled cells */}
                    <div className="grid shrink-0 grid-cols-3 border-t border-border divide-x divide-border text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                        <div className="flex items-center justify-center gap-1">
                            <ThemeToggle className="w-8 h-8 text-muted-foreground hover:text-foreground" />
                            Theme
                        </div>
                        <a href={GITHUB_URL} target="_blank" rel="noreferrer" tabIndex={menuOpen ? undefined : -1} className="flex items-center justify-center gap-1 h-12 hover:text-foreground hover:bg-muted/30 transition-colors">
                            <GithubIcon width={28} height={28} className="[&_[opacity='0.1']]:hidden" />
                            GitHub <span aria-hidden>↗</span>
                        </a>
                        <a href={RSS_URL} tabIndex={menuOpen ? undefined : -1} className="flex items-center justify-center gap-1.5 h-12 hover:text-foreground hover:bg-muted/30 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 11a9 9 0 0 1 9 9" /><path d="M4 4a16 16 0 0 1 16 16" /><circle cx="5" cy="19" r="1" /></svg>
                            RSS
                        </a>
                    </div>
                </div>
            </header>
        </div>
    );
}
