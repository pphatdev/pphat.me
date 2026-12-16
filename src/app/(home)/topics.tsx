import Link from "next/link";
import { IArticle } from "@/shared/interfaces/articles";
import { Brackets, GroupHeading } from "@/shared/components/ui/tech";
import { isKhmer, PostFillers } from "@/shared/components/ui/post-tile";
import { cn } from "@/shared/libs/utils";
import { PostCoverImage } from "@/app/projects/[slug]/cover";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

export type TopicGroup = [topic: string, posts: IArticle[]];

const UNTAGGED = "general";
/** Posts on the home page; with the archive cell they fill 2 and 3 column rows. The rest are on /posts. */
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

/**
 * One cell of the journal grid: a strip with its number and topic, the cover with the date stamped
 * over its lower edge, then title, summary, tags and the way in. The whole cell is one link.
 */
function PostCard({ article, index }: { article: IArticle; index: number }) {
    const date = dateParts(article.createdAt);
    const minutes = article.stats?.readingMins;
    const tags = (article.tags ?? []).slice(0, 3);
    const topic = tags[0]?.tag ?? UNTAGGED;
    const khmer = isKhmer(article.title);

    return (
        <li className="group relative flex bg-background">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 z-10 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-out group-focus-within:scale-x-100 group-hover:scale-x-100 motion-reduce:transition-none" />
            <Link
                href={`/posts/${encodeURIComponent(article.slug)}`}
                style={at(3 + index)}
                className="reveal flex w-full min-w-0 flex-col transition-colors hover:bg-muted/25"
            >
                <span className="flex h-12 items-center justify-between gap-4 px-5 font-mono text-[11px] uppercase tracking-widest sm:px-6">
                    <span aria-hidden="true" className="inline-flex h-6 items-center bg-primary px-2 tabular-nums text-primary-foreground">{pad2(index + 1)}</span>
                    <span className="truncate text-muted-foreground">{topic}</span>
                </span>

                <span className="relative block aspect-video w-full shrink-0 overflow-hidden border-y border-border bg-muted">
                    <PostCoverImage
                        src={article.thumbnail}
                        alt=""
                        fallbackLabel={topic}
                        sizes="(min-width: 1024px) 410px, (min-width: 768px) 50vw, 100vw"
                        className="transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
                    />
                </span>

                <span className="flex flex-1 flex-col px-5 pb-6 sm:px-6">
                    {date && (
                        <time dateTime={article.createdAt} className="relative -mt-10 flex size-20 shrink-0 flex-col items-center justify-center gap-1.5 border border-border bg-background font-mono uppercase">
                            <span className="font-display text-3xl leading-none tabular-nums text-foreground">{date.day}</span>
                            <span className="text-[10px] leading-none text-muted-foreground">{date.month} {date.year}</span>
                        </time>
                    )}
                    <span
                        lang={khmer ? "km" : undefined}
                        className={cn("mt-5 line-clamp-2 text-xl font-bold text-foreground transition-colors [text-wrap:balance] group-hover:text-primary", khmer ? "leading-normal" : "leading-snug")}
                    >
                        {article.title}
                    </span>
                    {article.description && <span className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{article.description}</span>}
                    <span className="mb-8 mt-5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        {tags.map(({ tag }) => <span key={tag} className="border border-border px-1.5 py-0.5">{tag}</span>)}
                        {minutes !== undefined && <span className="border border-border px-1.5 py-0.5 tabular-nums">{minutes} min read</span>}
                    </span>
                    <span className="mt-auto font-mono text-[11px] uppercase tracking-widest text-foreground">
                        read post <span aria-hidden="true" className="ml-1 inline-block transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
                    </span>
                </span>
            </Link>
        </li>
    );
}

/** The grid's last cell: the way to the full archive. */
function ArchiveCell({ shown, total }: { shown: number; total: number }) {
    return (
        <li className="group relative flex bg-background">
            <Link
                href="/posts"
                style={at(3 + shown)}
                className="reveal flex min-h-48 w-full flex-col justify-between gap-8 bg-hatch p-5 transition-colors hover:bg-muted/25 sm:p-6"
            >
                <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">latest {shown} of {total}</span>
                <span className="flex flex-col gap-3">
                    <span className="font-display text-3xl uppercase leading-none text-foreground transition-colors group-hover:text-primary">The archive</span>
                    <span className="font-mono text-[11px] uppercase tracking-widest text-foreground">
                        browse all posts <span aria-hidden="true" className="ml-1 inline-block transition-transform group-hover:translate-x-0.5">→</span>
                    </span>
                </span>
            </Link>
        </li>
    );
}

/**
 * The journal: what I write, newest first. A plain headline says what it is, and the latest
 * posts follow as cards in one framed hairline grid (1 → 2 → 3 columns) that ends with the way to
 * the full archive.
 */
export function SectionTopics({ posts, total }: { posts: IArticle[]; total: number }) {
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
                </div>

                <div className="relative border border-border">
                    <Brackets size={10} inset={-1} />
                    <ol aria-label="Latest posts" className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
                        {shown.map((post, i) => (
                            <PostCard key={post.id || post.slug} article={post} index={i} />
                        ))}
                        <ArchiveCell shown={shown.length} total={total} />
                        <PostFillers count={shown.length + 1} />
                    </ol>
                </div>
            </Reveal>
        </section>
    );
}
