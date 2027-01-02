/* Sends every public page as finished HTML, with its own title, description and
   status code. If anything here fails, the plain page is sent and the browser
   builds the content itself (js/public/app.js). */
import { route, load, render, EMPTY } from '../devchazers-pages-upload/js/public/render.js';
import { SUPABASE } from '../devchazers-pages-upload/js/public/content.js';

const HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': `default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' ${SUPABASE.url} https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'self' mailto:; frame-ancestors 'self'`
};
const PUBLIC_KEYS = /^(hq_(banner|popup|maintenance)_|hq_download_counter$)/;

export async function onRequest(context) {
  const { request, env, next } = context, url = new URL(request.url);
  if (!['GET', 'HEAD'].includes(request.method)) return next();
  if (/^\/(api|admin|js|css|img|fonts|logo|lastbreach)(\/|$)/.test(url.pathname) || (/\.[a-z0-9]{2,5}$/i.test(url.pathname) && url.pathname !== '/index.html')) return next();
  const r = route(url.pathname);
  if (r.type === 'moved') return new Response(null, { status: 301, headers: { location: r.to + url.search } });
  const file = await env.ASSETS.fetch(new URL('/', url));
  const shell = await file.text();
  let data;
  try { data = await load(r, (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(4000), cf: { cacheTtl: 60, cacheEverything: true } })); }
  catch (e) { console.error('page data:', e.message); data = EMPTY; }
  const out = render(r, data);
  const settings = Object.fromEntries(Object.entries(data.settings).filter(([k]) => PUBLIC_KEYS.test(k)));
  const html = shell
    .replace('<html lang="en">', '<html lang="en" data-ssr="1">')
    .replace(/<!--dc:head-->[\s\S]*?<!--\/dc:head-->/, () => out.head)
    .replace(/<!--dc:body-->[\s\S]*?<!--\/dc:body-->/, () => `${out.body}<script type="application/json" id="dc-settings">${JSON.stringify(settings).replace(/</g, '\\u003c')}</script>`);
  return new Response(request.method === 'HEAD' ? null : html, { status: out.status, headers: { ...HEADERS, 'cache-control': data.offline ? 'no-store' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } });
}
