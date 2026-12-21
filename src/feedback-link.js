// Links are navigation only. Never include a project title, URL, file or document ID.
export const feedbackOrigin = 'https://motif-feedback.jordeng55.workers.dev';
export const editions = {
  web: 'Web editor', site: 'Website', offline: 'Offline editor', local: 'Local workspace',
};
export function feedbackURL(edition, version) {
  return feedbackOrigin + '/#' + edition + '/' + version;
}
export function feedbackContext(hash) {
  const match = /^#(web|site|offline|local)\/(\d{1,4}\.\d{1,4}\.\d{1,4})$/.exec(hash);
  return match ? { edition: match[1], version: match[2] } : null;
}
