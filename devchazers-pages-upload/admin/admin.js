/* ============================================================================
   DevChazers Unified Admin Panel
   Combines Classic CMS + Upgraded Dashboard + Themes + Privacy Policy Hub +
   Downloads + On-demand HQ Module Library in one single login & workspace.
   ========================================================================== */
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const OK = ['image/png', 'image/jpeg', 'image/webp'], ICON_MAX = 1 << 20, SHOT_MAX = 3 << 20, MEDIA_MAX = 5 << 20, MAX_SHOTS = 10;

  let games = [], pages = [], media = [], settings = {};
  let editingGame = null, editingPage = null;
  let icon = null, shots = [], removedPaths = [];
  let pageFilter = 'all';
  let currentTab = 'dash';
  let addedTabs = [];
  let lastHqPath = null;

  /* ------------------------------------------------------------- tab catalog */
  const DEFAULT_TABS = [
    { id: 'dash', label: 'Dashboard', icon: 'grid' },
    { id: 'games', label: 'Games', icon: 'gamepad', countKey: 'games' },
    { id: 'pages', label: 'Pages', icon: 'pen', countKey: 'pages' },
    { id: 'media', label: 'Media', icon: 'image', countKey: 'media' },
    { id: 'ads', label: 'Ads', icon: 'tag' },
    { id: 'hq:/downloads', label: 'Downloads', icon: 'download' },
    { id: 'themes', label: 'Themes', icon: 'sparkles' }
  ];

  const OPTIONAL_MODULES = [
    /* Website & Core */
    { id: 'seo', cat: 'Website & Core', label: 'SEO', icon: 'search', desc: 'Homepage meta title, description, OG image, robots.txt & sitemap.' },
    { id: 'settings', cat: 'Website & Core', label: 'Website Settings', icon: 'gear', desc: 'Site name, contact email, About/Support text, social links & sections.' },
    { id: 'hq:/settings', cat: 'Website & Core', label: 'Site Controls (HQ)', icon: 'shield', desc: 'Live announcement banner, maintenance mode, popup & download counter.' },
    { id: 'hq:/analytics', cat: 'Website & Core', label: 'Website Analytics', icon: 'chart', desc: 'Visitor snapshots, traffic sources, devices & country stats.' },
    { id: 'hq:/announcements', cat: 'Website & Core', label: 'Announcements', icon: 'megaphone', desc: 'Manage studio announcements & release notices.' },
    { id: 'hq:/blog', cat: 'Website & Core', label: 'Blog Manager', icon: 'pen', desc: 'Draft and organize studio blog articles & devlogs.' },
    { id: 'hq:/support', cat: 'Website & Core', label: 'Contact & Support', icon: 'life', desc: 'Inbox for player support requests & contact messages.' },
    { id: 'hq:/system', cat: 'Website & Core', label: 'System Status', icon: 'server', desc: 'Supabase table probes, storage buckets & backend health.' },

    /* AI & Overview */
    { id: 'hq:/overview', cat: 'AI & Overview (HQ)', label: 'HQ Overview', icon: 'grid', desc: 'Studio-wide command overview across games, social & ops.' },
    { id: 'hq:/ai', cat: 'AI & Overview (HQ)', label: 'AI Assistant', icon: 'sparkles', desc: 'AI Website Manager chat, memory & action approvals.' },
    { id: 'hq:/ai/activity', cat: 'AI & Overview (HQ)', label: 'AI Live Activity', icon: 'activity', desc: 'Real-time AI action logs & pending approvals.' },
    { id: 'hq:/notifications', cat: 'AI & Overview (HQ)', label: 'Notifications', icon: 'bell', desc: 'Studio alerts, reminders & pending tasks.' },

    /* Social Media & Channels */
    { id: 'hq:/social/accounts', cat: 'Social Media & Channels (HQ)', label: 'Social Accounts', icon: 'users', desc: 'Connect & manage YouTube, Instagram, TikTok, X & more.' },
    { id: 'hq:/social/composer', cat: 'Social Media & Channels (HQ)', label: 'Post Composer', icon: 'send', desc: 'Create multi-platform social posts with live previews.' },
    { id: 'hq:/social/seo', cat: 'Social Media & Channels (HQ)', label: 'AI SEO Studio', icon: 'sparkles', desc: 'Generate titles, tags, hashtags & captions for videos.' },
    { id: 'hq:/social/studio', cat: 'Social Media & Channels (HQ)', label: 'Multi-Channel Studio', icon: 'play', desc: 'Batch upload & coordinate across your channel network.' },
    { id: 'hq:/social/languages', cat: 'Social Media & Channels (HQ)', label: 'Languages', icon: 'lang', desc: 'Translate & localize game store listings & posts.' },
    { id: 'hq:/channels', cat: 'Social Media & Channels (HQ)', label: 'Channel Network', icon: 'globe', desc: 'Organize multiple brand & game channels.' },
    { id: 'hq:/social/scheduler', cat: 'Social Media & Channels (HQ)', label: 'Scheduler', icon: 'calendar', desc: 'Calendar view for scheduled social publications.' },
    { id: 'hq:/social/history', cat: 'Social Media & Channels (HQ)', label: 'Publishing History', icon: 'clock', desc: 'Past published & failed posts log.' },
    { id: 'hq:/social/analytics', cat: 'Social Media & Channels (HQ)', label: 'Social Analytics', icon: 'chart', desc: 'Engagement & reach metrics across platforms.' },

    /* Company & Advanced */
    { id: 'hq:/revenue', cat: 'Company & Advanced (HQ)', label: 'Revenue', icon: 'chart', desc: 'Track AdMob, IAP & sponsorship revenue streams.' },
    { id: 'hq:/research', cat: 'Company & Advanced (HQ)', label: 'Market Research', icon: 'eye', desc: 'Track competitor games & market opportunities.' },
    { id: 'hq:/costs', cat: 'Company & Advanced (HQ)', label: 'Cost & Budget', icon: 'tag', desc: 'Studio expenses, tools & budget tracking.' },
    { id: 'hq:/games', cat: 'Company & Advanced (HQ)', label: 'HQ Game Pipeline', icon: 'gamepad', desc: '7-stage release pipeline view for your games.' },
    { id: 'hq:/ads', cat: 'Company & Advanced (HQ)', label: 'HQ Ads Overview', icon: 'tag', desc: 'Extended ad placements & diagnostics overview.' }
  ];

  const ALL_TABS = DEFAULT_TABS.concat(OPTIONAL_MODULES);
  const findTabDef = id => ALL_TABS.find(t => t.id === id);

  /* ---------------------------------------------------------------- helpers */
  function toast(m, err) {
    const t = $('#toast'); if (!t) return;
    t.textContent = m;
    t.className = 'toast on' + (err ? ' err' : '');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.className = 'toast', err ? 4400 : 3200);
  }
  function confirmBox(msg) {
    return new Promise(r => {
      $('#confmsg').textContent = msg; $('#conf').hidden = false;
      $('#cyes').onclick = () => { $('#conf').hidden = true; r(true); };
      $('#cno').onclick = () => { $('#conf').hidden = true; r(false); };
    });
  }
  const slugify = s => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  const httpUrl = (u, host) => { try { const x = new URL(u); return x.protocol === 'https:' && (!host || host.test(x.hostname)); } catch { return false; } };
  const isPrivacyPage = p => !!(p && (p.is_privacy_policy === true || /privacy/i.test(p.slug || '') || /privacy/i.test(p.title || '')));
  const navIcon = name => (window.HQ && HQ.icon) ? HQ.icon(name) : '';

  /* ------------------------------------------------------ unified HQ bridge */
  function initHqBridge() {
    if (!window.HQ) return;
    const HQ = window.HQ, D = window.HQData;
    const safe = fn => (HQ.session && HQ.session.withAuth) ? HQ.session.withAuth(fn) : fn();
    const hqCache = { games: null, media: null, activity: null, settings: null };
    HQ.state = { session: false, user: '', live: !!DC.live, gamesOk: true, mediaOk: true, gamesErr: '', mediaErr: '' };

    HQ.ensureGames = async force => {
      if (!hqCache.games || force) {
        try { hqCache.games = await safe(() => DC.listGames(true)); games = hqCache.games; HQ.state.gamesOk = true; HQ.state.gamesErr = ''; }
        catch (e) { hqCache.games = games || []; HQ.state.gamesOk = false; HQ.state.gamesErr = HQ.friendlyError ? HQ.friendlyError(e) : String(e.message || e); }
      }
      return hqCache.games;
    };
    HQ.ensureMedia = async force => {
      if (!hqCache.media || force || HQ.state.mediaOk === false) {
        try { hqCache.media = await safe(() => DC.listMedia()); media = hqCache.media; HQ.state.mediaOk = true; HQ.state.mediaErr = ''; }
        catch (e) { hqCache.media = media || []; HQ.state.mediaOk = false; HQ.state.mediaErr = HQ.friendlyError ? HQ.friendlyError(e) : String(e.message || e); }
      }
      return hqCache.media;
    };
    HQ.ensureActivity = async force => {
      if (!hqCache.activity || force) {
        try { hqCache.activity = await safe(() => DC.listActivity(25)); } catch { hqCache.activity = []; }
      }
      return hqCache.activity;
    };
    HQ.ensureSettings = async force => {
      if (!hqCache.settings || force) {
        try { hqCache.settings = await safe(() => DC.getSettings()); settings = hqCache.settings; } catch { hqCache.settings = settings || {}; }
      }
      return hqCache.settings || {};
    };
    HQ.go = path => {
      if (!path) return;
      const tabId = path.startsWith('/') ? 'hq:' + path : path;
      if (OPTIONAL_MODULES.some(m => m.id === tabId) && !addedTabs.includes(tabId)) {
        addModule(tabId, true);
      }
      openTab(tabId);
    };
    HQ.reload = force => {
      if (force) {
        hqCache.games = hqCache.media = hqCache.activity = hqCache.settings = null;
        if (D && D.resetProbes) D.resetProbes();
      }
      if (currentTab.startsWith('hq:')) renderHqView(currentTab.slice(3));
      else reloadDash();
    };
  }
  initHqBridge();

  /* Intercept internal HQ view links so everything stays inside /admin/ */
  const hqHostSection = $('#t-hq-view');
  if (hqHostSection) {
    hqHostSection.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (href.startsWith('#/')) {
        e.preventDefault();
        const path = href.slice(1).split('?')[0];
        const target = 'hq:' + path;
        if (OPTIONAL_MODULES.some(m => m.id === target) && !addedTabs.includes(target)) addModule(target, true);
        openTab(target);
        return;
      }
      if (href.includes('?tab=')) {
        e.preventDefault();
        const m = /[?&]tab=([a-z0-9_-]+)/i.exec(href);
        if (m) {
          const target = m[1];
          if (OPTIONAL_MODULES.some(x => x.id === target) && !addedTabs.includes(target)) addModule(target, true);
          openTab(target);
        }
      }
    });
  }

  /* --------------------------------------------------------------- sidebar */
  function loadAddedTabs(s) {
    let fromSettings = null;
    try {
      if (s && s.admin_enabled_tabs) {
        const parsed = JSON.parse(s.admin_enabled_tabs);
        if (Array.isArray(parsed)) fromSettings = parsed;
      }
    } catch { }
    let fromLocal = [];
    try {
      const raw = localStorage.getItem('dc_admin_added_tabs');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) fromLocal = parsed;
      }
    } catch { }
    const validIds = new Set(OPTIONAL_MODULES.map(m => m.id));
    const merged = (fromSettings !== null ? fromSettings : fromLocal).filter(id => validIds.has(id));
    addedTabs = [...new Set(merged)];
    renderSidebar();
  }

  async function persistAddedTabs() {
    try { localStorage.setItem('dc_admin_added_tabs', JSON.stringify(addedTabs)); } catch { }
    try { await DC.saveSettings({ admin_enabled_tabs: JSON.stringify(addedTabs) }); } catch { /* non-fatal */ }
  }

  function addModule(id, silent) {
    if (!OPTIONAL_MODULES.some(m => m.id === id)) return;
    if (!addedTabs.includes(id)) {
      addedTabs.push(id);
      renderSidebar();
      renderModuleDrawer();
      persistAddedTabs();
      if (!silent) {
        const def = findTabDef(id);
        toast(`Added "${def ? def.label : id}" to Admin Panel`);
      }
    }
  }

  function removeModule(id) {
    const idx = addedTabs.indexOf(id);
    if (idx < 0) return;
    addedTabs.splice(idx, 1);
    const def = findTabDef(id);
    if (currentTab === id) openTab('dash');
    renderSidebar();
    renderModuleDrawer();
    persistAddedTabs();
    toast(`Hidden "${def ? def.label : id}" (still available in + Add Tabs)`);
  }

  function getCountFor(key) {
    if (key === 'games') return games.length;
    if (key === 'pages') return pages.length;
    if (key === 'media') return media.length;
    return 0;
  }

  function renderSidebar() {
    const mainNav = $('#tabs');
    if (mainNav) {
      mainNav.innerHTML = DEFAULT_TABS.map(t => {
        const c = t.countKey ? getCountFor(t.countKey) : 0;
        return `<div class="nav-row">
          <button type="button" class="nav-btn${currentTab === t.id ? ' on' : ''}" data-t="${esc(t.id)}">
            ${navIcon(t.icon)}<span>${esc(t.label)}</span>${c ? `<span class="cnt">${c}</span>` : ''}
          </button>
        </div>`;
      }).join('');
    }

    const wrap = $('#customTabsWrap'), customNav = $('#customTabs');
    if (wrap && customNav) {
      wrap.hidden = addedTabs.length === 0;
      $('#addedCount').textContent = addedTabs.length;
      customNav.innerHTML = addedTabs.map(id => {
        const t = findTabDef(id);
        if (!t) return '';
        return `<div class="nav-row">
          <button type="button" class="nav-btn${currentTab === t.id ? ' on' : ''}" data-t="${esc(t.id)}">
            ${navIcon(t.icon)}<span>${esc(t.label)}</span>
          </button>
          <button type="button" class="nav-rm" data-rm="${esc(t.id)}" title="Hide from sidebar">×</button>
        </div>`;
      }).join('');
    }

    const avail = OPTIONAL_MODULES.length - addedTabs.length;
    const availEl = $('#availCount');
    if (availEl) availEl.textContent = avail > 0 ? `+${avail}` : 'All';
  }

  function renderModuleDrawer() {
    const host = $('#modList');
    if (!host) return;
    const q = ($('#modSearch').value || '').trim().toLowerCase();
    const list = OPTIONAL_MODULES.filter(m => !q || (m.label + ' ' + m.desc + ' ' + m.cat).toLowerCase().includes(q));
    if (!list.length) {
      host.innerHTML = '<div class="empty">No matching HQ modules found.</div>';
      return;
    }
    const cats = [...new Set(list.map(m => m.cat))];
    host.innerHTML = cats.map(cat => {
      const items = list.filter(m => m.cat === cat);
      return `<div>
        <div class="mod-cat-title">${esc(cat)}</div>
        <div class="mod-list">${items.map(m => {
          const isAdded = addedTabs.includes(m.id);
          return `<div class="mod-item${isAdded ? ' added' : ''}">
            <div class="mod-inf">
              <b>${esc(m.label)}</b>
              <span>${esc(m.desc)}</span>
            </div>
            ${isAdded
              ? `<div class="row" style="flex-wrap:nowrap;gap:5px">
                   <button type="button" class="btn sm" data-mod-open="${esc(m.id)}">Open</button>
                   <button type="button" class="btn sm dng" data-mod-rm="${esc(m.id)}">Remove</button>
                 </div>`
              : `<button type="button" class="btn sm pri" data-mod-add="${esc(m.id)}">+ Add</button>`}
          </div>`;
        }).join('')}</div>
      </div>`;
    }).join('');
  }

  $('#btnOpenDrawer').onclick = () => { renderModuleDrawer(); $('#modDrawer').hidden = false; $('#modSearch').focus(); };
  $('#btnCloseDrawer').onclick = () => { $('#modDrawer').hidden = true; };
  $('#modDrawer').onclick = e => { if (e.target.id === 'modDrawer') $('#modDrawer').hidden = true; };
  $('#modSearch').oninput = renderModuleDrawer;
  $('#modList').onclick = e => {
    const addB = e.target.closest('[data-mod-add]');
    if (addB) {
      const id = addB.dataset.modAdd;
      addModule(id);
      $('#modDrawer').hidden = true;
      openTab(id);
      return;
    }
    const rmB = e.target.closest('[data-mod-rm]');
    if (rmB) { removeModule(rmB.dataset.modRm); return; }
    const openB = e.target.closest('[data-mod-open]');
    if (openB) { $('#modDrawer').hidden = true; openTab(openB.dataset.modOpen); }
  };

  /* ------------------------------------------------------------------- nav */
  async function renderHqView(path) {
    const HQ = window.HQ;
    if (!HQ || !HQ.views) {
      $('#hqViewRoot').innerHTML = '<div class="empty">HQ module engine did not load.</div>';
      return;
    }
    const view = HQ.views[path] || HQ.views['/downloads'] || HQ.views['/overview'];
    const holder = $('#hqViewRoot');
    const root = document.createElement('div');
    root.id = 'hqViewRoot';
    if (path === lastHqPath) {
      Object.keys(holder).forEach(k => { if (k.charAt(0) === '_') root[k] = holder[k]; });
    }
    holder.replaceWith(root);
    lastHqPath = path;
    if (HQ.closeAllModals) HQ.closeAllModals();
    root._reload = () => renderHqView(path);
    try {
      await view(root, { query: new URLSearchParams(), path });
    } catch (e) {
      console.error(e);
      root.innerHTML = `<div class="empty">Could not render this module: ${esc(e.message)}</div>`;
    }
  }

  function openTab(t) {
    currentTab = t;
    renderSidebar();
    const isHq = t.startsWith('hq:');
    $$('.tab').forEach(s => s.classList.toggle('on', s.id === (isHq ? 't-hq-view' : 't-' + t)));
    $('#side').classList.remove('open');

    if (t === 'dash') reloadDash();
    if (t === 'games') { $('#geditor').hidden = true; renderGames(); }
    if (t === 'pages') { $('#peditor').hidden = true; renderPages(); }
    if (t === 'media') renderMedia();
    if (t === 'themes') renderAdminThemes();
    if (isHq) renderHqView(t.slice(3));
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  $('#side').addEventListener('click', e => {
    const rm = e.target.closest('[data-rm]');
    if (rm) { e.stopPropagation(); removeModule(rm.dataset.rm); return; }
    const b = e.target.closest('[data-t]');
    if (b) openTab(b.dataset.t);
  });

  $('#menuBtn').onclick = () => $('#side').classList.toggle('open');
  document.addEventListener('click', e => {
    if (window.innerWidth > 860) return;
    if (!$('#side').classList.contains('open')) return;
    if (!e.target.closest('#side') && !e.target.closest('#menuBtn')) $('#side').classList.remove('open');
  });

  document.addEventListener('click', e => {
    const go = e.target.closest('[data-go]');
    if (!go) return;
    const target = go.dataset.go;
    if (OPTIONAL_MODULES.some(m => m.id === target) && !addedTabs.includes(target)) addModule(target, true);
    openTab(target);
    if (go.dataset.action === 'new-game') openGameEditor(null);
    if (go.dataset.action === 'new-page') openPageEditor(null, false);
    if (go.dataset.action === 'new-privacy') openPageEditor(null, true);
  });

  /* ------------------------------------------------------------------ auth */
  async function boot() {
    const pill = $('#liveStatus');
    if (!DC.live) {
      if (pill) { pill.classList.add('off'); pill.querySelector('span').textContent = 'Offline'; }
      $('#gmsg').textContent = 'Supabase is not configured. Fill in js/config.js.';
      $('#gem').disabled = $('#gpw').disabled = $('#gbtn').disabled = true;
      return;
    }
    try {
      if (window.HQ && HQ.session) {
        const s = await HQ.session.ensure();
        if (s && await DC.isAdmin()) {
          HQ.state.session = true;
          HQ.state.user = (s.user && s.user.email) || '';
          HQ.session.start(HQ.state.user);
          return start();
        }
      } else if (await DC.hasSession() && await DC.isAdmin()) {
        return start();
      }
    } catch { }
    const hint = (window.DC_CONFIG && window.DC_CONFIG.ADMIN_EMAIL) || '';
    if (hint) $('#gem').value = hint;
    $('#gate').hidden = false;
  }

  async function login() {
    const email = ($('#gem').value || '').trim(), pw = $('#gpw').value;
    $('#gpw').value = '';
    if (!email || !pw) return $('#gmsg').textContent = 'Enter email and password.';
    $('#gbtn').disabled = true; $('#gmsg').textContent = '';
    try {
      await DC.signIn(email, pw);
      if (await DC.isAdmin()) {
        if (window.HQ && HQ.session) {
          HQ.state.session = true; HQ.state.user = email;
          HQ.session.start(email);
        }
        return start();
      }
      await DC.signOut();
      $('#gmsg').textContent = 'This account is not an admin.';
    } catch { $('#gmsg').textContent = 'Invalid email or password.'; }
    $('#gbtn').disabled = false;
  }
  $('#gbtn').onclick = login;
  $('#gpw').onkeydown = e => { if (e.key === 'Enter') login(); };
  $('#gem').onkeydown = e => { if (e.key === 'Enter') $('#gpw').focus(); };
  $('#logout').onclick = async () => { await DC.signOut(); location.href = '../'; };

  async function start() {
    $('#gate').hidden = true; $('#app').hidden = false;
    if (window.HQ && HQ.ensureServer) HQ.ensureServer(true).catch(() => { });
    await Promise.all([reloadGames(), reloadPages(), reloadMedia(), loadSettingsForms()]);
    await reloadDash();
    renderSidebar();
    renderAdminThemes();

    // Handle deep links (?tab=games or ?hq=/analytics)
    try {
      const sp = new URLSearchParams(location.search);
      const t = sp.get('tab');
      const hq = sp.get('hq');
      if (hq && hq.startsWith('/')) {
        const id = 'hq:' + hq;
        if (OPTIONAL_MODULES.some(m => m.id === id) && !addedTabs.includes(id)) addModule(id, true);
        openTab(id);
      } else if (t && findTabDef(t)) {
        if (OPTIONAL_MODULES.some(m => m.id === t) && !addedTabs.includes(t)) addModule(t, true);
        openTab(t);
      }
    } catch { }
  }

  /* ------------------------------------------------------------- dashboard */
  async function reloadDash() {
    try {
      const [g, p, act] = await Promise.all([
        DC.listGames(true),
        DC.listPages(true),
        DC.listActivity(10)
      ]);
      games = g; pages = p;
      renderSidebar();

      let dlTotal = 0;
      try {
        if (window.HQData && HQData.snapshots) {
          const snaps = await HQData.snapshots('downloads');
          dlTotal = (snaps || []).reduce((acc, s) => acc + (Number(s.value) || 0), 0);
        }
      } catch { }

      const activeThemeId = settings.active_theme || 'bw';
      const themeObj = window.DC_THEMES ? window.DC_THEMES.get(activeThemeId) : { name: 'Black & White' };
      const badge = $('#dashThemeBadge');
      if (badge) badge.textContent = 'Active Theme: ' + themeObj.name;

      const pubGames = g.filter(x => x.published).length;
      const privCount = p.filter(isPrivacyPage).length;

      $('#stats').innerHTML = [
        ['Total Games', g.length, `${pubGames} published · ${g.length - pubGames} draft`],
        ['Website Pages', p.length, `${p.filter(x => x.status === 'published').length} published`],
        ['Privacy Policies', privCount, 'Listed in /privacy-policies'],
        ['Media Files', media.length, 'Supabase Storage'],
        ['Recorded Downloads', dlTotal ? dlTotal.toLocaleString() : '0', 'Logged snapshots']
      ].map(([l, v, sub]) => `<div class="stat"><b>${v}</b><span>${l}</span><small>${sub}</small></div>`).join('');

      $('#dashGames').innerHTML = g.length
        ? `<div class="clist">${g.slice(0, 5).map(item => `
            <div class="ci" style="padding:10px 12px">
              ${item.icon_url ? `<img src="${esc(DC.img(item.icon_url))}" alt="" style="width:40px;height:40px">` : `<div class="ph" style="width:40px;height:40px">${esc((item.name || '?')[0])}</div>`}
              <div class="inf">
                <b>${esc(item.name)}</b>
                <span>${esc(item.category)} · v${esc(item.version)}</span>
                <div><span class="bd ${item.published ? 'g' : 'm'}">${item.published ? 'Published' : 'Draft'}</span></div>
              </div>
              <button type="button" class="btn sm" data-dash-edit-game="${esc(item.id)}">Edit</button>
            </div>`).join('')}</div>`
        : '<div class="empty">No games added yet. Click "+ Add Game" to publish your first game.</div>';

      $('#activity').innerHTML = act.length
        ? act.map(a => `<div class="act"><div><b>${esc(a.action)}</b> — <span style="color:var(--mut)">${esc(a.detail)}</span></div><time>${esc(a.created_at ? new Date(a.created_at).toLocaleString() : '')}</time></div>`).join('')
        : '<div class="empty">No recent activity yet.</div>';
    } catch (e) { toast(DC.friendly(e), true); }
  }
  $('#btnDashRefresh').onclick = reloadDash;
  $('#dashGames').onclick = e => {
    const b = e.target.closest('[data-dash-edit-game]');
    if (!b) return;
    const g = games.find(x => x.id === b.dataset.dashEditGame);
    if (g) { openTab('games'); openGameEditor(g); }
  };

  /* ----------------------------------------------------------------- games */
  async function reloadGames() {
    try { games = await DC.listGames(true); renderGames(); renderSidebar(); } catch (e) { toast(DC.friendly(e), true); }
  }
  function filteredGames() {
    const q = ($('#gsearch').value || '').trim().toLowerCase();
    if (!q) return games;
    return games.filter(g => [g.name, g.slug, g.category].join(' ').toLowerCase().includes(q));
  }
  function renderGames() {
    const list = filteredGames();
    $('#glist').innerHTML = list.length ? list.map(g => `
      <div class="ci" data-id="${esc(g.id)}">
        ${g.icon_url ? `<img src="${esc(DC.img(g.icon_url))}" alt="">` : `<div class="ph">${esc((g.name || '?')[0])}</div>`}
        <div class="inf"><b>${esc(g.name)}</b><span>${esc(g.category)} · v${esc(g.version)} · ${esc(g.slug)}</span>
          <div><span class="bd ${g.published ? 'g' : 'm'}">${g.published ? 'Published' : 'Draft'}</span>
          <span class="bd ${g.status === 'available' ? 'g' : 'o'}">${g.status === 'available' ? 'Available' : 'Soon'}</span>
          ${g.featured ? '<span class="bd o">Featured</span>' : ''}</div></div>
        <div class="acts">
          <button type="button" class="btn sm" data-a="edit">Edit</button>
          <button type="button" class="btn sm" data-a="pub">${g.published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn sm" data-a="feat">${g.featured ? 'Unfeature' : 'Feature'}</button>
          <button type="button" class="btn sm dng" data-a="del">Delete</button>
        </div>
      </div>`).join('') : '<div class="empty">No games found.</div>';
  }
  $('#gsearch').oninput = renderGames;
  $('#glist').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const g = games.find(x => x.id === b.closest('.ci').dataset.id); if (!g) return;
    try {
      if (b.dataset.a === 'edit') openGameEditor(g);
      if (b.dataset.a === 'pub') { await DC.setPublished(g.id, !g.published); toast(g.published ? 'Unpublished' : 'Published'); await reloadGames(); await reloadDash(); }
      if (b.dataset.a === 'feat') { await DC.setFeatured(g.id, !g.featured); toast('Updated'); await reloadGames(); }
      if (b.dataset.a === 'del' && await confirmBox(`Delete “${g.name}” and its images permanently?`)) {
        await DC.deleteGame(g); toast('Deleted'); if (editingGame && editingGame.id === g.id) closeGameEditor();
        await reloadGames(); await reloadDash();
      }
    } catch (err) { toast(DC.friendly(err), true); }
  };
  $('#btnNewGame').onclick = () => openGameEditor(null);

  const F = id => $('#f_' + id);
  function closeGameEditor() { $('#geditor').hidden = true; editingGame = null; }
  function openGameEditor(g) {
    editingGame = g; icon = null; shots = []; removedPaths = [];
    $('#gf').reset(); F('pub').checked = true; F('slug').readOnly = !!g;
    F('slug').dataset.touched = g ? '1' : '';
    $('#gtitle').textContent = g ? 'Edit: ' + g.name : 'Add Game';
    $('#ferr').textContent = ''; $('#sc').textContent = '0/160';
    if (g) {
      F('name').value = g.name; F('slug').value = g.slug; F('cat').value = g.category; F('ver').value = g.version;
      F('status').value = g.status; F('date').value = g.release_date || '';
      F('short').value = g.short_desc; F('full').value = g.full_desc || '';
      F('apk').value = g.apk_url || ''; F('play').value = g.play_url || '';
      F('feat').checked = g.featured; F('pub').checked = g.published;
      $('#sc').textContent = (g.short_desc || '').length + '/160';
      icon = g.icon_url ? { url: g.icon_url, path: g.icon_path } : null;
      shots = (g.screenshots || []).map(s => ({ ...s }));
      $('#gpreview').href = '../#game/' + encodeURIComponent(g.slug);
    } else {
      $('#gpreview').href = '../#games';
    }
    drawGamePrev();
    $('#geditor').hidden = false;
    $('#geditor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function drawGamePrev() {
    $('#iconPrev').innerHTML = icon ? `<div class="pv ic"><img src="${esc(DC.img(icon.url))}" alt=""><button type="button" data-k="icon">×</button></div>` : '';
    $('#shotPrev').innerHTML = shots.map((s, i) => `<div class="pv"><img src="${esc(DC.img(s.url))}" alt=""><button type="button" data-k="${i}">×</button></div>`).join('');
  }
  $('#iconPrev').onclick = e => { if (e.target.dataset.k && icon) { if (icon.path && !icon.file) removedPaths.push(icon.path); icon = null; drawGamePrev(); } };
  $('#shotPrev').onclick = e => { const k = e.target.dataset.k; if (k === undefined) return; const s = shots.splice(+k, 1)[0]; if (s.path && !s.file) removedPaths.push(s.path); drawGamePrev(); };
  F('short').oninput = () => $('#sc').textContent = F('short').value.length + '/160';
  F('name').oninput = () => { if (!editingGame && !F('slug').dataset.touched) F('slug').value = slugify(F('name').value); };
  F('slug').oninput = () => { F('slug').dataset.touched = '1'; };
  F('icon').onchange = e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (!OK.includes(f.type)) return toast('Icon must be PNG, JPG or WebP.', true);
    if (f.size > ICON_MAX) return toast('Icon max 1 MB.', true);
    if (icon && icon.path && !icon.file) removedPaths.push(icon.path);
    icon = { url: URL.createObjectURL(f), path: '', file: f }; drawGamePrev();
  };
  F('shots').onchange = e => {
    const fs = [...e.target.files]; e.target.value = '';
    for (const f of fs) {
      if (!OK.includes(f.type)) { toast(`${f.name}: use PNG/JPG/WebP`, true); continue; }
      if (f.size > SHOT_MAX) { toast(`${f.name}: max 3 MB`, true); continue; }
      if (shots.length >= MAX_SHOTS) { toast('Max 10 screenshots', true); break; }
      shots.push({ url: URL.createObjectURL(f), path: '', file: f });
    }
    drawGamePrev();
  };
  $('#fcancel').onclick = closeGameEditor;
  $('#gf').onsubmit = async e => {
    e.preventDefault(); const err = $('#ferr'); err.textContent = '';
    const v = {
      name: F('name').value.trim(), category: F('cat').value.trim(), version: F('ver').value.trim(),
      short_desc: F('short').value.trim(), full_desc: F('full').value.trim(),
      apk_url: F('apk').value.trim(), play_url: F('play').value.trim()
    };
    let slug = (F('slug').value || '').trim().toLowerCase();
    if (!v.name || !v.category || !v.version || !v.short_desc) return err.textContent = 'Fill required fields.';
    if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return err.textContent = 'Invalid Game ID.';
    if (v.apk_url && !httpUrl(v.apk_url, /(^|\.)drive\.google\.com$/)) return err.textContent = 'APK must be a Drive link.';
    if (v.play_url && !httpUrl(v.play_url, /(^|\.)play\.google\.com$/)) return err.textContent = 'Play URL invalid.';
    if (F('status').value === 'available' && !v.apk_url && !v.play_url) return err.textContent = 'Available games need APK or Play link.';
    if (!editingGame && games.some(g => g.slug === slug)) return err.textContent = 'Game ID already used.';
    const btn = $('#fsave'); btn.disabled = true; btn.textContent = 'Saving…';
    const uploaded = [];
    try {
      const up = async o => { if (!o.file) return { url: o.url, path: o.path }; const r = await DC.uploadGameImage(o.file, slug); if (r.path) uploaded.push(r.path); return r; };
      const ic = icon ? await up(icon) : { url: '', path: '' };
      const sh = []; for (const s of shots) sh.push(await up(s));
      const row = {
        ...v, slug, icon_url: ic.url, icon_path: ic.path, screenshots: sh,
        status: F('status').value, release_date: F('date').value || null,
        featured: F('feat').checked, published: F('pub').checked
      };
      if (editingGame) row.id = editingGame.id;
      await DC.saveGame(row);
      if (removedPaths.length) await DC.removeImages(removedPaths).catch(() => { });
      toast(editingGame ? 'Game updated' : 'Game saved');
      closeGameEditor(); await reloadGames(); await reloadDash();
    } catch (ex) {
      if (uploaded.length) await DC.removeImages(uploaded).catch(() => { });
      err.textContent = 'Save failed: ' + DC.friendly(ex);
    }
    btn.disabled = false; btn.textContent = 'Save';
  };

  /* ----------------------------------------------------------------- pages */
  async function reloadPages() {
    try { pages = await DC.listPages(true); renderPages(); renderSidebar(); } catch (e) { toast(DC.friendly(e), true); }
  }
  function filteredPages() {
    const q = ($('#psearch').value || '').trim().toLowerCase();
    return pages.filter(p => {
      if (pageFilter === 'privacy' && !isPrivacyPage(p)) return false;
      if (pageFilter === 'other' && isPrivacyPage(p)) return false;
      if (!q) return true;
      return [p.title, p.slug].join(' ').toLowerCase().includes(q);
    });
  }
  function renderPages() {
    const list = filteredPages();
    $('#plist').innerHTML = list.length ? list.map(p => {
      const priv = isPrivacyPage(p);
      const locked = p.slug === 'privacy-policy';
      return `<div class="ci" data-id="${esc(p.id)}">
        <div class="ph">${priv ? '🛡️' : 'P'}</div>
        <div class="inf">
          <b>${esc(p.title)}</b>
          <span>/${esc(p.slug)}</span>
          <div>
            <span class="bd ${p.status === 'published' ? 'g' : 'm'}">${p.status}</span>
            <span class="bd ${p.visibility === 'public' ? 'g' : 'r'}">${p.visibility}</span>
            ${priv ? '<span class="bd p">Privacy Hub</span>' : ''}
            ${locked ? '<span class="bd o">Play Console URL Locked</span>' : ''}
          </div>
        </div>
        <div class="acts">
          <button type="button" class="btn sm" data-a="edit">Edit</button>
          <button type="button" class="btn sm" data-a="toggle">${p.status === 'published' ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn sm" data-a="copy">Copy link</button>
          ${locked ? '' : '<button type="button" class="btn sm dng" data-a="del">Delete</button>'}
        </div>
      </div>`;
    }).join('') : '<div class="empty">No pages matching this filter.</div>';
  }
  $('#psearch').oninput = renderPages;
  $('#pfilters').onclick = e => {
    const b = e.target.closest('[data-pf]'); if (!b) return;
    pageFilter = b.dataset.pf;
    $$('#pfilters .fpill').forEach(x => x.classList.toggle('on', x.dataset.pf === pageFilter));
    renderPages();
  };
  $('#plist').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const p = pages.find(x => x.id === b.closest('.ci').dataset.id); if (!p) return;
    try {
      if (b.dataset.a === 'edit') openPageEditor(p);
      if (b.dataset.a === 'toggle') {
        await DC.savePage({ ...p, status: p.status === 'published' ? 'draft' : 'published' });
        toast(p.status === 'published' ? 'Unpublished' : 'Published');
        await reloadPages(); await reloadDash();
      }
      if (b.dataset.a === 'copy') {
        const url = `${location.origin.replace(/\/admin\/?$/, '')}/${p.slug}`;
        await navigator.clipboard.writeText(url); toast('Copied: ' + url);
      }
      if (b.dataset.a === 'del' && await confirmBox(`Delete page “${p.title}”?`)) {
        await DC.deletePage(p); toast('Deleted'); if (editingPage && editingPage.id === p.id) closePageEditor();
        await reloadPages(); await reloadDash();
      }
    } catch (err) { toast(DC.friendly(err), true); }
  };
  $('#btnNewPage').onclick = () => openPageEditor(null, false);
  $('#btnNewPrivacy').onclick = () => openPageEditor(null, true);

  function closePageEditor() { $('#peditor').hidden = true; editingPage = null; }
  function openPageEditor(p, presetPrivacy) {
    editingPage = p;
    $('#pf').reset();
    $('#p_content').innerHTML = '';
    $('#p_slug').readOnly = false;
    $('#p_slug').dataset.touched = p ? '1' : '';
    $('#ptitle').textContent = p ? 'Edit: ' + p.title : (presetPrivacy ? 'New Privacy Policy Page' : 'New Page');
    $('#perr').textContent = '';
    if (p) {
      $('#p_title').value = p.title;
      $('#p_slug').value = p.slug;
      $('#p_slug').readOnly = ['privacy-policy', 'terms'].includes(p.slug);
      $('#p_status').value = p.status;
      $('#p_vis').value = p.visibility;
      $('#p_privacy').checked = isPrivacyPage(p);
      $('#p_seo_title').value = p.seo_title || '';
      $('#p_seo_desc').value = p.seo_description || '';
      $('#p_content').innerHTML = p.content || '';
      $('#ppreview').href = '../' + p.slug;
    } else {
      $('#p_status').value = presetPrivacy ? 'published' : 'draft';
      $('#p_vis').value = 'public';
      $('#p_privacy').checked = !!presetPrivacy;
      if (presetPrivacy) {
        $('#p_title').placeholder = 'Privacy Policy – My New Game';
        $('#p_slug').placeholder = 'privacy-policy-my-new-game';
      } else {
        $('#p_title').placeholder = 'Page Title';
        $('#p_slug').placeholder = 'my-page-slug';
      }
      $('#ppreview').href = '../#privacy-policies';
    }
    $('#peditor').hidden = false;
    $('#peditor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#p_title').oninput = () => {
    if (!editingPage && !$('#p_slug').dataset.touched) $('#p_slug').value = slugify($('#p_title').value);
    if (!editingPage && /privacy/i.test($('#p_title').value)) $('#p_privacy').checked = true;
  };
  $('#p_slug').oninput = () => {
    $('#p_slug').dataset.touched = '1';
    if (!editingPage && /privacy/i.test($('#p_slug').value)) $('#p_privacy').checked = true;
  };
  $('#pcancel').onclick = closePageEditor;
  $('#pcopy').onclick = async () => {
    const slug = ($('#p_slug').value || '').trim();
    if (!slug) return toast('Set a slug first', true);
    const url = `${location.origin.replace(/\/admin\/?$/, '')}/${slug}`;
    try { await navigator.clipboard.writeText(url); toast('Copied: ' + url); } catch { toast(url); }
  };
  $('.toolbar').onclick = e => {
    const b = e.target.closest('button'); if (!b || !b.dataset.cmd) return;
    e.preventDefault();
    const cmd = b.dataset.cmd;
    if (cmd === 'createLink') {
      const url = prompt('Link URL', 'https://');
      if (url) document.execCommand('createLink', false, url);
    } else if (cmd === 'formatBlock') {
      document.execCommand('formatBlock', false, b.dataset.val || 'p');
    } else document.execCommand(cmd, false, null);
    $('#p_content').focus();
  };
  $('#pInsertImg').onclick = async () => {
    const url = prompt('Image URL (upload in Media Library first, then paste URL)');
    if (!url) return;
    document.execCommand('insertImage', false, url);
  };
  $('#pf').onsubmit = async e => {
    e.preventDefault(); const err = $('#perr'); err.textContent = '';
    const title = $('#p_title').value.trim();
    let slug = ($('#p_slug').value || '').trim().toLowerCase();
    if (!title) return err.textContent = 'Title required.';
    if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return err.textContent = 'Invalid slug.';
    if (slug === 'privacy-policies') return err.textContent = '"/privacy-policies" is reserved for the Privacy Policies Hub.';
    if (!editingPage && pages.some(p => p.slug === slug)) return err.textContent = 'Slug already used.';
    const row = {
      title, slug,
      content: $('#p_content').innerHTML,
      seo_title: $('#p_seo_title').value.trim(),
      seo_description: $('#p_seo_desc').value.trim(),
      status: $('#p_status').value,
      visibility: $('#p_vis').value,
      is_privacy_policy: $('#p_privacy').checked
    };
    if (editingPage) row.id = editingPage.id;
    try {
      await DC.savePage(row);
      toast(row.is_privacy_policy ? 'Privacy policy saved — now listed in Privacy Policies Hub!' : 'Page saved');
      closePageEditor(); await reloadPages(); await reloadDash();
    } catch (ex) { err.textContent = 'Save failed: ' + DC.friendly(ex); }
  };

  /* ----------------------------------------------------------------- media */
  async function reloadMedia() {
    try { media = await DC.guard(() => DC.listMedia()); renderMedia(); renderSidebar(); } catch (e) { toast(DC.friendly(e), true); }
  }
  function renderMedia() {
    $('#mgrid').innerHTML = media.length ? media.map(m => `
      <div class="mc" data-id="${esc(m.id)}">
        <img src="${esc(m.url)}" alt="" loading="lazy">
        <div class="mb"><b title="${esc(m.filename)}">${esc(m.filename)}</b>
          <span>${Math.round((m.size_bytes || 0) / 1024)} KB</span>
          <div class="row">
            <button type="button" class="btn sm" data-a="copy">Copy URL</button>
            <button type="button" class="btn sm dng" data-a="del">Delete</button>
          </div>
        </div>
      </div>`).join('') : '<div class="empty">No media uploaded yet.</div>';
  }
  $('#mupload').onchange = async e => {
    const files = [...e.target.files]; e.target.value = '';
    for (const f of files) {
      if (f.size > MEDIA_MAX) { toast(`${f.name}: max 5 MB`, true); continue; }
      try { await DC.guard(() => DC.uploadMedia(f)); toast('Uploaded ' + f.name); } catch (err) { toast(DC.friendly(err), true); }
    }
    await reloadMedia();
  };
  $('#mgrid').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const m = media.find(x => String(x.id) === b.closest('.mc').dataset.id); if (!m) return;
    if (b.dataset.a === 'copy') {
      try { await navigator.clipboard.writeText(m.url); toast('URL copied'); } catch { toast(m.url); }
    }
    if (b.dataset.a === 'del' && await confirmBox(`Delete “${m.filename}”?`)) {
      try { await DC.guard(() => DC.deleteMedia(m)); toast('Deleted'); await reloadMedia(); } catch (err) { toast(DC.friendly(err), true); }
    }
  };

  /* --------------------------------------------------------- themes manager */
  function renderAdminThemes() {
    const host = $('#admThemeGrid');
    if (!host || !window.DC_THEMES) return;
    const active = settings.active_theme || 'bw';
    host.innerHTML = window.DC_THEMES.list.map(t => {
      const on = t.id === active;
      const bg = `radial-gradient(circle at 20% 20%,${t.vars['--hero-g1']},transparent 58%),radial-gradient(circle at 80% 80%,${t.vars['--hero-g2']},transparent 58%),${t.vars['--bg']}`;
      const mid = t.logoMode === 'bw'
        ? `<img src="../logo/logo-bw-full.png" alt="DC Black & White Logo">`
        : `<div style="width:100%;max-width:190px;display:flex;flex-direction:column;gap:7px">
             <div style="height:9px;width:72%;border-radius:99px;background:${t.vars['--grad']}"></div>
             <div style="display:flex;gap:7px">
               <div style="flex:1;height:32px;border-radius:8px;background:${t.vars['--card']};border:1px solid ${t.vars['--bd']}"></div>
               <div style="flex:1;height:32px;border-radius:8px;background:${t.vars['--card']};border:1px solid ${t.vars['--primary']}66"></div>
             </div>
           </div>`;
      return `<div class="adm-tcard${on ? ' on' : ''}">
        <div class="adm-tprev" style="background:${bg}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span class="bd ${on ? 'g' : 'm'}" style="margin:0;background:rgba(0,0,0,.6)">${esc(on ? '✓ Live Default' : t.badge)}</span>
          </div>
          <div class="adm-tprev-mid">${mid}</div>
        </div>
        <div class="adm-tbody">
          <h3>${esc(t.name)}</h3>
          <p>${esc(t.desc)}</p>
          <div class="row" style="justify-content:space-between;margin-top:4px">
            <div class="adm-swatches">${t.swatches.map(c => `<i style="background:${c}"></i>`).join('')}</div>
            <button type="button" class="btn sm${on ? '' : ' pri'}" data-set-theme="${esc(t.id)}" ${on ? 'disabled' : ''}>${on ? 'Active' : 'Set as Live Theme'}</button>
          </div>
        </div>
      </div>`;
    }).join('');
  }
  $('#admThemeGrid').onclick = async e => {
    const b = e.target.closest('[data-set-theme]');
    if (!b) return;
    const id = b.dataset.setTheme;
    b.disabled = true; b.textContent = 'Saving…';
    try {
      await DC.saveSettings({ active_theme: id });
      settings.active_theme = id;
      renderAdminThemes();
      const obj = window.DC_THEMES ? window.DC_THEMES.get(id) : { name: id };
      const badge = $('#dashThemeBadge');
      if (badge) badge.textContent = 'Active Theme: ' + obj.name;
      toast(`Live website theme updated to "${obj.name}"`);
    } catch (ex) {
      toast('Could not save theme: ' + DC.friendly(ex), true);
      renderAdminThemes();
    }
  };

  /* --------------------------------------------------- ads / seo / settings */
  async function loadSettingsForms() {
    try {
      const s = await DC.getSettings();
      settings = s || {};
      loadAddedTabs(settings);
      $('#a_pub').value = s.admob_publisher_id || '';
      $('#a_txt').value = s.ads_txt || '';
      updateAdsStatus(s.ads_txt || '');
      $('#seo_title').value = s.homepage_title || '';
      $('#seo_desc').value = s.homepage_description || '';
      $('#seo_og').value = s.og_image_url || '';
      $('#seo_robots').value = s.robots_txt || '';
      $('#s_name').value = s.site_name || '';
      $('#s_mail').value = s.contact_email || '';
      $('#s_htitle').value = s.homepage_title || '';
      $('#s_hdesc').value = s.homepage_description || '';
      $('#s_about').value = s.about_text || '';
      $('#s_sup').value = s.support_text || '';
      $('#s_footer').value = s.footer_text || '';
      $('#s_discord').value = s.social_discord || '';
      $('#s_youtube').value = s.social_youtube || '';
      $('#s_twitter').value = s.social_twitter || '';
      $('#s_logo').value = s.logo_url || '';
      $('#s_fav').value = s.favicon_url || '';
      $('#s_show_about').checked = s.show_about !== 'false';
      $('#s_show_games').checked = s.show_games !== 'false';
      $('#s_show_news').checked = s.show_news !== 'false';
      $('#s_show_support').checked = s.show_support !== 'false';
    } catch (e) { toast(DC.friendly(e), true); }
  }
  function updateAdsStatus(txt) {
    const lines = (txt || '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    $('#a_status').textContent = lines.length
      ? `Status: ${lines.length} rule(s) configured.\nAfter deploy, verify https://yoursite/app-ads.txt and /ads.txt return this text.`
      : 'Status: empty — ads.txt / app-ads.txt will be blank until you save content.';
  }
  $('#af').onsubmit = async e => {
    e.preventDefault(); $('#aerr').textContent = '';
    try {
      const txt = $('#a_txt').value;
      await DC.saveSettings({ admob_publisher_id: $('#a_pub').value.trim(), ads_txt: txt });
      updateAdsStatus(txt);
      toast('Ads settings saved — downloading app-ads.txt & ads.txt');
      for (const fname of ['app-ads.txt', 'ads.txt']) {
        const blob = new Blob([txt || ''], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = fname; a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch (ex) { $('#aerr').textContent = DC.friendly(ex); }
  };
  $('#seof').onsubmit = async e => {
    e.preventDefault(); $('#seoerr').textContent = '';
    try {
      await DC.saveSettings({
        homepage_title: $('#seo_title').value.trim(),
        homepage_description: $('#seo_desc').value.trim(),
        og_image_url: $('#seo_og').value.trim(),
        robots_txt: $('#seo_robots').value
      });
      toast('SEO settings saved');
    } catch (ex) { $('#seoerr').textContent = DC.friendly(ex); }
  };
  $('#sf').onsubmit = async e => {
    e.preventDefault(); $('#serr').textContent = '';
    const m = $('#s_mail').value.trim();
    if (m && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) return $('#serr').textContent = 'Invalid email.';
    try {
      await DC.saveSettings({
        site_name: $('#s_name').value.trim(),
        contact_email: m,
        homepage_title: $('#s_htitle').value.trim(),
        homepage_description: $('#s_hdesc').value.trim(),
        about_text: $('#s_about').value.trim(),
        support_text: $('#s_sup').value.trim(),
        footer_text: $('#s_footer').value.trim(),
        social_discord: $('#s_discord').value.trim(),
        social_youtube: $('#s_youtube').value.trim(),
        social_twitter: $('#s_twitter').value.trim(),
        logo_url: $('#s_logo').value.trim(),
        favicon_url: $('#s_fav').value.trim(),
        show_about: String($('#s_show_about').checked),
        show_games: String($('#s_show_games').checked),
        show_news: String($('#s_show_news').checked),
        show_support: String($('#s_show_support').checked)
      });
      toast('Settings saved');
    } catch (ex) { $('#serr').textContent = DC.friendly(ex); }
  };

  boot();
})();
