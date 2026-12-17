#!/usr/bin/env node
/**
 * Unified CLI for the `pphat` GitHub App bot (https://github.com/apps/pphat).
 *
 * Subcommands:
 *   check    Verify App installation & permissions (issues + pull_requests write)
 *   issue    Create a GitHub issue via pphat-bot (POST /api/issues)
 *   pr       Create a Pull Request via pphat-bot (POST /api/pulls)
 *   comment  Comment on an issue or PR via pphat-bot (POST /api/comments)
 *
 * Exit codes:
 *   0 - Success
 *   1 - Usage, git, validation, or API error
 *   2 - Neither pphat-bot URL nor local App credentials are configured
 *   3 - GitHub App not installed or missing required write permissions
 *   4 - Caller is not logged into GitHub (`gh auth login` needed for pphat-bot)
 */

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const APP_PAGE_URL = 'https://github.com/apps/pphat';
const APP_INSTALL_URL = 'https://github.com/apps/pphat/installations/new';
const APP_PERMISSIONS_URL = 'https://github.com/settings/apps/pphat/permissions';
const USER_INSTALLATIONS_URL = 'https://github.com/settings/installations';
const GITHUB_API = 'https://api.github.com';
const API_VERSION = '2022-11-28';
const SKILL_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function printUsage() {
  console.log(`Usage:
  node pphat-bot.mjs check   [--repo owner/repo] [--bot-url https://...]
  node pphat-bot.mjs issue   --title "..." (--body "..." | --body-file path) [options]
  node pphat-bot.mjs pr      --title "..." (--body "..." | --body-file path) [options]
  node pphat-bot.mjs comment --issue <num> (--body "..." | --body-file path) [options]

Options:
  --dry-run             Validate inputs, repo, body, and auth mode without API calls
  --bot-url <url>       Hosted pphat-bot Worker URL (overrides PPHAT_BOT_URL / config)
  --repo <owner/repo>   Target GitHub repository (defaults to git remote origin)
  --title <text>        Issue or PR title (<= 256 chars)
  --body <text>         Markdown body (<= 65536 chars)
  --body-file <path>    Read markdown body from file
  --issue <number>      Issue or PR number (for comment, or Closes #<num> on PR)
  --labels <a,b>        Comma-separated labels (issue only)
  --assignees <a,b>     Comma-separated GitHub usernames (issue only)
  --head <branch>       Head branch for PR (defaults to current git branch)
  --base <branch>       Base branch for PR (defaults to origin HEAD or master)
  --mention <handle>    Override @mention handle (PR defaults to app installer)
  --draft               Open PR as draft
  -h, --help            Show this help message`);
}

function expandHome(filePath) {
  if (!filePath) return filePath;
  if (filePath === '~') return os.homedir();
  if (filePath.startsWith('~/')) return path.join(os.homedir(), filePath.slice(2));
  return filePath;
}

function runGit(args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

export function parseGitHubRepo(remoteUrl) {
  const trimmed = remoteUrl.trim();
  const patterns = [
    /^git@github\.com:([^/]+)\/(.+?)(?:\.git)?$/,
    /^ssh:\/\/git@github\.com\/([^/]+)\/(.+?)(?:\.git)?$/,
    /^https?:\/\/github\.com\/([^/]+)\/(.+?)(?:\.git)?$/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match) return `${match[1]}/${match[2]}`;
  }
  return null;
}

function resolveRepo(explicitRepo) {
  if (explicitRepo) {
    if (!/^[^/\s]+\/[^/\s]+$/.test(explicitRepo)) {
      throw new Error(`Invalid --repo "${explicitRepo}". Expected "owner/repo".`);
    }
    return explicitRepo;
  }
  const remoteUrl = runGit(['remote', 'get-url', 'origin']);
  const parsed = parseGitHubRepo(remoteUrl);
  if (!parsed) {
    throw new Error(`Could not parse GitHub owner/repo from origin remote: ${remoteUrl}`);
  }
  return parsed;
}

function resolveDefaultBase() {
  try {
    const ref = runGit(['symbolic-ref', 'refs/remotes/origin/HEAD']);
    const branch = ref.replace(/^refs\/remotes\/origin\//, '').trim();
    if (branch) return branch;
  } catch {
    // Fall back to master if origin/HEAD is not set locally.
  }
  return 'master';
}

function readJsonSafe(filePath) {
  if (!existsSync(filePath)) return {};
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch {
    return {};
  }
}

export function resolveBotUrl(explicitUrl) {
  const userConfig = readJsonSafe(path.join(os.homedir(), '.config', 'pphat-app', 'config.json'));
  const skillConfig = readJsonSafe(path.join(SKILL_DIR, 'bot-config.json'));

  const candidate = (
    explicitUrl ||
    process.env.PPHAT_BOT_URL ||
    userConfig.botUrl ||
    skillConfig.botUrl ||
    ''
  ).trim();

  if (!candidate) return null;
  const parsed = new URL(candidate);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`Invalid botUrl protocol "${parsed.protocol}". Expected https:// or http://.`);
  }
  return candidate.replace(/\/+$/, '');
}

function resolveCallerGitHubToken() {
  const envToken = (
    process.env.PPHAT_USER_GH_TOKEN ||
    process.env.GH_TOKEN ||
    process.env.GITHUB_TOKEN ||
    ''
  ).trim();
  if (envToken) return envToken;

  try {
    const token = execFileSync('gh', ['auth', 'token'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
    return token || null;
  } catch {
    return null;
  }
}

function loadAppCredentials() {
  const configPath = path.join(os.homedir(), '.config', 'pphat-app', 'config.json');
  const defaultKeyPath = path.join(os.homedir(), '.config', 'pphat-app', 'private-key.pem');
  const fileConfig = readJsonSafe(configPath);

  const appId = (
    process.env.PPHAT_APP_ID ||
    process.env.GITHUB_APP_ID ||
    (fileConfig.appId != null ? String(fileConfig.appId) : '')
  ).trim();

  const rawKeyEnv = process.env.PPHAT_APP_PRIVATE_KEY || process.env.GITHUB_APP_PRIVATE_KEY || '';
  const keyPathRaw =
    process.env.PPHAT_APP_PRIVATE_KEY_PATH ||
    process.env.GITHUB_APP_PRIVATE_KEY_PATH ||
    fileConfig.privateKeyPath ||
    (existsSync(defaultKeyPath) ? defaultKeyPath : '');

  let pemText = '';
  if (rawKeyEnv.trim()) {
    pemText = rawKeyEnv.replace(/\\n/g, '\n');
  } else if (fileConfig.privateKey && String(fileConfig.privateKey).trim()) {
    pemText = String(fileConfig.privateKey).replace(/\\n/g, '\n');
  } else if (keyPathRaw) {
    const resolvedKeyPath = path.resolve(expandHome(keyPathRaw));
    if (!existsSync(resolvedKeyPath)) {
      return { ok: false, reason: `GitHub App private key file not found at ${resolvedKeyPath}.` };
    }
    pemText = readFileSync(resolvedKeyPath, 'utf8');
  }

  if (!appId || !pemText.trim()) {
    return {
      ok: false,
      reason:
        'Neither PPHAT_BOT_URL (hosted pphat-bot Worker) nor local pphat App credentials (PPHAT_APP_ID + private key) are configured.',
    };
  }

  try {
    return { ok: true, appId, privateKey: crypto.createPrivateKey(pemText) };
  } catch (error) {
    return { ok: false, reason: `Invalid GitHub App RSA private key: ${error.message}` };
  }
}

export function createAppJwt(appId, privateKey, nowSeconds = Math.floor(Date.now() / 1000)) {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ iat: nowSeconds - 60, exp: nowSeconds + 540, iss: String(appId) }),
  ).toString('base64url');
  const signingInput = `${header}.${payload}`;
  const signature = crypto.sign('RSA-SHA256', Buffer.from(signingInput), privateKey).toString('base64url');
  return `${signingInput}.${signature}`;
}

export function formatPrBody({ body, issueNumber, mention }) {
  let result = body.trim();

  if (mention) {
    const normalizedMention = mention.startsWith('@') ? mention : `@${mention}`;
    const escapedHandle = normalizedMention.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`(^|\\s)${escapedHandle}(\\b|$)`, 'i').test(result)) {
      result = `${normalizedMention}\n\n${result}`;
    }
  }

  if (issueNumber) {
    const cleanNum = String(issueNumber).replace(/^#/, '');
    const closesPattern = new RegExp(
      `\\b(close|closes|closed|fix|fixes|fixed|resolve|resolves|resolved)\\s+#${cleanNum}\\b`,
      'i',
    );
    if (!closesPattern.test(result)) {
      result = `${result}\n\nCloses #${cleanNum}`;
    }
  }

  return result;
}

function parseCsvList(raw) {
  if (!raw) return undefined;
  const items = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

async function httpJson(url, { method = 'GET', token, body, extraHeaders = {} } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'pphat-implement-issue-skill',
      ...extraHeaders,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }
  return { status: response.status, ok: response.ok, data };
}

function githubRequest(endpoint, opts = {}) {
  return httpJson(`${GITHUB_API}${endpoint}`, {
    ...opts,
    extraHeaders: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': API_VERSION,
      ...(opts.extraHeaders || {}),
    },
  });
}

function exitWithAuthLinks(code, statusTag, message, extra = {}) {
  console.error(`${statusTag}: ${message}`);
  console.error('Authorize / configure the pphat GitHub App at:');
  console.error(`  - App page: ${extra.appUrl || APP_PAGE_URL}`);
  console.error(`  - Install / Authorize: ${extra.installUrl || APP_INSTALL_URL}`);
  if (statusTag === 'APP_MISSING_PERMISSIONS' || extra.permissionsUrl) {
    console.error(
      `  - App permissions (enable Issues & Pull requests: Read & write): ${extra.permissionsUrl || APP_PERMISSIONS_URL}`,
    );
    console.error(
      `  - Approve updated permissions: ${extra.installationsSettingsUrl || USER_INSTALLATIONS_URL}`,
    );
  }
  process.exit(code);
}

async function runViaBotWorker({
  action,
  botUrl,
  repo,
  title,
  rawBody,
  head,
  base,
  issueNumber,
  mention,
  labels,
  assignees,
  draft,
}) {
  const callerToken = resolveCallerGitHubToken();
  if (!callerToken) {
    console.error(
      'GH_NOT_AUTHENTICATED: Run `gh auth login` (or set PPHAT_USER_GH_TOKEN) to authenticate with pphat-bot.',
    );
    process.exit(4);
  }

  let res;
  if (action === 'check') {
    res = await httpJson(`${botUrl}/api/installation?repo=${encodeURIComponent(repo)}`, {
      token: callerToken,
    });
  } else if (action === 'issue') {
    res = await httpJson(`${botUrl}/api/issues`, {
      method: 'POST',
      token: callerToken,
      body: {
        repo,
        title,
        body: rawBody,
        ...(labels ? { labels } : {}),
        ...(assignees ? { assignees } : {}),
        ...(mention ? { mention } : {}),
      },
    });
  } else if (action === 'comment') {
    res = await httpJson(`${botUrl}/api/comments`, {
      method: 'POST',
      token: callerToken,
      body: {
        repo,
        issueNumber: Number(String(issueNumber).replace(/^#/, '')),
        body: rawBody,
      },
    });
  } else {
    res = await httpJson(`${botUrl}/api/pulls`, {
      method: 'POST',
      token: callerToken,
      body: {
        repo,
        title,
        body: rawBody,
        head,
        base,
        ...(issueNumber ? { issue: Number(String(issueNumber).replace(/^#/, '')) } : {}),
        ...(mention ? { mention } : {}),
        draft,
      },
    });
  }

  if (!res.ok) {
    const code = res.data?.error || 'BOT_API_ERROR';
    const message = res.data?.message || `pphat-bot responded with HTTP ${res.status}`;
    if (code === 'APP_NOT_INSTALLED' || code === 'APP_MISSING_PERMISSIONS') {
      exitWithAuthLinks(3, code, message, res.data);
    }
    if (code === 'INVALID_CALLER_TOKEN' || code === 'UNAUTHORIZED' || res.status === 401) {
      console.error(`GH_NOT_AUTHENTICATED: ${message} Run \`gh auth login\` and retry.`);
      process.exit(4);
    }
    if (code === 'SERVER_NOT_CONFIGURED') {
      exitWithAuthLinks(2, code, message, res.data);
    }
    throw new Error(`${code}: ${message}`);
  }

  console.log(JSON.stringify({ mode: 'bot_api', ...res.data }, null, 2));
}

async function verifyAppAndInstallation(appId, privateKey, repo, requiredPerms) {
  const jwt = createAppJwt(appId, privateKey);

  const appRes = await githubRequest('/app', { token: jwt });
  if (!appRes.ok) {
    exitWithAuthLinks(2, 'NOT_CONFIGURED', `GitHub rejected App JWT authentication (${appRes.data?.message || `HTTP ${appRes.status}`}).`);
  }

  const [owner, repoName] = repo.split('/');
  const installRes = await githubRequest(`/repos/${owner}/${repoName}/installation`, { token: jwt });
  if (installRes.status === 404) {
    exitWithAuthLinks(
      3,
      'APP_NOT_INSTALLED',
      `GitHub App "${appRes.data?.slug || 'pphat'}" is not installed on ${repo}.`,
    );
  }
  if (!installRes.ok) {
    throw new Error(`Failed to check installation on ${repo}: ${installRes.data?.message || `HTTP ${installRes.status}`}`);
  }

  const installation = installRes.data;
  const perms = installation?.permissions ?? {};
  const missing = requiredPerms.filter((perm) => perms[perm] !== 'write');
  if (missing.length > 0) {
    const details = missing.map((perm) => `${perm}=${perms[perm] || 'none'}`).join(', ');
    exitWithAuthLinks(
      3,
      'APP_MISSING_PERMISSIONS',
      `App installation on ${repo} requires write permission (${details}).`,
    );
  }

  return { jwt, app: appRes.data, installation };
}

async function createInstallationToken(jwt, installationId, repoName, permissions) {
  const res = await githubRequest(`/app/installations/${installationId}/access_tokens`, {
    method: 'POST',
    token: jwt,
    body: { repositories: [repoName], permissions },
  });
  if (!res.ok || !res.data?.token) {
    throw new Error(`Failed to mint installation token: ${res.data?.message || `HTTP ${res.status}`}`);
  }
  return res.data.token;
}

async function runDirectApp({
  action,
  creds,
  repo,
  title,
  rawBody,
  issueNumber,
  mention,
  labels,
  assignees,
  head,
  base,
  draft,
}) {
  const requiredPerms =
    action === 'check' ? ['issues', 'pull_requests'] : action === 'pr' ? ['pull_requests'] : ['issues'];
  const { jwt, app, installation } = await verifyAppAndInstallation(
    creds.appId,
    creds.privateKey,
    repo,
    requiredPerms,
  );
  const installedBy = installation.account?.login?.trim() || null;
  const resolvedMention =
    mention ||
    (installedBy && installation.account?.type !== 'Organization' ? `@${installedBy}` : '@pphatdev');

  if (action === 'check') {
    console.log(
      JSON.stringify(
        {
          ok: true,
          mode: 'local_app',
          repo,
          appSlug: app.slug,
          appName: app.name,
          installationId: installation.id,
          installedBy,
          defaultMention: resolvedMention,
          permissions: installation.permissions,
        },
        null,
        2,
      ),
    );
    return;
  }

  const [owner, repoName] = repo.split('/');

  if (action === 'issue') {
    const token = await createInstallationToken(jwt, installation.id, repoName, { issues: 'write' });
    const issueRes = await githubRequest(`/repos/${owner}/${repoName}/issues`, {
      method: 'POST',
      token,
      body: {
        title,
        body: formatPrBody({ body: rawBody, mention }),
        ...(labels ? { labels } : {}),
        ...(assignees ? { assignees } : {}),
      },
    });
    if (!issueRes.ok) {
      throw new Error(`GitHub issue creation failed (${issueRes.status}): ${issueRes.data?.message || 'Unknown error'}`);
    }
    console.log(
      JSON.stringify(
        {
          ok: true,
          mode: 'local_app',
          repo,
          issueNumber: issueRes.data.number,
          issueUrl: issueRes.data.html_url,
          author: issueRes.data.user?.login || null,
          installedBy,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (action === 'comment') {
    const token = await createInstallationToken(jwt, installation.id, repoName, { issues: 'write' });
    const cleanNum = Number(String(issueNumber).replace(/^#/, ''));
    const commentRes = await githubRequest(`/repos/${owner}/${repoName}/issues/${cleanNum}/comments`, {
      method: 'POST',
      token,
      body: { body: rawBody.trim() },
    });
    if (!commentRes.ok) {
      throw new Error(`GitHub comment creation failed (${commentRes.status}): ${commentRes.data?.message || 'Unknown error'}`);
    }
    console.log(
      JSON.stringify(
        {
          ok: true,
          mode: 'local_app',
          repo,
          issueNumber: cleanNum,
          commentId: commentRes.data.id,
          commentUrl: commentRes.data.html_url,
          author: commentRes.data.user?.login || null,
        },
        null,
        2,
      ),
    );
    return;
  }

  const token = await createInstallationToken(jwt, installation.id, repoName, { pull_requests: 'write' });
  const formattedBody = formatPrBody({ body: rawBody, issueNumber, mention: resolvedMention });

  const prRes = await githubRequest(`/repos/${owner}/${repoName}/pulls`, {
    method: 'POST',
    token,
    body: { title, body: formattedBody, head, base, draft },
  });

  if (prRes.status === 422) {
    const existing = await githubRequest(
      `/repos/${owner}/${repoName}/pulls?head=${encodeURIComponent(`${owner}:${head}`)}&base=${encodeURIComponent(base)}&state=open`,
      { token },
    );
    if (existing.ok && Array.isArray(existing.data) && existing.data.length > 0) {
      const pr = existing.data[0];
      console.log(
        JSON.stringify(
          {
            ok: true,
            mode: 'local_app',
            alreadyExists: true,
            prNumber: pr.number,
            prUrl: pr.html_url,
            author: pr.user?.login || null,
            head,
            base,
          },
          null,
          2,
        ),
      );
      return;
    }
  }

  if (!prRes.ok) {
    const details = prRes.data?.errors ? ` (${JSON.stringify(prRes.data.errors)})` : '';
    throw new Error(`GitHub PR creation failed (${prRes.status}): ${prRes.data?.message || 'Unknown error'}${details}`);
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        mode: 'local_app',
        alreadyExists: false,
        prNumber: prRes.data.number,
        prUrl: prRes.data.html_url,
        author: prRes.data.user?.login || null,
        installedBy,
        mentioned: resolvedMention,
        head,
        base,
      },
      null,
      2,
    ),
  );
}

const ACTIONS = new Set(['check', 'issue', 'pr', 'comment']);

export async function runBotCli(rawArgs = process.argv.slice(2)) {
  const first = rawArgs[0];
  let action = null;
  let restArgs = rawArgs;

  if (first && !first.startsWith('-')) {
    if (!ACTIONS.has(first)) {
      throw new Error(`Unknown subcommand "${first}". Expected one of: check, issue, pr, comment.`);
    }
    action = first;
    restArgs = rawArgs.slice(1);
  }

  const { values } = parseArgs({
    args: restArgs,
    options: {
      check: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      'bot-url': { type: 'string' },
      repo: { type: 'string' },
      title: { type: 'string' },
      body: { type: 'string' },
      'body-file': { type: 'string' },
      issue: { type: 'string' },
      labels: { type: 'string' },
      assignees: { type: 'string' },
      head: { type: 'string' },
      base: { type: 'string' },
      mention: { type: 'string' },
      draft: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    allowPositionals: false,
  });

  if (values.help) {
    printUsage();
    return;
  }

  if (!action) {
    action = values.check ? 'check' : 'pr';
  }

  const repo = resolveRepo(values.repo);
  const head = values.head || runGit(['branch', '--show-current']);
  const base = values.base || resolveDefaultBase();

  if (values.issue && !/^#?\d+$/.test(values.issue)) {
    throw new Error(`Invalid --issue "${values.issue}". Expected a numeric issue ID.`);
  }

  let rawBody = values.body || '';
  if (values['body-file']) {
    rawBody = readFileSync(path.resolve(values['body-file']), 'utf8');
  }

  if ((action === 'issue' || action === 'pr') && (!values.title || !values.title.trim())) {
    throw new Error(`--title is required for "${action}".`);
  }
  if (values.title && values.title.trim().length > 256) {
    throw new Error('--title must be 256 characters or fewer.');
  }
  if (action !== 'check' && !rawBody.trim()) {
    throw new Error(`Body is required via --body or --body-file for "${action}".`);
  }
  if (rawBody.trim().length > 65_536) {
    throw new Error('Body must be 65,536 characters or fewer.');
  }
  if (action === 'comment' && !values.issue) {
    throw new Error('--issue <number> is required for "comment".');
  }

  const labels = parseCsvList(values.labels);
  const assignees = parseCsvList(values.assignees)?.map((u) => u.replace(/^@+/, ''));

  const botUrl = resolveBotUrl(values['bot-url']);
  const creds = botUrl ? null : loadAppCredentials();

  if (values['dry-run']) {
    let mode = 'not_configured';
    if (botUrl) {
      mode = 'bot_api';
    } else if (creds?.ok) {
      createAppJwt(creds.appId, creds.privateKey);
      mode = 'local_app';
    }

    const dryRunBody =
      action === 'check'
        ? null
        : action === 'pr'
          ? formatPrBody({ body: rawBody, issueNumber: values.issue, mention: values.mention })
          : formatPrBody({ body: rawBody, mention: values.mention });

    console.log(
      JSON.stringify(
        {
          dryRun: true,
          action,
          mode,
          botUrl: botUrl || null,
          repo,
          ...(action === 'pr'
            ? {
                head,
                base,
                draft: values.draft,
                mention: values.mention || 'auto (app installation account)',
              }
            : {}),
          ...(action === 'issue' ? { labels: labels || null, assignees: assignees || null } : {}),
          ...(values.issue ? { issue: Number(values.issue.replace(/^#/, '')) } : {}),
          title: values.title || null,
          body: dryRunBody,
          ...(mode === 'not_configured' && creds ? { detail: creds.reason } : {}),
        },
        null,
        2,
      ),
    );
    return;
  }

  if (action === 'pr' && (!head || head === base)) {
    throw new Error(`Refusing to open PR with head="${head}" against base="${base}". Checkout a feature/fix branch first.`);
  }

  if (botUrl) {
    await runViaBotWorker({
      action,
      botUrl,
      repo,
      title: values.title,
      rawBody,
      head,
      base,
      issueNumber: values.issue,
      mention: values.mention,
      labels,
      assignees,
      draft: values.draft,
    });
    return;
  }

  if (!creds?.ok) {
    exitWithAuthLinks(2, 'NOT_CONFIGURED', creds.reason);
  }

  await runDirectApp({
    action,
    creds,
    repo,
    title: values.title,
    rawBody,
    issueNumber: values.issue,
    mention: values.mention,
    labels,
    assignees,
    head,
    base,
    draft: values.draft,
  });
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isCli) {
  runBotCli().catch((error) => {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  });
}
