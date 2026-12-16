/** GET /posts/:slug/cover/16x9.jpg (or 4x3.jpg, 1x1.jpg): the post's cover, cropped for search results. */
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { safeSegment, upstream } from '@/app/api/lib/client';
import type { IArticleDetailResponse } from '@/shared/interfaces/articles';
import { COVER_SIZES, coverSource } from '@/shared/seo/covers';
import { SITE_URL } from '@/shared/seo/site';

const CACHE_CONTROL = 'public, max-age=86400, s-maxage=604800';

const notFound = () => new Response('Not found', { status: 404 });

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string; file: string }> }): Promise<Response> {
    const { slug, file } = await params;
    const size = Object.hasOwn(COVER_SIZES, file) ? COVER_SIZES[file] : null;
    const segment = safeSegment(slug);
    if (!size || !segment) return notFound();

    const article = await upstream(`/v1/api/articles/${segment}`, { next: { tags: ['articles'], revalidate: 3600 } });
    if (article.status === 404) return notFound();
    if (!article.ok) return new Response('Cover temporarily unavailable', { status: 503, headers: { 'Retry-After': '300' } });
    const { data } = (await article.json()) as IArticleDetailResponse;
    const source = data?.published ? coverSource(data) : null;
    if (!source) return notFound();

    try {
        // each crop is billed, so keep it at the edge; a new cover has a new key
        const cache = (globalThis.caches as unknown as { default?: Cache } | undefined)?.default;
        const key = `${SITE_URL}/__cover/${file}?source=${encodeURIComponent(source)}`;
        const cached = await cache?.match(key);
        if (cached) return new Response(cached.body, cached);

        const { env, ctx } = getCloudflareContext();
        if (!env.IMAGES) throw new Error('The IMAGES binding is missing');
        const original = await fetch(source);
        if (!original.ok || !original.body) throw new Error(`${source} returned ${original.status}`);
        const cropped = await env.IMAGES.input(original.body)
            // covers carry their title on the left
            .transform({ ...size, fit: 'cover', gravity: 'left' })
            .output({ format: 'image/jpeg', quality: 85 });

        const response = new Response(cropped.image(), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': CACHE_CONTROL } });
        if (cache) ctx.waitUntil(cache.put(key, response.clone()));
        return response;
    } catch (error) {
        // the uncropped cover is still a valid image
        console.error(`Failed to crop the cover of ${slug}:`, error);
        return new Response(null, { status: 302, headers: { Location: source, 'Cache-Control': 'no-store' } });
    }
}
