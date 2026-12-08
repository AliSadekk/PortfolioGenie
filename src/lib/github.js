// Calls the github-import Edge Function (owner: C). Contract: CONVENTIONS.md section 8.
import { supabase } from './supabase';

const USERNAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

// Limits from CONVENTIONS.md section 5.
const MAX_NAME = 80;
const MAX_DESCRIPTION = 500;
const MAX_URL = 300;
const MAX_TECH_ITEMS = 12;
const MAX_TECH_LENGTH = 30;
const MAX_REPOS = 100;
const PER_PAGE = 100;
const MAX_PAGES = 10;
const TIMEOUT_MS = 8000;

function codedError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function isRateLimited(res) {
  if (res.status === 429) return true;
  if (res.status !== 403) return false;
  return res.headers.get('x-ratelimit-remaining') === '0' || res.headers.has('retry-after');
}

function mapGithubApiRepo(repo) {
  const str = (v) => (typeof v === 'string' ? v : '');
  return {
    name: str(repo.name),
    description: str(repo.description),
    language: str(repo.language),
    stars: typeof repo.stargazers_count === 'number' ? repo.stargazers_count : 0,
    repoUrl: str(repo.html_url),
    homepage: str(repo.homepage),
    topics: Array.isArray(repo.topics) ? repo.topics.filter((t) => typeof t === 'string') : [],
  };
}

// Direct public GitHub API fallback used when the Edge Function is not deployed.
async function fetchReposDirectly(username) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const repos = [];

  try {
    for (let page = 1; page <= MAX_PAGES && repos.length < MAX_REPOS; page++) {
      const url = `https://api.github.com/users/${encodeURIComponent(username)}/repos` +
        `?type=owner&sort=updated&per_page=${PER_PAGE}&page=${page}`;

      let res;
      try {
        res = await fetch(url, {
          headers: { Accept: 'application/vnd.github+json' },
          signal: controller.signal,
        });
      } catch {
        if (controller.signal.aborted) {
          throw codedError('TIMEOUT', 'GitHub took too long to respond. Try again.');
        }
        throw codedError('NETWORK', 'Could not connect. Check your internet connection and try again.');
      }

      if (res.status === 404) {
        throw codedError('USER_NOT_FOUND', `GitHub user "${username}" was not found.`);
      }
      if (isRateLimited(res)) {
        throw codedError('RATE_LIMITED', 'GitHub rate limit reached. Try again in a few minutes.');
      }
      if (!res.ok) {
        throw codedError('GITHUB_FAILED', `GitHub returned an unexpected error (${res.status}).`);
      }

      let pageData;
      try {
        pageData = await res.json();
      } catch {
        if (controller.signal.aborted) {
          throw codedError('TIMEOUT', 'GitHub took too long to respond. Try again.');
        }
        throw codedError('GITHUB_FAILED', 'GitHub returned an unreadable response.');
      }

      if (!Array.isArray(pageData)) {
        throw codedError('GITHUB_FAILED', 'GitHub returned an unexpected response.');
      }

      for (const repo of pageData) {
        if (repo.fork || repo.private) continue;
        repos.push(mapGithubApiRepo(repo));
        if (repos.length >= MAX_REPOS) break;
      }

      if (pageData.length < PER_PAGE) break;
    }
  } finally {
    clearTimeout(timer);
  }

  return { repos };
}

// Accepts "octocat", "@octocat" or a profile link like "https://github.com/octocat".
// Returns the username, or null if the input is not valid.
export function parseGithubUsername(input) {
  if (typeof input !== 'string') return null;
  let value = input.trim();
  if (!value || value.length > MAX_URL) return null;

  const urlMatch = value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)\/?(?:[?#].*)?$/i);
  if (urlMatch) {
    value = urlMatch[1];
  } else if (value.startsWith('@')) {
    value = value.slice(1);
  }

  return USERNAME_RE.test(value) ? value : null;
}

// Returns { repos: [...] } or throws an Error with a .code
// (BAD_REQUEST, USER_NOT_FOUND, RATE_LIMITED, TIMEOUT, GITHUB_FAILED, UNAUTHORIZED, NETWORK).
export async function importGithubRepos(input) {
  const username = parseGithubUsername(input);
  if (!username) {
    throw codedError('BAD_REQUEST', 'Enter a valid GitHub username or profile link.');
  }

  const { data, error } = await supabase.functions.invoke('github-import', {
    body: { username },
  });

  if (error) {
    // FunctionsHttpError: the function answered with a non-2xx status; the body has our error format.
    const response = error.context;
    if (response && typeof response.json === 'function') {
      let body = null;
      try {
        body = await response.json();
      } catch {
        // Body was not JSON; fall through to the generic errors below.
      }
      if (response.status === 404 || body?.code === 'NOT_FOUND') {
        return fetchReposDirectly(username);
      }
      if (body?.error?.code) {
        throw codedError(body.error.code, body.error.message || 'GitHub import failed.');
      }
      if (response.status === 401) {
        throw codedError('UNAUTHORIZED', 'Your session has expired. Sign in again.');
      }
      throw codedError('GITHUB_FAILED', 'GitHub import failed. Try again.');
    }
    // FunctionsFetchError / FunctionsRelayError: function unreachable or not deployed.
    return fetchReposDirectly(username);
  }

  if (data?.error?.code) {
    throw codedError(data.error.code, data.error.message || 'GitHub import failed.');
  }
  return { repos: Array.isArray(data?.repos) ? data.repos : [] };
}

// Turns a repo from github-import into a portfolio project (CONVENTIONS.md section 5).
// techStack = language + topics, without duplicates, within the agreed limits.
export function repoToProject(repo) {
  const techStack = [];
  const seen = new Set();
  for (const item of [repo.language, ...(repo.topics || [])]) {
    const value = typeof item === 'string' ? item.trim().slice(0, MAX_TECH_LENGTH) : '';
    if (!value || seen.has(value.toLowerCase())) continue;
    seen.add(value.toLowerCase());
    techStack.push(value);
    if (techStack.length >= MAX_TECH_ITEMS) break;
  }

  return {
    name: (repo.name || '').slice(0, MAX_NAME),
    description: (repo.description || '').slice(0, MAX_DESCRIPTION),
    techStack,
    repoUrl: (repo.repoUrl || '').slice(0, MAX_URL),
    liveUrl: (repo.homepage || '').slice(0, MAX_URL),
  };
}
