import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// Torn's API terms: wherever a key is entered, show how it is used in five fields, and ask for no more
// access than needed. This script only reads honors, medals and public stats, so Minimal is enough.
const ui = readFileSync('src/ui.ts', 'utf8');
const readme = readFileSync('README.md', 'utf8');
const setup = ui.slice(ui.indexOf('showSetupPrompt'));

describe('the key set-up screen', () => {
  it('shows Torn\u2019s five fields', () => {
    for (const field of ['Data Storage', 'Data Sharing', 'Purpose of Use', 'Key Storage &amp; Sharing', 'Key Access Level']) {
      expect(setup, field).toContain(field);
    }
  });
  it('asks for a Minimal key, not a Full Access key', () => {
    expect(setup).toContain('Minimal');
    expect(setup).not.toMatch(/Full Access/);
    expect(readme).not.toMatch(/Key type:\*\* Limited/);
    expect(readme).toMatch(/Minimal/);
  });
  it('says plainly that the key and data stay on this device', () => {
    expect(setup).toContain('Only locally');
    expect(setup).toContain('Nobody');
    expect(setup).toContain('Stored locally / Not shared');
  });
  it('can explain that a key was removed, and shows that text as plain text, never as markup', () => {
    const main = readFileSync('src/main.user.ts', 'utf8');
    expect(main).toContain('Torn rejected your API key, so it was removed. Please enter a working key.');
    expect(ui).toMatch(/noticeEl\.textContent = notice/);
  });
});
