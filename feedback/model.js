import { editions, feedbackContext } from '../src/feedback-link.js';

export const categories = {
  bug: {
    title: 'Bug report', prompt: 'What went wrong?',
    hint: 'Describe the steps, what you expected and what happened. A built-in example helps us reproduce it.',
  },
  feature: {
    title: 'Feature request', prompt: 'What would you like to do?',
    hint: 'Tell us about the task and how you handle it today.',
  },
  artwork: {
    title: 'Artwork request', prompt: 'What should we add to the library?',
    hint: 'Name a symbol, structure or template and describe what you need to edit.',
  },
  science: {
    title: 'Scientific correction', prompt: 'What needs correcting?',
    hint: 'Identify the example, label or illustration. Include a public reference if you have one.',
  },
  general: {
    title: 'General feedback', prompt: 'How was your experience?',
    hint: 'Tell us what worked well, where you got stuck or what would make Motif easier to use.',
  },
};
export const messageLimit = 3000;

export function browserFamily(agent) {
  for (const [name, pattern] of [
    ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/], ['Opera', /OPR\/(\d+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
    ['Safari', /Version\/(\d+).*Safari\//],
  ]) {
    const major = pattern.exec(agent)?.[1];
    if (major && major.length <= 4) return name + ' ' + major;
  }
  return 'Other browser';
}

// The server accepts only values that the form can display. No user-agent
// strings, URLs, screenshots, project metadata or arbitrary diagnostic fields.
export function validSetup(setup) {
  return typeof setup === 'object' && setup !== null && !Array.isArray(setup) &&
    Object.keys(setup).every((key) => ['edition', 'version', 'browser'].includes(key)) &&
    typeof setup.browser === 'string' &&
    /^(?:(?:Safari|Chrome|Firefox|Edge|Opera) \d{1,4}|Other browser)$/.test(setup.browser) &&
    ((setup.edition === undefined && setup.version === undefined) ||
      (typeof setup.edition === 'string' && typeof setup.version === 'string' &&
        !!feedbackContext('#' + setup.edition + '/' + setup.version)));
}
export const setupLabel = (setup) => [
  setup.edition && editions[setup.edition], setup.version && 'Motif ' + setup.version, setup.browser,
].filter(Boolean).join(' · ');

export function validateReport(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      !Object.keys(body).every((k) => ['category', 'message', 'email', 'setup', 'reference', 'verification', 'website'].includes(k)))
    return null;
  const { category, message, email = '', setup, reference, verification, website } = body;
  if (typeof category !== 'string' || !Object.hasOwn(categories, category) ||
      typeof message !== 'string' || message.length > messageLimit || message.trim().length < 10 ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(message) ||
      typeof email !== 'string' || email.length > 254 ||
      (email && !/^[a-z0-9.!#$%&'*+/=?^_${|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) ||
      (setup !== undefined && !validSetup(setup)) ||
      typeof reference !== 'string' || !/^MF-[A-F0-9]{16}$/.test(reference) ||
      typeof verification !== 'string' || !verification.trim() || verification.length > 2048 ||
      website !== '') return null;
  return { category, message: message.trim(), email, setup, reference, verification };
}
