import { writeFileSync } from 'node:fs';
import { securityHeaders } from '../security-headers.mjs';

// Runs after `opennextjs-cloudflare build`.
//
// Workers static assets serves files in .open-next/assets (public/ and
// /_next/static) without running the worker, so next.config `headers()` never
// applies to them. `_headers` gives them the same security headers, and the
// hashed /_next/static files a long immutable cache, as OpenNext recommends:
// https://opennext.js.org/cloudflare/caching#static-assets-caching
// https://developers.cloudflare.com/workers/static-assets/headers/
const security = securityHeaders().map(({ key, value }) => `  ${key}: ${value}`);

writeFileSync(
    '.open-next/assets/_headers',
    [
        '/*',
        ...security,
        '',
        '/_next/static/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '',
        // its URL carries a content hash (scripts/generate-brands.mjs)
        '/assets/brand-sprite.svg',
        '  Cache-Control: public, max-age=31536000, immutable',
        '',
    ].join('\n'),
);

console.log('🛡  .open-next/assets/_headers written');
