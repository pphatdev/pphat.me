import { publishedAt } from "@/shared/seo/content";
import { SPEAKABLE } from "@/shared/seo/structured-data";
import Link from "next/link";
import { appName } from "@/shared/data";
import { IArticle } from "@/shared/interfaces/articles";
import { StackItem, StackMarquee } from "@/shared/components/tech/StackMarquee";
import { TechField } from "@/shared/components/tech/TechField";
import { JetGame } from "@/shared/components/tech/JetGame";
import { formatDate } from "@/shared/components/ui/post-tile";
import { LABEL } from "@/shared/components/ui/tech";
import { PostTicker, type TickerPost } from "@/shared/components/tech/PostTicker";
import type { CurrentRole } from "./profile";
import { HeroTerminal, type TerminalPost } from "./hero-terminal";
import { RotatingWords } from "./rotating-words";

const FEED_SIZE = 5;
const JET_LOGOS = 20;
const TICKER_SIZE = 10;
/** The headline's first line, in turn. */
const HEADLINE_FIRST = ["Design it.", "Develop it."];
const FIRST_YEAR = 2020;

/** A stack keyword in the intro: set in the foreground colour so it stands out of the muted copy. */
const Kw = ({ children }: { children: React.ReactNode }) => <span className="text-foreground">{children}</span>;

/**
 * Full-screen home hero on the blueprint backdrop (skills.pphat.me's home): a ticker
 * of the latest posts; a dot-matrix headline, intro and two calls to action beside an interactive
 * shell (fig. 1, `hero-terminal.tsx`); the jet game behind them; then the tech stack in
 * two scrolling rows along the bottom edge, the second just below the fold.
 */
export function HeroSection({ posts, totalPosts, role, agents, stack }: {
    posts: IArticle[];
    totalPosts: number;
    role?: CurrentRole;
    /** AI agents, for the first stack row. */
    agents: StackItem[];
    stack: StackItem[];
}) {
    const short = (post: IArticle): TerminalPost & TickerPost => ({
        title: post.title,
        slug: post.slug,
        date: formatDate(publishedAt(post))?.replace(/, \d{4}$/, "") ?? null,
    });
    const terminalPosts = posts.slice(0, FEED_SIZE).map(short);
    const tickerPosts = posts.slice(0, TICKER_SIZE).map(short);
    // the jet game's falling targets: stack logos, at most JET_LOGOS
    const logos = stack.flatMap((s) => (s.icon ? [s.icon] : [])).slice(0, JET_LOGOS);
    const years = new Date().getUTCFullYear() - FIRST_YEAR;

    return (
        <section id="hero" aria-labelledby="hero-h" style={{ "--stack-row": "calc(3rem + 1px)" } as React.CSSProperties} className="relative flex min-h-[calc(100svh-5rem+var(--stack-row))] flex-col overflow-hidden border-b border-border md:min-h-[calc(100svh-6rem+var(--stack-row))] dock:-mx-12 dock:min-h-[calc(100svh+var(--stack-row))] sm:dock:-mx-18">
            <div className="absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_85%)]">
                <TechField />
            </div>

            {/* latest posts ticker; the hero runs edge to edge under the rails, its lines do too, its content keeps clear of them */}
            <div className="border-b border-dashed border-border bg-background/70 backdrop-blur-sm dock:px-12 sm:dock:px-18">
                <PostTicker posts={tickerPosts} />
            </div>

            <div className="relative flex flex-1 dock:px-12 sm:dock:px-18">
                <JetGame logos={logos} className="absolute inset-0 h-full w-full" />
                <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 content-center items-center gap-12 lg:items-stretch px-4 py-10 sm:px-6 lg:py-[clamp(1.5rem,5vh,3.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-10">
                    {/* headline */}
                    <div className="flex min-w-0 flex-col gap-6 lg:gap-[clamp(1rem,3vh,1.5rem)]">
                        <span className={LABEL}>
                            <span className="text-primary">{"//"}</span> {appName.toLowerCase()} <span className="text-muted-foreground">· front-end &amp; ui/ux · phnom penh</span>
                        </span>
                        <h1 id="hero-h" className="font-display text-[clamp(1.75rem,8.5vw,3rem)] font-normal uppercase leading-[1.02] text-foreground sm:text-6xl lg:text-[clamp(2.5rem,min(8.5vh,5.2vw),4.5rem)]">
                            <span className="sr-only">{appName}, front-end developer and UI/UX designer: {HEADLINE_FIRST.join(" ")} </span>
                            {/* the first line cycles through HEADLINE_FIRST, letter by letter */}
                            <RotatingWords words={HEADLINE_FIRST} /> Build it. <span className="text-primary">Ship it.</span>
                        </h1>
                        <p className={`${SPEAKABLE.summary} max-w-md text-base leading-relaxed text-muted-foreground sm:text-[17px]`}>
                            I&apos;m <b className="font-semibold text-foreground">PPhat</b>, a senior front-end developer and UI/UX designer in Phnom Penh, Cambodia.{" "}
                            {years} years taking products from Figma to production with <Kw>React</Kw>, <Kw>Next.js</Kw>, <Kw>TypeScript</Kw> and{" "}
                            <Kw>Laravel</Kw>, and writing up what I learn along the way.
                        </p>
                        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                            <a href="#journal" className="inline-flex h-10 items-center gap-2 bg-foreground px-4 font-bold uppercase tracking-widest text-background transition-opacity hover:opacity-85">
                                read the journal <span aria-hidden="true">↓</span>
                            </a>
                            <Link href="/about" className="inline-flex h-10 items-center gap-2 border border-border bg-background/70 px-4 uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground">
                                about me <span aria-hidden="true">→</span>
                            </Link>
                        </div>
                    </div>

                    {/* fig. 1: an interactive shell */}
                    <HeroTerminal
                        posts={terminalPosts}
                        totalPosts={totalPosts}
                        name={appName.toLowerCase()}
                        role={role ? `${role.title} @ ${role.company}`.toLowerCase() : "senior front-end developer"}
                        agents={agents.map((a) => a.title)}
                        stack={stack.map((s) => s.title)}
                    />
                </div>
            </div>

            {/* bottom edge: AI agents, then the stack, in two rows. The hero is one screen plus one stack row
                (`--stack-row`: a 3rem chip + the 1px rule between rows) tall, so the first screen ends after
                the first row and the second comes up on scroll. Its line runs edge to edge; the chips sit between the rails. */}
            <div className="border-t border-border bg-background/70 backdrop-blur-sm dock:px-12 sm:dock:px-18">
                <StackMarquee rows={[agents, stack]} label="Agents & stack" />
            </div>
        </section>
    );
}
