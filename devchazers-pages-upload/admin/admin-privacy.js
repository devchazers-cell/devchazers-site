/* ============================================================================
   Admin → Privacy Policies
   One tab that holds EVERY privacy policy (each game + the website).
   • Policies are normal CMS pages (table `pages`) — so they are served at  /<slug>
   • The list of policies (names, order, footer link) lives in site_settings.privacy_policies
   • /privacy-policy (Multiplayer Golf) is LOCKED: its URL can never change, so the
     link you gave Google Play Console keeps working.
   ========================================================================== */
(function () {
  const A = window.ADMIN, esc = A.esc, q = s => document.querySelector(s);
  const LOCKED = 'privacy-policy';
  const RESERVED = new Set(['admin', 'js', 'css', 'logo', 'games', 'functions', 'api', 'contact', 'remove-ads', 'terms', 'privacy', 'news', 'studio', 'support', 'about', 'home', 'game', 'index', 'sitemap', 'robots']);
  const slugify = s => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const origin = () => location.origin.replace(/\/admin\/?$/, '');

  let reg = [], pages = [], sel = LOCKED, SET = {}, dirty = false;

  /* ----------------------------------------------------------- template */
  function template(name, email, kind) {
    const d = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const what = kind === 'website' ? 'our website' : 'the game “' + esc(name) + '” (the “App”)';
    return `<p><i>Last updated: ${d}</i></p>
<p>DevChazers (“we”, “us”) respects your privacy. This policy explains what information is collected when you use ${what} and how it is used.</p>
<h2>1. Information we collect</h2>
<ul><li>Information you give us, for example your name and email when you contact us.</li><li>Technical data such as device type, operating system, language and approximate region, collected automatically.</li><li>Anonymous usage data and advertising identifiers used to improve ${kind === 'website' ? 'the website' : 'the App'} and to show ads.</li></ul>
<h2>2. How we use information</h2>
<ul><li>To provide, maintain and improve ${kind === 'website' ? 'our website' : 'the App'}.</li><li>To respond to your messages and support requests.</li><li>To show advertising through third-party partners such as Google AdMob, which may use advertising IDs or cookies.</li><li>To keep our services secure and prevent abuse.</li></ul>
<h2>3. Third-party services</h2>
<p>${kind === 'website' ? 'Our website' : 'The App'} may use third-party services that collect information used to identify you, such as Google Play Services, Google AdMob and Google Analytics / Firebase. Please read their privacy policies for details.</p>
<h2>4. Sharing</h2>
<p>We do not sell your personal data. We share it only with service providers that help us run our services, or when required by law.</p>
<h2>5. Children</h2>
<p>Our services are not directed to children under 13 and we do not knowingly collect their personal data. If you believe a child has given us data, contact us and we will delete it.</p>
<h2>6. Security and retention</h2>
<p>We use reasonable measures to protect your data and keep it only as long as it is needed.</p>
<h2>7. Your rights</h2>
<p>You may request access to, correction of, or deletion of your personal data by contacting us.</p>
<h2>8. Changes to this policy</h2>
<p>We may update this policy. The new date will be shown at the top of this page.</p>
<h2>9. Contact</h2>
<p>Questions? Email <b>${esc(email || 'contact@devchazers.site')}</b>.</p>`;
  }

  /* -------------------------------------------------------------- data */
  async function load() {
    const [s, p] = await Promise.all([DC.getSettings().catch(() => ({})), DC.listPages(true).catch(() => [])]);
    SET = s || {}; pages = p || [];
    try { reg = JSON.parse(SET.privacy_policies || '[]'); if (!Array.isArray(reg)) reg = []; } catch (e) { reg = []; }
    reg = reg.filter(r => r && r.slug);
    dirty = false;
    if (!reg.some(r => r.slug === LOCKED)) { reg.unshift({ slug: LOCKED, name: 'Multiplayer Golf', public: true }); dirty = true; }
    /* adopt any other page that is obviously a privacy policy */
    pages.filter(pg => /privacy/.test(pg.slug) && !reg.some(r => r.slug === pg.slug)).forEach(pg => { reg.push({ slug: pg.slug, name: pg.title.replace(/\s*privacy policy\s*/i, '').trim() || pg.title, public: true }); dirty = true; });
    /* locked one always first */
    reg.sort((a, b) => (a.slug === LOCKED ? -1 : b.slug === LOCKED ? 1 : 0));
    if (!reg.some(r => r.slug === sel)) sel = LOCKED;
  }
  async function saveReg() { await DC.saveSettings({ privacy_policies: JSON.stringify(reg) }); SET.privacy_policies = JSON.stringify(reg); dirty = false; }
  const pageOf = slug => pages.find(p => p.slug === slug);

  /* ------------------------------------------------------------ render */
  function renderChips() {
    q('#pp-chips').innerHTML = reg.map(r => '<button type="button" class="chip' + (r.slug === sel ? ' on' : '') + '" data-slug="' + esc(r.slug) + '">' +
      A.icon('shield') + '<span>' + esc(r.name || r.slug) + '</span>' + (r.slug === LOCKED ? '<em>live</em>' : '') +
      (pageOf(r.slug) && pageOf(r.slug).status !== 'published' ? '<em class="dr">draft</em>' : '') + '</button>').join('');
    q('#pp-count').textContent = reg.length + (reg.length === 1 ? ' policy' : ' policies');
  }
  function renderEditor() {
    const r = reg.find(x => x.slug === sel) || reg[0]; if (!r) return;
    const pg = pageOf(r.slug), locked = r.slug === LOCKED;
    q('#pp-edtitle').textContent = (r.name || r.slug) + ' — Privacy Policy';
    q('#pp_name').value = r.name || '';
    q('#pp_title').value = pg ? pg.title : (r.name ? r.name + ' Privacy Policy' : 'Privacy Policy');
    q('#pp_slug').value = r.slug; q('#pp_slug').readOnly = true;
    q('#pp_status').value = pg ? pg.status : 'published';
    q('#pp_footer').checked = r.public !== false;
    q('#pp_content').innerHTML = pg ? (pg.content || '') : '';
    q('#pp-lock').hidden = !locked;
    q('#pp_del').hidden = locked;
    const url = origin() + '/' + r.slug;
    q('#pp-url').textContent = url; q('#pp_open').href = url;
    q('#pp-missing').hidden = !!pg;
    q('#pp-err').textContent = '';
  }
  function renderAll() { renderChips(); renderEditor(); }

  /* ------------------------------------------------------------ actions */
  q('#pp-chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; sel = b.dataset.slug; renderAll(); });

  q('#pp-toolbar').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !b.dataset.cmd) return; e.preventDefault();
    if (b.dataset.cmd === 'createLink') { const u = prompt('Link URL', 'https://'); if (u) document.execCommand('createLink', false, u); }
    else if (b.dataset.cmd === 'formatBlock') document.execCommand('formatBlock', false, b.dataset.val || 'p');
    else document.execCommand(b.dataset.cmd, false, null);
    q('#pp_content').focus();
  });
  q('#pp_tpl').onclick = async () => {
    const r = reg.find(x => x.slug === sel);
    if (q('#pp_content').textContent.trim() && !(await A.confirm('Replace the current text with a fresh template?', 'Replace'))) return;
    q('#pp_content').innerHTML = template(r.name || 'Game', SET.contact_email, /website/i.test(r.name) ? 'website' : 'game');
  };

  q('#pp_save').onclick = async () => {
    const r = reg.find(x => x.slug === sel), err = q('#pp-err'); err.textContent = '';
    const title = q('#pp_title').value.trim(), name = q('#pp_name').value.trim();
    if (!name) { err.textContent = 'Policy name is required.'; return; }
    if (!title) { err.textContent = 'Page title is required.'; return; }
    const btn = q('#pp_save'); btn.disabled = true;
    try {
      const pg = pageOf(r.slug);
      const row = { ...(pg || {}), title, slug: r.slug, content: q('#pp_content').innerHTML, status: q('#pp_status').value, visibility: 'public',
        seo_title: (pg && pg.seo_title) || title, seo_description: (pg && pg.seo_description) || '' };
      const saved = await DC.savePage(row);
      pages = pages.filter(p => p.slug !== r.slug).concat(saved || row);
      r.name = name; r.public = q('#pp_footer').checked;
      await saveReg();
      renderAll(); A.toast('Privacy policy saved');
    } catch (e) { err.textContent = 'Save failed: ' + DC.friendly(e); }
    btn.disabled = false;
  };
  q('#pp_copy').onclick = async () => {
    const url = q('#pp-url').textContent;
    try { await navigator.clipboard.writeText(url); A.toast('Copied: ' + url); } catch (e) { A.toast(url); }
  };
  q('#pp_del').onclick = async () => {
    const r = reg.find(x => x.slug === sel); if (!r || r.slug === LOCKED) return;
    if (!(await A.confirm('Delete the privacy policy “' + (r.name || r.slug) + '” and its page /' + r.slug + ' ?', 'Delete'))) return;
    try {
      const pg = pageOf(r.slug); if (pg) await DC.deletePage(pg);
      pages = pages.filter(p => p.slug !== r.slug); reg = reg.filter(x => x.slug !== r.slug); sel = LOCKED;
      await saveReg(); renderAll(); A.toast('Policy deleted');
    } catch (e) { A.toast(DC.friendly(e), true); }
  };

  /* new policy */
  q('#pp_new').onclick = () => { q('#pp-newbox').hidden = false; q('#pn_name').value = ''; q('#pn_slug').value = ''; q('#pn_slug').dataset.touched = ''; q('#pn-err').textContent = ''; q('#pn_name').focus(); };
  q('#pn_cancel').onclick = () => q('#pp-newbox').hidden = true;
  q('#pn_name').oninput = () => { if (!q('#pn_slug').dataset.touched) { const s = slugify(q('#pn_name').value); q('#pn_slug').value = s ? s + '-privacy-policy' : ''; } updNewUrl(); };
  q('#pn_slug').oninput = () => { q('#pn_slug').dataset.touched = '1'; updNewUrl(); };
  const updNewUrl = () => q('#pn-url').textContent = origin() + '/' + (q('#pn_slug').value || '…');
  q('#pn_create').onclick = async () => {
    const err = q('#pn-err'); err.textContent = '';
    const name = q('#pn_name').value.trim(), slug = slugify(q('#pn_slug').value), kind = q('#pn_kind').value;
    if (!name) { err.textContent = 'Enter the game / website name.'; return; }
    if (!slug) { err.textContent = 'Enter a URL slug.'; return; }
    if (RESERVED.has(slug) || slug.includes('.')) { err.textContent = 'This slug is reserved — choose another.'; return; }
    if (pageOf(slug) || reg.some(r => r.slug === slug)) { err.textContent = 'A page / policy with this URL already exists.'; return; }
    const btn = q('#pn_create'); btn.disabled = true;
    try {
      const title = kind === 'website' ? name + ' Privacy Policy' : name + ' — Privacy Policy';
      const saved = await DC.savePage({ title, slug, content: template(name, SET.contact_email, kind), seo_title: title, seo_description: 'Privacy policy for ' + name + '.', status: 'published', visibility: 'public' });
      pages.push(saved); reg.push({ slug, name, public: true }); sel = slug;
      await saveReg(); q('#pp-newbox').hidden = true; renderAll();
      A.toast('Created. Public URL: ' + origin() + '/' + slug);
      q('#pp-editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { err.textContent = 'Could not create: ' + DC.friendly(e); }
    btn.disabled = false;
  };

  A.hooks.privacy = { async show() { await load(); q('#pp-newbox').hidden = true; renderAll(); if (dirty) { try { await saveReg(); } catch (e) { } } } };
})();
