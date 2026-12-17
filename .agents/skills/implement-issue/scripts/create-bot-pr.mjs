#!/usr/bin/env node
/**
 * Backward-compatible entrypoint forwarding to `pphat-bot.mjs` (`check` or `pr`).
 */

import path from 'node:path';
import {
  createAppJwt,
  formatPrBody,
  parseGitHubRepo,
  resolveBotUrl,
  runBotCli,
} from './pphat-bot.mjs';

export { createAppJwt, formatPrBody, parseGitHubRepo, resolveBotUrl };

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isCli) {
  const args = process.argv.slice(2);
  const sub = args.includes('--check') ? ['check', ...args] : ['pr', ...args];
  runBotCli(sub).catch((error) => {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  });
}
