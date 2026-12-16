"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMenu } from "@/shared/components/layouts/account-menu";

/** Indices carry on from the main rail (01 home, 02 services, 03 posts, 04 projects, 05 about); sign in is 09. */
const LINKS = [
    { label: "Contact", href: "/contact", index: "06" },
    { label: "RSS", href: "/blogs/rss.xml", index: "07" },
    { label: "LLMs", href: "/llms.txt", index: "08" },
];

/**
 * The right-hand rail in the top-right corner, styled like the main nav's left rail: the
 * labels on a hairline that runs on down the right edge, reading top → bottom, closed by
 * the reader account menu (sign in / avatar). Docked screens only (`dock`); below that,
 * Contact, RSS and the account menu are in the top bar, and llms.txt is in the footer.
 */
export default function RightDock() {
    const pathname = usePathname();
    return (
        <div className="dock-right hidden dock:block fixed z-40 right-0 top-6 w-12 sm:right-6 pointer-events-none animate-[dock-enter-right_0.8s_cubic-bezier(0.16,1,0.3,1)_0.25s_both] motion-reduce:animate-none">
            {/* turned 90° about its top-left corner from x = 48px, so it hangs down inside this 48px column */}
            <nav aria-label="Secondary" className="absolute left-12 top-0 origin-top-left rotate-90 flex items-center h-12 whitespace-nowrap font-mono pointer-events-auto">
                {/* the hairline runs off both ends, as on the left rail */}
                <span aria-hidden className="absolute right-full mr-1 top-1/2 w-[100vh] h-px bg-border" />
                <span aria-hidden className="absolute left-full ml-1 top-1/2 w-[100vh] h-px bg-border" />
                {LINKS.map((l, i) => {
                    const active = pathname === l.href || pathname?.startsWith(`${l.href}/`);
                    return (
                        <Fragment key={l.href}>
                            {i > 0 && <span aria-hidden className="self-center w-5 h-px bg-border" />}
                            <Link
                                href={l.href}
                                aria-current={active ? "page" : undefined}
                                className={`group inline-flex items-center gap-1.5 h-full px-2 text-[11px] font-bold uppercase tracking-widest transition-colors duration-200 ${active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                            >
                                <span className={`text-[9px] tabular-nums ${active ? "text-primary" : "text-muted-foreground"}`}>{l.index}</span>
                                {l.label}
                            </Link>
                        </Fragment>
                    );
                })}
                <span aria-hidden className="self-center w-5 h-px bg-border" />
                <AccountMenu index="09" rail className="h-full rounded-none px-2 py-0 font-mono text-[11px] font-bold uppercase tracking-widest text-muted-foreground hover:bg-transparent hover:text-foreground" />
            </nav>
        </div>
    );
}
