/**
 * githubService — pulls ~90 days of commit metadata for the authenticated user
 * across all repos they can read. We only need timestamps, messages, and repo
 * names, so we never fetch diffs or file contents (privacy + rate limits).
 */

const API = 'https://api.github.com';
const DAYS = 90;
const MAX_REPOS = 40; // most-recently-pushed repos; keeps us inside rate limits
const PER_PAGE = 100;

function headers(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'burnout-radar',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function ghJson(url, token) {
  const res = await fetch(url, { headers: headers(token) });
  if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
    const reset = res.headers.get('x-ratelimit-reset');
    throw new Error(`GitHub rate limit hit. Resets at ${new Date(reset * 1000).toISOString()}`);
  }
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  return res.json();
}

function sinceISO() {
  const d = new Date();
  d.setDate(d.getDate() - DAYS);
  return d.toISOString();
}

/**
 * Returns a flat, normalized list of commits:
 *   { sha, message, date (ISO), repo }
 */
export async function fetchCommits(token) {
  const me = await ghJson(`${API}/user`, token);
  const login = me.login;

  // Most recently active repos first.
  const repos = await ghJson(
    `${API}/user/repos?per_page=${MAX_REPOS}&sort=pushed&affiliation=owner,collaborator,organization_member`,
    token
  );

  const since = sinceISO();
  const all = [];

  // Fetch sequentially-ish but with a small concurrency window.
  const tasks = repos.slice(0, MAX_REPOS).map((repo) => async () => {
    try {
      const commits = await fetchRepoCommits(repo.full_name, login, since, token);
      for (const c of commits) all.push(c);
    } catch (err) {
      // A single inaccessible/empty repo shouldn't kill the whole analysis.
      console.warn(`[github] skipping ${repo.full_name}: ${err.message}`);
    }
  });

  await runWithConcurrency(tasks, 5);

  // De-dupe by sha (a commit can appear in forks/branches).
  const seen = new Set();
  const deduped = [];
  for (const c of all) {
    if (seen.has(c.sha)) continue;
    seen.add(c.sha);
    deduped.push(c);
  }
  deduped.sort((a, b) => new Date(a.date) - new Date(b.date));
  return { login, commits: deduped };
}

async function fetchRepoCommits(fullName, author, since, token) {
  const out = [];
  // Cap pages so a single huge repo can't blow the rate limit (intelligent sampling).
  for (let page = 1; page <= 5; page++) {
    const url =
      `${API}/repos/${fullName}/commits` +
      `?author=${encodeURIComponent(author)}&since=${encodeURIComponent(since)}` +
      `&per_page=${PER_PAGE}&page=${page}`;
    const batch = await ghJson(url, token);
    if (!Array.isArray(batch) || batch.length === 0) break;
    for (const item of batch) {
      const commit = item.commit;
      out.push({
        sha: item.sha,
        message: commit.message.split('\n')[0],
        date: commit.author?.date || commit.committer?.date,
        repo: fullName.split('/')[1],
      });
    }
    if (batch.length < PER_PAGE) break;
  }
  return out;
}

async function runWithConcurrency(taskFns, limit) {
  const queue = [...taskFns];
  const workers = Array.from({ length: limit }, async () => {
    while (queue.length) {
      const fn = queue.shift();
      await fn();
    }
  });
  await Promise.all(workers);
}
