// Snapshot public/assets/brands/** into a JSON module at build time.
//
// The site runs on Cloudflare Workers, which have no filesystem: fs.readdirSync
// / readFileSync throw at request time, so the tech-stack and experience icons
// rendered empty in production. Pages import this generated file instead.
//
// Output: public/assets/brand-sprite.svg, every logo as a <symbol>, and
// src/shared/data/brands.generated.json, where to find each one:
//   { "files": ["stacks/react.svg", ...], "icon": { "stacks/react.svg": "/assets/brand-sprite.svg?v=…#stacks-react" } }
//
// Runs automatically before `build` and `dev` (see package.json).

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const ROOT = 'public/assets/brands';
const SPRITE = 'public/assets/brand-sprite.svg';
const OUT = 'src/shared/data/brands.generated.json';

const files = [];
const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(full);
        else if (/\.(svg|png|jpe?g)$/i.test(entry.name)) files.push(full.slice(ROOT.length + 1));
    }
};
walk(ROOT);
files.sort();

// All logos go into one sprite the browser fetches once and caches; a page draws each with
// `<use href="…#id">` (BrandIcon). Inlining the markup instead put ~1 MB of repeated paths in the
// home page's HTML. Dropped on the way: the faint badge behind each mark (never shown), and the
// pop-in <style> blocks, whose selectors matched nothing.
const symbols = [];
const standalone = new Set();
const symbolId = (file) => file.replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();

for (const file of files) {
    if (!file.toLowerCase().endsWith('.svg')) continue;
    const source = readFileSync(`${ROOT}/${file}`, 'utf8');
    const [, attributes, body] = source.match(/<svg\b([^>]*)>([\s\S]*)<\/svg>/);
    // Gradients don't resolve reliably through an external <use>: those logos (full colour, so
    // they don't need currentColor) are shown from their own file.
    if (/<(?:linear|radial)Gradient\b/.test(body)) {
        standalone.add(file);
        continue;
    }
    const kept = attributes.replace(/\s(?:width|height|role|xmlns(?::\w+)?)="[^"]*"/g, '').trim();
    const mark = body
        .replace(/<style\b[\s\S]*?<\/style>/g, '')
        .replace(/<title\b[\s\S]*?<\/title>/g, '')
        .replace(/<(?:rect|path|circle)\b[^>]*\sopacity="0\.1"[^>]*?\/>/g, '')
        .replace(/\sclip-path="url\(#([^)]+)\)"/g, (ref, id) => (body.includes(`id="${id}"`) ? ref : ''))
        .replace(/\s+/g, ' ')
        .replace(/> </g, '><')
        .trim();
    // ids are shared by the whole sprite, so a mark may only keep ones it refers to
    const unreferenced = mark.replace(/\sid="([^"]+)"/g, (attr, id) => (mark.includes(`#${id}`) ? attr : ''));
    if (/\sid="/.test(unreferenced)) throw new Error(`${file}: has referenced ids; namespace them before adding it to the sprite`);
    symbols.push(`<symbol id="${symbolId(file)}" ${kept}>${unreferenced}</symbol>`);
}

const sprite = `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>\n`;
// the version in the URL lets the file be cached for good (scripts/cf-postbuild.mjs)
const version = createHash('sha256').update(sprite).digest('hex').slice(0, 8);

const icon = {};
for (const file of files) {
    if (!file.toLowerCase().endsWith('.svg')) continue;
    icon[file] = standalone.has(file) ? `/assets/brands/${file}` : `/assets/brand-sprite.svg?v=${version}#${symbolId(file)}`;
}

const writeIfChanged = (path, text) => {
    let previous = '';
    try { previous = readFileSync(path, 'utf8'); } catch {}
    if (text !== previous) writeFileSync(path, text);
};
writeIfChanged(SPRITE, sprite);
writeIfChanged(OUT, JSON.stringify({ files, icon }, null, 2) + '\n');
console.log(`🎨  ${files.length} brand assets (${symbols.length} in the sprite) → ${OUT}, ${SPRITE}`);
