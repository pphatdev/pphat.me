/**
 * Brand icons (public/assets/brands/**), snapshotted at build time by
 * scripts/generate-brands.mjs. Do not read the filesystem here: the site runs
 * on Cloudflare Workers, where `fs` is unavailable at request time.
 */
import brands from '@/shared/data/brands.generated.json';
import { Image } from '@/shared/interfaces/image';

const svgByFile = brands.svg as Record<string, string>;
const fileSet = new Set<string>(brands.files);

const toCaption = (name: string) =>
    name.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());

/** All .svg/.jpg/.jpeg icons in one brands sub-folder (e.g. "stacks"). */
export function brandImages(folder: string): Image[] {
    return brands.files
        .filter((file) => file.startsWith(`${folder}/`) && /\.(jpg|jpeg|svg)$/i.test(file))
        .map((file) => {
            const name = file.slice(folder.length + 1).split('.')[0];
            return {
                src: `/assets/brands/${file}`,
                svg: svgByFile[file],
                alt: name,
                width: 200,
                height: 200,
                caption: toCaption(name),
            };
        });
}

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

/** Look up a skill icon by title, trying the same folders/extensions as before, then an alias. */
export function getSkill(title: string, fileName?: string): { title: string; svg?: string } {
    const name = (fileName || title).toLowerCase().replace(/\s+/g, '-').replace(/\./g, '');
    const names = ALIASES[name] ? [name, ALIASES[name]] : [name];
    const match = names.flatMap(candidatesFor).find((file) => fileSet.has(file));
    return match ? { title, svg: svgByFile[match] } : { title };
}
