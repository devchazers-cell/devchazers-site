/* ============================================================================
   Module bridge — lets the old HQ tabs run INSIDE the admin panel.
   (Replaces the old stand-alone HQ shell: no separate HQ page / login any more.)
   Loaded lazily by admin.js the first time a module tab is opened.
   ========================================================================== */
(function () {
  const HQ = window.HQ, D = window.HQData, ui = HQ.ui;
  const cache = { games: null, media: null, activity: null, settings: null };
  HQ.state = { session: true, user: '', live: !!window.DC.live, gamesOk: true, mediaOk: true, gamesErr: '', mediaErr: '' };

  const safe = (fn) => (HQ.session && HQ.session.withAuth) ? HQ.session.withAuth(fn) : fn();

  HQ.ensureGames = async (force) => {
    if (!cache.games || force) {
      try { cache.games = await safe(() => DC.listGames(true)); HQ.state.gamesOk = true; HQ.state.gamesErr = ''; }
      catch (e) { cache.games = []; HQ.state.gamesOk = false; HQ.state.gamesErr = HQ.friendlyError(e); }
    }
    return cache.games;
  };
  HQ.ensureMedia = async (force) => {
    if (!cache.media || force || HQ.state.mediaOk === false) {
      try { cache.media = await safe(() => DC.listMedia()); HQ.state.mediaOk = true; HQ.state.mediaErr = ''; }
      catch (e) { cache.media = []; HQ.state.mediaOk = false; HQ.state.mediaErr = HQ.friendlyError(e); }
    }
    return cache.media;
  };
  HQ.ensureActivity = async (force) => {
    if (!cache.activity || force) { try { cache.activity = await safe(() => DC.listActivity(25)); } catch (e) { cache.activity = []; } }
    return cache.activity;
  };
  HQ.ensureSettings = async (force) => {
    if (!cache.settings || force) { try { cache.settings = await safe(() => DC.getSettings()); } catch (e) { cache.settings = {}; } }
    return cache.settings || {};
  };

  /* re-render the module that is on screen */
  HQ.reload = (force) => {
    if (force) { cache.games = cache.media = cache.activity = cache.settings = null; D.resetProbes(); }
    if (window.ADMIN && ADMIN.renderCurrent) ADMIN.renderCurrent();
  };
  HQ.go = (path) => {
    const target = '#' + path;
    if (location.hash === target) HQ.reload(); else location.hash = target;
  };

  /* called once by admin.js after login */
  HQ.init = async (email) => {
    HQ.state.user = email || '';
    HQ.state.live = !!DC.live;
    try { if (DC.live) { HQ.session.start(email); await HQ.ensureServer(true); } } catch (e) { /* server tools are optional */ }
    try { await Promise.all([HQ.ensureGames(), HQ.ensureMedia()]); } catch (e) { }
  };

  /* render one module view into `host` */
  let lastPath = null;
  HQ.mount = async (path, host, query) => {
    const view = HQ.views[path];
    const holder = host;
    if (path !== lastPath) { Object.keys(holder).forEach(k => { if (k.charAt(0) === '_') delete holder[k]; }); }
    lastPath = path;
    HQ.closeAllModals && HQ.closeAllModals();
    holder._reload = () => HQ.reload();
    if (!view) { holder.innerHTML = ui.page(ui.head({ title: 'Module not found' }) + ui.note({ tone: 'r', icon: 'alert', title: 'This tab does not exist.', text: HQ.esc(path) })); return; }
    try { await view(holder, { query: query || new URLSearchParams(), path }); }
    catch (e) {
      console.error(e);
      holder.innerHTML = ui.page(ui.head({ title: path }) + ui.note({ tone: 'r', icon: 'alert', title: 'This tab failed to load.', text: HQ.esc(e.message) }) +
        ui.card({ body: '<button type="button" class="btn" onclick="HQ.reload(true)">Reload</button>' }));
    }
  };
})();
