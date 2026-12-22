/* Eskaripelit — Riso Hub Tiles
 * Hand-cut paper shapes in a few flat inks (shared/palette.css --ink-*), viewBox 0 0 512 512.
 * No outlines and no offset shadows. Where two inks overlap, the mixed colour has its own token,
 * so tiles never need blend modes. The tile colour itself comes from .tile-* in shared/style.css.
 */
window.EskariHubIcons = (() => {
  /* SIL Andika Bold outlines, centred on 0,0 with a cap height of 100 */
  const GLYPHS = {
    '1': 'M30.8 50H-30.2V33.9H-9.2V-30.1L-28.4 -19.7L-30.8 -37.5L-9.2 -50H9.7V33.9H30.8Z',
    '2': 'M33.7 32.2V50H-33.4V34.9Q-26.4 29.9 -18.7 23.3Q-11 16.7 -4.2 9.3Q2.5 1.9 6.7 -5.5Q11 -12.9 11 -19.5Q11 -25.6 7.3 -30.1Q3.6 -34.6 -4.3 -34.6Q-10.6 -34.6 -17.6 -31Q-24.7 -27.5 -29.3 -21.9L-33.7 -38.4Q-30.6 -42.2 -25.5 -45.2Q-20.4 -48.2 -14.4 -50Q-8.4 -51.7 -2.6 -51.7Q7.4 -51.7 14.9 -48.2Q22.4 -44.7 26.5 -38.2Q30.7 -31.8 30.7 -22.9Q30.7 -14.6 26.8 -6.5Q23 1.6 17 9Q10.9 16.3 4.2 22.5Q-2.4 28.7 -8 33.2H10.1Q16.9 33.2 21.1 33.2Q25.2 33.1 28.1 32.9Q31 32.7 33.7 32.2Z',
    '3': 'M-15.1 -10.6H-8.9Q-2.7 -10.6 2.1 -12.8Q6.9 -15 9.7 -18.4Q12.4 -21.8 12.4 -25.5Q12.4 -30.1 8 -32.9Q3.7 -35.6 -1.4 -35.6Q-9.2 -35.6 -15.9 -33.3Q-22.6 -31 -28.4 -25L-30.8 -40.8Q-26.7 -45.4 -18.7 -48.6Q-10.6 -51.7 -2.1 -51.7Q7.8 -51.7 15.4 -48.9Q22.9 -46 27.2 -40.7Q31.5 -35.4 31.5 -28.1Q31.5 -21.8 28 -16.6Q24.6 -11.4 19.5 -7.9Q14.5 -4.5 9.6 -3.4Q13.2 -2.8 17.6 -1.3Q22 0.3 25.9 3.2Q29.9 6.1 32.4 10.8Q34.9 15.4 34.9 22.3Q34.9 30.3 29.8 37Q24.7 43.7 15.8 47.7Q6.8 51.7 -4.5 51.7Q-13.6 51.7 -21.5 48.9Q-29.5 46.1 -34.9 41.1L-32.5 22.3Q-26.9 28.6 -19.1 32.1Q-11.3 35.6 -3.1 35.6Q1.8 35.6 6.1 33.8Q10.3 32.1 12.8 28.8Q15.4 25.5 15.4 20.9Q15.4 14.6 9.1 10.2Q2.7 5.8 -8.9 5.8H-15.1Z',
    '?': 'M8.2 15.8H-9.9Q-9.9 5.2 -7.8 -2.3Q-5.8 -9.8 -2.8 -14.9Q0.1 -20.1 2.5 -23.6Q4.3 -26 5.4 -27.9Q6.5 -29.9 6.5 -31.5Q6.5 -34.5 4.1 -36.6Q1.7 -38.7 -3.3 -38.7Q-8.4 -38.7 -13.7 -36.4Q-19 -34 -22.9 -30L-26 -46.4Q-23.8 -48.6 -19.9 -50.7Q-16 -52.7 -11.1 -54.1Q-6.3 -55.5 -1.4 -55.5Q11.8 -55.5 18.9 -49.2Q26 -42.9 26 -33.6Q26 -29.7 24.2 -26.5Q22.5 -23.4 19.9 -19.9Q17.4 -16.3 14.7 -11.7Q11.9 -7.1 10.1 -0.4Q8.2 6.2 8.2 15.8ZM-12.7 39.7Q-12.7 34.5 -9.3 31.1Q-5.9 27.7 -0.7 27.7Q4.6 27.7 7.9 31.1Q11.3 34.5 11.3 39.7Q11.3 45.1 7.9 48.4Q4.6 51.7 -0.7 51.7Q-5.9 51.7 -9.3 48.4Q-12.7 45.1 -12.7 39.7Z',
    'K': 'M12.9 -50H36L-12.1 3.7L-16.8 0.7L-26.3 -0.1ZM-25.1 -0.1 -9.7 -6.8 41.4 50H16.1ZM-20.9 -50V50H-41.4Q-40.7 45.9 -40.5 38.1Q-40.4 30.3 -40.4 20.2V-20.2Q-40.4 -30.3 -40.5 -38.1Q-40.7 -45.9 -41.4 -50Z',
    'A': 'M-26 50H-46.4Q-44.6 45.8 -42.7 40.6Q-40.8 35.4 -37.5 25.7L-12.2 -50H12.2L37.5 25.7Q40.8 35.3 42.7 40.6Q44.7 45.9 46.4 50H26.4L18.8 25.7H-18.5ZM14.1 11 0 -34.1 -14 11Z',
    'L': 'M-11.5 34.2H3.3Q13 34.2 20.5 34.1Q28 33.9 32 33.2V50H-32Q-31.3 45.9 -31.1 38.1Q-31 30.3 -31 20.2V-20.2Q-31 -30.3 -31.1 -38.1Q-31.3 -45.9 -32 -50H-11.5Z',
    'P': 'M-15.4 14.2V20.2Q-15.4 30.3 -15.2 38.2Q-15.1 46 -14.4 50H-36Q-35.2 45.9 -35.1 38.1Q-34.9 30.3 -34.9 20.2V-18.5Q-34.9 -28.6 -35.1 -37.2Q-35.2 -45.9 -36 -50Q-36 -50 -32.6 -50.1Q-29.3 -50.2 -24 -50.3Q-18.8 -50.5 -12.7 -50.6Q-6.6 -50.7 -1.2 -50.7Q9.9 -50.7 18.3 -47.2Q26.6 -43.7 31.3 -36.7Q36 -29.7 36 -19.2Q36 -8.6 31.2 -1Q26.4 6.6 17.9 10.8Q9.5 14.9 -1.8 14.9Q-9 14.9 -15.4 14.2ZM-15.4 -34.9V-0.7Q-13.2 -0.3 -10.1 -0.2Q-7.1 0 -3.9 0Q6 0 11.2 -4.6Q16.4 -9.2 16.4 -18.5Q16.4 -26 11.8 -30.6Q7.2 -35.3 -3.6 -35.3Q-7.6 -35.3 -10.1 -35.2Q-12.5 -35.1 -15.4 -34.9Z',
    'U': 'M19.3 -50H39.9Q39.2 -45.9 39 -38.4Q38.9 -30.8 38.9 -20.2V14.7Q38.9 31.4 29.1 41.6Q19.4 51.7 0.2 51.7Q-19.3 51.7 -29.1 41.6Q-38.9 31.4 -38.9 14.7V-20.2Q-38.9 -30.3 -39 -38.1Q-39.1 -45.9 -39.9 -50H-19.3V11.6Q-19.3 19 -17.6 24.5Q-15.9 30 -11.7 33Q-7.4 36 0.2 36Q7.6 36 11.8 33Q15.9 30 17.6 24.5Q19.3 19 19.3 11.6Z'
  };

  function glyph(ch, x, y, h, fill = 'var(--ink-teal)') {
    return `<path d="${GLYPHS[ch]}" fill="${fill}" transform="translate(${x} ${y}) scale(${h / 100})" />`;
  }

  const shape = (d, fill) => `<path d="${d}" fill="${fill}" />`;
  const turn = (deg, x, y, inner) => `<g transform="rotate(${deg} ${x} ${y})">${inner}</g>`;
  const line = (d, w, stroke = 'var(--ink-teal)') =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" />`;

  /* Slight misprint: a sliver of white paper shows along the top-left edge (never on letters or numbers) */
  const print = (d, fill) => `${shape(d, 'var(--surface)')}<g transform="translate(2.5 3)">${shape(d, fill)}</g>`;

  /* Fixed unevenness, so every shape looks cut with scissors but never changes between visits */
  const WOBBLE = [0.02, -0.025, 0.012, -0.015, 0.028, -0.008, -0.022, 0.016];
  const wob = (i) => WOBBLE[i % WOBBLE.length];
  const n = (v) => v.toFixed(1);

  function disc(cx, cy, r, seed = 0) {
    const [e, s, w, t] = [0, 1, 2, 3].map(i => r * (1 + wob(seed + i)));
    const k = 0.5523;
    return `M${n(cx)},${n(cy - t)} C${n(cx + e * k)},${n(cy - t)} ${n(cx + e)},${n(cy - t * k)} ${n(cx + e)},${n(cy)}`
      + ` C${n(cx + e)},${n(cy + s * k)} ${n(cx + e * k)},${n(cy + s)} ${n(cx)},${n(cy + s)}`
      + ` C${n(cx - w * k)},${n(cy + s)} ${n(cx - w)},${n(cy + s * k)} ${n(cx - w)},${n(cy)}`
      + ` C${n(cx - w)},${n(cy - t * k)} ${n(cx - w * k)},${n(cy - t)} ${n(cx)},${n(cy - t)} Z`;
  }

  function polygon(points, radius) {
    const toward = (a, b) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [a[0] + ((b[0] - a[0]) * radius) / len, a[1] + ((b[1] - a[1]) * radius) / len];
    };
    return points.map((p, i) => {
      const from = toward(p, points[(i + points.length - 1) % points.length]);
      const to = toward(p, points[(i + 1) % points.length]);
      return `${i ? 'L' : 'M'}${n(from[0])},${n(from[1])} Q${n(p[0])},${n(p[1])} ${n(to[0])},${n(to[1])}`;
    }).join(' ') + ' Z';
  }

  function card(cx, cy, w, h, seed = 0, radius = 30) {
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    return polygon(corners.map(([sx, sy], i) => [
      cx + sx * (w / 2) * (1 + wob(seed + i)),
      cy + sy * (h / 2) * (1 + wob(seed + i + 3))
    ]), radius);
  }

  const RED = 'var(--ink-red)';
  const YELLOW = 'var(--ink-yellow)';
  const TEAL = 'var(--ink-teal)';
  const GREEN = 'var(--ink-green)';
  const ORANGE = 'var(--ink-orange)';
  const WHITE = 'var(--surface)';
  const TEAL_ON_YELLOW = 'var(--ink-teal-on-yellow)';
  const TEAL_ON_RED = 'var(--ink-teal-on-red)';
  const TEAL_ON_GREEN = 'var(--ink-teal-on-green)';

  const ICONS = {
    subitisaatio: () => {
      const pips = [[176, 172], [336, 172], [256, 252], [176, 332], [336, 332]];
      return turn(7, 256, 252,
        shape(card(282, 282, 318, 318, 2, 44), RED)
        + shape(card(256, 252, 320, 320, 0, 44), WHITE)
        + pips.map(([x, y], i) => shape(disc(x, y, 40, i), TEAL)).join(''));
    },

    'lukumaarien-vertailu': () => [[114, 368], [398, 368], [398, 246], [398, 124]]
      .map(([x, y], i) => print(card(x, y, 124, 112, i, 24), RED)).join('')
      + line('M284,186 L222,248 L281,309', 36, TEAL_ON_YELLOW),

    lukusuora: () => {
      const body = 'M40,352 C110,352 116,300 170,292 L352,292 C372,268 372,220 372,170 C372,118 398,92 432,92 C470,92 486,126 484,166 C480,286 440,364 344,364 L52,364 C34,364 26,352 40,352 Z';
      return print(body, YELLOW)
        + print(disc(230, 216, 130, 1), RED)
        + line('M230,216 a26,26 0 1 1 -26,28 a58,58 0 1 1 92,34', 23, WHITE)
        + line('M408,100 L394,46 M452,100 L470,48', 16)
        + shape(disc(393, 42, 17, 2), TEAL) + shape(disc(471, 44, 17, 5), TEAL)
        + shape(disc(436, 158, 16, 3), TEAL_ON_YELLOW)
        + line('M42,412 Q256,406 470,411 M100,377 L101,445 M256,375 L255,443 M412,377 L413,444', 22);
    },

    lukujonot: () => turn(-3, 104, 354, shape(card(104, 354, 150, 172, 0), WHITE) + glyph('1', 105, 354, 92))
      + turn(2, 256, 256, shape(card(256, 256, 150, 172, 3), WHITE) + glyph('2', 256, 256, 92))
      + turn(4, 408, 158, print(card(408, 158, 150, 172, 5), RED) + glyph('?', 409, 160, 96, TEAL_ON_RED)),

    sarjoittaminen: () => [146, 366].map((y, i) =>
      print(disc(150, y, 89, i * 3), RED)
      + print(polygon([[362 + i * 4, y - 100], [468, y + 82 + i * 3], [258, y + 80]], 24), YELLOW)).join(''),

    'yhteen-ja-vahennyslasku': () => print(disc(186, 186, 143, 0), RED)
      + line('M187,112 L185,260 M112,187 L260,185', 44, WHITE)
      + print(disc(334, 334, 143, 4), TEAL)
      + line('M264,336 L404,333', 44, WHITE),

    laskumato: () => print(disc(222, 244, 98, 2), YELLOW)
      + print(disc(112, 348, 90, 5), RED)
      + line('M328,176 C322,128 304,104 276,94 M398,174 C406,128 424,104 450,94', 19)
      + shape(disc(274, 92, 21, 1), TEAL) + shape(disc(454, 92, 21, 4), TEAL)
      + print(disc(366, 290, 127, 0), ORANGE)
      + shape(disc(324, 270, 20, 3), TEAL_ON_RED) + shape(disc(410, 270, 20, 6), TEAL_ON_RED)
      + line('M322,324 Q367,370 412,322', 19, TEAL_ON_RED)
      + glyph('3', 200, 240, 96, TEAL_ON_YELLOW)
      + glyph('2', 104, 350, 96, TEAL_ON_RED),

    /* KIS-SA: a cat and one drum beat per syllable */
    tavutus: () => {
      const head = 'M92,262 C76,172 74,84 102,46 C142,58 178,90 200,116 C236,104 276,103 312,117 C334,90 370,62 410,48 C436,82 438,172 420,258 C410,334 340,362 256,362 C172,362 102,338 92,262 Z';
      return print(head, YELLOW)
        + shape('M234,106 L279,105 L268,170 L243,170 Z M186,113 L213,111 L211,158 L197,158 Z M300,112 L327,115 L315,158 L301,158 Z', ORANGE)
        + shape(disc(186, 218, 25, 0), TEAL_ON_YELLOW) + shape(disc(326, 218, 25, 3), TEAL_ON_YELLOW)
        + shape('M228,262 L285,261 L256,295 Z', ORANGE)
        + line('M256,292 C254,324 222,326 210,308 M256,292 C258,324 290,326 302,308', 15, TEAL_ON_YELLOW)
        + shape(disc(194, 431, 44, 1), WHITE) + shape(disc(318, 431, 44, 4), WHITE);
    },

    'puuttuva-kirjain': () => {
      const crown = 'M256,28 C330,26 366,66 372,108 C426,116 446,158 440,206 C434,256 390,284 340,276 C310,300 204,302 172,276 C118,284 76,254 72,204 C66,156 90,118 140,108 C148,64 182,30 256,28 Z';
      return print(crown, GREEN)
        + line('M256,152 L257,290 M256,228 L306,177', 30, TEAL_ON_GREEN)
        + shape('M241,284 L272,284 L271,330 L242,330 Z', TEAL)
        + turn(-3, 97, 392, shape(card(97, 392, 148, 172, 1), WHITE) + glyph('P', 100, 392, 98))
        + shape(card(256, 392, 148, 172, 4), WHITE)
        + `<rect x="192" y="316" width="128" height="152" rx="22" fill="none" stroke="var(--ink-teal)" stroke-width="13" stroke-dasharray="30 22" />`
        + turn(3, 415, 392, shape(card(415, 392, 148, 172, 6), WHITE) + glyph('U', 415, 392, 98));
    },

    'tavut-sekaisin': () => {
      const front = 'M244,70 C130,74 52,150 16,250 C54,348 136,414 246,420 Z';
      const back = 'M268,92 C330,104 372,142 398,190 L474,118 C488,106 500,116 496,134 C480,206 482,300 500,382 C503,398 492,408 478,398 L396,330 C368,386 326,424 266,438 Z';
      return `<g transform="translate(15 15) scale(0.94)">${turn(-3, 140, 250, print(front, YELLOW)
          + shape(disc(152, 148, 19, 2), TEAL_ON_YELLOW)
          + glyph('K', 103, 266, 104, TEAL_ON_YELLOW) + glyph('A', 193, 266, 104, TEAL_ON_YELLOW))
        + turn(3, 370, 260, shape(back, WHITE) + glyph('L', 310, 264, 104) + glyph('A', 384, 264, 104))}</g>`;
    }
  };

  function render(id) {
    const draw = ICONS[id] || ICONS.subitisaatio;
    return `<svg viewBox="0 0 512 512" aria-hidden="true">${draw()}</svg>`;
  }

  return { render };
})();
