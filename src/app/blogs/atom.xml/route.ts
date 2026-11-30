import { blogFeed, feedHandler } from '@/shared/seo/feeds';

export const GET = feedHandler(blogFeed, 'atom');
