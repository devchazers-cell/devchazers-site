/* Turns an address plus data into a page. Pure text in, text out, so the server
   (functions/[[path]].js) and the browser (js/public/app.js) share it. */
import { SUPABASE, ORIGIN, EMAIL, SMALL_SHOTS, SMALL_ICONS, FEATURES, BUILTIN_NEWS } from './content.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^(https?:\/\/|\/(?!\/)|mailto:)/i.test(String(u || '').trim()) ? String(u).trim() : '';
const strip = h => String(h || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const clip = (s, n) => s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…';
const day = d => { const x = new Date(d); return d && !isNaN(x) ? x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''; };

/* ------------------------------------------------------------------ routes */
const MOVED = { '/home': '/', '/about': '/studio', '/company': '/studio', '/blog': '/news', '/help': '/support', '/privacy': '/privacy-policy', '/downloads': '/games', '/index.html': '/' };
export function route(pathname) {
  let p;
  try { p = decodeURIComponent(pathname || '/'); } catch { return { type: 'missing' }; }
  p = p.replace(/\/{2,}/g, '/').replace(/(.)\/+$/, '$1');
  if (MOVED[p]) return { type: 'moved', to: MOVED[p] };
  const s = p.slice(1).split('/');
  if (p === '/') return { type: 'home' };
  if (s.length === 1) {
    if (['games', 'news', 'studio', 'support', 'contact', 'remove-ads'].includes(s[0])) return { type: s[0] };
    const n = /^(?:news|devlog)-([a-z0-9-]+)$/.exec(s[0]);
    if (n) return { type: 'moved', to: '/news/' + n[1] };
    if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s[0])) return { type: 'page', slug: s[0] };
  }
  if (s.length === 2 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s[1])) {
    if (s[0] === 'games') return { type: 'game', slug: s[1] };
    if (s[0] === 'news') return { type: 'article', slug: s[1] };
  }
  return { type: 'missing' };
}

/* -------------------------------------------------------------------- data */
export async function load(r, get = fetch) {
  const q = async path => {
    const res = await get(SUPABASE.url + '/rest/v1/' + path, { headers: { apikey: SUPABASE.anon, accept: 'application/json' } });
    if (!res.ok) throw new Error('Data request failed: ' + res.status);
    return res.json();
  };
  const pub = '&status=eq.published&visibility=eq.public';
  const wantNews = ['home', 'news', 'article'].includes(r.type);
  const [games, pages, settings, news, page] = await Promise.all([
    q('games?select=*&published=eq.true&order=featured.desc,created_at.desc'),
    q('pages?select=slug,title,updated_at' + pub),
    q('site_settings?select=key,value').catch(() => []),
    wantNews ? q('pages?select=*&or=(slug.like.news-*,slug.like.devlog-*)' + pub + '&order=created_at.desc') : [],
    r.type === 'page' ? q('pages?select=*&slug=eq.' + encodeURIComponent(r.slug) + pub + '&limit=1') : []
  ]);
  return { games, pages, settings: Object.fromEntries(settings.map(s => [s.key, s.value])), news, page: page[0] || null };
}
export const EMPTY = { games: [], pages: [], settings: {}, news: [], page: null, offline: true };

/* ------------------------------------------------------------------ images */
const fileId = u => (/\/([\w-]+)\.\w+(?:\?|$)/.exec(u || '') || [])[1] || '';
function pic(slug, url, alt, { sizes = '(max-width:820px) 100vw, 60vw', eager = false, style = '' } = {}) {
  const id = fileId(url), attr = `alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${style ? ` style="${style}"` : ''}`;
  if ((SMALL_SHOTS[slug] || []).includes(id)) {
    const b = `/img/games/${slug}/${id}`;
    return `<img src="${b}-1280.webp" srcset="${b}-640.webp 640w, ${b}-1280.webp 1280w" sizes="${sizes}" width="1280" height="705" ${attr}>`;
  }
  return `<img src="${esc(safeUrl(url))}" ${attr}>`;
}
const shotUrl = (slug, id) => `/${slug}/${id}.png`;
function icon(g) {
  if (!g.icon_url) return `<span class="ic ph" aria-hidden="true">${esc((g.name || '?')[0])}</span>`;
  const id = fileId(g.icon_url);
  return `<img class="ic" src="${(SMALL_ICONS[g.slug] || []).includes(id) ? `/img/games/${g.slug}/${id}.webp` : esc(safeUrl(g.icon_url))}" alt="" width="108" height="108" decoding="async">`;
}
const shots = g => (Array.isArray(g.screenshots) ? g.screenshots : []).filter(s => s && safeUrl(s.url));
function features(g) {
  const have = shots(g);
  return (FEATURES[g.slug] || []).map(([id, title, text]) => ({ shot: have.find(s => fileId(s.url) === id), title, text })).filter(f => f.shot);
}
const cover = (g, o) => shots(g)[0] ? pic(g.slug, shots(g)[0].url, g.name + ' gameplay', o) : `<span class="blank" aria-hidden="true">${esc((g.name || '?')[0])}</span>`;

/* ----------------------------------------------------------------- buttons */
const ext = 'target="_blank" rel="noopener"';
const apk = u => { const m = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(u || ''); return m ? 'https://drive.google.com/uc?export=download&id=' + m[1] : safeUrl(u); };
function getButtons(g, second = '') {
  const out = [];
  if (g.status === 'available') {
    if (safeUrl(g.play_url)) out.push(`<a class="b" data-get="${esc(g.slug)}" href="${esc(safeUrl(g.play_url))}" ${ext}>Get it on Google Play</a>`);
    if (safeUrl(g.apk_url)) out.push(`<a class="${out.length ? 'tx' : 'b'}" data-get="${esc(g.slug)}" href="${esc(apk(g.apk_url))}" ${ext}>Download APK</a>`);
  }
  if (!out.length) out.push('<span class="soon">Coming soon</span>');
  return `<div class="bt">${out.join('')}${second}</div>`;
}

/* ------------------------------------------------------------------ chrome */
const nav = [['/games', 'Games'], ['/news', 'News'], ['/studio', 'Studio'], ['/support', 'Support']];
function header(active) {
  return `<a class="skip" href="#main">Skip to content</a><header><a class="lg" href="/"><img src="/img/brand/logo.svg" alt="Devchazers home" width="214" height="37"></a><button class="mb" type="button" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav" aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${active === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></header>`;
}
function policies(d) {
  let list = []; try { list = JSON.parse(d.settings.privacy_policies || '[]'); } catch { /* keep empty */ }
  const live = new Set(d.pages.map(p => p.slug));
  return (Array.isArray(list) ? list : []).filter(p => p && p.slug && p.public !== false && live.has(p.slug))
    .map(p => [p.slug, String(p.name || p.slug).replace(/^[\s–—-]+|[\s–—-]+$/g, '')]);
}
function footer(d) {
  const S = d.settings, pol = policies(d);
  const social = [['social_youtube', 'YouTube'], ['social_twitter', 'X'], ['social_discord', 'Discord']].filter(([k]) => /^https?:/i.test(S[k] || ''));
  const li = (h, t, x = '') => `<li><a href="${esc(h)}" ${x}>${esc(t)}</a></li>`;
  return `<footer><div class="in"><div class="fl"><img src="/img/brand/logo.svg" alt="Devchazers" width="200" height="34" loading="lazy"><p>${esc(S.footer_text || 'Free mobile games from an independent studio.')}</p></div>
<div><h2>Explore</h2><ul>${nav.slice(0, 3).map(([h, t]) => li(h, t)).join('')}${d.games.map(g => li('/games/' + g.slug, g.name)).join('')}</ul></div>
<div><h2>Help</h2><ul>${li('/support', 'Support')}${li('/contact', 'Contact')}${li('/remove-ads', 'Remove ads')}${social.map(([k, t]) => li(S[k], t, ext)).join('')}</ul></div>
<div><h2>Legal</h2><ul>${li('/terms', 'Terms of service')}${(pol.length ? pol : [['privacy-policy', '']]).map(([s, n]) => li('/' + s, n ? n + ' privacy' : 'Privacy policy')).join('')}</ul></div>
<p class="cp">© ${new Date().getUTCFullYear()} Devchazers <a href="/admin/" rel="nofollow">Team login</a></p></div></footer>`;
}

/* -------------------------------------------------------------------- news */
export function newsList(d) {
  const own = d.news.map(p => ({
    slug: p.slug.replace(/^(news|devlog)-/, ''), kind: p.slug.startsWith('devlog-') ? 'devlog' : 'news', date: p.created_at, title: p.title,
    cover: safeUrl((/<img[^>]+src=["']([^"']+)/i.exec(p.content || '') || [])[1]), excerpt: p.seo_description || clip(strip(p.content), 150), html: p.content
  }));
  const seen = new Set(own.map(n => n.slug));
  return own.concat(BUILTIN_NEWS.filter(n => !seen.has(n.slug)));
}
const newsPic = n => n.cover ? `<img src="${esc(n.cover)}" alt="" loading="lazy" decoding="async">` : n.image ? pic(n.image.game, shotUrl(n.image.game, n.image.id), '', { sizes: '(max-width:820px) 100vw, 50vw' }) : '<img class="mk" src="/img/brand/icon-white.svg" alt="" loading="lazy">';
const newsCard = n => `<article class="nc"><a href="/news/${esc(n.slug)}"><div class="na${n.cover || n.image ? '' : ' red'}">${newsPic(n)}</div><h3>${esc(n.title)}</h3></a><p class="when">${[n.kind === 'devlog' ? 'Dev update' : '', day(n.date)].filter(Boolean).map(esc).join(', ')}</p><p>${esc(n.excerpt)}</p></article>`;

/* Admins write this HTML. Anything that could run code is removed anyway. */
export function clean(html) {
  return String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|form|svg|math|template|noscript)\b[\s\S]*?(<\/\1\s*>|$)/gi, '')
    .replace(/<\/?(script|style|iframe|object|embed|form|input|button|link|meta|base|svg|math|template|noscript)\b[^>]*>/gi, '')
    .replace(/<([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi, (m, tag, at) => {
      const keep = [];
      at.replace(/([a-z-]+)\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+)/gi, (_, k, v) => {
        k = k.toLowerCase(); v = v.replace(/^["']|["']$/g, '');
        if ((k === 'href' || k === 'src') && !safeUrl(v) && !(k === 'href' && v.startsWith('#'))) return '';
        if (['href', 'src', 'alt', 'title', 'colspan', 'rowspan', 'width', 'height', 'start', 'dir', 'lang'].includes(k)) keep.push(`${k}="${v.replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`);
        return '';
      });
      return `<${tag}${keep.length ? ' ' + keep.join(' ') : ''}>`;
    });
}
const prose = html => clean(html).replace(/^\s*<h1>[\s\S]*?<\/h1>/i, '').replace(/<(\/?)h1\b/gi, '<$1h2')
  .replace(/<div>\s*(\d{1,2}\. [^<]{3,70})<\/div>/g, '<h2>$1</h2>').replace(/<div>\s*<br\s*\/?>\s*<\/div>/gi, '');

/* ------------------------------------------------------------------- pages */
const top = (h, p = '') => `<div class="in top"><h1>${esc(h)}</h1>${p ? `<p>${esc(p)}</p>` : ''}</div>`;
const offline = d => d.offline ? '<p class="in off">We could not load everything just now. Refresh the page in a moment.</p>' : '';
const wide = '(max-width:1640px) 95vw, 1500px';

function gameStage(g, tag = 'h2') {
  const f = features(g);
  const h = `<div class="sh">${icon(g)}<div><${tag}>${esc(g.name)}</${tag}><p>${esc(g.short_desc)}</p></div>${getButtons(g, `<a class="tx" href="/games/${esc(g.slug)}">See the game</a>`)}</div>`;
  if (f.length < 2) return h + `<a class="big solo" href="/games/${esc(g.slug)}" aria-label="See ${esc(g.name)}"><span class="scr on">${cover(g, { sizes: wide })}</span></a>`;
  return h + `<div class="stage"><div class="big">${f.map((x, i) => `<span class="scr${i ? '' : ' on'}" id="shot-${i}" role="tabpanel" aria-labelledby="tab-${i}"${i ? ' aria-hidden="true"' : ''}>${pic(g.slug, x.shot.url, x.title)}</span>`).join('')}</div><div class="tabs" role="tablist" aria-label="Game features" aria-orientation="vertical">${f.map((x, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="shot-${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}"><b>${esc(x.title)}</b><span>${esc(x.text)}</span></button>`).join('')}</div></div>`;
}
const gameCard = g => `<article class="gc"><a href="/games/${esc(g.slug)}"><div class="scr">${cover(g, { sizes: '(max-width:820px) 100vw, 33vw' })}</div><h2>${esc(g.name)}</h2></a><p>${esc(g.short_desc)}</p>${getButtons(g)}</article>`;

const VIEWS = {
  home(d) {
    const S = d.settings, on = k => S['show_' + k] !== 'false', g = d.games[0], rest = d.games.slice(1, 4), rail = d.games.flatMap(x => shots(x).map(s => [x.slug, s.url])).slice(0, 10);
    const strip2 = rail.length > 3 ? `<div class="rail" aria-hidden="true"><div>${[...rail, ...rail].map(([s, u]) => `<span class="scr">${pic(s, u, '', { sizes: '400px' })}</span>`).join('')}</div></div>` : '';
    const play = d.games.find(x => safeUrl(x.play_url));
    return {
      nav: '/', title: S.homepage_title || 'Devchazers: free mobile games from an independent studio',
      desc: S.homepage_description || 'Devchazers is an independent studio making free mobile games. Play Golf Course Multiplayer, solo or with friends, on Google Play.',
      main: `<section class="hero"><div id="world" role="img" aria-label="A floating golf island where a ball rolls across the green and drops into the hole"></div><div class="ht"><h1><span>Pick a world.</span> <span>Press play.</span></h1><p>Free mobile games from Devchazers, an independent studio.</p><div class="bt"><a class="b" href="/games">See our games</a></div></div></section>${offline(d)}
${on('games') && g ? `<section class="show"><div class="in">${gameStage(g)}</div>${rest.length ? `<div class="in more">${rest.map(gameCard).join('')}</div>` : ''}</section>` : ''}
${on('about') ? `<section class="st">${strip2}<div class="in"><h2>A small team with a lot of worlds to build.</h2><p>${esc(S.about_text || 'Our artists and developers make games that stay with you after you put the phone down.')}</p><div class="bt"><a class="tx" href="/studio">Meet the studio</a></div></div></section>` : ''}
${on('news') ? `<section class="in news"><div class="hd"><h2>From the studio</h2><a class="tx" href="/news">All news</a></div><div class="nw">${newsList(d).slice(0, 2).map(newsCard).join('')}</div></section>` : ''}
${on('support') ? `<section class="help"><div class="in"><h2>Need a hand?</h2><dl><div><dt>Something is not working</dt><dd>Send us a message. We usually reply within 24 hours.</dd><dd><a class="tx" href="/contact">Contact us</a></dd></div><div><dt>Play without ads</dt><dd>Remove ads inside the game with a one-time purchase through Google Play.</dd><dd><a class="tx" href="/remove-ads">How to remove ads</a></dd></div><div><dt>Like what we make?</dt><dd>${esc(S.support_text || 'A review on Google Play is the best way to support us.')}</dd>${play ? `<dd><a class="tx" href="${esc(play.play_url)}" ${ext}>Leave a review</a></dd>` : ''}</div></dl></div></section>` : ''}`
    };
  },
  games(d) {
    const [g, ...rest] = d.games;
    return {
      nav: '/games', title: 'Games', desc: 'All Devchazers games. Every one is free to play on Android.',
      main: top('Games', 'Every game is free to play. Pick one and get going.') + offline(d) + (g ? `<div class="in"><article class="feat"><a class="scr" href="/games/${esc(g.slug)}" aria-label="See ${esc(g.name)}">${cover(g, { sizes: wide, eager: true })}</a><div class="ft">${icon(g)}<div><h2>${esc(g.name)}</h2><p>${esc(g.short_desc)}</p></div>${getButtons(g, `<a class="tx" href="/games/${esc(g.slug)}">See the game</a>`)}</div></article></div>${rest.length ? `<div class="in more">${rest.map(gameCard).join('')}</div>` : ''}<div class="in after"><h2>More worlds are on the way.</h2><p>New games appear here first. <a href="/news">Read the latest news</a>.</p></div>` : d.offline ? '' : '<div class="in after"><h2>No games here yet.</h2><p>The first one is on its way. <a href="/news">Read the latest news</a>.</p></div>')
    };
  },
  game(d, r) {
    const g = d.games.find(x => x.slug === r.slug);
    if (!g) return d.offline ? { ...VIEWS.missing(d), status: 503, main: top('One moment') + offline(d) } : VIEWS.missing(d);
    const f = features(g), used = new Set(f.map(x => x.shot)), all = [...f, ...shots(g).filter(s => !used.has(s)).map(s => ({ shot: s, title: '' }))];
    const info = [['Price', g.status === 'available' ? 'Free' : ''], ['Type', g.category], [g.release_date && new Date(g.release_date) > new Date() ? 'Release date' : 'Released', day(g.release_date)], ['Version', g.version], ['Platform', 'Android']].filter(x => x[1]);
    const img = shots(g)[0] && ((SMALL_SHOTS[g.slug] || []).includes(fileId(shots(g)[0].url)) ? `${ORIGIN}/img/games/${g.slug}/${fileId(shots(g)[0].url)}-1280.webp` : safeUrl(shots(g)[0].url));
    const others = d.games.filter(x => x !== g).slice(0, 3), policy = policies(d).find(p => p[0].includes(g.slug)) || (g.slug === 'multiplayer-golf' ? ['privacy-policy'] : null);
    return {
      nav: '/games', title: g.name, desc: g.short_desc || clip(strip(g.full_desc), 155), image: img,
      ld: { '@context': 'https://schema.org', '@type': 'VideoGame', name: g.name, description: g.short_desc, url: `${ORIGIN}/games/${g.slug}`, image: img || undefined, gamePlatform: 'Android', operatingSystem: 'Android', applicationCategory: 'GameApplication', genre: g.category, softwareVersion: g.version, datePublished: g.release_date || undefined, installUrl: safeUrl(g.play_url) || undefined, author: { '@type': 'Organization', name: 'Devchazers', url: ORIGIN }, offers: g.status === 'available' ? { '@type': 'Offer', price: '0', priceCurrency: 'USD' } : undefined },
      main: `<section class="in ghero"><div class="scr">${cover(g, { sizes: wide, eager: true })}</div><div class="gi">${icon(g)}<div><h1>${esc(g.name)}</h1><p>${esc(g.short_desc)}</p></div>${getButtons(g)}</div></section>
${all.length > 1 ? `<section class="shots" aria-label="Screenshots" tabindex="0">${all.map((x, i) => `<figure><button type="button" class="scr" data-zoom="${i}" aria-label="Open screenshot ${i + 1}${x.title ? ': ' + esc(x.title) : ''}">${pic(g.slug, x.shot.url, x.title || `${g.name} screenshot ${i + 1}`, { sizes: '(max-width:820px) 82vw, 620px' })}</button>${x.title ? `<figcaption>${esc(x.title)}</figcaption>` : ''}</figure>`).join('')}</section>` : ''}
<section class="in ab"><div><h2>About the game</h2>${String(g.full_desc || g.short_desc || '').split(/\n\s*\n/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}${g.apk_url ? '<p class="small">APK files are hosted on Google Drive. Your phone may ask you to allow installs from your browser.</p>' : ''}<div class="bt"><a class="tx" href="/contact">Report a problem</a>${policy ? `<a class="tx" href="/${esc(policy[0])}">Privacy policy</a>` : ''}</div></div><dl>${info.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>
${others.length ? `<section class="in more"><h2 class="mh">More games</h2>${others.map(gameCard).join('')}</section>` : ''}`
    };
  },
  news(d) {
    const l = newsList(d), dev = l.filter(n => n.kind === 'devlog'), nw = l.filter(n => n.kind !== 'devlog');
    return {
      nav: '/news', title: 'News', desc: 'New games, updates and stories from the Devchazers studio.',
      main: top('News', 'New games, updates and what we are working on.') + offline(d) + `<section class="in news np"><div class="nw">${nw.map(newsCard).join('')}</div>${dev.length ? `<h2 class="mh">Dev updates</h2><div class="nw">${dev.map(newsCard).join('')}</div>` : ''}</section>`
    };
  },
  article(d, r) {
    const n = newsList(d).find(x => x.slug === r.slug);
    if (!n) return d.offline ? { ...VIEWS.missing(d), status: 503, main: top('One moment') + offline(d) } : VIEWS.missing(d);
    const image = n.cover || (n.image && `${ORIGIN}/img/games/${n.image.game}/${n.image.id}-1280.webp`);
    return {
      nav: '/news', title: n.title, desc: n.excerpt, image, type: 'article',
      ld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: n.title, description: n.excerpt, datePublished: n.date || undefined, image: image || undefined, author: { '@type': 'Organization', name: 'Devchazers', url: ORIGIN } },
      main: `<article class="in art"><a class="tx" href="/news">All news</a><h1>${esc(n.title)}</h1>${n.date ? `<p class="when">${esc(day(n.date))}</p>` : ''}${n.image ? `<div class="na">${newsPic(n)}</div>` : ''}<div class="prose">${prose(n.html)}</div></article>`
    };
  },
  studio(d) {
    return {
      nav: '/studio', title: 'Studio', desc: 'Devchazers is a small independent team of artists and developers making free mobile games.',
      main: `<section class="st sp"><div class="in"><h1>A small team with a lot of worlds to build.</h1><p>${esc(d.settings.about_text || 'Devchazers is an independent studio. Our artists and developers make games that stay with you after you put the phone down.')}</p></div></section>
<section class="in val"><h2>How we make games</h2><dl><div><dt>Free to play</dt><dd>Every game is free. Ads pay for our work, and you can remove them with a one-time purchase.</dd></div><div><dt>Easy to start</dt><dd>No long set-up. Pick a game, press play, and you are in.</dd></div><div><dt>Better with friends</dt><dd>We like games you can share, so our first one lets you play with people you know.</dd></div></dl></section>
<section class="help"><div class="in two"><div><h2>Work with us</h2><p>Have an idea, a question or something to show us? We read every message.</p><div class="bt"><a class="b" href="/contact">Contact us</a></div></div><div><h2>Play our games</h2><p>${d.games.length ? `Start with ${esc(d.games[0].name)}.` : 'New games are on the way.'}</p><div class="bt"><a class="tx" href="/games">See our games</a></div></div></div></section>`
    };
  },
  support(d) {
    const Q = [['The game will not start or keeps closing', 'Update the game on Google Play, then restart your phone. If it still happens, send us your phone model and Android version.'],
      ['How do I remove ads?', 'Open the game, go to Settings or the Shop, and tap Remove Ads. You pay once through Google Play. <a href="/remove-ads">See the steps</a>.'],
      ['I paid to remove ads, but they came back', 'Open the game with the same Google account and tap Restore Purchases. If that does not help, <a href="/contact">contact us</a> with your Google Play order number.'],
      ['How do I delete my game data?', 'Send us a message with the name of the game. Each game’s privacy policy, linked at the bottom of this page, explains what is stored and how to have it removed.'],
      ['Are the games on iPhone?', 'Our games are for Android at the moment.']];
    return {
      nav: '/support', title: 'Support', desc: 'Help with Devchazers games: ads, purchases, crashes and your data.',
      ld: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: Q.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) },
      main: top('Support', 'Quick answers first. If you are still stuck, write to us.') + `<section class="in faq">${Q.map(([q, a]) => `<details name="faq"><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</section><section class="help"><div class="in"><h2>Still need help?</h2><p>We usually reply within 24 hours.</p><div class="bt"><a class="b" href="/contact">Contact us</a></div></div></section>`
    };
  },
  contact(d) {
    const mail = d.settings.contact_email || EMAIL;
    return {
      nav: '/support', title: 'Contact', desc: 'Write to the Devchazers team about a game, a problem or an idea.',
      main: top('Contact', 'Tell us what is on your mind. We usually reply within 24 hours.') + `<section class="in cf"><form id="contact" data-mail="${esc(mail)}" novalidate><label for="c-topic">What is it about?</label><select id="c-topic" name="topic"><option value="support">A problem with a game</option><option value="feedback">Feedback or an idea</option><option value="contact">Something else</option></select>
<label for="c-name">Your name</label><input id="c-name" name="name" autocomplete="name" maxlength="80" required>
<label for="c-email">Your email</label><input id="c-email" name="email" type="email" autocomplete="email" maxlength="120" required>
<label for="c-msg">Message</label><textarea id="c-msg" name="message" rows="7" maxlength="4000" required></textarea>
<div class="hp" aria-hidden="true"><label for="c-web">Website</label><input id="c-web" name="website" tabindex="-1" autocomplete="off"></div>
<button class="b" type="submit">Send message</button><p class="msg" role="status" aria-live="polite"></p></form><aside><h2>Prefer email?</h2><p><a class="tx" href="mailto:${esc(mail)}">${esc(mail)}</a></p><p>For a game problem, tell us the game, your phone model and what happened just before.</p><p class="small">We use your name and email only to answer you.</p></aside></section>`
    };
  },
  'remove-ads'(d) {
    const l = d.games.filter(g => safeUrl(g.play_url));
    return {
      nav: '/support', title: 'Remove ads', desc: 'How to remove ads from Devchazers games with a one-time purchase through Google Play.',
      main: top('Remove ads', 'Pay once inside the game and play without ads.') + `<section class="in cf"><div class="prose"><ol><li>Open the game and tap <b>Settings</b> or the <b>Shop</b>.</li><li>Tap <b>Remove Ads</b> and pay through Google Play.</li><li>The ads go away straight away. You do not need an account.</li></ol><h2>New phone, or reinstalled the game?</h2><p>Open the game with the same Google account and tap <b>Restore Purchases</b>.</p><h2>Something went wrong?</h2><p><a href="/contact">Contact us</a> with your Google Play order number and we will help.</p></div><aside><h2>Open your game</h2>${l.length ? `<ul class="gl">${l.map(g => `<li>${icon(g)}<div><b>${esc(g.name)}</b><a class="tx" href="${esc(safeUrl(g.play_url))}" ${ext}>Open on Google Play</a></div></li>`).join('')}</ul>` : '<p>Games appear here once they are on Google Play.</p>'}</aside></section>`
    };
  },
  page(d) {
    const p = d.page;
    if (!p) return d.offline ? { ...VIEWS.missing(d), status: 503, main: top('One moment') + offline(d) } : VIEWS.missing(d);
    const twin = p.slug === 'terms-of-service' && d.pages.some(x => x.slug === 'terms');
    return { nav: '', title: p.seo_title || p.title, bare: !!p.seo_title, desc: p.seo_description || clip(strip(p.content), 155), canonical: twin ? '/terms' : undefined, main: `<article class="in art legal"><h1>${esc(p.title)}</h1><div class="prose">${prose(p.content)}</div></article>` };
  },
  missing() {
    return { status: 404, nav: '', title: 'Page not found', desc: 'This page does not exist.', noindex: true, main: '<section class="in lost"><h1>Out of bounds.</h1><p>This page does not exist, or it has moved.</p><div class="bt"><a class="b" href="/">Go to the homepage</a><a class="tx" href="/games">See our games</a></div></section>' };
  }
};

/* Returns { status, redirect } or { status, head, body, type } */
export function render(r, data) {
  if (r.type === 'moved') return { status: 301, redirect: r.to };
  const d = { ...EMPTY, offline: false, ...data }, v = (VIEWS[r.type] || VIEWS.missing)(d, r);
  const path = v.canonical || { home: '/', game: '/games/' + r.slug, article: '/news/' + r.slug, page: '/' + r.slug }[r.type] || '/' + r.type;
  const home = r.type === 'home', title = home || v.bare ? v.title : `${v.title} | Devchazers`, url = ORIGIN + (path === '/' ? '/' : path);
  const image = v.image || safeUrl(d.settings.og_image_url) || ORIGIN + '/img/share.jpg';
  const ld = v.ld || (home ? { '@context': 'https://schema.org', '@type': 'Organization', name: 'Devchazers', url: ORIGIN, logo: ORIGIN + '/img/brand/favicon-512.png', email: d.settings.contact_email || EMAIL } : null);
  const m = (k, n, c) => `<meta ${k}="${n}" content="${esc(c)}">`;
  const head = [`<title>${esc(title)}</title>`, m('name', 'description', v.desc), v.noindex ? m('name', 'robots', 'noindex') : `<link rel="canonical" href="${esc(url)}">`,
    m('property', 'og:type', v.type || 'website'), m('property', 'og:site_name', 'Devchazers'), m('property', 'og:title', title), m('property', 'og:description', v.desc), m('property', 'og:url', url), m('property', 'og:image', image), m('name', 'twitter:card', 'summary_large_image'),
    ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''].filter(Boolean).join('\n');
  return { status: v.status || 200, type: r.type, title, head, body: `${header(v.nav)}<main id="main" class="v-${r.type}" tabindex="-1">${v.main}</main>${footer(d)}` };
}
