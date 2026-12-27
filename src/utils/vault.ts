const VAULT_HASH_KEY = 'studora_vault_hash';

export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function loadVaultHash(): string | null {
  try {
    return localStorage.getItem(VAULT_HASH_KEY) || null;
  } catch {
    return null;
  }
}

export function saveVaultHash(hash: string): void {
  localStorage.setItem(VAULT_HASH_KEY, hash);
}

export function clearVaultHash(): void {
  localStorage.removeItem(VAULT_HASH_KEY);
}
