/* The sitemap lists every published game, page and news item by itself. */
import { load, newsList } from '../devchazers-pages-upload/js/public/render.js';
import { ORIGIN } from '../devchazers-pages-upload/js/public/content.js';

export async function onRequestGet({ next }) {
  let d;
  try { d = await load({ type: 'news' }); } catch { return next(); }
  const row = (p, at) => `<url><loc>${ORIGIN}${p}</loc>${at && !isNaN(new Date(at)) ? `<lastmod>${new Date(at).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`;
  const slugs = d.pages.filter(p => /^[a-z0-9-]+$/.test(p.slug) && !/^(news|devlog)-/.test(p.slug) && !(p.slug === 'terms-of-service' && d.pages.some(x => x.slug === 'terms')));
  const xml = ['/', '/games', '/news', '/studio', '/support', '/contact', '/remove-ads'].map(p => row(p))
    .concat(d.games.map(g => row('/games/' + g.slug, g.updated_at)), newsList(d).map(n => row('/news/' + n.slug, n.date)), slugs.map(p => row('/' + p.slug, p.updated_at)));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xml.join('\n')}\n</urlset>\n`, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
