# pphat.me

[![pphat.me — portfolio of LEAT Sophat](public/assets/screenshots/home.png)](https://pphat.me)

Source code for **[pphat.me](https://pphat.me)**, the personal portfolio and blog of LEAT Sophat, a senior front-end developer and UI/UX designer.

The site has an introduction, a tech stack, work experience, projects, and blog posts. Projects and posts come from a separate API at `api.pphat.me`. The site is built with Next.js and runs on Cloudflare Workers.

## Pages

| Route | What's there |
| --- | --- |
| `/` | Introduction, tech stack, featured projects, experience |
| `/about` | Background and work history |
| `/projects`, `/projects/[slug]` | Project list and project detail pages |
| `/posts`, `/posts/[slug]` | Blog list and articles (Markdown) |
| `/contact` | Contact form (email sent through Resend) |

## Tech stack

- **Next.js 16** (App Router), **React 19**, **TypeScript** (strict)
- **Tailwind CSS v4**, Radix UI, Framer Motion, `next-themes` (light/dark)
- **react-markdown** with `remark-gfm`, `rehype-highlight`, and `rehype-sanitize` for article content
- **Cloudflare Workers** (with static assets), built and deployed with [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare)
- **pnpm** for package management

## Getting started

You need Node.js 22 or later and pnpm 10.

```bash
pnpm install
cp .env.example .env   # then fill in the values
pnpm dev
```

Then open <http://localhost:3000>.

### Environment variables

See [`.env.example`](.env.example). The main ones:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public URL of the site, e.g. `https://pphat.me` |
| `NEXT_PUBLIC_APP_API` | Base URL of the content API, e.g. `https://api.pphat.me` (the default when unset) |
| `NEXT_PPHAT_API_KEY` | Server-side key for the content API. It is never sent to the browser. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Sending email from the contact form |
| `CONTACT_EMAIL` | Address that receives contact form messages |

`NEXT_PUBLIC_*` values are baked into the bundle at build time, so they have to be set where the build runs, not only at runtime.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production Next.js build |
| `pnpm lint` | Run ESLint |
| `pnpm cf:build` | Full Cloudflare build: OpenNext worker into `.open-next/`, `_headers` |
| `pnpm preview` | Build and run the worker locally with Wrangler (uses `.dev.vars`, see `.dev.vars.example`) |
| `pnpm deploy` | Build and deploy the Worker from your machine (refuses if the bundle would contain secrets from `.env*`) |
| `pnpm upload` | Build and upload a new Worker version without making it live (same secret check) |

`dev` and `build` first run `scripts/generate-brands.mjs`. That script packs the icons in `public/assets/brands/` into one sprite (`public/assets/brand-sprite.svg`) and writes an index to `src/shared/data/brands.generated.json`, because Cloudflare Workers can't read the filesystem at request time.

## Project structure

```
src/
  app/                 Routes (App Router) and API route handlers
    api/               Read-only proxies to the content API, plus the contact form endpoint
  shared/
    components/        UI, layout, background, and icon components
    data/              Static site content (profile, experience, FAQ, menus)
    extension/         Markdown renderer, theme and progress-bar providers
    libs/              API client, constants, email service, brand icons
    seo/  styles/  hooks/  interfaces/
public/                Static assets, brand icons
scripts/               Build helpers (brand snapshot, Cloudflare post-build, dev wrapper)
docs/                  Postman collection for the content API
```

## Deployment

The site is a Cloudflare Worker (`next` in [`wrangler.jsonc`](wrangler.jsonc)), built by [OpenNext](https://opennext.js.org/cloudflare). It serves `pphat.me`, `blog.pphat.me` and `leatsophat.com` through Worker routes, plus its workers.dev URL. Workers Builds deploys it from this repository (Worker `next` → Settings → Build):

- Build command: `pnpm run cf:build` (not `pnpm run build`: that only runs `next build`, and the deploy then fails with "Could not find compiled Open Next config")
- Deploy command: `node scripts/check-deploy-env.mjs && pnpm exec opennextjs-cloudflare deploy` (production, from `master`)
- Preview command for other branches: `node scripts/check-deploy-env.mjs && pnpm exec opennextjs-cloudflare upload`
- Build variable `NEXT_PUBLIC_APP_API_PREVIEW` (optional, default `https://blog-api.pphatdev.workers.dev`): the API base for preview builds (any branch but `master`, detected from `WORKERS_CI_BRANCH`). Production builds keep `NEXT_PUBLIC_APP_API`. Set both under Settings → Build → Variables; `NEXT_PUBLIC_*` values are inlined at build time, so Worker `vars` do not change them.
- Runtime secrets such as `NEXT_PPHAT_API_KEY` are not available to the build. Anything listing posts or projects (the home page, feeds, sitemaps) is therefore rendered on request, never at build time.

A route can belong to only one Worker. If a deploy fails with `code: 10020` ("A route with the same pattern already exists"), remove that route from the other Worker (Settings → Domains & Routes) and retry.

**Never deploy with secrets in `.env*`.** OpenNext copies every `.env`, `.env.local`, `.env.<mode>` and `.env.<mode>.local` value into the worker bundle. [`scripts/check-deploy-env.mjs`](scripts/check-deploy-env.mjs) runs before every deploy/upload and refuses when the bundle would contain anything other than `NEXT_PUBLIC_*`. Keep secrets in Worker secrets (`npx wrangler secret put <NAME>`).

`cf:build` builds the worker into `.open-next/`, and writes `_headers` so static files get the same security headers as pages ([`scripts/cf-postbuild.mjs`](scripts/cf-postbuild.mjs)).

Caching and images ([`open-next.config.ts`](open-next.config.ts), [`wrangler.jsonc`](wrangler.jsonc)):

- **R2 incremental cache**: page and fetch results (`revalidate`) are stored in the R2 bucket `pphat-me-opennext-cache`, with hot entries in Cloudflare's regional cache; a memory queue refreshes them in the background through the `WORKER_SELF_REFERENCE` binding. Create the bucket once before the first deploy: `npx wrangler r2 bucket create pphat-me-opennext-cache` (R2 must be enabled on the account). `deploy` uploads the build-time prerendered pages into it.
- **Images binding**: `next/image` resizes and converts images with Cloudflare Images (`IMAGES` binding).

`NEXT_PUBLIC_*` values are baked in at build time, so set them as build variables. Server-only values (`NEXT_PPHAT_API_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CONTACT_EMAIL`) are Worker secrets.

## Security

- Every API proxy route is read-only and validates its URL path segments. The upstream API key is only used on the server.
- Article HTML is sanitized before it is rendered.
- The contact form validates and limits input, escapes it in the email, and is rate limited.
- Security headers are defined in [`security-headers.mjs`](security-headers.mjs) and applied to both pages and static files (via `_headers`).

## License

© LEAT Sophat. All rights reserved.
