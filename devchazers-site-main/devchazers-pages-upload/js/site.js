const CONFIG = {
  email: 'contact@devchazers.site',
  discord: '#', trailer: '#', heroImage: '',
  news: [
    { tag: 'Studio', emoji: '🚀', title: 'DevChazers is now live!', text: 'Welcome to our new home. Our first games are on the way.' },
    { tag: 'Design', emoji: '🎨', title: 'Behind the scenes of our next game', text: 'A peek at the art and ideas shaping what we build next.' }
  ]
};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const grads = ['linear-gradient(160deg,#2a2a2a,#050505)', 'linear-gradient(160deg,#3d3d3d,#0d0d0d)', 'linear-gradient(160deg,#1f1f1f,#050505)'];
let GAMES = [], SET = {}, PRIVACY_PAGES = [], activePrivacyKey = 'website';

$('#yr').textContent = new Date().getFullYear();
$$('.dt').forEach(e => e.textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));
if (CONFIG.discord && CONFIG.discord !== '#') $('#disc').href = CONFIG.discord; else $('#disc').style.display = 'none';
if (CONFIG.trailer && CONFIG.trailer !== '#') $('#trailer').href = CONFIG.trailer; else $('#trailer').style.display = 'none';
$('#ncs').innerHTML = CONFIG.news.map(n => `<div class="nc"><div class="im">${n.emoji}</div><div class="b"><span class="tag">${esc(n.tag)}</span><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p></div></div>`).join('');

const thumb = (g, i = 0) => (g.screenshots && g.screenshots[0]) ? `background-image:url('${esc(DC.img(g.screenshots[0].url))}')` : `background:${grads[i % 3]}`;
const iconHtml = (g, c = '') => g.icon_url ? `<img class="gico ${c}" src="${esc(DC.img(g.icon_url))}" alt="" loading="lazy">` : `<span class="gico ph ${c}">${esc((g.name || '?')[0])}</span>`;
const dlBtn = g => g.status === 'available' && g.apk_url ? `<a class="pill w" href="${esc(DC.apkHref(g.apk_url))}" target="_blank" rel="noopener">⬇ Download APK</a>` : `<span class="pill dis">Coming Soon</span>`;
const playBtn = g => g.play_url ? `<a class="pill" href="${esc(g.play_url)}" target="_blank" rel="noopener">Google Play</a>` : '';

function applySettings() {
  const email = SET.contact_email || CONFIG.email;
  $$('.em2').forEach(e => e.textContent = email);
  const cs = $('#c_s'); if (cs) cs.dataset.email = email;
  if (SET.about_text && $('#about_p')) $('#about_p').textContent = SET.about_text;
  if (SET.support_text && $('#sup_p')) $('#sup_p').textContent = SET.support_text;
  if (SET.footer_text) {
    const fp = document.querySelector('footer .muted');
    if (fp) fp.textContent = SET.footer_text;
  }
  if (SET.site_name) {
    $$('footer .footer-nova-logo b, .wm').forEach(e => { if (e) e.textContent = SET.site_name; });
  }
  if (SET.homepage_title) document.title = SET.homepage_title;
  const md = document.querySelector('meta[name="description"]');
  if (md && SET.homepage_description) md.setAttribute('content', SET.homepage_description);
  if (SET.favicon_url) {
    let link = document.querySelector('link[rel="icon"]');
    if (link) { link.href = SET.favicon_url; link.dataset.customFavicon = '1'; }
  }
  // Apply configured default theme (defaults to 'bw' — Black & White)
  if (window.DC_THEMES) {
    const themeId = SET.active_theme || window.DC_THEMES.DEFAULT_ID || 'bw';
    window.DC_THEMES.apply(themeId);
    renderThemes();
  }
  // section visibility
  const map = { show_about: '#about', show_games: '#games', show_news: '#news', show_support: '#support' };
  Object.entries(map).forEach(([k, sel]) => {
    const el = document.querySelector(sel);
    if (el) el.style.display = SET[k] === 'false' ? 'none' : '';
  });
  if (SET.social_discord && SET.social_discord !== '#') {
    const d = $('#disc'); if (d) { d.href = SET.social_discord; d.style.display = ''; }
  }
}

/* ---- Themes Tab ---- */
function renderThemes() {
  const grid = $('#themeGrid');
  if (!grid || !window.DC_THEMES) return;
  const activeId = window.DC_ACTIVE_THEME || window.DC_THEMES.DEFAULT_ID;
  grid.innerHTML = window.DC_THEMES.list.map(t => {
    const isOn = t.id === activeId;
    const prevBg = `radial-gradient(circle at 20% 20%,${t.vars['--hero-g1']},transparent 58%),radial-gradient(circle at 80% 80%,${t.vars['--hero-g2']},transparent 58%),${t.vars['--bg']}`;
    const mid = t.logoMode === 'bw'
      ? `<img src="logo/logo-bw-full.png" alt="DC DevChazers Black & White Logo">`
      : `<div class="tcard-mini-ui">
          <div class="tcard-mini-bar" style="background:${t.vars['--grad']}"></div>
          <div class="tcard-mini-row">
            <div class="tcard-mini-card" style="background:${t.vars['--card']};border-color:${t.vars['--bd']}"></div>
            <div class="tcard-mini-card" style="background:${t.vars['--card']};border-color:${t.vars['--primary']}66"></div>
          </div>
        </div>`;
    return `<article class="tcard${isOn ? ' active' : ''}" data-theme-id="${esc(t.id)}" tabindex="0" role="button" aria-pressed="${isOn}">
      <div class="tcard-prev" style="background:${prevBg}">
        <div class="tcard-prev-top">
          <div class="tcard-dots"><i style="background:${t.vars['--primary']}"></i><i style="background:${t.vars['--accent']}"></i><i style="background:${t.vars['--bd']}"></i></div>
          <span class="tcard-badge">${esc(isOn ? '✓ Active' : t.badge)}</span>
        </div>
        <div class="tcard-prev-mid">${mid}</div>
      </div>
      <div class="tcard-body">
        <div class="tcard-title"><h3>${esc(t.name)}</h3></div>
        <p>${esc(t.desc)}</p>
        <div class="tcard-foot">
          <div class="tcard-swatches">${t.swatches.map(c => `<i style="background:${c}"></i>`).join('')}</div>
          <span class="pill${isOn ? ' w' : ''}">${isOn ? 'Active' : 'Apply Theme'}</span>
        </div>
      </div>
    </article>`;
  }).join('');
}

const themeGridEl = $('#themeGrid');
if (themeGridEl) {
  const selectTheme = id => {
    if (!id || !window.DC_THEMES) return;
    window.DC_THEMES.apply(id);
    renderThemes();
  };
  themeGridEl.addEventListener('click', e => {
    const card = e.target.closest('[data-theme-id]');
    if (card) selectTheme(card.dataset.themeId);
  });
  themeGridEl.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      const card = e.target.closest('[data-theme-id]');
      if (card) { e.preventDefault(); selectTheme(card.dataset.themeId); }
    }
  });
}
const resetThemeBtn = $('#resetDefaultTheme');
if (resetThemeBtn) {
  resetThemeBtn.addEventListener('click', () => {
    if (window.DC_THEMES) {
      window.DC_THEMES.apply('bw');
      renderThemes();
    }
  });
}

/* ---- Privacy Policies Hub (/privacy-policies & #privacy-policies) ---- */
function isPrivacyPolicyPage(p) {
  if (!p) return false;
  if (p.is_privacy_policy === true) return true;
  const s = (p.slug || '').toLowerCase();
  const t = (p.title || '').toLowerCase();
  return s.includes('privacy') || t.includes('privacy');
}

function renderPrivacyHubPanel(key) {
  const panel = $('#phubPanel');
  const tabs = $('#phubTabs');
  if (!panel || !tabs) return;
  activePrivacyKey = key;
  $$('#phubTabs .phub-tab').forEach(b => {
    const on = b.dataset.pkey === key;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });

  const email = SET.contact_email || CONFIG.email;
  const origin = location.origin;

  if (key === 'website') {
    const tpl = $('#tpl-website-privacy');
    const html = tpl ? tpl.innerHTML : '<p>DevChazers website privacy policy.</p>';
    const updated = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    panel.innerHTML = `
      <div class="phub-meta">
        <div>
          <h2>Website Privacy Policy</h2>
          <div class="muted" style="font-size:12px;margin-top:4px">DevChazers Official Website · Last updated: ${esc(updated)}</div>
        </div>
        <div class="phub-url-bar">
          <span class="phub-url-code">${esc(origin)}/privacy-policies</span>
        </div>
      </div>
      <div class="phub-content">${html}</div>`;
    panel.querySelectorAll('.em2').forEach(e => e.textContent = email);
    return;
  }

  const p = PRIVACY_PAGES.find(x => x.slug === key);
  if (!p) {
    panel.innerHTML = '<div class="gempty">Select a privacy policy tab above to view it.</div>';
    return;
  }
  const directUrl = `${origin}/${p.slug}`;
  const updated = p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  panel.innerHTML = `
    <div class="phub-meta">
      <div>
        <h2>${esc(p.title)}</h2>
        ${updated ? `<div class="muted" style="font-size:12px;margin-top:4px">Last updated: ${esc(updated)}</div>` : ''}
      </div>
      <div class="phub-url-bar">
        <span class="phub-url-code">${esc(directUrl)}</span>
        <button type="button" class="pill" style="padding:6px 13px;font-size:12px" data-copy-url="${esc(directUrl)}">Copy URL</button>
        <a class="pill w" style="padding:6px 13px;font-size:12px" href="/${esc(p.slug)}">Open Direct Page ↗</a>
      </div>
    </div>
    <div class="phub-content">${p.content || '<p class="muted">No content yet.</p>'}</div>`;

  const cp = panel.querySelector('[data-copy-url]');
  if (cp) cp.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(cp.dataset.copyUrl);
      cp.textContent = 'Copied ✓';
      setTimeout(() => cp.textContent = 'Copy URL', 1800);
    } catch (_) { }
  });
}

async function renderPrivacyHub(preferredSlug) {
  const tabs = $('#phubTabs'), panel = $('#phubPanel');
  if (!tabs || !panel) return;
  panel.innerHTML = '<p class="muted">Loading privacy policies…</p>';
  try {
    const allPages = await DC.listPages(false);
    PRIVACY_PAGES = (allPages || []).filter(isPrivacyPolicyPage);
  } catch (e) {
    PRIVACY_PAGES = [];
  }
  const hasCustomWebsitePrivacy = PRIVACY_PAGES.some(p => p.slug === 'website-privacy-policy');
  const items = [];
  if (!hasCustomWebsitePrivacy) {
    items.push({ key: 'website', label: 'Website Privacy Policy' });
  }
  PRIVACY_PAGES.forEach(p => {
    items.push({ key: p.slug, label: p.title });
  });

  tabs.innerHTML = items.map(it =>
    `<button type="button" class="phub-tab" role="tab" data-pkey="${esc(it.key)}" aria-selected="false">${esc(it.label)}</button>`
  ).join('');

  tabs.onclick = e => {
    const b = e.target.closest('.phub-tab');
    if (b) renderPrivacyHubPanel(b.dataset.pkey);
  };

  const target = (preferredSlug && items.some(i => i.key === preferredSlug))
    ? preferredSlug
    : (items[0] ? items[0].key : 'website');
  renderPrivacyHubPanel(target);
}

/* ---- Games ---- */
function renderGames() {
  const box = $('#ggrid');
  if (!GAMES.length) { box.innerHTML = '<div class="gempty">No games published yet. New releases are coming soon.</div>'; }
  else box.innerHTML = GAMES.map((g, i) => `<article class="gcard"><a class="gimg" href="#game/${esc(g.slug)}" style="${thumb(g, i)}" aria-label="${esc(g.name)}">
    ${g.featured ? '<span class="feat">★ Featured</span>' : ''}<span class="st ${g.status === 'available' ? 'ok' : 'soon'}">${g.status === 'available' ? 'Available' : 'Coming Soon'}</span></a>
    <div class="gb"><div class="gt">${iconHtml(g)}<div><h3>${esc(g.name)}</h3><span class="tag">${esc(g.category)}</span></div></div>
    <p>${esc(g.short_desc)}</p><div class="row"><a class="pill" href="#game/${esc(g.slug)}">View Details</a>${dlBtn(g)}</div></div></article>`).join('');
  $('#strips').innerHTML = (GAMES.length ? GAMES : [{}, {}, {}]).slice(0, 4).map((g, i) => `<div class="strip" style="${thumb(g, i)}"></div>`).join('');
  $('#fgames').innerHTML = GAMES.length ? GAMES.map(g => `<li><a href="#game/${esc(g.slug)}">${esc(g.name)}</a></li>`).join('') : '<li><a href="#games">Coming soon</a></li>';
  $('#n1').dataset.n = GAMES.filter(g => g.status === 'available').length;
  $('#ra_sel').innerHTML = GAMES.length ? GAMES.map((g, i) => `<option value="${i}">${esc(g.name)}</option>`).join('') : '<option>Our games will appear here</option>';
  raShow(); countUp();
}
function raShow() { const g = GAMES[+$('#ra_sel').value]; $('#ra_out').innerHTML = g && g.play_url ? `<a class="pill w" href="${esc(g.play_url)}" target="_blank" rel="noopener">Open ${esc(g.name)} on Google Play</a>` : '<span class="muted">Available once the game is on Google Play.</span>'; }
$('#ra_sel').onchange = raShow;

/* ---- game page + gallery ---- */
let shots = [], cur = 0;
function showShot(i) {
  if (!shots.length) return; cur = (i + shots.length) % shots.length;
  const im = $('#gmain'); if (!im) return;
  im.classList.add('fade');
  setTimeout(() => { im.src = shots[cur]; im.classList.remove('fade'); }, 120);
  $$('#gthumbs img').forEach((t, k) => t.classList.toggle('on', k === cur));
  if ($('#lb').classList.contains('open')) $('#lbimg').src = shots[cur];
}
function renderGame(slug) {
  const g = GAMES.find(x => x.slug === slug), box = $('#gpage');
  if (!g) { box.innerHTML = '<a class="back" href="#games">← All games</a><div class="gempty">This game was not found or is not published.</div>'; return; }
  shots = (g.screenshots || []).map(s => DC.img(s.url)); cur = 0;
  const meta = [g.category, 'v' + g.version, g.release_date ? new Date(g.release_date).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) : ''].filter(Boolean).map(esc).join(' · ');
  box.innerHTML = `<a class="back" href="#games">← All games</a>
  <div class="ghead">${iconHtml(g, 'big')}<div><h1>${esc(g.name)}</h1><div class="muted">${meta}</div>
  <span class="st inl ${g.status === 'available' ? 'ok' : 'soon'}">${g.status === 'available' ? 'Available' : 'Coming Soon'}</span></div></div>
  ${shots.length ? `<div class="gal"><button class="nav l" id="gp" aria-label="Previous">‹</button><img id="gmain" src="${esc(shots[0])}" alt="${esc(g.name)} screenshot" tabindex="0"><button class="nav r" id="gn" aria-label="Next">›</button></div>
  <div class="thumbs" id="gthumbs">${shots.map((s, i) => `<img src="${esc(s)}" alt="" loading="lazy" class="${i ? '' : 'on'}" data-i="${i}">`).join('')}</div>` : ''}
  <h3>About this game</h3><p class="desc">${esc(g.full_desc || g.short_desc)}</p>
  <div class="row">${dlBtn(g)}${playBtn(g)}</div>
  <p class="muted" style="font-size:12px;margin-top:14px">APK files are hosted on Google Drive. Allow installs from your browser when your phone asks.</p>`;
  if (shots.length) {
    $('#gp').onclick = () => showShot(cur - 1); $('#gn').onclick = () => showShot(cur + 1);
    $('#gmain').onclick = () => { $('#lbimg').src = shots[cur]; $('#lb').classList.add('open'); };
    $('#gthumbs').onclick = e => { const t = e.target.closest('img'); if (t) showShot(+t.dataset.i); };
  }
}
$('#lbx').onclick = () => $('#lb').classList.remove('open');
$('#lbp').onclick = () => showShot(cur - 1); $('#lbn').onclick = () => showShot(cur + 1);
$('#lb').onclick = e => { if (e.target.id === 'lb') $('#lb').classList.remove('open'); };
addEventListener('keydown', e => {
  if (!$('#lb').classList.contains('open')) return;
  if (e.key === 'Escape') $('#lb').classList.remove('open'); if (e.key === 'ArrowLeft') showShot(cur - 1); if (e.key === 'ArrowRight') showShot(cur + 1);
});
let tx = 0; $('#lb').addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
$('#lb').addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) showShot(cur + (d < 0 ? 1 : -1)); });

/* ---- CMS page (IMPORTANT: /privacy-policy stays dedicated to Multiplayer Golf!) ---- */
async function renderCmsPage(slug) {
  const box = $('#cms_page');
  box.innerHTML = '<p class="muted">Loading…</p>';
  try {
    const p = await DC.getPageBySlug(slug, false);
    if (!p) {
      if (slug === 'terms') {
        $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-terms'));
        return;
      }
      box.innerHTML = '<a class="back" href="/">← Home</a><div class="gempty">This page is not available.</div>';
      return;
    }
    if (p.seo_title) document.title = p.seo_title;
    const md = document.querySelector('meta[name="description"]');
    if (md && p.seo_description) md.setAttribute('content', p.seo_description);
    const privBack = isPrivacyPolicyPage(p)
      ? '<a class="back" href="/#privacy-policies" style="margin-right:16px">← All Privacy Policies</a>'
      : '';
    box.innerHTML = `<div>${privBack}<a class="back" href="/">← Home</a></div><h1>${esc(p.title)}</h1><div class="cms-body">${p.content || ''}</div>`;
  } catch {
    box.innerHTML = '<a class="back" href="/">← Home</a><div class="gempty">Could not load this page.</div>';
  }
}

/* ---- contact ---- */
$('#c_s').onclick = () => {
  const n = $('#c_n').value.trim(), e = $('#c_e').value.trim(), m = $('#c_m').value.trim();
  if (!n || !m) return alert('Please fill in your name and message');
  location.href = 'mailto:' + $('#c_s').dataset.email + '?subject=' + encodeURIComponent('Message from ' + n) + '&body=' + encodeURIComponent(m + '\n\n' + n + ' (' + e + ')');
};

/* ---- discreet admin gate ---- */
const ak = $('#adminKey');
if (ak) ak.addEventListener('keydown', async e => {
  if (e.key !== 'Enter' || !ak.value) return;
  const pw = ak.value; ak.value = ''; ak.disabled = true;
  try {
    if (!DC.live) throw new Error('Supabase not configured');
    await DC.signIn(pw);
    if (await DC.isAdmin()) location.href = DC.root + 'admin/';
    else { await DC.signOut(); throw new Error('Not an admin'); }
  } catch (err) {
    ak.style.borderColor = '#ef6464'; ak.title = err.message;
    setTimeout(() => { ak.style.borderColor = 'transparent'; ak.title = ''; }, 1400);
  } finally { ak.disabled = false; }
});

/* ---- routing: path + hash ---- */
function currentRoute() {
  const path = (location.pathname || '/').replace(/\/+$/, '') || '/';
  const seg = path === '/' ? '' : path.slice(1).split('/')[0];
  const hash = (location.hash || '').slice(1);

  // If user clicked a hash route while on a sub-path (e.g. /privacy-policy -> #themes), honor the hash
  if (hash) {
    if (hash.startsWith('game/')) return { type: 'game', slug: decodeURIComponent(hash.slice(5)) };
    if (hash === 'themes') return { type: 'themes' };
    if (hash === 'privacy-policies') return { type: 'privacy-hub' };
    if (hash.startsWith('privacy-policies/')) return { type: 'privacy-hub', slug: decodeURIComponent(hash.slice(17)) };
    if (hash === 'privacy') return { type: 'cms', slug: 'privacy-policy' };
    if (hash === 'terms') return { type: 'cms', slug: 'terms' };
    if (['contact', 'remove-ads'].includes(hash)) return { type: 'builtin', page: hash };
    if (['home', 'about', 'games', 'support', 'news'].includes(hash)) return { type: 'home', hash };
  }

  // Direct path routes (e.g. /privacy-policy for Play Console, /privacy-policies for Hub, /themes)
  if (seg && !['admin', 'js', 'css', 'logo', 'games', 'functions'].includes(seg) && !seg.includes('.')) {
    if (seg === 'themes') return { type: 'themes' };
    if (seg === 'privacy-policies') return { type: 'privacy-hub' };
    if (['contact', 'remove-ads'].includes(seg)) return { type: 'builtin', page: seg };
    if (seg === 'privacy') return { type: 'cms', slug: 'privacy-policy' };
    // /privacy-policy & any other CMS slug load directly as CMS pages (Play Console safe!)
    return { type: 'cms', slug: seg };
  }

  return { type: 'home', hash: 'home' };
}

function updateActiveNav(r) {
  const links = $$('#hd nav a');
  links.forEach(a => {
    const h = (a.getAttribute('href') || '').slice(1);
    const active =
      (r.type === 'themes' && h === 'themes') ||
      (r.type === 'privacy-hub' && h === 'privacy-policies') ||
      (r.type === 'builtin' && h === r.page) ||
      (r.type === 'home' && h === r.hash);
    a.classList.toggle('active', active);
  });
}

function route() {
  const r = currentRoute();
  updateActiveNav(r);
  if (r.type === 'themes') {
    $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-themes'));
    renderThemes();
    scrollTo(0, 0);
  } else if (r.type === 'privacy-hub') {
    $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-privacy-hub'));
    renderPrivacyHub(r.slug);
    scrollTo(0, 0);
  } else if (r.type === 'cms') {
    $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-cms'));
    renderCmsPage(r.slug);
    scrollTo(0, 0);
  } else if (r.type === 'game') {
    $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-game'));
    renderGame(r.slug);
    scrollTo(0, 0);
  } else if (r.type === 'builtin') {
    $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + r.page));
    scrollTo(0, 0);
  } else {
    $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-home'));
    const h = r.hash || 'home';
    if (['about', 'games', 'support', 'news'].includes(h)) setTimeout(() => { const el = document.getElementById(h); if (el) el.scrollIntoView(); }, 30);
    else scrollTo(0, 0);
  }
  setTimeout(() => $$('.view.on .rv:not(.show)').forEach(e => io.observe(e)), 60);
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('show'); io.unobserve(e.target); } }), { threshold: .1 });
function countUp() { const b = $('#n1'), t = +b.dataset.n || 0; let n = 0; clearInterval(b._t); b.textContent = 0; if (!t) return; b._t = setInterval(() => { b.textContent = ++n; if (n >= t) clearInterval(b._t); }, 90); }
addEventListener('hashchange', route);
addEventListener('popstate', route);
addEventListener('scroll', () => $('#hd').classList.toggle('s', scrollY > 40));

(async function init() {
  if (window.DC_THEMES) window.DC_THEMES.apply('bw');
  renderThemes();
  $('#ggrid').innerHTML = '<div class="gempty">Loading games…</div>';
  try { [GAMES, SET] = await Promise.all([DC.listGames(false), DC.getSettings().catch(() => ({}))]); }
  catch (err) { $('#ggrid').innerHTML = '<div class="gempty">Could not load games right now. Please refresh in a moment.</div>'; GAMES = []; }
  applySettings();
  if (GAMES.length || ($('#ggrid').textContent || '').indexOf('Could not') < 0) renderGames();
  route();
})();
