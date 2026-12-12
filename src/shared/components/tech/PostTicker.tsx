import Link from "next/link";

export type TickerPost = { title: string; slug: string; date: string | null };

const MIN_ITEMS = 8;    // short lists repeat so one half of the track is wider than the strip
const SECONDS = 7;      // per item, so the speed stays the same however many posts there are

/**
 * A news-ticker strip of the latest posts: `// latest` on the left, the post links scrolling
 * right → left on a doubled track (`marquee` keyframe), `all posts →` on the right.
 * Hover pauses it; reduced motion stops it and lets it scroll by hand (globals.css). The
 * repeats are aria-hidden and untabbable, so each post is announced and focused once.
 * Titles are set in the sans face (Plus Jakarta Sans, Kantumruy Pro for Khmer); the chrome stays mono.
 * With no posts (the API is down) it shows a static offline line instead.
 */
export function PostTicker({ posts, className = "" }: { posts: TickerPost[]; className?: string }) {
    const half = posts.length ? [...posts] : [];
    while (half.length && half.length < MIN_ITEMS) half.push(...posts);

    return (
        <div className={`mx-auto flex h-9 max-w-6xl items-stretch font-mono text-[11px] ${className}`}>
            <span className="flex shrink-0 items-center gap-2 border-r border-dashed border-border pl-4 pr-3 uppercase tracking-widest text-muted-foreground sm:pl-6">
                <i aria-hidden="true" className="size-1.5 animate-pulse bg-primary motion-reduce:animate-none" />
                <span><span className="text-primary">{"//"}</span> latest</span>
            </span>

            {half.length ? (
                <nav aria-label="Latest posts" className="marquee-row flex min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
                    <ul
                        className="marquee-track flex w-max shrink-0"
                        // longhands, not the `animation` shorthand, so the hover pause rule can win
                        style={{
                            animationName: "marquee",
                            animationDuration: `${half.length * SECONDS}s`,
                            animationTimingFunction: "linear",
                            animationIterationCount: "infinite",
                        }}
                    >
                        {[...half, ...half].map((post, i) => {
                            const repeat = i >= posts.length;
                            return (
                                <li key={i} aria-hidden={repeat || undefined} className="flex shrink-0 items-center">
                                    <Link
                                        href={`/posts/${encodeURIComponent(post.slug)}`}
                                        tabIndex={repeat ? -1 : undefined}
                                        className="group flex h-full items-center gap-2.5 px-4 text-muted-foreground transition-colors hover:text-foreground"
                                    >
                                        <span aria-hidden="true" className="text-primary/60 transition-colors group-hover:text-primary">✦</span>
                                        <span className="whitespace-nowrap font-sans text-[13px] font-medium text-foreground/85 group-hover:text-foreground">{post.title}</span>
                                        {post.date && <span className="whitespace-nowrap text-[10px] tabular-nums uppercase tracking-widest text-muted-foreground/60">{post.date}</span>}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            ) : (
                <p className="flex min-w-0 flex-1 items-center truncate px-4 text-muted-foreground">
                    ✗ the journal is offline right now
                </p>
            )}

            <Link href="/posts" className="flex shrink-0 items-center border-l border-dashed border-border pl-3 pr-4 uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground sm:pr-6">
                all posts <span aria-hidden="true" className="ml-1.5">→</span>
            </Link>
        </div>
    );
}
