/* Browser side of the public site: menus, feature tabs, gallery, contact form,
   notices from the admin panel, and the 3D scene. The server normally sends the
   finished page; if it could not, this file builds the page itself. */
import { route, load, render, esc, EMPTY } from './render.js';
import { SUPABASE } from './content.js';

const d = document, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Old addresses such as /#game/multiplayer-golf keep working. */
function oldHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (location.pathname !== '/' || !h) return '';
  const g = /^game\/([a-z0-9-]+)$/.exec(h);
  return g ? '/games/' + g[1] : { contact: '/contact', 'remove-ads': '/remove-ads', privacy: '/privacy-policy', terms: '/terms', games: '/games', about: '/studio', news: '/news', support: '/support' }[h] || '';
}

async function buildHere() {
  const r = route(location.pathname);
  let data = EMPTY;
  try { data = await load(r); } catch (e) { console.warn(e.message); }
  const out = render(r, data);
  if (out.redirect) { location.replace(out.redirect); return null; }
  if (data.offline && r.type === 'home') return data;
  d.title = out.title;
  $$('meta[name=description],meta[property],link[rel=canonical]').forEach(e => e.remove());
  d.head.insertAdjacentHTML('beforeend', out.head.replace(/<title>.*?<\/title>/, ''));
  $$('body>.skip,body>header,body>main,body>footer').forEach(e => e.remove());
  d.body.insertAdjacentHTML('afterbegin', out.body);
  return data;
}

/* -------------------------------------------------------------- interactions */
function menu() {
  const b = $('.mb'), n = $('#nav'); if (!b) return;
  const set = o => { n.classList.toggle('open', o); b.setAttribute('aria-expanded', o); b.textContent = o ? 'Close' : 'Menu'; };
  b.onclick = () => set(!n.classList.contains('open'));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && n.classList.contains('open')) { set(false); b.focus(); } });
  d.addEventListener('click', e => { if (!e.target.closest('header')) set(false); });
}
function tabs() {
  const T = $$('.tabs button'), S = $$('.big .scr'); if (!T.length) return;
  const go = (i, focus) => {
    T.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    S.forEach((s, k) => { s.classList.toggle('on', k === i); k === i ? s.removeAttribute('aria-hidden') : s.setAttribute('aria-hidden', 'true'); });
    if (focus) T[i].focus();
  };
  T.forEach((b, i) => {
    b.onclick = () => go(i);
    b.onkeydown = e => {
      const k = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: T.length - 1 }[e.key];
      if (k !== undefined) { e.preventDefault(); go((k + T.length) % T.length, true); }
    };
  });
}
function gallery() {
  const B = $$('[data-zoom]'); if (!B.length) return;
  const z = d.createElement('dialog'); z.id = 'zoom'; z.setAttribute('aria-label', 'Screenshot');
  z.innerHTML = '<img alt=""><button class="x" type="button">Close</button><button class="l" type="button">Previous</button><button class="r" type="button">Next</button>';
  d.body.append(z);
  let i = 0, x0 = 0;
  const show = n => { i = (n + B.length) % B.length; const s = $('img', B[i]), im = $('img', z); im.src = s.src; im.alt = s.alt; };
  B.forEach((b, k) => b.onclick = () => { show(k); z.showModal(); });
  $('.x', z).onclick = () => z.close(); $('.l', z).onclick = () => show(i - 1); $('.r', z).onclick = () => show(i + 1);
  z.onclick = e => { if (e.target === z) z.close(); };
  z.onkeydown = e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); };
  z.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  z.addEventListener('touchend', e => { const m = e.changedTouches[0].clientX - x0; if (Math.abs(m) > 50) show(i + (m < 0 ? 1 : -1)); });
  z.onclose = () => B[i].focus();
}
function contact() {
  const f = $('#contact'); if (!f) return;
  const out = $('.msg', f), btn = $('button', f), mail = f.dataset.mail;
  f.onsubmit = async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)); out.textContent = '';
    const bad = [['name', !v.name.trim(), 'Enter your name.'], ['email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()), 'Enter a valid email so we can answer you.'], ['message', v.message.trim().length < 5, 'Write a short message.']];
    bad.forEach(([k, b]) => f.elements[k].setAttribute('aria-invalid', b));
    const first = bad.find(b => b[1]);
    if (first) { out.textContent = first[2]; f.elements[first[0]].focus(); return; }
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(v) });
      const j = await r.json();
      if (!j.ok) throw Object.assign(new Error(j.error), { slow: r.status === 429 });
      f.reset(); out.textContent = 'Message sent. We usually reply within 24 hours.';
    } catch (err) {
      if (err.slow) out.textContent = err.message;
      else {
        const href = `mailto:${mail}?subject=${encodeURIComponent('Message from ' + v.name)}&body=${encodeURIComponent(v.message + '\n\n' + v.name + ' (' + v.email + ')')}`;
        out.innerHTML = `The message could not be sent from here. <a class="tx" href="${esc(href)}">Send it from your email app</a>`;
      }
    }
    btn.disabled = false; btn.textContent = 'Send message';
  };
}

/* ------------------------------ notices set in the admin panel (hq_ settings) */
function notices(s) {
  if (s.hq_maintenance_mode === 'true') {
    d.body.innerHTML = `<main class="maint"><div class="in"><img src="/img/brand/logo.svg" alt="Devchazers"><h1>We will be right back.</h1><p>${esc(s.hq_maintenance_message || 'We are doing a quick update. Check back in a few minutes.')}</p></div></main>`;
    return false;
  }
  const mem = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  const link = /^(https?:\/\/|\/(?!\/))/.test(s.hq_banner_link || '') ? s.hq_banner_link : '';
  if (s.hq_banner_enabled === 'true' && s.hq_banner_text && mem('dc_banner') !== s.hq_banner_text) {
    const n = d.createElement('div'); n.id = 'notice'; n.setAttribute('role', 'status');
    n.innerHTML = (link ? `<a href="${esc(link)}">${esc(s.hq_banner_text)}</a>` : `<span>${esc(s.hq_banner_text)}</span>`) + '<button type="button">Hide</button>';
    const wrap = d.createElement('div'); wrap.className = 'hasnotice'; wrap.append(...$$('body>header,body>main'));
    $('.skip').after(n, wrap);
    $('button', n).onclick = () => { mem('dc_banner', s.hq_banner_text); n.remove(); };
  }
  if (s.hq_popup_enabled === 'true' && Date.now() - (+mem('dc_popup_' + (s.hq_popup_title || '').slice(0, 24)) || 0) > 864e5) {
    const p = d.createElement('dialog'), img = /^https:/.test(s.hq_popup_image || '') ? `<img src="${esc(s.hq_popup_image)}" alt="">` : ''; p.id = 'pop';
    p.innerHTML = `${img}<div><h2>${esc(s.hq_popup_title || 'News from Devchazers')}</h2><p>${esc(s.hq_popup_body || '')}</p><button class="b" type="button">Close</button></div>`;
    d.body.append(p); p.showModal(); $('button', p).onclick = () => p.close();
    p.onclose = () => mem('dc_popup_' + (s.hq_popup_title || '').slice(0, 24), Date.now());
  }
  if (s.hq_download_counter === 'true') d.addEventListener('click', e => {
    const a = e.target.closest('[data-get]'); if (!a) return;
    fetch(SUPABASE.url + '/rest/v1/hq_download_events', { method: 'POST', keepalive: true, headers: { apikey: SUPABASE.anon, 'content-type': 'application/json', prefer: 'return=minimal' }, body: JSON.stringify({ game_slug: a.dataset.get, source: /play\.google/.test(a.href) ? 'play' : 'drive' }) }).catch(() => {});
  });
  return true;
}

/* ------------------------------------------------------------------ 3D world */
function world() {
  const host = $('#world'); if (!host) return;
  const picture = () => { if (host.firstElementChild) return; const i = new Image(); i.alt = ''; i.src = innerWidth > innerHeight ? '/img/world-wide.webp' : '/img/world-tall.webp'; host.append(i); };
  const c = navigator.connection || {};
  if (c.saveData || /2g/.test(c.effectiveType || '') || (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2) return picture();
  const start = () => import('/js/public/world.js').then(m => m.mount(host, { still, fallback: picture })).catch(() => { host.replaceChildren(); picture(); });
  const later = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 800 }) : setTimeout(start, 120));
  d.readyState === 'complete' ? later() : addEventListener('load', later, { once: true });
}

(async () => {
  const to = oldHash(); if (to) return location.replace(to);
  let settings;
  if (d.documentElement.dataset.ssr) settings = JSON.parse($('#dc-settings')?.textContent || '{}');
  else { const data = await buildHere(); if (!data) return; settings = data.settings; }
  if (!notices(settings)) return;
  menu(); tabs(); gallery(); contact(); world();
})();
