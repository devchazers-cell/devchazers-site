/* DevChazers theme loader.
   - Runs in <head> BEFORE the page paints, so there is no colour flash.
   - Default theme = "bw" (Black & White). Admin → Themes can change it; the choice
     is stored in Supabase (site_settings.site_theme) and cached in localStorage.
   - Built-in themes: "bw", "neon" (the original purple/cyan look).
   - Custom themes: created in Admin → Themes, stored as JSON in site_settings.custom_themes. */
(function () {
  var root = document.documentElement, LS = 'dc_theme_v2';
  var DEFAULT = 'bw';
  var NEON_ICON = 'logo/logo-icon-nova.svg';

  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0;
    var n = parseInt(m[1], 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  function rgb(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '0,0,0';
    var n = parseInt(m[1], 16); return (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255);
  }
  var VARS = ['--bg', '--bg-rgb', '--bg2', '--card', '--bd', '--tx', '--mut', '--g', '--a', '--primary', '--accent', '--pink', '--on', '--grad', '--glow', '--soft', '--dot', '--line-rgb'];

  function clear() { VARS.forEach(function (v) { root.style.removeProperty(v); }); root.removeAttribute('data-logo'); }

  function applyCustom(t) {
    var bg = t.bg || '#0a0a14', card = t.card || '#161628', tx = t.text || '#e8e8f5',
        a = t.accent || '#7c4dff', a2 = t.accent2 || a, bd = t.border || '#23233d', mut = t.muted || '#9a9ab8';
    var s = root.style;
    s.setProperty('--bg', bg); s.setProperty('--bg-rgb', rgb(bg)); s.setProperty('--bg2', card); s.setProperty('--card', card);
    s.setProperty('--bd', bd); s.setProperty('--tx', tx); s.setProperty('--mut', mut);
    s.setProperty('--g', a); s.setProperty('--a', a); s.setProperty('--primary', a); s.setProperty('--accent', a2); s.setProperty('--pink', a2);
    s.setProperty('--on', lum(a) > 0.55 ? '#000' : '#fff');
    s.setProperty('--grad', 'linear-gradient(135deg,' + a + ',' + a2 + ')');
    s.setProperty('--glow', 'rgba(' + rgb(a) + ',.16)'); s.setProperty('--soft', 'rgba(' + rgb(a2) + ',.10)');
    s.setProperty('--dot', 'rgba(' + rgb(a) + ',.75)'); s.setProperty('--line-rgb', rgb(a2));
    if (t.logo) {
      root.setAttribute('data-logo', '1');
      window.DC_THEME_LOGO = t.logo;
    } else root.removeAttribute('data-logo');
  }

  function swapLogos(src) {
    var list = document.querySelectorAll('.logo-img,.hero-logo,#intro .bwlogo');
    for (var i = 0; i < list.length; i++) list[i].setAttribute('src', src);
  }

  /* id: 'bw' | 'neon' | 'custom:<id>'   customs: array from settings */
  function apply(id, customs) {
    clear();
    var theme = 'bw';
    if (id === 'neon') theme = 'neon';
    else if (id && id.indexOf('custom:') === 0) {
      var t = (customs || []).filter(function (x) { return 'custom:' + x.id === id; })[0];
      if (t) { theme = 'custom'; applyCustom(t); }
    }
    root.setAttribute('data-theme', theme);
    if (theme === 'custom' && root.getAttribute('data-logo') === '1' && window.DC_THEME_LOGO) swapLogos(window.DC_THEME_LOGO);
    else swapLogos(window.DC_BW_LOGO || 'logo/devchazers-bw-logo.png');
    var ic = document.querySelector('link[rel="icon"]');
    if (ic && !window.DC_CUSTOM_FAVICON) { ic.setAttribute('href', theme === 'neon' ? NEON_ICON : 'logo/devchazers-bw-favicon.png'); ic.setAttribute('type', theme === 'neon' ? 'image/svg+xml' : 'image/png'); }
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', theme === 'neon' ? '#0a0a14' : (getComputedStyle(root).getPropertyValue('--bg') || '#000').trim());
    try { window.dispatchEvent(new CustomEvent('dc-theme', { detail: { theme: theme } })); } catch (e) { }
  }

  /* 1) instant, from cache */
  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { }
  var id = (cached && cached.id) || DEFAULT;
  root.setAttribute('data-theme', id === 'neon' ? 'neon' : (id.indexOf('custom:') === 0 ? 'custom' : 'bw'));
  if (cached && id.indexOf('custom:') === 0) apply(id, cached.customs);

  document.addEventListener('DOMContentLoaded', function () {
    var d = root.getAttribute('data-logo') === '1' && window.DC_THEME_LOGO;
    swapLogos(d ? window.DC_THEME_LOGO : 'logo/devchazers-bw-logo.png');
  });

  /* 2) from Supabase settings (called by site.js once settings arrive) */
  window.DCTheme = {
    apply: apply,
    fromSettings: function (SET) {
      var customs = []; try { customs = JSON.parse(SET.custom_themes || '[]'); } catch (e) { }
      var want = SET.site_theme || DEFAULT, prev = /[?&]previewTheme=([^&]+)/.exec(location.search);
      if (prev) { apply(decodeURIComponent(prev[1]), customs); return; }   /* admin "Preview": never saved */
      apply(want, customs);
      try { localStorage.setItem(LS, JSON.stringify({ id: want, customs: customs })); } catch (e) { }
    },
    /* used by the admin live preview */
    VARS: VARS
  };
})();
