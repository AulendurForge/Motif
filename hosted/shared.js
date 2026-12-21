export const maxProjects = 5;
export const maxBytes = 1024 * 1024;
export const sources = ['bmb', 'unmc', 'friends'];
export const events = ['visit', 'editor', 'edit', 'save', 'online', 'export', 'sample', 'html', 'kit', ...sources];
export const projectId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// A school is self-reported. It grants no institution or group privileges.
// Avoid using a US-only .edu allowlist for international collaborators.
export function validDomain(domain) {
  return typeof domain === 'string' && domain.length <= 253 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain);
}
