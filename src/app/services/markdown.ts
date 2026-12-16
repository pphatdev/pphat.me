import { SERVICES } from '@/app/(home)/services';
import { SITE_NAME, SITE_URL } from '@/shared/seo/site';
import { DETAILS, STEPS } from './details';

/** The services page as Markdown, from the same text as the page. */
export function servicesMarkdown(): string {
    const services = SERVICES.flatMap(({ id, title, summary }) => {
        const { when, parts, tools } = DETAILS[id];
        return [
            `## ${title}`,
            '',
            summary,
            '',
            `- URL: ${SITE_URL}/services#${id}`,
            `- Works with: ${tools.map(([tool]) => tool).join(', ')}`,
            '',
            '### Pick this when',
            '',
            ...when.map((reason) => `- ${reason}`),
            '',
            '### What it covers',
            '',
            ...parts.map(({ name, text }) => `- ${name}: ${text}`),
            '',
        ];
    });

    return [
        `# Services by ${SITE_NAME}`,
        '',
        '> Website design and development, and SEO improvement, by a senior front-end developer and UI/UX designer in Phnom Penh, Cambodia.',
        '',
        `- URL: ${SITE_URL}/services`,
        `- Ask about a service: ${SITE_URL}/contact`,
        '',
        ...services,
        '## How it goes',
        '',
        ...STEPS.map(([name, text], i) => `${i + 1}. ${name[0].toUpperCase()}${name.slice(1)}: ${text}`),
        '',
        '## Related',
        '',
        `- [Projects](${SITE_URL}/projects): Work to judge it by`,
        `- [Contact](${SITE_URL}/contact.md): How to get in touch`,
        `- [All pages](${SITE_URL}/llms.txt): Index of the site`,
        '',
    ].join('\n');
}
