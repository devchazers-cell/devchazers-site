/* ============================================================================
   DevChazers Admin — shell
   • TAB REGISTRY  : every tab the panel can have (core tabs + the former HQ tabs)
   • TAB LIBRARY   : sidebar button "+ Add Tab" → click a tab → it appears in the panel
   • ROUTER        : #t/<core-tab>   or   #/<module-path>
   • MODULE LOADER : former-HQ tabs (admin/modules/*) are loaded the first time one is opened
   The list of added tabs is stored in Supabase (site_settings.admin_tabs) so it follows
   you to every device, with localStorage as an offline fallback.
   ========================================================================== */
(function () {
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------------------------------------------------------- icons */
  const IC = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    gamepad: '<path d="M6 11h4M8 9v4"/><circle cx="15" cy="12" r=".6"/><circle cx="18" cy="10" r=".6"/><path d="M17.3 5H6.7a4 4 0 00-3.9 3.1L1.5 15a3 3 0 005 2.3L8 16h8l1.5 1.3a3 3 0 005-2.3l-1.3-6.9A4 4 0 0017.3 5z"/>',
    file: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    palette: '<path d="M12 3a9 9 0 100 18c1.4 0 2-1 1.6-2.1-.5-1.3.2-2.4 1.6-2.4H17a4 4 0 004-4c0-5-4-9.5-9-9.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 01-3.4 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.5a6.5 6.5 0 013.5 5.5"/>',
    pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
    megaphone: '<path d="M3 11v2a1 1 0 001 1h2l5 4V6L6 10H4a1 1 0 00-1 1z"/><path d="M15 9a4 4 0 010 6M18 6a8 8 0 010 12"/>',
    life: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M5.6 5.6l3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/>',
    server: '<rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><path d="M6 6.5h.01M6 17.5h.01"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.4 3.8 5.6 3.8 9S14.5 18.6 12 21c-2.5-2.4-3.8-5.6-3.8-9S9.5 5.4 12 3z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    lang: '<path d="M4 5h9M8.5 3v2M6 5c.6 3.4 2.4 6 5 7.5M12 5c-.6 3.4-2.4 6-5 7.5"/><path d="M13 20l4-9 4 9M14.4 17h5.2"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12l4.5 4.5L19 7"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
    tag2: '<path d="M4 7h16M4 12h16M4 17h10"/>'
  };
  const icon = (n, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || IC.grid) + '</svg>';

  /* ------------------------------------------------------------- registry */
  /* kind 'core' → a built-in section (#t-<id>);  kind 'mod' → a former-HQ view (path)  */
  const REG = [
    // ---- core ----
    { id: 'dash', kind: 'core', label: 'Dashboard', icon: 'grid', group: 'Core', desc: 'Overview of games, pages and recent activity.', def: true, fixed: true },
    { id: 'games', kind: 'core', label: 'Games', icon: 'gamepad', group: 'Core', desc: 'Add / edit games: icon, screenshots, APK & Play links.', def: true },
    { id: 'pages', kind: 'core', label: 'Website Pages', icon: 'file', group: 'Core', desc: 'Create website pages (About, Terms, Support …) with a rich editor.', def: true },
    { id: 'media', kind: 'core', label: 'Media', icon: 'image', group: 'Core', desc: 'Upload images to Supabase Storage and copy their URLs.', def: true },
    { id: 'ads', kind: 'core', label: 'Ads', icon: 'tag', group: 'Core', desc: 'AdMob publisher ID and ads.txt / app-ads.txt.', def: true },
    { id: 'privacy', kind: 'core', label: 'Privacy Policies', icon: 'shield', group: 'Core', desc: 'One place for every privacy policy (each game + website). Add new ones any time.', def: true },
    { id: 'themes', kind: 'core', label: 'Themes', icon: 'palette', group: 'Core', desc: 'Switch the website theme (Black & White, Neon …) or create your own.', def: true },
    { id: 'seo', kind: 'core', label: 'SEO', icon: 'search', group: 'Core', desc: 'Homepage title, description, social image and robots.txt.' },
    { id: 'settings', kind: 'core', label: 'Site Settings', icon: 'gear', group: 'Core', desc: 'Website name, contact email, footer text, social links, sections.' },
    // ---- modules (formerly HQ) ----
    { id: '/downloads', kind: 'mod', label: 'Downloads', icon: 'download', group: 'Games & Content', desc: 'Download counts per game / source.', def: true },
    { id: '/games', kind: 'mod', label: 'Game Management', icon: 'gamepad', group: 'Games & Content', desc: 'Manage all games: status, featured, publish, bulk actions.', def: true },
    { id: '/media', kind: 'mod', label: 'Media Library (advanced)', icon: 'image', group: 'Games & Content', desc: 'Grid media manager with banners and bulk tools.' },
    { id: '/announcements', kind: 'mod', label: 'Announcements', icon: 'megaphone', group: 'Games & Content', desc: 'Create announcements for the site.' },
    { id: '/blog', kind: 'mod', label: 'Blog Manager', icon: 'pen', group: 'Games & Content', desc: 'Write and manage blog articles.' },
    { id: '/support', kind: 'mod', label: 'Contact & Support', icon: 'life', group: 'Games & Content', desc: 'Contact messages and support settings.' },
    { id: '/ads', kind: 'mod', label: 'Advertisement Manager', icon: 'tag', group: 'Games & Content', desc: 'Ad placements overview and ads.txt checks.' },
    { id: '/settings', kind: 'mod', label: 'Website Settings (advanced)', icon: 'gear', group: 'Games & Content', desc: 'Banner, popup, maintenance mode and download counter.' },
    { id: '/overview', kind: 'mod', label: 'Overview (advanced)', icon: 'grid', group: 'Insights', desc: 'Big-picture overview of social, content and health.' },
    { id: '/analytics', kind: 'mod', label: 'Website Analytics', icon: 'chart', group: 'Insights', desc: 'Visitors and traffic.' },
    { id: '/notifications', kind: 'mod', label: 'Notifications', icon: 'bell', group: 'Insights', desc: 'Things that need your attention.' },
    { id: '/system', kind: 'mod', label: 'System Status', icon: 'server', group: 'Insights', desc: 'Supabase, server functions and keys status.' },
    { id: '/ai', kind: 'mod', label: 'AI Assistant', icon: 'sparkles', group: 'AI', desc: 'Chat with your AI website manager.' },
    { id: '/ai/activity', kind: 'mod', label: 'Live Activity', icon: 'activity', group: 'AI', desc: 'What the AI did and what waits for approval.' },
    { id: '/social/accounts', kind: 'mod', label: 'Social Accounts', icon: 'users', group: 'Social Media', desc: 'Connect social accounts.' },
    { id: '/social/composer', kind: 'mod', label: 'Post Composer', icon: 'pen', group: 'Social Media', desc: 'Write and publish posts.' },
    { id: '/social/seo', kind: 'mod', label: 'AI SEO Studio', icon: 'sparkles', group: 'Social Media', desc: 'AI titles, descriptions and tags.' },
    { id: '/social/studio', kind: 'mod', label: 'Multi-Channel Studio', icon: 'video', group: 'Social Media', desc: 'Prepare one video for many channels.' },
    { id: '/social/languages', kind: 'mod', label: 'Languages', icon: 'lang', group: 'Social Media', desc: 'Multi-language translations.' },
    { id: '/channels', kind: 'mod', label: 'Channel Network', icon: 'globe', group: 'Social Media', desc: 'All your channels in one list.' },
    { id: '/social/scheduler', kind: 'mod', label: 'Scheduler', icon: 'calendar', group: 'Social Media', desc: 'Scheduled posts calendar.' },
    { id: '/social/history', kind: 'mod', label: 'Publishing History', icon: 'clock', group: 'Social Media', desc: 'What was published, when.' },
    { id: '/social/analytics', kind: 'mod', label: 'Social Analytics', icon: 'chart', group: 'Social Media', desc: 'Social performance numbers.' },
    { id: '/revenue', kind: 'mod', label: 'Revenue', icon: 'chart', group: 'Company', desc: 'Track income.' },
    { id: '/research', kind: 'mod', label: 'Market Research', icon: 'eye', group: 'Company', desc: 'Competitors and market notes.' },
    { id: '/costs', kind: 'mod', label: 'Cost & Budget', icon: 'tag', group: 'Company', desc: 'Costs and budget planning.' }
  ];
  const BYID = Object.fromEntries(REG.map(t => [t.id, t]));
  const DEFAULTS = REG.filter(t => t.def).map(t => t.id);
  const GROUPS = ['Core', 'Games & Content', 'Insights', 'AI', 'Social Media', 'Company'];
  const hashOf = id => BYID[id] && BYID[id].kind === 'mod' ? '#' + id : '#t/' + id;

  /* ---------------------------------------------------------------- state */
  const A = window.ADMIN = {
    reg: REG, byId: BYID, icon, esc,
    enabled: DEFAULTS.slice(), current: 'dash', hooks: {}, ready: false,
    toast(m, err) {
      const t = q('#toast'); if (!t) return;
      t.textContent = m; t.className = 'toast on' + (err ? ' err' : '');
      clearTimeout(t._t); t._t = setTimeout(() => t.className = 'toast', 3400);
    },
    confirm(msg, okLabel) {
      return new Promise(r => {
        q('#confmsg').textContent = msg; q('#cyes').textContent = okLabel || 'Confirm'; q('#conf').hidden = false;
        q('#cyes').onclick = () => { q('#conf').hidden = true; r(true); };
        q('#cno').onclick = () => { q('#conf').hidden = true; r(false); };
      });
    }
  };

  /* --------------------------------------------------------- persistence */
  const LS = 'dc_admin_tabs_v1';
  function sanitize(list) {
    const seen = new Set(), out = [];
    (Array.isArray(list) ? list : []).forEach(id => { if (BYID[id] && !seen.has(id)) { seen.add(id); out.push(id); } });
    if (!seen.has('dash')) out.unshift('dash');
    return out;
  }
  async function loadTabs() {
    let list = null;
    try {
      const s = await DC.getSettings();
      if (s && s.admin_tabs) list = JSON.parse(s.admin_tabs);
    } catch (e) { /* offline → fallback */ }
    if (!list) { try { list = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { } }
    A.enabled = sanitize(list || DEFAULTS);
  }
  let saveT = null;
  function saveTabs() {
    try { localStorage.setItem(LS, JSON.stringify(A.enabled)); } catch (e) { }
    clearTimeout(saveT);
    saveT = setTimeout(async () => {
      try { await DC.saveSettings({ admin_tabs: JSON.stringify(A.enabled) }); }
      catch (e) { A.toast('Tab list saved on this device only (' + DC.friendly(e) + ')', true); }
    }, 350);
  }

  /* ------------------------------------------------------------------ nav */
  function renderNav() {
    const nav = q('#tabs');
    nav.innerHTML = A.enabled.map(id => {
      const t = BYID[id]; if (!t) return '';
      return '<div class="ni' + (A.current === id ? ' on' : '') + '" data-id="' + esc(id) + '">' +
        '<a href="' + hashOf(id) + '" class="nl">' + icon(t.icon) + '<span>' + esc(t.label) + '</span></a>' +
        (t.fixed ? '' : '<button type="button" class="nx" data-rm="' + esc(id) + '" title="Remove this tab from the panel" aria-label="Remove ' + esc(t.label) + '">' + icon('x') + '</button>') +
        '</div>';
    }).join('');
  }
  q('#tabs').addEventListener('click', async e => {
    const rm = e.target.closest('[data-rm]');
    if (rm) {
      e.preventDefault();
      const id = rm.dataset.rm, t = BYID[id];
      if (!(await A.confirm('Remove “' + t.label + '” from the panel? Nothing is deleted — you can add it back from “Add Tab”.', 'Remove tab'))) return;
      A.enabled = A.enabled.filter(x => x !== id); saveTabs(); renderNav(); renderLib();
      if (A.current === id) A.show('dash');
      A.toast('Tab removed');
      return;
    }
    if (e.target.closest('a.nl')) q('#side').classList.remove('open');
  });

  /* -------------------------------------------------------------- library */
  function renderLib() {
    const term = (q('#libq').value || '').trim().toLowerCase();
    const html = GROUPS.map(g => {
      const items = REG.filter(t => t.group === g && (!term || (t.label + ' ' + t.desc + ' ' + g).toLowerCase().includes(term)));
      if (!items.length) return '';
      return '<div class="lg"><h4>' + esc(g) + '</h4>' + items.map(t => {
        const on = A.enabled.includes(t.id);
        return '<div class="li' + (on ? ' added' : '') + '" data-id="' + esc(t.id) + '"><div class="lic">' + icon(t.icon) + '</div>' +
          '<div class="lit"><b>' + esc(t.label) + '</b><span>' + esc(t.desc) + '</span></div>' +
          (on ? '<button type="button" class="btn sm" data-open="' + esc(t.id) + '">Open</button>' : '<button type="button" class="btn sm pri" data-add="' + esc(t.id) + '">' + icon('plus') + ' Add</button>') +
          '</div>';
      }).join('') + '</div>';
    }).join('');
    q('#liblist').innerHTML = html || '<div class="empty">No tab matches your search.</div>';
    q('#libcount').textContent = A.enabled.length + ' of ' + REG.length + ' tabs added';
  }
  function openLib() { q('#lib').hidden = false; document.body.classList.add('lock'); renderLib(); setTimeout(() => q('#libq').focus(), 50); }
  function closeLib() { q('#lib').hidden = true; document.body.classList.remove('lock'); }
  q('#btnLib').onclick = openLib;
  q('#libx').onclick = closeLib;
  q('#lib').addEventListener('click', e => { if (e.target.id === 'lib') closeLib(); });
  q('#libq').oninput = renderLib;
  q('#libreset').onclick = async () => {
    if (!(await A.confirm('Reset the panel to the default tabs?', 'Reset'))) return;
    A.enabled = DEFAULTS.slice(); saveTabs(); renderNav(); renderLib(); A.toast('Default tabs restored');
  };
  q('#liblist').addEventListener('click', e => {
    const add = e.target.closest('[data-add]'), open = e.target.closest('[data-open]');
    if (add) {
      const id = add.dataset.add;
      if (!A.enabled.includes(id)) { A.enabled.push(id); saveTabs(); renderNav(); renderLib(); A.toast('“' + BYID[id].label + '” added to the panel'); }
      closeLib(); A.show(id);
    }
    if (open) { closeLib(); A.show(open.dataset.open); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !q('#lib').hidden) closeLib(); });

  /* --------------------------------------------------------------- router */
  const MODULE_FILES = ['hq-session.js', 'hq-data.js', 'hq-core.js', 'hq-api.js', 'hq-views-home.js', 'hq-views-social.js', 'hq-views-schedule.js', 'hq-views-studio.js',
    'hq-views-content.js', 'hq-views-insights.js', 'hq-views-company.js', 'hq-views-stats.js', 'hq-views-ops.js', 'hq-views-ai.js', 'hq-bridge.js'];
  const MOD_V = '20261204';
  let modPromise = null;
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.body.appendChild(s); });
  }
  function loadModules() {
    if (modPromise) return modPromise;
    modPromise = (async () => {
      if (!document.getElementById('modcss')) {
        const l = document.createElement('link'); l.id = 'modcss'; l.rel = 'stylesheet'; l.href = 'modules/modules.css?v=' + MOD_V; document.head.appendChild(l);
      }
      for (const f of MODULE_FILES) await loadScript('modules/' + f + '?v=' + MOD_V);
      await window.HQ.init(A.email || '');
    })().catch(e => { modPromise = null; throw e; });
    return modPromise;
  }

  function sections(activeSel) {
    qa('.tab').forEach(s => s.classList.toggle('on', s.id === activeSel));
  }
  async function renderCurrent() {
    const id = A.current, t = BYID[id];
    if (!t) return;
    if (t.kind === 'mod') {
      sections('t-mod');
      const host = q('#hqhost');
      /* a fresh node each render so listeners from the previous view are dropped */
      const fresh = document.createElement('div'); fresh.id = 'hqhost'; fresh.className = 'hq-main';
      if (host.dataset.path === id) Object.keys(host).forEach(k => { if (k.charAt(0) === '_') fresh[k] = host[k]; });
      fresh.dataset.path = id; fresh.innerHTML = '<div class="loading"><i></i> Loading ' + esc(t.label) + '…</div>';
      host.replaceWith(fresh);
      try { await loadModules(); await window.HQ.mount(id, fresh, new URLSearchParams()); }
      catch (e) { fresh.innerHTML = '<div class="empty">Could not load this tab: ' + esc(e.message) + '<br><br><button type="button" class="btn" id="modretry">Try again</button></div>'; const b = fresh.querySelector('#modretry'); if (b) b.onclick = () => renderCurrent(); }
      return;
    }
    sections('t-' + id);
    const h = A.hooks[id]; if (h && h.show) { try { await h.show(); } catch (e) { A.toast(e.message || String(e), true); } }
  }
  A.renderCurrent = renderCurrent;

  function notAdded(id) {
    const t = BYID[id];
    sections('t-missing');
    q('#t-missing').innerHTML = '<div class="empty big"><div class="bigic">' + icon(t.icon) + '</div><h3>' + esc(t.label) + '</h3><p>' + esc(t.desc) + '</p>' +
      '<p class="hint">This tab is not added to your panel yet.</p><button type="button" class="btn pri" id="addnow">' + icon('plus') + ' Add this tab</button></div>';
    q('#addnow').onclick = () => { A.enabled.push(id); saveTabs(); renderNav(); A.show(id); A.toast('Tab added'); };
  }

  A.show = function (id, opts) {
    if (!BYID[id]) id = 'dash';
    A.current = id;
    q('#side').classList.remove('open');
    const want = hashOf(id);
    if (location.hash !== want) location.hash = want;
    renderNav();
    q('#crumb').textContent = BYID[id].label;
    document.title = BYID[id].label + ' · DevChazers Admin';
    if (!A.enabled.includes(id)) { notAdded(id); return; }
    scrollTo(0, 0);
    return renderCurrent();
  };
  function fromHash() {
    const h = (location.hash || '').replace(/^#/, '');
    if (!h) return 'dash';
    const qi = h.indexOf('?'), p = qi < 0 ? h : h.slice(0, qi);
    if (p.startsWith('t/')) return BYID[p.slice(2)] && BYID[p.slice(2)].kind === 'core' ? p.slice(2) : 'dash';
    if (p.startsWith('/')) return BYID[p] ? p : 'dash';
    return 'dash';
  }
  addEventListener('hashchange', () => { if (!A.ready) return; const id = fromHash(); if (id !== A.current) A.show(id); });

  /* ------------------------------------------------------------------ init */
  A.init = async function (email) {
    A.email = email || '';
    await loadTabs();
    A.ready = true;
    renderNav(); renderLib();
    for (const k of Object.keys(A.hooks)) { const h = A.hooks[k]; if (h && h.init) { try { await h.init(); } catch (e) { console.warn('[admin] init', k, e); } } }
    await A.show(fromHash());
  };
})();
