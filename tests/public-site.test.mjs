/* Public website: addresses, page building, safe HTML, contact form, page function. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { route, render, clean, newsList, EMPTY } from '../devchazers-pages-upload/js/public/render.js';
import * as contact from '../functions/api/contact.js';
import { onRequest } from '../functions/[[path]].js';

const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
async function withFetch(fake, run) {
  const real = globalThis.fetch, calls = [];
  globalThis.fetch = async (u, i = {}) => { calls.push([String(u), i]); return fake(String(u), i); };
  try { return [await run(), calls]; } finally { globalThis.fetch = real; }
}
const golf = { slug: 'multiplayer-golf', name: 'Golf <b>', short_desc: 'Putt with friends on a small island', full_desc: 'x', screenshots: [], play_url: 'javascript:alert(1)', apk_url: 'https://drive.google.com/x', status: 'available' };
const data = { games: [golf], pages: [], settings: {}, news: [], page: null };

test('addresses lead to the right page, and old ones move', () => {
  assert.equal(route('/').type, 'home');
  assert.deepEqual(route('/games/multiplayer-golf/'), { type: 'game', slug: 'multiplayer-golf' });
  assert.deepEqual(route('/about'), { type: 'moved', to: '/studio' });
  assert.deepEqual(route('/devlog-new-map'), { type: 'moved', to: '/news/new-map' });
  assert.equal(route('/a/b/c').type, 'missing');
  assert.equal(route('/%E0%A4%A').type, 'missing');
});

test('every page has one main heading, a title and a description', () => {
  for (const p of ['/', '/games', '/games/multiplayer-golf', '/news', '/studio', '/support', '/contact', '/remove-ads', '/nothing-here']) {
    const o = render(route(p), data);
    assert.equal(o.body.match(/<h1[\s>]/g)?.length, 1, p);
    assert.match(o.head, /<title>[^<]{4,}<\/title>/, p);
    assert.match(o.head, /name="description" content="[^"]{20,}/, p);
  }
  assert.equal(render(route('/nothing-here'), data).status, 404);
  assert.equal(render(route('/games/no-such-game'), data).status, 404);
});

test('game text is escaped and unsafe links are dropped', () => {
  const o = render(route('/games/multiplayer-golf'), data);
  assert.ok(!o.body.includes('Golf <b>'));
  assert.ok(!/javascript:/i.test(o.body));
});

test('page HTML from the admin cannot run code', () => {
  const h = clean('<p onclick="x()">Hi <a href="javascript:x()">a</a><a href="https://ok.test">b</a></p><script>x()</script><img src=x onerror=x()><svg onload=x()><iframe src="https://x"></iframe>');
  assert.ok(!/onclick|onerror|onload|javascript:|<script|<svg|<iframe|x\(\)/i.test(h), h);
  assert.ok(h.includes('href="https://ok.test"'));
});

test('news from the admin replaces the built-in story with the same address', () => {
  const first = newsList({ news: [] })[0];
  const list = newsList({ news: [{ slug: 'news-' + first.slug, title: 'Mine', content: '<p>x</p>', created_at: '2026-01-01' }] });
  assert.equal(list.filter(n => n.slug === first.slug).length, 1);
  assert.equal(list[0].title, 'Mine');
});

const send = (body, h = {}, env = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'test' }) =>
  contact.onRequestPost({ env, request: new Request('https://site.test/api/contact', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(body) }) });
const ok = { name: 'Ali', email: 'ali@example.com', message: 'Hello there', topic: 'support' };

test('contact form saves a message, and refuses bad ones', async () => {
  const [r, calls] = await withFetch(() => new Response(null, { status: 201 }), () => send(ok, { 'cf-connecting-ip': '1' }));
  assert.equal(r.status, 200);
  assert.equal(calls.length, 1);
  assert.equal(JSON.parse(calls[0][1].body).kind, 'support');
  const [bad, none] = await withFetch(() => J({}), async () => [
    await send({ ...ok, email: 'nope' }, { 'cf-connecting-ip': '2' }), await send(ok, { origin: 'https://evil.test', 'cf-connecting-ip': '3' }), await send({ ...ok, website: 'bot' }, { 'cf-connecting-ip': '4' })]);
  assert.deepEqual(bad.map(x => x.status), [400, 403, 200]);
  assert.equal(none.length, 0, 'nothing reached the database');
  assert.equal((await send(ok, { 'cf-connecting-ip': '5' }, {})).status, 503);
});

test('contact form stops many messages in a row', async () => {
  const [s] = await withFetch(() => new Response(null, { status: 201 }), async () => { const o = []; for (let i = 0; i < 6; i++) o.push((await send(ok, { 'cf-connecting-ip': '9' })).status); return o; });
  assert.deepEqual(s, [200, 200, 200, 200, 429, 429]);
});

const SHELL = '<html lang="en"><head><!--dc:head-->old<!--/dc:head--></head><body><!--dc:body-->old<!--/dc:body--></body></html>';
const visit = path => onRequest({ request: new Request('https://site.test' + path), env: { ASSETS: { fetch: async () => new Response(SHELL) } }, next: () => new Response('static') });

test('the server sends finished pages and still answers when the database is down', async () => {
  const [up] = await withFetch(u => J(u.includes('/games?') ? [golf] : []), async () => { const r = await visit('/games'); return [r.status, await r.text()]; });
  assert.equal(up[0], 200); assert.ok(up[1].includes('data-ssr="1"') && !up[1].includes('old<'));
  const [down] = await withFetch(() => J({}, 500), async () => { const r = await visit('/studio'); return [r.status, r.headers.get('cache-control')]; });
  assert.deepEqual(down, [200, 'no-store']);
  assert.equal(await (await visit('/admin/')).text(), 'static');
  assert.equal(EMPTY.offline, true);
});

test('a database problem is never reported to Google as a missing page', () => {
  for (const p of ['/games/any-game', '/news/any-story', '/any-page']) assert.equal(render(route(p), EMPTY).status, 503, p);
});

test('the security rule lets the Cloudflare visitor counter work', async () => {
  const [csp] = await withFetch(() => J([]), async () => (await visit('/studio')).headers.get('content-security-policy'));
  assert.match(csp, /script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
  assert.match(csp, /connect-src [^;]*https:\/\/cloudflareinsights\.com/);
});
