# Issue, Commit, Branch, and PR Templates

## Branch Naming

Use lowercase kebab-case prefixes matching the repository history:

| Prefix | When to use | Example |
| :--- | :--- | :--- |
| `feat/<slug>` | New feature or enhancement | `feat/rss-feed` |
| `fix/<slug>` | Bug fix or regression | `fix/mobile-nav-overlap` |
| `perf/<slug>` | Performance optimization | `perf/home-scroll` |
| `refactor/<slug>` | Internal refactor without behavior change | `refactor/seo-helpers` |
| `docs/<slug>` | Documentation updates | `docs/deploy-guide` |
| `chore/<slug>` | Tooling, deps, config maintenance | `chore/eslint-rules` |

## Commit Format (No Co-Contribute)

Use Conventional Commits:

```text
<type>(<scope>): <imperative lowercase summary>
```

Examples from this repository:
- `feat(seo): serve pages as .md and add llms-full.txt`
- `fix(deploy): keep pphat.me on the Worker when deploying`
- `perf(home): cut main-thread work while scrolling`

**Strict Rule**: Never include `Co-authored-by:`, `Co-Authored-By:`, or any AI
co-contributor attribution trailer.

## GitHub Issue Template (Created via `pphat-bot`)

Pass `--title` and `--body` (or `--body-file`) to `pphat-bot.mjs issue`:

```markdown
## Purpose
<Clear 1-3 sentence explanation of the user's goal or problem.>

## Acceptance Criteria
- [ ] <Specific observable outcome 1>
- [ ] <Specific observable outcome 2>
- [ ] `npx eslint <changed-files>`, `npx tsc --noEmit`, and `npm run build` pass
```

## Pull Request Template (Created via `pphat-bot`)

Always ground the PR body in the actual committed diff (`git diff master...HEAD`)
and real verification outputs, and link `Closes #<issue_number>`. When using
`https://bot.pphat.me` via `pphat-bot.mjs pr`, `pphat-bot` automatically prepends
`@<installer>` (`@pphatdev` on `pphatdev/pphat.me`) if no `@mention` is already
present (and avoids duplicating it if included below):

```markdown
@pphatdev

## Summary
<Concise summary of the implementation for #<issue_number>, based on the recent changes.>

## Changes
- <File/module change 1>
- <File/module change 2>

## Verification
- `npx eslint <changed-files>` — <passed / output summary>
- `npx tsc --noEmit` — <passed / output summary>
- `npm run build` — <passed / output summary>

Closes #<issue_number>
```

## Comment Template (Optional via `pphat-bot.mjs comment`)

```markdown
<Concise status update, verification summary, or follow-up note for #<issue_or_pr_number>.>
```
