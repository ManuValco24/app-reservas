export async function accesoToken(code: string) {
  const data = new TextEncoder().encode(`acceso:${code}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
