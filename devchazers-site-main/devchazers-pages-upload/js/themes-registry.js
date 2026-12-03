/* ============================================================================
   DevChazers Theme Registry — shared by the public site & Admin Panel.
   Default theme on website load: 'bw' (Monochrome Noir with DC logo).
   ========================================================================== */
(function () {
  'use strict';

  var THEMES = [
    {
      id: 'bw',
      name: 'Black & White',
      badge: 'Default · DC Signature',
      group: 'signature',
      logoMode: 'bw',
      desc: 'Pure monochrome jet-black & crisp white aesthetic featuring the official DC DevChazers emblem.',
      swatches: ['#050505', '#141414', '#d4d4d4', '#ffffff'],
      vars: {
        '--bg': '#050505',
        '--bg2': '#0d0d0d',
        '--card': '#111111',
        '--bd': '#262626',
        '--tx': '#f5f5f5',
        '--mut': '#a3a3a3',
        '--g': '#ffffff',
        '--a': '#ffffff',
        '--primary': '#ffffff',
        '--accent': '#e5e5e5',
        '--pink': '#d4d4d4',
        '--grad': 'linear-gradient(135deg,#ffffff,#bdbdbd)',
        '--glow1': 'rgba(255,255,255,.07)',
        '--glow2': 'rgba(255,255,255,.04)',
        '--hero-g1': 'rgba(255,255,255,.11)',
        '--hero-g2': 'rgba(255,255,255,.06)',
        '--btn-pri-tx': '#000000',
        '--header-bg': 'rgba(5,5,5,.9)',
        '--footer-bg': '#030303',
        '--shadow-accent': 'rgba(255,255,255,.22)',
        '--wm-color': 'rgba(255,255,255,.055)'
      },
      particles: { dot: 'rgba(255,255,255,.78)', lineRgb: '255,255,255' },
      themeColor: '#050505'
    },
    {
      id: 'nova',
      name: 'NovaForge Classic',
      badge: 'Original Theme',
      group: 'nova',
      logoMode: 'nova',
      desc: 'The original DevChazers cosmic dark theme with electric purple & neon cyan highlights.',
      swatches: ['#0a0a14', '#161628', '#7c4dff', '#00e5ff'],
      vars: {
        '--bg': '#0a0a14',
        '--bg2': '#11111f',
        '--card': '#161628',
        '--bd': '#23233d',
        '--tx': '#e8e8f5',
        '--mut': '#9a9ab8',
        '--g': '#00e5ff',
        '--a': '#00e5ff',
        '--primary': '#7c4dff',
        '--accent': '#00e5ff',
        '--pink': '#ff3d81',
        '--grad': 'linear-gradient(135deg,#7c4dff,#00e5ff)',
        '--glow1': 'rgba(124,77,255,.14)',
        '--glow2': 'rgba(0,229,255,.08)',
        '--hero-g1': 'rgba(124,77,255,.25)',
        '--hero-g2': 'rgba(0,229,255,.20)',
        '--btn-pri-tx': '#ffffff',
        '--header-bg': 'rgba(10,10,20,.9)',
        '--footer-bg': '#06060d',
        '--shadow-accent': 'rgba(124,77,255,.4)',
        '--wm-color': 'rgba(124,77,255,.08)'
      },
      particles: { dot: 'rgba(0,229,255,.72)', lineRgb: '124,77,255' },
      themeColor: '#0a0a14'
    },
    {
      id: 'nova-crimson',
      name: 'Crimson Ember',
      badge: 'Nova Color',
      group: 'nova',
      logoMode: 'nova',
      desc: 'NovaForge layout re-skinned in fiery crimson red & molten amber gold.',
      swatches: ['#10090d', '#1d1118', '#ff2a55', '#ff9f1c'],
      vars: {
        '--bg': '#10090d',
        '--bg2': '#180e14',
        '--card': '#1d1118',
        '--bd': '#38202c',
        '--tx': '#f7ebf0',
        '--mut': '#b89aa8',
        '--g': '#ff9f1c',
        '--a': '#ff9f1c',
        '--primary': '#ff2a55',
        '--accent': '#ff9f1c',
        '--pink': '#ff5c8a',
        '--grad': 'linear-gradient(135deg,#ff2a55,#ff9f1c)',
        '--glow1': 'rgba(255,42,85,.16)',
        '--glow2': 'rgba(255,159,28,.10)',
        '--hero-g1': 'rgba(255,42,85,.26)',
        '--hero-g2': 'rgba(255,159,28,.18)',
        '--btn-pri-tx': '#ffffff',
        '--header-bg': 'rgba(16,9,13,.9)',
        '--footer-bg': '#090507',
        '--shadow-accent': 'rgba(255,42,85,.4)',
        '--wm-color': 'rgba(255,42,85,.08)'
      },
      particles: { dot: 'rgba(255,159,28,.75)', lineRgb: '255,42,85' },
      themeColor: '#10090d'
    },
    {
      id: 'nova-emerald',
      name: 'Emerald Matrix',
      badge: 'Nova Color',
      group: 'nova',
      logoMode: 'nova',
      desc: 'NovaForge layout re-skinned in crisp emerald green & luminous cyber mint.',
      swatches: ['#07120e', '#0f201a', '#10b981', '#34d399'],
      vars: {
        '--bg': '#07120e',
        '--bg2': '#0c1b15',
        '--card': '#0f201a',
        '--bd': '#1d3c31',
        '--tx': '#e8f7f1',
        '--mut': '#8fb8a8',
        '--g': '#34d399',
        '--a': '#34d399',
        '--primary': '#10b981',
        '--accent': '#34d399',
        '--pink': '#2dd4bf',
        '--grad': 'linear-gradient(135deg,#059669,#34d399)',
        '--glow1': 'rgba(16,185,129,.16)',
        '--glow2': 'rgba(52,211,153,.10)',
        '--hero-g1': 'rgba(16,185,129,.25)',
        '--hero-g2': 'rgba(52,211,153,.18)',
        '--btn-pri-tx': '#04140e',
        '--header-bg': 'rgba(7,18,14,.9)',
        '--footer-bg': '#040a08',
        '--shadow-accent': 'rgba(16,185,129,.38)',
        '--wm-color': 'rgba(16,185,129,.08)'
      },
      particles: { dot: 'rgba(52,211,153,.75)', lineRgb: '16,185,129' },
      themeColor: '#07120e'
    },
    {
      id: 'nova-solar',
      name: 'Solar Gold',
      badge: 'Nova Color',
      group: 'nova',
      logoMode: 'nova',
      desc: 'NovaForge layout re-skinned in championship gold & warm sunset coral.',
      swatches: ['#120e07', '#1f180c', '#f59e0b', '#fb7185'],
      vars: {
        '--bg': '#120e07',
        '--bg2': '#1a140a',
        '--card': '#1f180c',
        '--bd': '#3b2e19',
        '--tx': '#faf4e8',
        '--mut': '#baa98c',
        '--g': '#fbbf24',
        '--a': '#fbbf24',
        '--primary': '#f59e0b',
        '--accent': '#fbbf24',
        '--pink': '#fb7185',
        '--grad': 'linear-gradient(135deg,#f59e0b,#fb7185)',
        '--glow1': 'rgba(245,158,11,.15)',
        '--glow2': 'rgba(251,113,133,.10)',
        '--hero-g1': 'rgba(245,158,11,.24)',
        '--hero-g2': 'rgba(251,113,133,.18)',
        '--btn-pri-tx': '#160f04',
        '--header-bg': 'rgba(18,14,7,.9)',
        '--footer-bg': '#0a0804',
        '--shadow-accent': 'rgba(245,158,11,.4)',
        '--wm-color': 'rgba(245,158,11,.08)'
      },
      particles: { dot: 'rgba(251,191,36,.78)', lineRgb: '245,158,11' },
      themeColor: '#120e07'
    },
    {
      id: 'nova-royal',
      name: 'Royal Cobalt',
      badge: 'Nova Color',
      group: 'nova',
      logoMode: 'nova',
      desc: 'NovaForge layout re-skinned in deep cobalt blue & arctic sky highlights.',
      swatches: ['#070d18', '#101a2e', '#3b82f6', '#38bdf8'],
      vars: {
        '--bg': '#070d18',
        '--bg2': '#0d1526',
        '--card': '#101a2e',
        '--bd': '#1f3254',
        '--tx': '#ebf2ff',
        '--mut': '#8ea6cc',
        '--g': '#38bdf8',
        '--a': '#38bdf8',
        '--primary': '#3b82f6',
        '--accent': '#38bdf8',
        '--pink': '#818cf8',
        '--grad': 'linear-gradient(135deg,#2563eb,#38bdf8)',
        '--glow1': 'rgba(59,130,246,.16)',
        '--glow2': 'rgba(56,189,248,.10)',
        '--hero-g1': 'rgba(59,130,246,.26)',
        '--hero-g2': 'rgba(56,189,248,.20)',
        '--btn-pri-tx': '#ffffff',
        '--header-bg': 'rgba(7,13,24,.9)',
        '--footer-bg': '#040810',
        '--shadow-accent': 'rgba(59,130,246,.42)',
        '--wm-color': 'rgba(59,130,246,.09)'
      },
      particles: { dot: 'rgba(56,189,248,.75)', lineRgb: '59,130,246' },
      themeColor: '#070d18'
    },
    {
      id: 'nova-magenta',
      name: 'Cyber Magenta',
      badge: 'Nova Color',
      group: 'nova',
      logoMode: 'nova',
      desc: 'NovaForge layout re-skinned in electric neon pink & ultraviolet synthwave.',
      swatches: ['#110815', '#1d1026', '#ec4899', '#a855f7'],
      vars: {
        '--bg': '#110815',
        '--bg2': '#180d1f',
        '--card': '#1d1026',
        '--bd': '#381f47',
        '--tx': '#f8ebfc',
        '--mut': '#b89ac4',
        '--g': '#f472b6',
        '--a': '#f472b6',
        '--primary': '#ec4899',
        '--accent': '#f472b6',
        '--pink': '#a855f7',
        '--grad': 'linear-gradient(135deg,#ec4899,#a855f7)',
        '--glow1': 'rgba(236,72,153,.16)',
        '--glow2': 'rgba(168,85,247,.11)',
        '--hero-g1': 'rgba(236,72,153,.26)',
        '--hero-g2': 'rgba(168,85,247,.20)',
        '--btn-pri-tx': '#ffffff',
        '--header-bg': 'rgba(17,8,21,.9)',
        '--footer-bg': '#09040c',
        '--shadow-accent': 'rgba(236,72,153,.42)',
        '--wm-color': 'rgba(236,72,153,.09)'
      },
      particles: { dot: 'rgba(244,114,182,.76)', lineRgb: '168,85,247' },
      themeColor: '#110815'
    },
    {
      id: 'nova-ocean',
      name: 'Cyber Teal',
      badge: 'Nova Color',
      group: 'nova',
      logoMode: 'nova',
      desc: 'NovaForge layout re-skinned in deep ocean teal & electric indigo.',
      swatches: ['#071116', '#0e1d26', '#14b8a6', '#6366f1'],
      vars: {
        '--bg': '#071116',
        '--bg2': '#0c1820',
        '--card': '#0e1d26',
        '--bd': '#1c3847',
        '--tx': '#e8f6fa',
        '--mut': '#8cb3c2',
        '--g': '#2dd4bf',
        '--a': '#2dd4bf',
        '--primary': '#14b8a6',
        '--accent': '#2dd4bf',
        '--pink': '#6366f1',
        '--grad': 'linear-gradient(135deg,#14b8a6,#6366f1)',
        '--glow1': 'rgba(20,184,166,.16)',
        '--glow2': 'rgba(99,102,241,.11)',
        '--hero-g1': 'rgba(20,184,166,.25)',
        '--hero-g2': 'rgba(99,102,241,.20)',
        '--btn-pri-tx': '#ffffff',
        '--header-bg': 'rgba(7,17,22,.9)',
        '--footer-bg': '#040a0e',
        '--shadow-accent': 'rgba(20,184,166,.4)',
        '--wm-color': 'rgba(20,184,166,.08)'
      },
      particles: { dot: 'rgba(45,212,191,.76)', lineRgb: '99,102,241' },
      themeColor: '#071116'
    }
  ];

  var DEFAULT_ID = 'bw';

  function get(id) {
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === id) return THEMES[i];
    }
    return THEMES[0];
  }

  function apply(id) {
    var t = get(id || DEFAULT_ID);
    var root = document.documentElement;
    root.dataset.theme = t.id;
    root.dataset.logoMode = t.logoMode;
    Object.keys(t.vars).forEach(function (k) {
      root.style.setProperty(k, t.vars[k]);
    });
    window.DC_ACTIVE_THEME = t.id;
    window.DC_PARTICLE_COLORS = t.particles;

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.themeColor);

    var fav = document.querySelector('link[rel="icon"]');
    if (fav && !fav.dataset.customFavicon) {
      var prefix = window.DC_ROOT || './';
      fav.href = t.logoMode === 'bw'
        ? prefix + 'logo/logo-bw-icon.png'
        : prefix + 'logo/logo-icon-nova.svg';
    }

    try {
      window.dispatchEvent(new CustomEvent('dc:themechange', { detail: t }));
    } catch (e) { }
    return t;
  }

  window.DC_THEMES = {
    DEFAULT_ID: DEFAULT_ID,
    list: THEMES,
    get: get,
    apply: apply
  };
})();
