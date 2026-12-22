/** GET /brand/llms.txt (and /brand.md): the brand & logos sheet for LLMs. */
import { textResponse } from '@/shared/seo/llms';
import { brandMarkdown } from '../markdown';

export function GET(): Response {
    return textResponse(brandMarkdown(), 200);
}
