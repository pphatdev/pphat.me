import Link from "next/link";
import { IArticle } from "@/shared/interfaces/articles";
import { Brackets, GroupHeading, LABEL } from "@/shared/components/ui/tech";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

export type TopicGroup = [topic: string, posts: IArticle[]];

const UNTAGGED = "general";
/** Posts listed on the home page; the rest are on /posts. */
const SHOWN = 5;
const pad2 = (n: number) => String(n).padStart(2, "0");

/** Posts grouped by their first tag, largest group first (ties by name); untagged posts go last as `general`. */
export function groupByTopic(posts: IArticle[]): TopicGroup[] {
    const groups = new Map<string, IArticle[]>();
    for (const post of posts) {
        const topic = post.tags?.[0]?.tag?.trim().toLowerCase() || UNTAGGED;
        groups.set(topic, [...(groups.get(topic) ?? []), post]);
    }
    return [...groups].sort(([a, x], [b, y]) =>
        a === UNTAGGED ? 1 : b === UNTAGGED ? -1 : y.length - x.length || a.localeCompare(b),
    );
}

/** Day, "Apr" and year of a date, in UTC so server and client agree. */
function dateParts(value: string | null | undefined) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return null;
    return {
        day: pad2(date.getUTCDate()),
        month: date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
        year: date.getUTCFullYear(),
    };
}

/** One entry of the reading list: its date on the left, then title, summary and topic. */
function PostRow({ article, index }: { article: IArticle; index: number }) {
    const date = dateParts(article.createdAt);
    const minutes = article.stats?.readingMins;
    const topic = article.tags?.[0]?.tag;

    return (
        <li className="group relative bg-background transition-colors hover:bg-muted/25">
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
            <Link
                href={`/posts/${encodeURIComponent(article.slug)}`}
                style={at(4 + index)}
                className="reveal grid min-h-36 grid-cols-1 content-center gap-3 px-4 py-7 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:gap-8 sm:px-8 sm:py-8"
            >
                {date && (
                    <time dateTime={article.createdAt} className="flex items-baseline gap-2 font-mono uppercase sm:flex-col sm:items-start sm:gap-1">
                        <span className="font-display text-3xl leading-none tabular-nums text-foreground sm:text-4xl">{date.day}</span>
                        <span className="text-[10px] tracking-widest text-muted-foreground">{date.month} {date.year}</span>
                    </time>
                )}
                <span className="flex min-w-0 flex-col gap-2.5">
                    <span className="text-lg font-bold leading-snug text-foreground group-hover:text-primary sm:text-xl">{article.title}</span>
                    {article.description && <span className="line-clamp-2 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{article.description}</span>}
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/80">
                        {topic && <span className="border border-border px-1.5">{topic}</span>}
                        {minutes !== undefined && <span className="tabular-nums">{minutes} min read</span>}
                    </span>
                </span>
                <span aria-hidden="true" className="hidden self-center font-mono text-sm text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary sm:block">→</span>
            </Link>
        </li>
    );
}

/**
 * The journal: what I write, newest first. A plain headline says what it is, topic chips browse
 * the archive (a search on /posts), and the latest posts follow as dated entries in one framed
 * list, with the way to the full archive at the foot.
 */
export function SectionTopics({ groups, posts, total }: { groups: TopicGroup[]; posts: IArticle[]; total: number }) {
    if (!posts.length) {
        return (
            <section aria-labelledby="journal-h" className="pt-10">
                <GroupHeading id="journal-h" label="journal" />
                <div className="flex min-h-48 flex-col items-start justify-center gap-2 border border-border bg-hatch p-8">
                    <p className="font-mono text-xs text-muted-foreground">✗ the journal is offline right now</p>
                    <Link href="/posts" className="font-mono text-xs text-primary">try the posts page →</Link>
                </div>
            </section>
        );
    }

    const shown = posts.slice(0, SHOWN);

    return (
        <section aria-labelledby="journal-h" className="pt-10">
            <Reveal className="flex flex-col gap-6">
                <div className="flex flex-col gap-4">
                    <GroupHeading id="journal-h" label="journal" count={total} className="reveal reveal-wipe mb-0" />
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="flex max-w-2xl flex-col gap-2">
                            <p className="reveal reveal-wipe font-display text-[clamp(1.75rem,4.5vw,2.5rem)] uppercase leading-[1.05] text-foreground" style={at(1)}>
                                Blogs from <span className="text-primary">the build.</span>
                            </p>
                            <p className="reveal text-sm leading-relaxed text-muted-foreground sm:text-base" style={at(2)}>
                                What I learn designing and shipping interfaces, and a few stories from the road. Newest first.
                            </p>
                        </div>
                        {/* hover: a foreground fill wipes in from the left and the text inverts to the background colour */}
                        <Link
                            href="/posts"
                            style={at(2)}
                            className="reveal group relative inline-flex h-9 items-center gap-2 overflow-hidden border border-border px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background"
                        >
                            <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                            <span className="relative">all {pad2(total)} posts</span>
                            <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                        </Link>
                    </div>

                    {groups.length > 1 && (
                        <nav aria-label="Browse by topic" style={at(3)} className="reveal flex flex-wrap items-center gap-2">
                            <span className={`${LABEL} mr-1 text-[10px]`}>topics</span>
                            {groups.map(([topic, list]) => (
                                <Link
                                    key={topic}
                                    href={`/posts?q=${encodeURIComponent(topic)}`}
                                    className="inline-flex h-7 items-center gap-2 border border-border px-2.5 font-mono text-[11px] lowercase text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                                >
                                    {topic}
                                    <span className="tabular-nums text-muted-foreground/60">{pad2(list.length)}</span>
                                </Link>
                            ))}
                        </nav>
                    )}
                </div>

                <div className="relative border border-border">
                    <Brackets size={10} inset={-1} />
                    <ol aria-label="Latest posts" className="flex flex-col gap-px bg-border">
                        {shown.map((post, i) => (
                            <PostRow key={post.id || post.slug} article={post} index={i} />
                        ))}
                    </ol>
                    <p className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70 sm:px-6">
                        <span>latest {shown.length} of {total}</span>
                        <Link href="/posts" className="text-foreground/80 transition-colors hover:text-primary">read the archive →</Link>
                    </p>
                </div>
            </Reveal>
        </section>
    );
}
