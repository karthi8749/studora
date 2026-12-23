import { ExportPayload } from '../types';

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  token: string;
  lastSyncedAt?: number;
}

const CONFIG_STORAGE_KEY = 'studora_github_sync_config';
const UNSYNCED_STORAGE_KEY = 'studora_has_unsynced_changes';
const SYNC_DATA_FILE = 'studora-data/workspace.json';

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x4000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function loadGitHubConfig(): GitHubSyncConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
      return {
        owner: parsed.owner || '',
        repo: parsed.repo || '',
        branch: parsed.branch || 'main',
        token: parsed.token || '',
        lastSyncedAt: parsed.lastSyncedAt,
      };
    }
  } catch {
    // ignore
  }
  return { owner: '', repo: '', branch: 'main', token: '' };
}

export function saveGitHubConfig(config: GitHubSyncConfig): void {
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
}

export function clearGitHubConfig(): void {
  localStorage.removeItem(CONFIG_STORAGE_KEY);
}

export function loadHasUnsynced(): boolean {
  return localStorage.getItem(UNSYNCED_STORAGE_KEY) === 'true';
}

export function saveHasUnsynced(val: boolean): void {
  localStorage.setItem(UNSYNCED_STORAGE_KEY, val ? 'true' : 'false');
}

async function ghRequest<T>(
  config: GitHubSyncConfig,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const owner = encodeURIComponent(config.owner.trim());
  const repo = encodeURIComponent(config.repo.trim());
  const url = `https://api.github.com/repos/${owner}/${repo}${path}`;
  const res = await fetch(url, {
    ...options,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.token.trim()}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let message = `GitHub API error (${res.status})`;
    try {
      const json = JSON.parse(text);
      if (json.message) message = json.message;
    } catch {
      if (text) message = text.slice(0, 180);
    }
    if (res.status === 401) {
      message = 'GitHub token is invalid or expired. Please check your token.';
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export async function testGitHubConnection(config: GitHubSyncConfig): Promise<string> {
  const repoInfo = await ghRequest<{ full_name: string; default_branch: string }>(config, '');
  return `Connected to ${repoInfo.full_name} (branch: ${config.branch || repoInfo.default_branch})`;
}

export async function uploadToGitHub(
  config: GitHubSyncConfig,
  payload: ExportPayload
): Promise<void> {
  const branch = config.branch.trim() || 'main';
  let existingSha: string | undefined;

  try {
    const existing = await ghRequest<{ sha: string }>(
      config,
      `/contents/${SYNC_DATA_FILE}?ref=${encodeURIComponent(branch)}`
    );
    existingSha = existing.sha;
  } catch {
    // File does not exist yet — will create it
  }

  const contentBase64 = utf8ToBase64(JSON.stringify(payload, null, 2));
  await ghRequest(config, `/contents/${SYNC_DATA_FILE}`, {
    method: 'PUT',
    body: JSON.stringify({
      message: `Studora sync (${new Date().toISOString()})`,
      content: contentBase64,
      branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
  });
}

export async function pullFromGitHub(config: GitHubSyncConfig): Promise<ExportPayload> {
  const branch = config.branch.trim() || 'main';
  const fileData = await ghRequest<{ content?: string; sha: string }>(
    config,
    `/contents/${SYNC_DATA_FILE}?ref=${encodeURIComponent(branch)}`
  );

  let base64Content = fileData.content;

  // GitHub Contents API omits `content` for files > 1 MB; fall back to Git Blobs API (up to 100 MB)
  if (!base64Content && fileData.sha) {
    const blobData = await ghRequest<{ content?: string }>(
      config,
      `/git/blobs/${encodeURIComponent(fileData.sha)}`
    );
    base64Content = blobData.content;
  }

  if (!base64Content) {
    throw new Error('Remote workspace file is empty.');
  }

  const jsonText = base64ToUtf8(base64Content);
  return JSON.parse(jsonText) as ExportPayload;
}
