// Small GitHub REST client for the bot. Uses a fine grained token scoped to one repo.
const API = 'https://api.github.com';

// Name of the CI job that must pass before the bot will merge anything.
export const REQUIRED_CHECK = 'Site checks';

function repo() {
  const r = process.env.GITHUB_REPO;
  if (!r || !/^[\w.-]+\/[\w.-]+$/.test(r)) throw new Error('GITHUB_REPO is not set (expected owner/name)');
  return r;
}

export async function gh(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'sahir-fyi-bot',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
  if (!res.ok) {
    const err = new Error(data?.message || `GitHub returned ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/** Ask the "Site bot" workflow to make an edit. */
export function dispatchEdit(payload) {
  return gh('POST', `/repos/${repo()}/dispatches`, { event_type: 'site-edit', client_payload: payload });
}

/** State of the required CI check on a commit: 'success' | 'failure' | 'pending' | 'missing'. */
export async function requiredCheckState(sha) {
  const data = await gh('GET', `/repos/${repo()}/commits/${sha}/check-runs?per_page=100`);
  const runs = (data.check_runs || []).filter((r) => r.name === REQUIRED_CHECK);
  if (runs.length === 0) return 'missing';
  if (runs.some((r) => r.status !== 'completed')) return 'pending';
  if (runs.every((r) => r.conclusion === 'success')) return 'success';
  return 'failure';
}

function explainCheck(state) {
  return {
    pending: 'the checks are still running. Try again in a minute.',
    missing: 'the checks have not started yet. Try again in a minute.',
    failure: 'the checks failed. Open the PR to see why, or use Tweak to fix it.',
  }[state];
}

/** Merge a bot PR into dev, but only if CI passed on its latest commit. */
export async function approve(prNumber) {
  const pr = await gh('GET', `/repos/${repo()}/pulls/${prNumber}`);
  if (pr.state !== 'open') return { ok: false, message: `PR #${prNumber} is already ${pr.merged ? 'merged' : 'closed'}.` };
  if (pr.base.ref !== 'dev' || !pr.head.ref.startsWith('bot/')) {
    return { ok: false, message: `PR #${prNumber} is not a bot change into dev, so I will not merge it from Discord.` };
  }
  const state = await requiredCheckState(pr.head.sha);
  if (state !== 'success') return { ok: false, message: `Not merged yet: ${explainCheck(state)}` };
  await gh('PUT', `/repos/${repo()}/pulls/${prNumber}/merge`, {
    merge_method: 'squash',
    sha: pr.head.sha,
    commit_title: `${pr.title} (#${prNumber})`,
  });
  await deleteBranch(pr.head.ref).catch(() => {});
  return { ok: true, message: `Merged into test. It will be on test.sahir.fyi in about a minute.` };
}

export async function discard(prNumber, branch) {
  const pr = await gh('GET', `/repos/${repo()}/pulls/${prNumber}`);
  if (!pr.head.ref.startsWith('bot/')) return { ok: false, message: 'That is not a bot branch, so I left it alone.' };
  if (pr.state === 'open') await gh('PATCH', `/repos/${repo()}/pulls/${prNumber}`, { state: 'closed' });
  await deleteBranch(branch || pr.head.ref).catch(() => {});
  return { ok: true, message: 'Discarded. Nothing was changed on the site.' };
}

async function deleteBranch(branch) {
  if (!branch.startsWith('bot/')) return;
  await gh('DELETE', `/repos/${repo()}/git/refs/heads/${branch}`);
}

/** Release dev to main: open (or reuse) the release PR and merge it once CI is green on dev. */
export async function goLive() {
  const owner = repo().split('/')[0];
  const open = await gh('GET', `/repos/${repo()}/pulls?state=open&base=main&head=${owner}:dev`);
  let pr = open[0];
  if (!pr) {
    const cmp = await gh('GET', `/repos/${repo()}/compare/main...dev`);
    if (cmp.ahead_by === 0) return { ok: false, message: 'Nothing to release: main already matches dev.' };
    pr = await gh('POST', `/repos/${repo()}/pulls`, {
      title: 'Release dev to main',
      head: 'dev',
      base: 'main',
      body: 'Opened from Discord with /site golive.',
    });
  }
  const state = await requiredCheckState(pr.head.sha);
  if (state !== 'success') {
    return { ok: false, url: pr.html_url, message: `Release PR #${pr.number} is open, but ${explainCheck(state)}` };
  }
  await gh('PUT', `/repos/${repo()}/pulls/${pr.number}/merge`, { merge_method: 'merge', sha: pr.head.sha });
  return { ok: true, url: pr.html_url, message: `Released (PR #${pr.number}). Vercel is deploying to production now; a smoke test runs when it finishes.` };
}

export async function status() {
  const r = repo();
  const [prs, cmp] = await Promise.all([
    gh('GET', `/repos/${r}/pulls?state=open&base=dev&per_page=20`),
    gh('GET', `/repos/${r}/compare/main...dev`),
  ]);
  const bot = prs.filter((p) => p.head.ref.startsWith('bot/'));
  const lines = [];
  lines.push(bot.length ? `**Waiting for review (${bot.length})**` : 'No bot changes waiting for review.');
  for (const p of bot) lines.push(`• #${p.number} ${p.title} <${p.html_url}>`);
  lines.push('');
  lines.push(cmp.ahead_by > 0
    ? `**dev is ${cmp.ahead_by} commit${cmp.ahead_by === 1 ? '' : 's'} ahead of the live site.** Use /site golive to release.`
    : 'dev and the live site are in sync.');
  return lines.join('\n');
}
