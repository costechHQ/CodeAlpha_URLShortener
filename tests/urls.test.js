import { test, expect, beforeAll, afterAll } from 'bun:test';

let server;
let base;

beforeAll(async () => {
  // set before importing the app, so db.js opens a throwaway in-memory database
  process.env.DB_PATH = ':memory:';
  const { default: app } = await import('../src/server.js');
  server = app.listen(0); // 0 = any free port
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});

afterAll(() => server.close());

const shorten = (body) =>
  fetch(`${base}/api/shorten`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });

const shortenUrl = (url) => shorten(JSON.stringify({ url }));

test('shortens a new url', async () => {
  const res = await shortenUrl('https://example.com/new');
  const data = await res.json();

  expect(res.status).toBe(201);
  expect(data.code).toMatch(/^[A-Za-z0-9]{6}$/);
  expect(data.short_url).toBe(`${base}/${data.code}`);
  expect(data.original_url).toBe('https://example.com/new');
});

test('returns the same code for a url shortened before', async () => {
  const first = await (await shortenUrl('https://example.com/again')).json();
  const res = await shortenUrl('https://example.com/again');

  expect(res.status).toBe(200);
  expect((await res.json()).code).toBe(first.code);
});

test('rejects invalid input with 400', async () => {
  const bodies = ['{}', '{"url":"not a url"}', '{"url":"ftp://example.com"}', '{bad json'];

  for (const body of bodies) {
    const res = await shorten(body);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBeString();
  }
});

test('redirects and counts the click in stats', async () => {
  const { code } = await (await shortenUrl('https://example.com/target')).json();

  const redirect = await fetch(`${base}/${code}`, { redirect: 'manual' });
  expect(redirect.status).toBe(302);
  expect(redirect.headers.get('location')).toBe('https://example.com/target');

  const stats = await (await fetch(`${base}/api/stats/${code}`)).json();
  expect(stats).toMatchObject({ code, original_url: 'https://example.com/target', clicks: 1 });
  expect(stats.created_at).toBeString();
});

test('returns 404 for unknown codes', async () => {
  for (const path of ['/nope00', '/api/stats/nope00']) {
    const res = await fetch(`${base}${path}`, { redirect: 'manual' });
    expect(res.status).toBe(404);
  }
});

test('returns a short JSON 400, not an error page, for a malformed url path', async () => {
  for (const path of ['/%E0%A4%A', '/api/stats/%E0%A4%A']) {
    const res = await fetch(`${base}${path}`, { redirect: 'manual' });
    const text = await res.text();

    expect(res.status).toBe(400);
    expect(res.headers.get('content-type')).toContain('application/json');
    expect(JSON.parse(text).error).toBeString();
    // nothing from the server's disk or stack may leak out
    expect(text).not.toContain('node_modules');
    expect(text).not.toContain('Users');
    expect(text).not.toContain(' at ');
  }
});
