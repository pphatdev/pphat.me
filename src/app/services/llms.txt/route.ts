/** GET /services/llms.txt (and /services.md): the services page for LLMs. */
import { textResponse } from '@/shared/seo/llms';
import { servicesMarkdown } from '../markdown';

export function GET(): Response {
    return textResponse(servicesMarkdown(), 200);
}
