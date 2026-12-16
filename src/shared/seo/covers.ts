import { shouldBypassOptimizer } from '@/shared/libs/image';
import { SITE_URL } from './site';
import { absoluteUrl } from './structured-data';

/**
 * A post's cover in the shapes Google asks for in Article markup (16:9, 4:3 and 1:1), cropped on
 * request by /posts/[slug]/cover/[file].
 */
export const COVER_SIZES: Record<string, { width: number; height: number }> = {
    '16x9.jpg': { width: 1200, height: 675 },
    '4x3.jpg': { width: 1200, height: 900 },
    '1x1.jpg': { width: 1200, height: 1200 },
};

/** The cover's address when it is on a host the site serves images from, else null. */
export function coverSource(post: { thumbnail?: string | null }): string | null {
    const thumbnail = post.thumbnail?.trim();
    if (!thumbnail) return null;
    const source = absoluteUrl(thumbnail);
    return source.startsWith('https://') && !shouldBypassOptimizer(source) ? source : null;
}

/** Addresses of the crops; none without a cover that can be cropped. */
export function coverImages(post: { slug: string; thumbnail?: string | null }): string[] {
    if (!coverSource(post)) return [];
    return Object.keys(COVER_SIZES).map((file) => `${SITE_URL}/posts/${encodeURIComponent(post.slug)}/cover/${file}`);
}
