import { projectFeed, feedHandler } from '@/shared/seo/feeds';

export const GET = feedHandler(projectFeed, 'atom');
