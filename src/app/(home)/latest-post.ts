import { upstream, parseUpstream } from '@/app/api/lib/client';
import { IArticle, IArticleListResponse } from '@/shared/interfaces/articles';
import { IProjectListResponse, Project } from '@/shared/interfaces/projects';

export interface Listing<T> {
    items: T[];
    /** Total on the API (all pages), or the items' length when it doesn't say. */
    total: number;
}

const EMPTY = { items: [], total: 0 };

/**
 * Log why a listing came back empty (status and the API's own `error` message, never the
 * key), so a refused key or a missing route shows up in the server log instead of the
 * page quietly rendering its offline state.
 */
function failed(what: string, status: number, data: unknown): typeof EMPTY {
    const message = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : '';
    console.error(`Failed to load ${what}: upstream ${status}${message ? ` (${message})` : ''}`);
    return EMPTY;
}

/**
 * Newest public articles for the home page. Server-only: the API key must not
 * reach the client. Returns an empty listing on any failure so the page still
 * renders without the API.
 */
export async function getLatestPosts(limit: number): Promise<Listing<IArticle>> {
    try {
        const query = new URLSearchParams({
            limit: String(limit),
            sort: 'created_at',
            order: 'desc',
            status: 'public',
        });
        const response = await upstream(`/v1/api/articles?${query}`, {
            next: { tags: ['articles', 'posts'], revalidate: 3600 },
        });
        const { ok, status, data } = await parseUpstream<IArticleListResponse>(response);
        if (!ok) return failed('posts', status, data);
        const items = (data?.data ?? []).filter((article) => article.slug && article.title);
        return { items, total: data?.pagination?.total ?? items.length };
    } catch (error) {
        console.error('Failed to load latest posts:', error);
        return EMPTY;
    }
}

/** Featured projects for the home page; an empty listing on failure. */
export async function getFeaturedProjects(limit: number): Promise<Listing<Project>> {
    try {
        const response = await upstream(`/v1/api/projects?limit=${limit}`, {
            next: { tags: ['projects'], revalidate: 3600 },
        });
        const { ok, status, data } = await parseUpstream<IProjectListResponse>(response);
        if (!ok) return failed('projects', status, data);
        const items = (data?.data ?? []).filter((project) => project.slug && project.title);
        return { items, total: data?.pagination?.total ?? items.length };
    } catch (error) {
        console.error('Failed to load projects:', error);
        return EMPTY;
    }
}
