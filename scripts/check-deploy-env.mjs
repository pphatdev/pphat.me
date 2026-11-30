// Refuse to deploy a worker that would contain secrets.
//
// `opennextjs-cloudflare build` copies the values of every local env file
// (.env, .env.local, .env.<mode>, .env.<mode>.local) into
// .open-next/cloudflare/next-env.mjs, and `deploy` / `upload` bundle that file
// into the worker. Run from a folder whose .env holds API keys or a Cloudflare
// token, and those values ship inside the deployed code.
//
// This runs after the build and before deploy/upload, and fails when that file
// contains anything other than NEXT_PUBLIC_* (already public in the browser).
// Secrets belong in Worker secrets (`wrangler secret put`), not in the bundle.
// Workers Builds (CI) has no .env files, so its builds pass.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const file = resolve('.open-next/cloudflare/next-env.mjs');

if (!existsSync(file)) {
    console.error(`✘ ${file} not found. Run \`npm run cf:build\` first.`);
    process.exit(1);
}

const modes = await import(pathToFileURL(file).href);
const leaked = new Set();
for (const vars of Object.values(modes)) {
    for (const key of Object.keys(vars ?? {})) {
        if (!key.startsWith('NEXT_PUBLIC_')) leaked.add(key);
    }
}

if (leaked.size) {
    console.error(
        [
            '',
            '✘ Deploy refused: the built worker would contain values from your local env files:',
            ...[...leaked].sort().map((key) => `    - ${key}`),
            '',
            'OpenNext bundles every .env* file into the worker. To deploy:',
            '  • Prefer Workers Builds (CI): it builds without your .env.',
            '  • Or build from a folder without these keys in .env / .env.local /',
            '    .env.production(.local); pass build values as shell env vars instead,',
            '    and give wrangler its token via the shell (export CLOUDFLARE_API_TOKEN=…).',
            'Runtime secrets go in Worker secrets: npx wrangler secret put <NAME>',
            '',
        ].join('\n'),
    );
    process.exit(1);
}

console.log('✔ No secrets in the worker bundle (only NEXT_PUBLIC_* values, if any).');
