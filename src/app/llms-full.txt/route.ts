/** GET /llms-full.txt: the text of every page in /llms.txt, in one file. */
import { brandMarkdown } from '@/app/brand/markdown';
import { servicesMarkdown } from '@/app/services/markdown';
import { llmsFull } from '@/shared/seo/llms';

export function GET(): Promise<Response> {
    return llmsFull(servicesMarkdown(), brandMarkdown());
}
