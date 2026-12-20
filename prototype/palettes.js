// Un thème = boîtier (plate, body, knob), touches (cap, hover), LED/écran (accent, warn) et page (bg*, panel, chip…).
const hex = (h, s, l) => {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
};
const tints = (h, s, ls) => ls.map(l => hex(h, s, l));
// h/s : teinte et saturation du boîtier ; page claire et sombre suivent la même teinte.
const tone = (h, s, accent, rest) => ({
  plate: tints(h, s, [36, 28, 22, 17]),
  body: tints(h, s, [22, 21, 41]).map(c => parseInt(c.slice(1), 16)),
  knob: tints(h, s / 3, [91, 72, 55, 72, 96, 70, 53, 72, 91]),
  bg: tints(h, s * .5, [98, 92, 89]),
  bgDark: tints(h, s * 1.6, [24, 12, 8]),
  panel: hex(h, s * 1.3, 17), panelOn: hex(h, s * 1.3, 27), nav: hex(h, s, 14),
  label: '#d3d8de', sub: '#bdc4ca', arcOff: '#171d21', accent, arc: accent, ...rest,
});

const N = {
  mint: { fr: 'Menthe', en: 'Mint', es: 'Menta', de: 'Minze' },
  amber: { fr: 'Ambre', en: 'Amber', es: 'Ámbar', de: 'Bernstein' },
  violet: { fr: 'Violet', en: 'Violet', es: 'Violeta', de: 'Violett' },
  coral: { fr: 'Corail', en: 'Coral', es: 'Coral', de: 'Koralle' },
  ocean: { fr: 'Océan', en: 'Ocean', es: 'Océano', de: 'Ozean' },
  bw: { fr: 'Blanc & noir', en: 'Black & white', es: 'Blanco y negro', de: 'Schwarz-Weiß' },
  ivory: { fr: 'Ivoire & marine', en: 'Ivory & navy', es: 'Marfil y marino', de: 'Elfenbein & Marine' },
};

export const palettes = {
  mint: {
    name: N.mint, ...tone(213, 7, '#52f5df', { warn: '#ff912e', cap: 0x383d43, hover: 0x545b62, chip: '#163f3e', ink: '#afffef', ui: '#0dab92' }),
    plate: ['#555b62', '#40454c', '#34393e', '#272b30'], body: [0x34373c, 0x31343a, 0x62676c],
    knob: ['#e9e9e7', '#b3b6ba', '#84888f', '#c4c6c6', '#f4f4f3', '#aeafb1', '#80838a', '#b3b6b9', '#e9e9e7'],
    bg: ['#f9faf9', '#eaedec', '#e1e5e5'], bgDark: ['#30464a', '#172326', '#101618'], panel: '#243234', panelOn: '#385254', nav: '#222629',
  },
  amber: { name: N.amber, ...tone(32, 14, '#ffb341', { warn: '#ff5a4d', cap: 0x453a30, hover: 0x655445, chip: '#4a3210', ink: '#ffdfa0', ui: '#c77700' }) },
  violet: { name: N.violet, ...tone(268, 22, '#c58bff', { warn: '#ff7ad9', cap: 0x3b3552, hover: 0x585075, chip: '#35255a', ink: '#e6d2ff', ui: '#8a4bd8' }) },
  coral: { name: N.coral, ...tone(350, 16, '#ff7a90', { warn: '#ffd166', cap: 0x4a343a, hover: 0x69494f, chip: '#55202c', ink: '#ffd3da', ui: '#d63d5c' }) },
  ocean: { name: N.ocean, ...tone(214, 30, '#6cb4ff', { warn: '#ffd24a', cap: 0x2f3e52, hover: 0x475c78, chip: '#12355e', ink: '#cfe6ff', ui: '#1f77d4' }) },
  // Thèmes bicolores : boîtier clair, touches et bouton sombres.
  bw: {
    name: N.bw,
    ...tone(0, 0, '#ffffff', { warn: '#c4c4c4', cap: 0x17191b, hover: 0x3a3d41, chip: '#17191b', ink: '#ffffff', ui: '#2b2f33', label: '#1b1d1f', sub: '#55595e', arc: '#17191b', arcOff: '#c6c7c9' }),
    plate: tints(0, 2, [93, 88, 84, 80]), body: [0x9a9c9f, 0xb4b6b9, 0xe4e5e6],
    knob: tints(0, 0, [30, 18, 9, 18, 36, 16, 8, 18, 30]),
    bg: ['#fafafa', '#ececec', '#dedede'], bgDark: ['#3a3a3a', '#1b1b1b', '#0d0d0d'], panel: '#2a2a2a', panelOn: '#474747', nav: '#17191b',
  },
  ivory: {
    name: N.ivory,
    ...tone(215, 40, '#ffd27a', { warn: '#ff7a5c', cap: 0x1e2f52, hover: 0x3a4f7a, chip: '#1e2f52', ink: '#ffe6b0', ui: '#274a8a', label: '#1e2f52', sub: '#4a5a7a', arc: '#f08a00' }),
    plate: tints(42, 35, [92, 88, 84, 79]), body: [0xb5a98c, 0xcbbf9f, 0xefe6cf],
    knob: tints(215, 40, [30, 20, 12, 20, 36, 18, 11, 20, 30]),
    bg: ['#fbf7ec', '#f0e9d6', '#e4dcc4'], bgDark: ['#2c3e66', '#162341', '#0c1428'],
  },
};
