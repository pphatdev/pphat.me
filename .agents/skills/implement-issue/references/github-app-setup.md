# `pphat` GitHub App Bot Setup

Issues, pull requests, and bot comments in this workflow are routed through
`pphat-bot` (`https://bot.pphat.me`) backed by the `pphat` GitHub App
(`https://github.com/apps/pphat`) so actions run as `pphat[bot]`.

## 1. Install / Authorize the App on the Repository

If the app is not installed on the target repository (`pphatdev/pphat.me`) yet,
install and authorize it here:

- App page: https://github.com/apps/pphat
- Direct install / authorize link: https://github.com/apps/pphat/installations/new

Required repository permissions on the GitHub App:
- **Issues**: Read and write (required for creating issues and posting comments)
- **Pull requests**: Read and write (required for creating PRs)
- **Metadata**: Read-only (automatic)

## 2. Authentication Modes

### Option A: Hosted `pphat-bot` Cloudflare Worker (Recommended — for all contributors)

The companion `pphat-bot` Worker (`git@github.com:pphatdev/pphat-bot.git`) is
configured in [bot-config.json](../bot-config.json) (`https://bot.pphat.me`),
holding `PPHAT_APP_ID` and `PPHAT_APP_PRIVATE_KEY` as Cloudflare Worker secrets
(`wrangler secret put`). You can also override the URL via:

- User machine config: `"botUrl"` in `~/.config/pphat-app/config.json`
- Environment variable: `export PPHAT_BOT_URL="https://bot.pphat.me"`

Contributors only need `gh auth login` — **no `.pem` key is needed locally**.
`pphat-bot` verifies the contributor's push access on the repo via GitHub API,
auto-mentions the GitHub `User` account that installed the app on PRs (or the
caller on an `Organization` install), and mints a short-lived `pphat[bot]`
installation token scoped only to that repository and action.

If `check` reports `APP_MISSING_PERMISSIONS`:
1. Enable **Issues: Read and write** and **Pull requests: Read and write** at `https://github.com/settings/apps/pphat/permissions`.
2. Approve the updated permissions on the repository installation at `https://github.com/settings/installations`.

### Option B: Local GitHub App Credentials (App Owner Only, Outside `.env*`)

> **Important (Cloudflare / OpenNext rule)**:
> Never place `PPHAT_APP_ID` or `PPHAT_APP_PRIVATE_KEY` inside `.env` or
> `.env.local` in the repository root. `opennextjs-cloudflare build` copies
> `.env*` into `.open-next/cloudflare/next-env.mjs`, and
> `scripts/check-deploy-env.mjs` blocks deploys if non-`NEXT_PUBLIC_*` keys
> appear there.

Only on the App owner's machine if `botUrl` is unset (never share `.pem` with other users):

```bash
mkdir -p ~/.config/pphat-app
chmod 700 ~/.config/pphat-app
mv ~/Downloads/<pphat-private-key>.pem ~/.config/pphat-app/private-key.pem
chmod 600 ~/.config/pphat-app/private-key.pem
cat > ~/.config/pphat-app/config.json <<'EOF'
{
  "appId": "<YOUR_GITHUB_APP_ID>",
  "privateKeyPath": "~/.config/pphat-app/private-key.pem"
}
EOF
chmod 600 ~/.config/pphat-app/config.json
```

## 3. Verify Authorization & Permissions

```bash
node .agents/skills/implement-issue/scripts/pphat-bot.mjs check
```

- Exit code `0`: Authorized and installed on the repository with `issues: write` and `pull_requests: write`.
- Exit code `2`: Neither `botUrl` (`PPHAT_BOT_URL`) nor local App credentials are configured.
- Exit code `3`: App is not installed or is missing `issues`/`pull_requests` write permissions.
- Exit code `4`: Contributor is not signed into `gh` — run `gh auth login`.
