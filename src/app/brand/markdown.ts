import { BRAND_LOGOS, PRIMARY_LOGOS, SEASONAL_LOGO_FAMILIES } from '@/shared/seo/logos';
import { ORG_NAME, SITE_NAME, SITE_URL } from '@/shared/seo/site';

/** The /brand page as Markdown, generated from the canonical logo catalogue. */
export function brandMarkdown(): string {
    const primary = PRIMARY_LOGOS.flatMap((logo) => [
        `### ${logo.name}`,
        '',
        logo.description,
        '',
        `- File URL: ${SITE_URL}${logo.src}`,
        `- Format: ${logo.format.toUpperCase()} (${logo.mimeType}), ${logo.width}×${logo.height}`,
        `- Intended surface: ${logo.surface}`,
        `- Alt text: ${logo.alt}`,
        '',
    ]);

    const seasonal = SEASONAL_LOGO_FAMILIES.flatMap((family) => [
        `### ${family.title}${family.khmerTitle ? ` (${family.khmerTitle})` : ''}`,
        '',
        family.story,
        '',
        `- Active schedule: ${family.schedule}`,
        `- Live preview URL: ${SITE_URL}/?event=${family.event}`,
        `- Light-surface SVG (${family.light.width}×${family.light.height}): ${SITE_URL}${family.light.src}`,
        `- Dark-surface SVG (${family.dark.width}×${family.dark.height}): ${SITE_URL}${family.dark.src}`,
        '',
    ]);

    return [
        `# Brand & Logos — ${SITE_NAME} (PPhat / ${ORG_NAME})`,
        '',
        `> Official brand marks, Khmer Lo Sor (ល+ស) ligature & dot-matrix glyphs, transparent PNGs, and seasonal Cambodia festival logos of ${SITE_NAME} (PPhat) and ${ORG_NAME}.`,
        '',
        `- URL: ${SITE_URL}/brand`,
        `- Total official logo files: ${BRAND_LOGOS.length}`,
        `- Image sitemap: ${SITE_URL}/brand/sitemap.xml`,
        '',
        '## Meaning of the Logo (ល+ស Monogram)',
        '',
        'The brand mark interlocks two Khmer script initials into one continuous ligature (Khmer Lo Sor, ល+ស):',
        '',
        '- **ល** (*Lo*) stands for **លាត** (*LEAT*), last name — drawn as the upper-left accent hook.',
        '- **ស** (*Sor*) stands for **សុផាត** (*Sophat*), first name — drawn as the continuous main ribbon body.',
        '',
        '## Primary Brand Marks',
        '',
        ...primary,
        '## Seasonal Event Logos',
        '',
        ...seasonal,
        '## Usage Guidelines',
        '',
        '1. Attribution: Credit LEAT Sophat (PPhat) or PPhat Labs and link to https://pphat.me when referencing these marks.',
        '2. Aspect & clear space: Keep each mark at its original aspect ratio with at least 25% of the mark’s width clear around its edges.',
        '3. Surface pairing: Pair dark-ink (light-surface) marks with light backgrounds and light-ink (dark-surface) marks with dark backgrounds.',
        '4. Non-endorsement: Do not alter the Khmer Lo Sor (ល+ស) geometry or imply official sponsorship or endorsement without permission.',
        '',
        '## Related',
        '',
        `- [About](${SITE_URL}/about.md): Author profile and background`,
        `- [Contact](${SITE_URL}/contact.md): Permissions and inquiries`,
        `- [All pages](${SITE_URL}/llms.txt): Index of the site`,
        '',
    ].join('\n');
}
