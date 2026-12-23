import { describe, expect, it } from 'vitest';
import { assertToken, pickToken } from '../scripts/gh-env';

// Every value here is made up. None is a real token.
const FAKE_PAT = 'github_pat_11AAAAAAA0fakefakefakefake_' + 'x'.repeat(40);
const FAKE_CLASSIC = 'ghp_' + 'a1B2'.repeat(9);
// Documented Actions GITHUB_TOKEN shape: ghs_APPID_JWT, ~520 chars, two dots, base64url segments (- and _ allowed).
const FAKE_JWT = ['eyJhbGciOiJSUzI1NiJ9'.padEnd(36, 'A'), 'eyJpc3MiOiJmYWtlIn0'.padEnd(400, 'b-_'), 'c2ln'.padEnd(80, 'Z')].join('.');
const FAKE_ACTIONS = `ghs_12345_${FAKE_JWT}`;
const FAKE_OLD_GHS = 'ghs_' + 'k9Q'.repeat(12);

describe('gh-env assertToken', () => {
  it('the made-up Actions token has the documented shape (~520 chars, two dots)', () => {
    expect(FAKE_ACTIONS.length).toBeGreaterThan(500);
    expect(FAKE_ACTIONS.split('.').length).toBe(3);
  });
  it('accepts PAT-shaped values unchanged', () => {
    expect(assertToken(FAKE_PAT)).toBe(FAKE_PAT);
    expect(assertToken(FAKE_CLASSIC)).toBe(FAKE_CLASSIC);
  });
  it('accepts the documented Actions installation token (JWT form) and the old opaque form', () => {
    expect(assertToken(FAKE_ACTIONS)).toBe(FAKE_ACTIONS);
    expect(assertToken(FAKE_OLD_GHS)).toBe(FAKE_OLD_GHS);
  });
  it('does not loosen the PAT path: dots and hyphens stay rejected without the ghs_ prefix', () => {
    for (const t of ['ghp_a.b', 'github_pat_a-b', 'abc.def', 'x'.repeat(10) + '-' + 'y'.repeat(30)]) expect(() => assertToken(t), t).toThrow(/outside \[A-Za-z0-9_\]/);
  });
  it('rejects a trailing or leading newline, a space and control characters, for both shapes, without trimming', () => {
    for (const base of [FAKE_PAT, FAKE_ACTIONS]) {
      for (const bad of [`${base}\n`, `${base}\r\n`, ` ${base}`, `${base} `, `${base}\t`, `${base}\u0000`, `${base}\u001b[0m`, `${base}\u007f`, base.slice(0, 20) + '\n' + base.slice(20), base.slice(0, 20) + ' ' + base.slice(20)]) {
        expect(() => assertToken(bad), JSON.stringify(bad.length)).toThrow(/Refusing to run/);
      }
    }
  });
  it('rejects shell and header metacharacters in a ghs_ token', () => {
    for (const c of [';', '$', '`', '"', "'", '\\', '&', '|', '<', '>', '(', ')', '=', '/', '+', ':', ',', '%', '\u00e9']) {
      expect(() => assertToken(FAKE_ACTIONS.slice(0, 50) + c + FAKE_ACTIONS.slice(50)), JSON.stringify(c)).toThrow(/Refusing to run/);
    }
  });
  it('rejects too long values and a ghs_ value that is too short', () => {
    expect(() => assertToken('a'.repeat(256))).toThrow(/outside \[A-Za-z0-9_\]/);
    expect(() => assertToken('ghs_' + 'a'.repeat(2044))).toThrow(/Refusing to run/);
    expect(() => assertToken('ghs_' + 'a'.repeat(35))).toThrow(/Refusing to run/);
    expect(() => assertToken('ghs_' + 'a'.repeat(2043))).not.toThrow();
  });
  it('rejects empty and whitespace-only values', () => {
    for (const t of [undefined, '', '   ', '\n']) expect(() => assertToken(t)).toThrow(/empty/);
  });
  it('the error text never contains the token', () => {
    for (const t of [`${FAKE_ACTIONS}\n`, FAKE_PAT + ' x', 'bad-token-value']) {
      try { assertToken(t); throw new Error('should have thrown'); } catch (e) { expect((e as Error).message).not.toContain(t.trim().slice(5, 25)); }
    }
  });
});

describe('gh-env pickToken', () => {
  it('uses the Actions-shaped GH_TOKEN as is', () => expect(pickToken({ GH_TOKEN: FAKE_ACTIONS })).toBe(FAKE_ACTIONS));
  it('falls back to GITHUB_TOKEN only when GH_TOKEN is empty', () => {
    expect(pickToken({ GH_TOKEN: '', GITHUB_TOKEN: FAKE_ACTIONS })).toBe(FAKE_ACTIONS);
    expect(pickToken({ GH_TOKEN: FAKE_PAT, GITHUB_TOKEN: FAKE_ACTIONS })).toBe(FAKE_PAT);
  });
  it('does not trim a token that has a trailing newline', () => expect(() => pickToken({ GH_TOKEN: `${FAKE_ACTIONS}\n` })).toThrow(/Refusing to run/));
  it('aborts when both are empty', () => expect(() => pickToken({ GH_TOKEN: ' ', GITHUB_TOKEN: '' })).toThrow(/both GH_TOKEN and GITHUB_TOKEN are empty/));
});
