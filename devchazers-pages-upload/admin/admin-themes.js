/* ============================================================================
   Admin → Themes
   • Built-in: Black & White (default, DevChazers logo) and Neon Purple (the previous look)
   • Custom themes: your own colours + optional logo, stored in site_settings.custom_themes
   • "Use on website" writes site_settings.site_theme  (public site reads it on every load)
   ========================================================================== */
(function () {
  const A = window.ADMIN, esc = A.esc, q = s => document.querySelector(s);
  const BUILTIN = [
    { id: 'bw', name: 'Black & White', builtin: true, logo: 'logo/devchazers-bw-logo.png',
      desc: 'Pure black with white text and the DevChazers “DC” logo. Default theme of the website.',
      bg: '#000000', card: '#0c0c0c', text: '#f5f5f5', muted: '#a3a3a3', border: '#2a2a2a', accent: '#ffffff', accent2: '#8f8f8f' },
    { id: 'neon', name: 'Neon Purple', builtin: true, logo: '',
      desc: 'The previous theme: dark navy with purple + cyan neon, Orbitron headings.',
      bg: '#0a0a14', card: '#161628', text: '#e8e8f5', muted: '#9a9ab8', border: '#23233d', accent: '#7c4dff', accent2: '#00e5ff' }
  ];
  const FIELDS = [['bg', 'Background'], ['card', 'Cards'], ['text', 'Text'], ['muted', 'Muted text'], ['border', 'Borders'], ['accent', 'Accent 1 (buttons)'], ['accent2', 'Accent 2 (gradient)']];
  let SET = {}, customs = [], active = 'bw', editing = null;

  const hex = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#000000';
  const lum = h => { const n = parseInt(hex(h).slice(1), 16); return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255; };
  const all = () => BUILTIN.concat(customs.map(c => ({ ...c, id: 'custom:' + c.id, _cid: c.id })));

  async function load() {
    SET = await DC.getSettings().catch(() => ({}));
    try { customs = JSON.parse(SET.custom_themes || '[]'); if (!Array.isArray(customs)) customs = []; } catch (e) { customs = []; }
    active = SET.site_theme || 'bw';
    if (active.startsWith('custom:') && !customs.some(c => 'custom:' + c.id === active)) active = 'bw';
  }

  function preview(t) {
    const on = lum(t.accent) > .55 ? '#000' : '#fff';
    return '<div class="tprev" style="background:' + hex(t.bg) + ';border-color:' + hex(t.border) + '">' +
      '<div class="tp-h" style="background:' + hex(t.card) + ';border-color:' + hex(t.border) + '">' +
      (t.logo ? '<img src="' + esc(/^(https?:|data:)/.test(t.logo) ? t.logo : DC.img(t.logo)) + '" alt="" onerror="this.style.display=\'none\'">' : '<i style="background:linear-gradient(135deg,' + hex(t.accent) + ',' + hex(t.accent2) + ')"></i>') +
      '<span style="color:' + hex(t.muted) + '">About · Games · News</span></div>' +
      '<div class="tp-b"><b style="color:' + hex(t.text) + '">DevChazers takes you to <u style="background:linear-gradient(135deg,' + hex(t.accent) + ',' + hex(t.accent2) + ');-webkit-background-clip:text;background-clip:text;color:transparent">new worlds</u></b>' +
      '<small style="color:' + hex(t.muted) + '">Indie game studio</small>' +
      '<span class="tp-btn" style="background:linear-gradient(135deg,' + hex(t.accent) + ',' + hex(t.accent2) + ');color:' + on + '">Explore Games</span>' +
      '<div class="tp-card" style="background:' + hex(t.card) + ';border-color:' + hex(t.border) + '"></div></div></div>';
  }
  const dots = t => '<div class="tdots">' + ['bg', 'card', 'text', 'accent', 'accent2'].map(k => '<i title="' + k + ' ' + hex(t[k]) + '" style="background:' + hex(t[k]) + '"></i>').join('') + '</div>';

  function render() {
    const list = all();
    q('#themelist').innerHTML = list.map(t => {
      const live = t.id === active;
      return '<article class="theme' + (live ? ' live' : '') + '" data-id="' + esc(t.id) + '">' + preview(t) +
        '<div class="tinfo"><div class="trow"><b>' + esc(t.name) + '</b>' + (live ? '<span class="bd g">Live on website</span>' : '') + (t.builtin ? '<span class="bd m">Built-in</span>' : '<span class="bd o">Custom</span>') + '</div>' +
        '<p>' + esc(t.desc || 'Custom theme') + '</p>' + dots(t) +
        '<div class="row">' +
        (live ? '<button type="button" class="btn sm" disabled>' + A.icon('check') + ' In use</button>' : '<button type="button" class="btn sm pri" data-a="use">Use on website</button>') +
        '<a class="btn sm" target="_blank" rel="noopener" href="../?previewTheme=' + encodeURIComponent(t.id) + '">Preview ↗</a>' +
        '<button type="button" class="btn sm" data-a="copy">Duplicate</button>' +
        (t.builtin ? '' : '<button type="button" class="btn sm" data-a="edit">Edit</button><button type="button" class="btn sm dng" data-a="del">Delete</button>') +
        '</div></div></article>';
    }).join('');
  }

  async function setActive(id) {
    await DC.saveSettings({ site_theme: id });
    active = id; SET.site_theme = id; render();
    A.toast('Theme changed — the website now uses “' + all().find(t => t.id === id).name + '”');
  }
  async function saveCustoms() { await DC.saveSettings({ custom_themes: JSON.stringify(customs) }); SET.custom_themes = JSON.stringify(customs); }

  /* ------------------------------------------------------------- editor */
  function openEditor(base, isNew) {
    editing = isNew ? null : base._cid;
    const t = base || BUILTIN[1];
    q('#te-title').textContent = isNew ? 'New theme' : 'Edit theme: ' + base.name;
    q('#te_name').value = isNew ? (base.name + ' copy') : base.name;
    q('#te_logo').value = !t.logo ? '' : /^https?:/.test(t.logo) ? t.logo : location.origin + '/' + t.logo;
    FIELDS.forEach(([k]) => { q('#te_' + k).value = hex(t[k]); q('#teh_' + k).value = hex(t[k]); });
    q('#te-err').textContent = '';
    q('#theme-editor').hidden = false; drawEditorPreview();
    q('#theme-editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function collect() {
    const t = { name: q('#te_name').value.trim(), logo: q('#te_logo').value.trim() };
    FIELDS.forEach(([k]) => t[k] = hex(q('#te_' + k).value));
    return t;
  }
  function drawEditorPreview() { const t = collect(); q('#te-prev').innerHTML = preview(t); }

  function buildEditorFields() {
    q('#te-fields').innerHTML = FIELDS.map(([k, l]) => '<label class="cf"><span>' + l + '</span><div class="cfi"><input type="color" id="te_' + k + '"><input type="text" id="teh_' + k + '" maxlength="7" spellcheck="false"></div></label>').join('');
    FIELDS.forEach(([k]) => {
      const c = q('#te_' + k), h = q('#teh_' + k);
      c.oninput = () => { h.value = c.value; drawEditorPreview(); };
      h.oninput = () => { if (/^#[0-9a-f]{6}$/i.test(h.value)) { c.value = h.value; drawEditorPreview(); } };
    });
    q('#te_name').oninput = drawEditorPreview; q('#te_logo').oninput = drawEditorPreview;
  }

  async function saveEditor(useNow) {
    const t = collect(), err = q('#te-err'); err.textContent = '';
    if (!t.name) { err.textContent = 'Give the theme a name.'; return; }
    if (t.logo && !/^https?:\/\//i.test(t.logo)) { err.textContent = 'Logo must be an image URL starting with https:// (upload it in Media first).'; return; }
    t.desc = 'Custom theme';
    try {
      if (editing) { const i = customs.findIndex(c => c.id === editing); customs[i] = { ...customs[i], ...t }; }
      else { t.id = (t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'theme') + '-' + Math.random().toString(36).slice(2, 6); customs.push(t); editing = t.id; }
      await saveCustoms();
      if (useNow) await setActive('custom:' + editing);
      q('#theme-editor').hidden = true; render(); A.toast('Theme saved');
    } catch (e) { err.textContent = 'Save failed: ' + DC.friendly(e); }
  }

  /* ------------------------------------------------------------- wiring */
  q('#themelist').addEventListener('click', async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const t = all().find(x => x.id === b.closest('.theme').dataset.id); if (!t) return;
    try {
      if (b.dataset.a === 'use') await setActive(t.id);
      if (b.dataset.a === 'copy') openEditor(t, true);
      if (b.dataset.a === 'edit') openEditor(t, false);
      if (b.dataset.a === 'del' && await A.confirm('Delete the theme “' + t.name + '”?', 'Delete')) {
        customs = customs.filter(c => c.id !== t._cid); await saveCustoms();
        if (active === t.id) await setActive('bw'); else render();
        A.toast('Theme deleted');
      }
    } catch (err) { A.toast(DC.friendly(err), true); }
  });
  q('#btnNewTheme').onclick = () => openEditor(BUILTIN[0], true);
  q('#te-cancel').onclick = () => q('#theme-editor').hidden = true;
  q('#te-save').onclick = () => saveEditor(false);
  q('#te-use').onclick = () => saveEditor(true);
  buildEditorFields();

  A.hooks.themes = { async show() { await load(); render(); q('#theme-editor').hidden = true; }, init: load };
  A.themes = { load, all: () => all(), active: () => active };
})();
