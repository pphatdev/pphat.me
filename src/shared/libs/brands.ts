/**
 * Brand icons (public/assets/brands/**), snapshotted at build time by
 * scripts/generate-brands.mjs. Do not read the filesystem here: the site runs
 * on Cloudflare Workers, where `fs` is unavailable at request time.
 */
import brands from '@/shared/data/brands.generated.json';

const iconByFile = brands.icon as Record<string, string>;
const fileSet = new Set<string>(brands.files);

/** Names people write (API tags, stack lists) whose logo file is spelled differently. */
const ALIASES: Record<string, string> = {
    'tailwind-css': 'tailwindcss',
    expressjs: 'express',
    nuxtjs: 'nuxt',
    net: 'dotnet',
    shadcn: 'shadcnui',
};

const candidatesFor = (name: string) => [
    `stacks/${name}.svg`,
    `design/${name}.svg`,
    `office/${name}.svg`,
    `deploy/${name}.svg`,
    `ai/${name}.svg`,
    `provider/${name}.svg`,
    `stacks/${name}.png`,
    `stacks/${name}.jpg`,
];

/** Look up a skill icon (a URL for `BrandIcon`) by title, trying the same folders/extensions as before, then an alias. */
export function getSkill(title: string, fileName?: string): { title: string; icon?: string } {
    const name = (fileName || title).toLowerCase().replace(/\s+/g, '-').replace(/\./g, '');
    const names = ALIASES[name] ? [name, ALIASES[name]] : [name];
    const match = names.flatMap(candidatesFor).find((file) => fileSet.has(file));
    return match ? { title, icon: iconByFile[match] } : { title };
}
