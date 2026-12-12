import Link from "next/link";
import { IArticle } from "@/shared/interfaces/articles";
import { PostTile } from "@/shared/components/ui/post-tile";
import { GroupHeading, LABEL } from "@/shared/components/ui/tech";

export type TopicGroup = [topic: string, posts: IArticle[]];

const UNTAGGED = "general";
const pad2 = (n: number) => String(n).padStart(2, "0");
/** Spans for the hatched cell that closes a short last row (2 columns at md, 3 at xl, as PostGrid). */
const FILL_MD = ["md:hidden", "md:flex md:col-span-1"];
const FILL_XL = ["xl:hidden", "xl:flex xl:col-span-1", "xl:flex xl:col-span-2"];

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

const anchor = (topic: string) => `topic-${topic.replace(/[^a-z0-9]+/g, "-")}`;

/**
 * The author sheet's body: a `by topic` index bar (one segment per topic, sized by its
 * count), then the posts in catalog cards grouped by topic, each group closed by a
 * hatched `end · <topic>` cell. Cards keep their newest-first number across groups.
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

    return (
        <>
            {groups.length > 1 && (
                <nav aria-label="Topics" className="pt-10">
                    <h2 className={`mb-3 ${LABEL}`}>By topic</h2>
                    <ol className="flex flex-wrap gap-px border border-border bg-border">
                        {groups.map(([topic, list]) => (
                            <li key={topic} style={{ flexGrow: list.length, flexBasis: 0 }} className="min-w-34 bg-background">
                                <a href={`#${anchor(topic)}`} className="group flex h-full flex-col gap-2 p-3 transition-colors hover:bg-muted/25">
                                    <span className="h-1 bg-muted-foreground/30 transition-colors group-hover:bg-primary" />
                                    <span className="flex items-baseline justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground group-hover:text-foreground">
                                        <span className="truncate">{topic}</span>
                                        <span className="tabular-nums text-muted-foreground/60">{pad2(list.length)}</span>
                                    </span>
                                </a>
                            </li>
                        ))}
                    </ol>
                </nav>
            )}

            <div className="flex flex-col gap-10 pt-10">
                {groups.map(([topic, list]) => (
                    <section key={topic} id={anchor(topic)} aria-labelledby={`${anchor(topic)}-h`} className="scroll-mt-24">
                        <GroupHeading id={`${anchor(topic)}-h`} label={topic} count={list.length} />
                        <ul className="grid grid-cols-1 gap-px border border-border bg-border md:grid-cols-2 xl:grid-cols-3">
                            {list.map((post) => (
                                <PostTile key={post.id || post.slug} article={post} index={posts.indexOf(post)} />
                            ))}
                            <li
                                aria-hidden="true"
                                className={`hidden items-end justify-end bg-background bg-hatch p-5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/60 ${FILL_MD[list.length % 2]} ${FILL_XL[(3 - (list.length % 3)) % 3]}`}
                            >
                                end · {topic}
                            </li>
                        </ul>
                    </section>
                ))}
            </div>

            <p className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border pt-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70">
                <span>newest {posts.length} of {total} · grouped by first tag</span>
                <Link href="/posts" className="transition-colors hover:text-foreground">all posts →</Link>
            </p>
        </>
    );
}
