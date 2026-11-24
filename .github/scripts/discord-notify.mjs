// Posts a message to the site bot's Discord channel from a GitHub workflow.
// Usage: node .github/scripts/discord-notify.mjs <kind>
//   kind = result | nochange | failed | preview
// Reads everything from environment variables so no workflow input is ever pasted into a shell command.
import { readFileSync, existsSync } from 'node:fs';

const env = process.env;
const kind = process.argv[2];
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8').trim() : '');
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const quote = (s) => `> ${cut(s, 600).replace(/\n/g, '\n> ')}`;
const runUrl = `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`;

let body;
if (kind === 'result') {
  const summary = read('/tmp/bot/summary.txt') || 'Claude did not leave a summary.';
  const files = read('/tmp/bot/files.txt').split('\n').filter(Boolean);
  const reverted = read('/tmp/bot/reverted.txt').split('\n').filter(Boolean);
  const checks = env.CHECKS_OUTCOME === 'success' ? 'passed' : 'FAILED (see the PR; use Tweak to fix, or Discard)';
  const lines = [
    `**${env.MODE === 'tweak' ? 'Change updated' : 'Change ready for review'}** (PR #${env.PR_NUMBER})`,
    quote(env.REQUEST || ''),
    '',
    `**What changed:** ${cut(summary, 1000)}`,
    `**Files:** ${files.length ? files.map((f) => `\`${f.replace(/^apps\/site\//, '')}\``).join(', ').slice(0, 300) : 'none'}`,
    `**Checks:** ${checks}`,
  ];
  if (reverted.length) lines.push(`**Note:** I undid edits outside the website folder: ${reverted.join(', ').slice(0, 200)}`);
  lines.push('', 'A preview link follows once Vercel has built it.');
  body = {
    content: lines.join('\n').slice(0, 1990),
    components: [{
      type: 1,
      components: [
        { type: 2, style: 2, label: 'Tweak', custom_id: `tweak:${env.PR_NUMBER}:${env.BRANCH}` },
        { type: 2, style: 3, label: 'Approve to dev', custom_id: `approve:${env.PR_NUMBER}:${env.BRANCH}` },
        { type: 2, style: 4, label: 'Discard', custom_id: `discard:${env.PR_NUMBER}:${env.BRANCH}` },
        { type: 2, style: 5, label: 'Open PR', url: env.PR_URL },
      ],
    }],
  };
} else if (kind === 'nochange') {
  const summary = read('/tmp/bot/summary.txt') || 'No explanation was given.';
  body = { content: `**No changes made**\n${quote(env.REQUEST || '')}\n\n${cut(summary, 1400)}` };
} else if (kind === 'failed') {
  body = { content: `**The edit did not finish.**\n${quote(env.REQUEST || '')}\n\nDetails: <${runUrl}>` };
} else if (kind === 'preview') {
  body = {
    content: `**Preview ready** for PR #${env.PR_NUMBER}. It opens after you sign in to Vercel.`,
    components: [{ type: 1, components: [{ type: 2, style: 5, label: 'Open preview', url: env.PREVIEW_URL }] }],
  };
} else {
  console.error(`Unknown kind: ${kind}`);
  process.exit(1);
}

const res = await fetch(`https://discord.com/api/v10/channels/${env.DISCORD_CHANNEL_ID}/messages`, {
  method: 'POST',
  headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ allowed_mentions: { parse: [] }, ...body }),
});
if (!res.ok) {
  console.error(`Discord said ${res.status}: ${await res.text()}`);
  process.exit(1);
}
console.log('Posted to Discord.');
