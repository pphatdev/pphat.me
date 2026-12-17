---
name: implement-issue
description: >-
  End-to-end issue-to-PR workflow for this repository. Automatically activate
  whenever the user reports an issue, bug, task, or feature to implement, or
  when invoked via /implement-issue. Creates a GitHub issue via pphat-bot based
  on the user's purpose, branches from master, implements and verifies the
  change, commits without Co-authored-by trailers, pushes, and opens a pull
  request (and optional comments) via pphat-bot (https://github.com/apps/pphat)
  mentioning the app installer (@pphatdev). Do not activate for pure questions,
  code explanations, reviews without edits, or follow-up tweaks on a PR already
  created in the same workflow unless the user explicitly asks for a new issue.
---

# Implement Issue Workflow

Automate the full lifecycle from a user's issue/request to a verified pull
request using the `pphat-bot` Worker (`https://bot.pphat.me`, configured in
[bot-config.json](./bot-config.json)) and the `pphat` GitHub App
(`https://github.com/apps/pphat`).

## When to Use / When Not to Use

- **Use** when the user sends a bug report, feature request, enhancement, or
  task to implement in this codebase, or invokes `/implement-issue`.
- **Do not use** when the user is only asking a question, requesting a code
  review/explanation, asking for a plan without implementation, or explicitly
  says not to create an issue/PR.
- **Follow-up edits in the same PR**: If an issue and PR were already opened
  for the current task and the user asks for adjustments on that same PR, push
  new commits (still without co-contributor trailers) to the existing branch and
  optionally post a status update with `pphat-bot.mjs comment`, instead of
  opening duplicate issues or PRs.

## Execution Rules

1. **Follow repo architecture**: Respect [AGENTS.md](../../../AGENTS.md)
   (Next.js 16, Cloudflare OpenNext, `security-headers.mjs`, `rehype-sanitize`,
   `safeSegment`, and never putting secrets in `.env*`).
2. **Try sandboxed commands first**: Run edits, `npx eslint`, `npx tsc`,
   `npm run build`, and local `git` commands inside the sandbox. Only re-run the
   single remote or credential-reading command (`pphat-bot.mjs`, `git fetch`/`push`)
   with `BypassSandbox: true` if sandbox rules block network or `gh auth token`.
3. **Never add co-contributor trailers**: Commit messages must **never** include
   `Co-authored-by:`, `Co-Authored-By:`, or any AI co-contributor attribution.
4. **Never leak secrets**: Never print private keys, installation tokens, or
   caller bearer tokens, and never store GitHub App credentials in `.env` or
   `.env.local` (OpenNext bundles `.env*` into the worker; see
   [scripts/check-deploy-env.mjs](../../../scripts/check-deploy-env.mjs)).

--------------------------------------------------------------------------------

## Step-by-Step Procedure

### Step 1: Preflight & Create GitHub Issue via `pphat-bot`

1. Check local repo state:
   ```bash
   git status --short && git branch --show-current
   ```
   If unrelated uncommitted edits exist in the working tree, clarify with the
   user or isolate them before switching branches so unrelated work is not
   committed into the issue branch.

2. Draft a concise issue title and structured body (see
   [references/pr-and-issue-templates.md](./references/pr-and-issue-templates.md))
   capturing the user's purpose, problem/motivation, and acceptance criteria.

3. Create the issue on GitHub through
   [scripts/pphat-bot.mjs](./scripts/pphat-bot.mjs) (`POST /api/issues` on
   `https://bot.pphat.me`; use `BypassSandbox: true` if sandbox blocks network or
   `gh auth token`):
   ```bash
   node .agents/skills/implement-issue/scripts/pphat-bot.mjs issue \
     --title "<concise issue title>" \
     --body "<issue body>"
   ```
   (Supports `--body-file`, `--labels a,b`, `--assignees a,b`.)
   Capture the returned `issueNumber` (`#<num>`) and `issueUrl`.
   - If the command exits with code `2`, `3`, or `4`, follow
     [Handling Bot Auth & Permission Errors](#handling-bot-auth--permission-errors)
     below before proceeding.

### Step 2: Sync `master` and Create a Branch

1. Fetch and update `master`:
   ```bash
   git fetch origin master
   git checkout master
   git pull --ff-only origin master
   ```
2. Create a descriptive branch matching repository conventions:
   - `feat/<kebab-slug>` for new features/capabilities
   - `fix/<kebab-slug>` for bug fixes
   - `perf/<kebab-slug>` for performance improvements
   - `refactor/<kebab-slug>`, `docs/<kebab-slug>`, or `chore/<kebab-slug>` as appropriate

   ```bash
   git checkout -b <type>/<kebab-slug>
   ```

### Step 3: Implement & Verify

1. Inspect only the relevant files first and implement the minimal, clean
   solution following [AGENTS.md](../../../AGENTS.md).
2. Run project verification checks after final edits:
   ```bash
   npx eslint <changed-files>
   npx tsc --noEmit
   npm run build
   ```
   Confirm zero lint/type/build errors in your changes (repo-wide `npm run lint`
   may report pre-existing errors in untouched files—only fix issues in files
   you modified or added).

### Step 4: Commit (No Co-Contribute) & Push

1. Review changed files (`git status --short` and `git diff --stat`) and stage
   only the intended files—never stage `.env*`, credentials, or unrelated files.
2. Commit using Conventional Commits (`<type>(<scope>): <summary>`). **Do not**
   include `Co-authored-by:` or any co-contributor trailer:
   ```bash
   git commit -m "<type>(<scope>): <concise summary>"
   ```
3. Verify the commit metadata contains no co-contributor trailers:
   ```bash
   git log -1 --pretty=fuller
   ```
   If any co-contributor line appears, immediately `git commit --amend` to remove
   it before pushing.
4. Push the branch to `origin`:
   ```bash
   git push -u origin <branch>
   ```

### Step 5: Create PR (and Comments) via `pphat-bot`

1. Write a clear PR summary file or `--body` string based on the **actual
   recent implementation** (diff/commits), verification results, and
   `Closes #<num>`. `https://bot.pphat.me` verifies repository push access,
   automatically `@mentions` the GitHub `User` who installed the `pphat` app
   (`@pphatdev` on `pphatdev/pphat.me`, or the caller on an Organization install),
   and opens the PR as `pphat[bot]`. See
   [references/pr-and-issue-templates.md](./references/pr-and-issue-templates.md).

2. Open the PR via [scripts/pphat-bot.mjs](./scripts/pphat-bot.mjs)
   (use `BypassSandbox: true` if sandbox blocks network or `gh auth token`):
   ```bash
   node .agents/skills/implement-issue/scripts/pphat-bot.mjs pr \
     --issue <num> \
     --title "<type>(<scope>): <concise PR title>" \
     --body "<PR body summarizing implementation, verification, and Closes #<num>>"
   ```
   (Or pass `--body-file <tmp-markdown-path>` for multi-line bodies.)

3. Optionally post a follow-up comment on an issue or PR via `pphat-bot`:
   ```bash
   node .agents/skills/implement-issue/scripts/pphat-bot.mjs comment \
     --issue <num> \
     --body "<status or review note>"
   ```

4. Confirm the PR URL, issue URL, branch name, and verified check results in
   the final reply.

--------------------------------------------------------------------------------

## Handling Bot Auth & Permission Errors

If `pphat-bot.mjs` (`check`, `issue`, `pr`, or `comment`) fails:

- **Exit code `3` (`APP_NOT_INSTALLED` or `APP_MISSING_PERMISSIONS`)**:
  The `pphat` GitHub App is not installed on the repo or lacks **Issues: Read & write**
  and/or **Pull requests: Read & write** permissions. **Stop and ask the user**,
  providing these exact links:
  - App page: `https://github.com/apps/pphat`
  - Install / Authorize link: `https://github.com/apps/pphat/installations/new`
  - App permissions (`Issues` + `Pull requests`: Read & write): `https://github.com/settings/apps/pphat/permissions`
  - Approve updated permissions: `https://github.com/settings/installations`
  - Setup guide: [references/github-app-setup.md](./references/github-app-setup.md)
- **Exit code `4` (`GH_NOT_AUTHENTICATED`)**:
  Ask the contributor to sign in with `gh auth login` (no `.pem` key needed locally).
- **Exit code `2` (`NOT_CONFIGURED` / `SERVER_NOT_CONFIGURED`)**:
  Verify `botUrl` in [bot-config.json](./bot-config.json) (or `PPHAT_BOT_URL`) and
  Worker secrets (`PPHAT_APP_ID`, `PPHAT_APP_PRIVATE_KEY`).

Once resolved, retry the failed `pphat-bot.mjs` command without repeating already
completed steps.
