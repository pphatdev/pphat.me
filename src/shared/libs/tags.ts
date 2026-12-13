/** Anything that carries tags: a project, an article. */
export type Tagged = { tags?: { tag: string }[] | null };

export type TagCount = { key: string; label: string; count: number };

/**
 * One key per tag however the admin spelled it: "TailwindCSS", "TailwindCss" and
 * "Tailwind CSS" are all "tailwindcss"; "Next.js" is "nextjs"; "Blog" and "blog" match.
 */
export function tagKey(tag: string): string {
    return tag.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

export function hasTag(item: Tagged, key: string): boolean {
    return (item.tags ?? []).some((t) => tagKey(t.tag) === key);
}

/** Every tag with the number of items carrying it, most used first; each label is its most used spelling. */
export function tallyTags(items: Tagged[]): TagCount[] {
    const byKey = new Map<string, { count: number; spellings: Map<string, number> }>();
    for (const item of items) {
        const seen = new Set<string>();
        for (const { tag } of item.tags ?? []) {
            const key = tagKey(tag);
            if (!key) continue;
            const entry = byKey.get(key) ?? { count: 0, spellings: new Map<string, number>() };
            entry.spellings.set(tag, (entry.spellings.get(tag) ?? 0) + 1);
            if (!seen.has(key)) entry.count++;
            seen.add(key);
            byKey.set(key, entry);
        }
    }
    return [...byKey]
        .map(([key, { count, spellings }]) => ({
            key,
            count,
            // most used spelling; on a tie, the one met first
            label: [...spellings].reduce((best, cur) => (cur[1] > best[1] ? cur : best))[0],
        }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
