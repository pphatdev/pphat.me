import { parseApiDate, publishedAt } from "@/shared/seo/content";
import Link from "next/link";
import { IArticle } from "@/shared/interfaces/articles";
import { cn } from "@/shared/libs/utils";
import { PostCoverImage } from "@/app/projects/[slug]/cover";

/** "Dec 12, 2026". UTC so server and client agree. */
export function formatDate(value: string | null | undefined): string | null {
    const date = parseApiDate(value);
    if (!date) return null;
    return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

const pad = (n: number) => String(n).padStart(3, "0");

/** Khmer titles get `lang="km"` (the Khmer face, line-breaking) and taller leading for the stacked marks. */
export const isKhmer = (text: string) => /[ក-៿]/.test(text);

/**
 * One cell of a `PostGrid`, styled like a skills.pphat.me catalog card: index, tags and reading
 * time, the title, a short summary, then date and the way in, under the cover. The whole cell is one link.
 * `featured` spans the full row with the cover beside the text (the newest post on the
 * unfiltered first sheet).
 */
export function PostTile({ article, index, featured = false }: { article: IArticle; index: number; featured?: boolean }) {
    const date = formatDate(publishedAt(article));
    const minutes = article.stats?.readingMins;
    const tags = (article.tags ?? []).slice(0, featured ? 3 : 2);
    const khmer = isKhmer(article.title);

    return (
        <li className={cn("group relative flex bg-background", featured && "md:col-span-2 lg:col-span-3")}>
            <span aria-hidden="true" className="absolute inset-y-0 left-0 z-10 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
            <Link
                href={`/posts/${encodeURIComponent(article.slug)}`}
                className={cn("flex w-full flex-col transition-colors hover:bg-muted/25", featured && "md:flex-row")}
            >
                {/* every tile leads with its cover; the featured one sets it beside the text from md */}
                <span className={cn(
                    "relative block aspect-video w-full shrink-0 overflow-hidden border-b border-border bg-muted",
                    featured && "md:aspect-[16/10] md:w-1/2 md:self-start md:border-b-0 md:border-r",
                )}>
                    {article.thumbnail ? (
                        // pinned to the box, so the photo's own shape never sets the row's height
                        <span className="absolute inset-0">
                            <PostCoverImage
                                src={article.thumbnail}
                                alt=""
                                eager={featured}
                                sizes={featured ? "(min-width: 1024px) 640px, (min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw"}
                                fallbackLabel={tags[0]?.tag ?? "journal"}
                                className="object-center transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
                            />
                        </span>
                    ) : (
                        <span className="absolute inset-0">
                            <PostCoverImage src={null} alt="" fallbackLabel={tags[0]?.tag ?? "journal"} />
                        </span>
                    )}
                    {featured && (
                        <span className="absolute left-3 top-3 border border-primary bg-background/80 px-1.5 font-mono text-[10px] uppercase tracking-widest text-primary backdrop-blur-sm">
                            latest
                        </span>
                    )}
                </span>

                <span className="flex flex-1 flex-col">
                    <span className={cn("flex flex-1 flex-col gap-3", featured ? "p-6 sm:p-8" : "p-5")}>
                        <span className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                            <span className="tabular-nums text-muted-foreground">{pad(index + 1)}</span>
                            {tags.map(({ tag }, i) => (
                                <span key={tag} className={cn("border border-border px-1.5", i > 0 && !featured && "hidden sm:inline")}>{tag}</span>
                            ))}
                            {minutes !== undefined && <span className="ml-auto tabular-nums">{minutes} min</span>}
                        </span>
                        <span
                            lang={khmer ? "km" : undefined}
                            className={cn(
                                "font-bold text-foreground transition-colors group-hover:text-primary [text-wrap:balance]",
                                featured ? "text-2xl sm:text-3xl" : "text-base",
                                khmer ? "leading-normal" : "leading-snug",
                            )}
                        >
                            {article.title}
                        </span>
                        {article.description && (
                            <span className={cn("leading-relaxed text-muted-foreground", featured ? "line-clamp-4 text-[15px] sm:text-base" : "line-clamp-3 text-[13px]")}>
                                {article.description}
                            </span>
                        )}
                    </span>
                    <span className={cn("flex h-10 items-center gap-3 border-t border-dashed border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground", featured ? "px-6 sm:px-8" : "px-5")}>
                        {date && <time dateTime={publishedAt(article)} className="tabular-nums">{date}</time>}
                        <span className="ml-auto text-foreground/80 transition-colors group-hover:text-foreground">
                            read <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
                        </span>
                    </span>
                </span>
            </Link>
        </li>
    );
}

/**
 * Hatched cells that close a grid of `count` regular tiles (a featured tile takes its own row,
 * so leave it out of `count`) so the last row has no hole. One column below md never needs one.
 */
export function PostFillers({ count }: { count: number }) {
    const md = (2 - (count % 2)) % 2;
    const lg = (3 - (count % 3)) % 3;

    return Array.from({ length: Math.max(md, lg) }, (_, i) => (
        <li
            key={`filler-${i}`}
            aria-hidden="true"
            className={cn("hidden bg-background bg-hatch", i < md ? "md:block" : "md:hidden", i < lg ? "lg:block" : "lg:hidden")}
        />
    ));
}

/** Hairline grid that PostTiles fill: 1 → 2 → 3 columns, gaps drawn as 1px rules. */
export function PostGrid({ children, label = "Posts" }: { children: React.ReactNode; label?: string }) {
    return <ul aria-label={label} className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 lg:grid-cols-3">{children}</ul>;
}
