export async function hashPassword(password: string): Promise<string> {
  const clean = password.trim();
  const salt = 'vendra-pdv-salt-v1';
  const data = new TextEncoder().encode(`${salt}:${clean}`);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash) return false;
  // Compatibilidade temporaria com contas antigas gravadas em Base64
  const sha = await hashPassword(password);
  if (storedHash === sha) return true;
  try {
    return storedHash === btoa(password.trim());
  } catch {
    return false;
  }
}