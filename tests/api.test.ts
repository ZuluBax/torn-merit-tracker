import { describe, it, expect, vi, beforeEach } from 'vitest';

// api.ts uses the userscript manager's globals, so they are faked here.
const store = new Map<string, unknown>();
type Req = { method: string; url: string; headers?: Record<string, string>; onload: (r: { responseText: string }) => void; onerror: () => void };
let requests: Req[] = [];
let reply: (req: Req) => string = () => '{}';

beforeEach(() => {
  store.clear();
  store.set('torn_api_key', 'abcdEFGH12345678');
  requests = [];
  (globalThis as any).GM_getValue = (k: string, d: unknown) => (store.has(k) ? store.get(k) : d);
  (globalThis as any).GM_setValue = (k: string, v: unknown) => store.set(k, v);
  (globalThis as any).GM_xmlhttpRequest = (req: Req) => { requests.push(req); req.onload({ responseText: reply(req) }); };
  vi.resetModules();
});

const load = () => import('../src/api');
const error = (code: number) => JSON.stringify({ error: { code, error: 'key problem' } });

describe('sending the key', () => {
  it('puts the key in the Authorization header and never in the web address (v1 and v2)', async () => {
    const { fetchFromApi } = await load();
    await fetchFromApi('/user', 'abcdEFGH12345678', ['honors']);
    await fetchFromApi('/v2/user/personalstats?cat=all', 'abcdEFGH12345678');
    expect(requests).toHaveLength(2);
    for (const r of requests) {
      expect(r.headers?.Authorization).toBe('ApiKey abcdEFGH12345678');
      expect(r.url).not.toContain('abcdEFGH12345678');
      expect(r.url).not.toMatch(/[?&]key=/);
    }
  });
  it('keeps building the same addresses as before', async () => {
    const { fetchFromApi } = await load();
    await fetchFromApi('/user', 'k', ['honors']);
    await fetchFromApi('/v2/user/personalstats?cat=all', 'k');
    await fetchFromApi('/torn/medals', 'k');
    expect(requests.map((r) => r.url)).toEqual([
      'https://api.torn.com/user?selections=honors',
      'https://api.torn.com/v2/user/personalstats?cat=all',
      'https://api.torn.com/torn/medals',
    ]);
  });
});

describe("Torn's API terms: a key Torn rejects, disables or pauses must be removed", () => {
  it.each([1, 2, 13, 18])('removes the saved key on error code %i and reports the code', async (code) => {
    reply = () => error(code);
    const { fetchFromApi } = await load();
    const res = await fetchFromApi('/user', 'abcdEFGH12345678', ['honors']);
    expect(res.error).toBe('key problem');
    expect(res.code).toBe(code);
    expect(res.keyRejected).toBe(true);
    expect(store.get('torn_api_key')).toBe('');
  });
  it.each([5, 8, 10, 14, 16, 17])('keeps the key on error code %i', async (code) => {
    reply = () => error(code);
    const { fetchFromApi } = await load();
    const res = await fetchFromApi('/user', 'abcdEFGH12345678', ['honors']);
    expect(res.code).toBe(code);
    expect(res.keyRejected).toBeFalsy();
    expect(store.get('torn_api_key')).toBe('abcdEFGH12345678');
  });
  it('does not touch the key when the answer is fine', async () => {
    reply = () => JSON.stringify({ honors_awarded: [1, 2] });
    const { fetchFromApi } = await load();
    const res = await fetchFromApi<{ honors_awarded: number[] }>('/user', 'abcdEFGH12345678', ['honors']);
    expect(res.data?.honors_awarded).toEqual([1, 2]);
    expect(store.get('torn_api_key')).toBe('abcdEFGH12345678');
  });
  it('copes with a reply that is not JSON', async () => {
    reply = () => '<html>Cloudflare</html>';
    const { fetchFromApi } = await load();
    const res = await fetchFromApi('/user', 'abcdEFGH12345678', ['honors']);
    expect(res.error).toBe('Failed to parse API response');
    expect(store.get('torn_api_key')).toBe('abcdEFGH12345678');
  });
});

describe('a rejected key is never sent again', () => {
  it('refuses to send the same key after Torn rejected it, with no more network requests', async () => {
    reply = () => error(2);
    const { fetchFromApi } = await load();
    await fetchFromApi('/user', 'abcdEFGH12345678', ['honors']);
    expect(requests).toHaveLength(1);
    const again = await fetchFromApi('/v2/user/personalstats?cat=all', 'abcdEFGH12345678');
    const third = await fetchFromApi('/torn/medals', 'abcdEFGH12345678');
    expect(requests).toHaveLength(1); // still just the first one
    expect(again.keyRejected).toBe(true);
    expect(third.keyRejected).toBe(true);
  });
  it('lets a different, newly entered key through', async () => {
    reply = () => error(13);
    const { fetchFromApi } = await load();
    await fetchFromApi('/user', 'abcdEFGH12345678', ['honors']);
    reply = () => JSON.stringify({ honors_awarded: [] });
    const res = await fetchFromApi('/user', 'ZYXWvuts87654321', ['honors']);
    expect(res.data).toBeDefined();
    expect(requests).toHaveLength(2);
  });
});
