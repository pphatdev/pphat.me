import Link from "next/link";
import { IArticle } from "@/shared/interfaces/articles";

/** "Dec 12, 2026". UTC so server and client agree. */
export function formatDate(value: string | null | undefined): string | null {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

const pad = (n: number) => String(n).padStart(3, "0");

/** One cell of a `PostGrid`, styled like a skills.pphat.me catalog card. */
export function PostTile({ article, index }: { article: IArticle; index: number }) {
    const date = formatDate(article.createdAt);
    const minutes = article.stats?.readingMins;
    const [first, second] = article.tags ?? [];
    const href = `/posts/${encodeURIComponent(article.slug)}`;

    return (
        <li className="group relative flex flex-col bg-background transition-colors hover:bg-muted/25">
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            <Link href={href} className="flex flex-1 flex-col gap-3 p-5">
                <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span className="tabular-nums text-muted-foreground/60">{pad(index + 1)}</span>
                    {first && <span className="border border-border px-1.5">{first.tag}</span>}
                    {second && <span className="hidden border border-border px-1.5 sm:inline">{second.tag}</span>}
                    {minutes !== undefined && <span className="ml-auto tabular-nums">{minutes} min</span>}
                </span>
                <span className="text-base font-bold leading-snug text-foreground">{article.title}</span>
                {article.description && (
                    <span className="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">{article.description}</span>
                )}
            </Link>
            <div className="flex h-10 items-center gap-3 border-t border-dashed border-border px-5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                {date && <time dateTime={article.createdAt} className="tabular-nums">{date}</time>}
                <Link href={href} className="ml-auto transition-colors hover:text-foreground" aria-label={`Read ${article.title}`}>
                    read →
                </Link>
            </div>
        </li>
    );
}

/** Hairline grid that PostTiles fill: 1 → 2 → 3 columns, gaps drawn as 1px rules. */
export function PostGrid({ children }: { children: React.ReactNode }) {
    return <ul className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 xl:grid-cols-3">{children}</ul>;
}
