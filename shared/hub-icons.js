/* Eskaripelit — Unified Lineless Paper-Cutout Hub Icons
 * One big shape per game, taken from what the child sees in that game, so every tile has its own outline.
 * At most two strong colours per icon from the word-picture palette, on a white tile. Kello copies its in-game clock face.
 * A dashed soft-blue slot always means "something is missing here".
 */
window.EskariHubIcons = (() => {
  const GLYPHS = {
    '1': 'M30.8 50L-30.2 50L-30.2 33.9L-9.2 33.9L-9.2 -30.1L-28.4 -19.7L-30.8 -37.5L-9.2 -50L9.7 -50L9.7 33.9L30.8 33.9L30.8 50Z',
    '2': 'M33.7 33L33.7 50.9L-33.4 50.9L-33.4 35.8Q-26.4 30.8 -18.7 24.2Q-11 17.6 -4.2 10.2Q2.5 2.8 6.7 -4.7Q11 -12.1 11 -18.7Q11 -24.8 7.3 -29.2Q3.6 -33.7 -4.3 -33.7Q-10.6 -33.7 -17.6 -30.2Q-24.7 -26.6 -29.3 -21.1L-33.7 -37.5Q-30.6 -41.3 -25.5 -44.3Q-20.4 -47.4 -14.4 -49.1Q-8.4 -50.9 -2.6 -50.9Q7.4 -50.9 14.9 -47.3Q22.4 -43.8 26.5 -37.4Q30.7 -30.9 30.7 -22.1Q30.7 -13.7 26.8 -5.6Q23 2.5 17 9.8Q10.9 17.2 4.2 23.4Q-2.4 29.6 -8 34.1L10.1 34.1Q16.9 34.1 21.1 34Q25.2 33.9 28.1 33.7Q31 33.5 33.7 33Z',
    '3': 'M-15.1 -10.6L-8.9 -10.6Q-2.7 -10.6 2.1 -12.8Q6.9 -15 9.7 -18.4Q12.4 -21.8 12.4 -25.5Q12.4 -30.1 8 -32.9Q3.7 -35.6 -1.4 -35.6Q-9.2 -35.6 -15.9 -33.3Q-22.6 -31 -28.4 -25L-30.8 -40.8Q-26.7 -45.4 -18.7 -48.6Q-10.6 -51.7 -2.1 -51.7Q7.8 -51.7 15.4 -48.9Q22.9 -46 27.2 -40.7Q31.5 -35.4 31.5 -28.1Q31.5 -21.8 28 -16.6Q24.6 -11.4 19.5 -7.9Q14.5 -4.5 9.6 -3.4Q13.2 -2.8 17.6 -1.3Q22 0.3 25.9 3.2Q29.9 6.1 32.4 10.8Q34.9 15.4 34.9 22.3Q34.9 30.3 29.8 37Q24.7 43.7 15.8 47.7Q6.8 51.7 -4.5 51.7Q-13.6 51.7 -21.5 48.9Q-29.5 46.1 -34.9 41.1L-32.5 22.3Q-26.9 28.6 -19.1 32.1Q-11.3 35.6 -3.1 35.6Q1.8 35.6 6.1 33.8Q10.3 32.1 12.8 28.8Q15.4 25.5 15.4 20.9Q15.4 14.6 9.1 10.2Q2.7 5.8 -8.9 5.8L-15.1 5.8L-15.1 -10.6Z',
    '5': 'M-28 -50L31 -50L29 -33L-11 -33L-13 -12Q-7 -15 2 -15Q17 -15 26 -6Q35 3 35 18Q35 33 25 42Q15 51 -4 51Q-20 51 -33 43L-29 25Q-18 34 -4 34Q5 34 10 29Q15 25 15 18Q15 10 10 6Q5 2 -5 2Q-14 2 -23 6L-31 1L-28 -50Z',
    'A': 'M-26 50L-46.4 50Q-44.6 45.8 -42.7 40.6Q-40.8 35.4 -37.5 25.7L-12.2 -50L12.2 -50L37.5 25.7Q40.8 35.3 42.7 40.6Q44.7 45.9 46.4 50L26.4 50L18.8 25.7L-18.5 25.7L-26 50ZM14.1 11L0 -34.1L-14 11L14.1 11Z',
    'K': 'M-35 -50L-15 -50L-15 -7L15 -50L38 -50L4 -3L40 50L16 50L-10 10L-15 17L-15 50L-35 50Z',
    'L': 'M-31 -50L-11 -50L-11 33L33 33L33 50L-31 50Z'
  };

  function glyph(ch, x, y, h, fill = 'var(--cutout-petrol)') {
    return `<path d="${GLYPHS[ch]}" fill="${fill}" transform="translate(${x} ${y}) scale(${(h / 100).toFixed(3)})" />`;
  }

  function dot(x, y, r, fill = 'var(--cutout-petrol)') {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" />`;
  }

  function card(x, y, w, h, rx, fill) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" />`;
  }

  function slot(x, y, w, h, rx) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="var(--tap)" stroke="var(--edge)" stroke-width="2.6" stroke-dasharray="6 5" />`;
  }

  function clockNumeral(hour) {
    const a = (hour * Math.PI) / 6;
    const x = (60 + 41.5 * Math.sin(a)).toFixed(1);
    const y = (60 - 41.5 * Math.cos(a)).toFixed(1);
    return `<text x="${x}" y="${y}" dy=".35em" text-anchor="middle" font-family="var(--font-main)" font-size="14" font-weight="700" fill="var(--clock-hour)">${hour}</text>`;
  }

  function clockHand(deg, len, shaft, head, fill) {
    const neck = 60 - len + 9;
    return `<path d="M${60 - shaft / 2} 60V${neck}H${60 - head / 2}L60 ${60 - len}L${60 + head / 2} ${neck}H${60 + shaft / 2}V60Z" fill="${fill}" stroke="${fill}" stroke-width="2" stroke-linejoin="round" transform="rotate(${deg} 60 60)" />`;
  }

  const svg = (inner) => `<svg viewBox="0 0 120 120" aria-hidden="true">${inner}</svg>`;

  const ICONS = {
    /* 1. Subitisaatio: the die */
    subitisaatio: () => svg(`
        <g transform="rotate(-6 60 60)">
          ${card(17, 17, 86, 86, 21, 'var(--cutout-coral)')}
          ${[[39, 39], [81, 39], [60, 60], [39, 81], [81, 81]].map(([x, y]) => dot(x, y, 8.5, 'var(--surface)')).join('')}
        </g>`),

    /* 2. Vertailu: two dot cards, one with more */
    'lukumaarien-vertailu': () => svg(`
        ${card(9, 20, 47, 80, 12, 'var(--cutout-yellow)')}
        ${[44, 76].map(y => dot(32.5, y, 6.5)).join('')}
        ${card(64, 20, 47, 80, 12, 'var(--cutout-petrol)')}
        ${[[77, 44], [98, 44], [77, 76], [98, 76]].map(([x, y]) => dot(x, y, 6.5, 'var(--surface)')).join('')}`),

    /* 3. Lukusuora: the number marker standing on its line */
    lukusuora: () => svg(`
        <path d="M12,95 H108 M15,84 V106 M105,84 V106" fill="none" stroke="var(--cutout-petrol)" stroke-width="5.5" stroke-linecap="round" />
        <path d="M60,58 V94" stroke="var(--cutout-green)" stroke-width="5.5" />
        ${card(33, 11, 54, 50, 14, 'var(--cutout-green)')}
        ${glyph('5', 59.5, 36, 28, 'var(--surface)')}
        ${dot(60, 95, 7.5, 'var(--cutout-green)')}`),

    /* 4. Lukujonot: number cards in order, the next one missing */
    lukujonot: () => svg(`
        ${card(8, 76, 35, 35, 9, 'var(--cutout-coral)')}
        ${glyph('1', 25.5, 93.5, 19, 'var(--surface)')}
        ${card(42.5, 42.5, 35, 35, 9, 'var(--cutout-coral)')}
        ${glyph('2', 60, 60, 19, 'var(--surface)')}
        ${slot(78.3, 10.3, 32.4, 32.4, 8)}`),

    /* 5. Sarjoittaminen: a repeating pattern with a gap */
    sarjoittaminen: () => svg(`
        ${dot(35, 35, 21, 'var(--cutout-yellow)')}
        ${card(65, 15, 40, 40, 9, 'var(--cutout-petrol)')}
        ${dot(35, 85, 21, 'var(--cutout-yellow)')}
        ${slot(66.3, 66.3, 37.4, 37.4, 8)}`),

    /* 6. Laskut: plus and minus */
    'yhteen-ja-vahennyslasku': () => svg(`
        <path d="M45,19 V71 M19,45 H71" stroke="var(--cutout-green)" stroke-width="15.5" stroke-linecap="round" />
        <path d="M66,94 H102" stroke="var(--cutout-petrol)" stroke-width="15.5" stroke-linecap="round" />`),

    /* 7. Laskumato: a loop of numbers around the target sum */
    laskumato: () => svg(`
        <path d="M27,95 V27 H95" fill="none" stroke="var(--cutout-yellow)" stroke-width="29" stroke-linecap="round" stroke-linejoin="round" />
        ${glyph('1', 27, 94, 16)}
        ${glyph('2', 28, 28, 16)}
        ${glyph('2', 94, 27, 16)}
        ${card(52, 52, 54, 54, 13, 'var(--cutout-petrol)')}
        ${glyph('5', 78.5, 79, 28, 'var(--surface)')}`),

    /* 8. Kello: the game's own clock face at four o'clock */
    kello: () => svg(`
        <g transform="translate(60 60) scale(0.93) translate(-60 -60)">
          <circle cx="60" cy="60" r="57.5" fill="var(--tap)" stroke="var(--edge)" stroke-width="2.6" />
          ${dot(60, 60, 52.5, 'var(--surface)')}
          ${Array.from({ length: 12 }, (_, i) => clockNumeral(i + 1)).join('')}
          ${clockHand(120, 23, 5.5, 13, 'var(--clock-hour)')}
          ${clockHand(0, 32, 4.5, 11, 'var(--clock-minute)')}
          ${dot(60, 60, 6.5, 'var(--clock-minute)')}
          ${dot(60, 60, 2.5, 'var(--surface)')}
        </g>`),

    /* 9. Tavutus: the drum on the tap button */
    tavutus: () => svg(`
        <path d="M14,43 V80 C14,93 35,102 60,102 C85,102 106,93 106,80 V43 Z" fill="var(--cutout-coral)" />
        <path d="M33,67 V88 M60,72 V93 M87,67 V88" stroke="var(--surface)" stroke-width="5" stroke-linecap="round" />
        <ellipse cx="60" cy="41" rx="46" ry="22" fill="var(--cutout-petrol)" />
        <ellipse cx="60" cy="40.5" rx="39" ry="16.5" fill="var(--cutout-mist)" />`),

    /* 10. Puuttuva kirjain: the letter card on its way into the gap */
    'puuttuva-kirjain': () => svg(`
        ${slot(41, 41, 63, 63, 14)}
        <g transform="rotate(-10 49 47)">
          ${card(16, 14, 64, 64, 14, 'var(--cutout-yellow)')}
          ${glyph('A', 48, 46, 36)}
        </g>`),

    /* 11. Tavut sekaisin: two syllable cards in the wrong order */
    'tavut-sekaisin': () => svg(`
        <g transform="rotate(-8 38 34)">
          ${card(8, 12, 60, 44, 12, 'var(--cutout-coral)')}
          ${glyph('L', 27, 34, 21, 'var(--surface)')}
          ${glyph('A', 49, 34, 21, 'var(--surface)')}
        </g>
        <g transform="rotate(7 82 86)">
          ${card(52, 64, 60, 44, 12, 'var(--cutout-petrol)')}
          ${glyph('K', 71, 86, 21, 'var(--surface)')}
          ${glyph('A', 94, 86, 21, 'var(--surface)')}
        </g>`),

    /* 12. Etsi kuva: the word on top, and the picture that belongs to it */
    'etsi-kuva': () => svg(`
        <rect x="13.3" y="10.3" width="93.4" height="37.4" rx="11" fill="var(--surface)" stroke="var(--edge)" stroke-width="2.6" />
        ${['K', 'A', 'L', 'A'].map((ch, i) => glyph(ch, [31.5, 51, 70.5, 88.5][i], 29, 19)).join('')}
        <path d="M75,85 L101,64 Q95,85 101,106 Z" fill="var(--cutout-coral)" stroke="var(--cutout-coral)" stroke-width="5" stroke-linejoin="round" />
        <path d="M15,85 C27,56 65,52 84,85 C65,118 27,114 15,85 Z" fill="var(--cutout-coral)" />
        ${dot(36, 79, 4.8, 'var(--surface)')}`)
  };

  function render(id) {
    return (ICONS[id] || ICONS.subitisaatio)();
  }

  return { render };
})();
