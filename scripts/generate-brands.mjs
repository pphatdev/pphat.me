// Snapshot public/assets/brands/** into a JSON module at build time.
//
// The site runs on Cloudflare Workers, which have no filesystem: fs.readdirSync
// / readFileSync throw at request time, so the tech-stack and experience icons
// rendered empty in production. Pages import this generated file instead.
//
// Output: src/shared/data/brands.generated.json
//   { "files": ["stacks/react.svg", ...], "svg": { "stacks/react.svg": "<svg ...>" } }
//
// Runs automatically before `build` and `dev` (see package.json).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const ROOT = 'public/assets/brands';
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

// Every icon is inlined into the same HTML document, so ids are global there:
// office/excel, powerpoint and word all used id="a" for their gradient, and
// every url(#a) resolved to the first one on the page (Word and PowerPoint
// drew in Excel's green). Prefix each file's ids with its path.
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const namespaceIds = (file, source) => {
    const prefix = `brand-${file.replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-`;
    const ids = [...new Set([...source.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))];
    let out = source;
    for (const id of ids) {
        const e = escapeRegExp(id);
        out = out
            .replace(new RegExp(`(\\sid=")${e}(")`, 'g'), `$1${prefix}${id}$2`)
            .replace(new RegExp(`url\\(#${e}\\)`, 'g'), `url(#${prefix}${id})`)
            .replace(new RegExp(`((?:xlink:)?href=")#${e}(")`, 'g'), `$1#${prefix}${id}$2`);
    }
    return out;
};

const svg = {};
for (const file of files) {
    if (file.toLowerCase().endsWith('.svg')) svg[file] = namespaceIds(file, readFileSync(`${ROOT}/${file}`, 'utf8'));
}

const json = JSON.stringify({ files, svg }, null, 2) + '\n';
let previous = '';
try { previous = readFileSync(OUT, 'utf8'); } catch {}
if (json !== previous) writeFileSync(OUT, json);
console.log(`🎨  ${files.length} brand assets (${Object.keys(svg).length} svg) → ${OUT}`);
