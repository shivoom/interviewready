export function createPracticeId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();

  // Local Wi-Fi demos use HTTP, where getRandomValues is still available.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
