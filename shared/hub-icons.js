/* Eskaripelit — Unified Hand-Drawn Risograph Hub Icons
 * Hand-drawn SVGs using shared/palette.css tokens and soy-ink grain pattern.
 * Resolves img/hands/hand-3.webp dynamically relative to shared/hub-icons.js.
 */
window.EskariHubIcons = (() => {
  const HANDS_BASE = (() => {
    const src = document.currentScript && document.currentScript.src;
    return src ? new URL('../img/hands/', src).href : './img/hands/';
  })();

  const GLYPHS = {
    '1': 'M30.8 50L-30.2 50L-30.2 33.9L-9.2 33.9L-9.2 -30.1L-28.4 -19.7L-30.8 -37.5L-9.2 -50L9.7 -50L9.7 33.9L30.8 33.9L30.8 50Z',
    '2': 'M33.7 33L33.7 50.9L-33.4 50.9L-33.4 35.8Q-26.4 30.8 -18.7 24.2Q-11 17.6 -4.2 10.2Q2.5 2.8 6.7 -4.7Q11 -12.1 11 -18.7Q11 -24.8 7.3 -29.2Q3.6 -33.7 -4.3 -33.7Q-10.6 -33.7 -17.6 -30.2Q-24.7 -26.6 -29.3 -21.1L-33.7 -37.5Q-30.6 -41.3 -25.5 -44.3Q-20.4 -47.4 -14.4 -49.1Q-8.4 -50.9 -2.6 -50.9Q7.4 -50.9 14.9 -47.3Q22.4 -43.8 26.5 -37.4Q30.7 -30.9 30.7 -22.1Q30.7 -13.7 26.8 -5.6Q23 2.5 17 9.8Q10.9 17.2 4.2 23.4Q-2.4 29.6 -8 34.1L10.1 34.1Q16.9 34.1 21.1 34Q25.2 33.9 28.1 33.7Q31 33.5 33.7 33Z',
    '3': 'M-15.1 -10.6L-8.9 -10.6Q-2.7 -10.6 2.1 -12.8Q6.9 -15 9.7 -18.4Q12.4 -21.8 12.4 -25.5Q12.4 -30.1 8 -32.9Q3.7 -35.6 -1.4 -35.6Q-9.2 -35.6 -15.9 -33.3Q-22.6 -31 -28.4 -25L-30.8 -40.8Q-26.7 -45.4 -18.7 -48.6Q-10.6 -51.7 -2.1 -51.7Q7.8 -51.7 15.4 -48.9Q22.9 -46 27.2 -40.7Q31.5 -35.4 31.5 -28.1Q31.5 -21.8 28 -16.6Q24.6 -11.4 19.5 -7.9Q14.5 -4.5 9.6 -3.4Q13.2 -2.8 17.6 -1.3Q22 0.3 25.9 3.2Q29.9 6.1 32.4 10.8Q34.9 15.4 34.9 22.3Q34.9 30.3 29.8 37Q24.7 43.7 15.8 47.7Q6.8 51.7 -4.5 51.7Q-13.6 51.7 -21.5 48.9Q-29.5 46.1 -34.9 41.1L-32.5 22.3Q-26.9 28.6 -19.1 32.1Q-11.3 35.6 -3.1 35.6Q1.8 35.6 6.1 33.8Q10.3 32.1 12.8 28.8Q15.4 25.5 15.4 20.9Q15.4 14.6 9.1 10.2Q2.7 5.8 -8.9 5.8L-15.1 5.8L-15.1 -10.6Z',
    '?': 'M-27 -24C-24 -42 -12 -51 2 -51C20 -51 31 -40 31 -24C31 -12 24 -4 14 3C8 7 7 11 7 17L7 20L-10 20L-10 15C-10 5 -6 -2 3 -9C10 -14 13 -18 13 -24C13 -31 8 -36 0 -36C-7 -36 -12 -32 -15 -23Z M-11.5 39.5A10.5 10.5 0 1 0 9.5 39.5A10.5 10.5 0 1 0 -11.5 39.5Z',
    'T': 'M-40.2 -50L40.2 -50L40.2 -32.9Q36.5 -33.8 32.6 -34Q28.7 -34.2 24.5 -34.2L9.6 -34.2L9.6 21.7Q9.6 31.3 9.9 38.7Q10.1 46.1 11 50L-11.3 50Q-10.4 46.1 -10.1 38.7Q-9.9 31.3 -9.9 21.7L-9.9 -34.2L-24.5 -34.2Q-28.6 -34.2 -32.6 -34Q-36.5 -33.8 -40.2 -32.9L-40.2 -50Z',
    'A': 'M-26 50L-46.4 50Q-44.6 45.8 -42.7 40.6Q-40.8 35.4 -37.5 25.7L-12.2 -50L12.2 -50L37.5 25.7Q40.8 35.3 42.7 40.6Q44.7 45.9 46.4 50L26.4 50L18.8 25.7L-18.5 25.7L-26 50ZM14.1 11L0 -34.1L-14 11L14.1 11Z',
    'V': 'M26.9 -50L47.8 -50Q45.9 -45.8 43.8 -40.4Q41.7 -35 38.2 -25L11.5 50L-11.5 50L-38.2 -25Q-41.7 -34.9 -43.9 -40.4Q-46.1 -45.8 -47.8 -50L-26.9 -50L0 32.2L26.9 -50Z',
    'U': 'M19.3 -50.9L39.9 -50.9Q39.2 -46.7 39 -39.2Q38.9 -31.7 38.9 -21.1L38.9 13.9Q38.9 30.6 29.1 40.7Q19.4 50.9 0.2 50.9Q-19.3 50.9 -29.1 40.7Q-38.9 30.6 -38.9 13.9L-38.9 -21.1Q-38.9 -31.2 -39 -39Q-39.1 -46.7 -39.9 -50.9L-19.3 -50.9L-19.3 10.8Q-19.3 18.2 -17.6 23.7Q-15.9 29.1 -11.7 32.2Q-7.4 35.2 0.2 35.2Q7.6 35.2 11.8 32.2Q15.9 29.1 17.6 23.7Q19.3 18.2 19.3 10.8L19.3 -50.9Z',
    'K': 'M-35 -50L-15 -50L-15 -7L15 -50L38 -50L4 -3L40 50L16 50L-10 10L-15 17L-15 50L-35 50Z',
    'L': 'M-31 -50L-11 -50L-11 33L33 33L33 50L-31 50Z'
  };

  function glyph(ch, x, y, h, fill = 'var(--ink)') {
    return `<path d="${GLYPHS[ch]}" fill="${fill}" transform="translate(${x} ${y}) scale(${(h / 100).toFixed(3)})" />`;
  }

  function risoPath(d, fill, sw = 2.0, dx = 1.6, dy = 1.8) {
    return `<path d="${d}" fill="${fill}" transform="translate(${dx} ${dy})" />`
      + `<path d="${d}" fill="url(#riso-grain-pat)" opacity="0.72" transform="translate(${dx} ${dy})" />`
      + `<path d="${d}" fill="none" stroke="var(--ink-line)" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" />`;
  }

  const ICONS = {
    subitisaatio: () => {
      const die = 'M26,31 C26.5,22.5 36,21 60,21.5 C84,22 94,24 94.5,34 C95.5,57 94.5,82 91.5,89.5 C88.5,95.5 73,96.8 57.5,96 C34,95.2 24.5,93.5 24,82.5 C23.2,62 24.5,41 26,31 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(4.5 60 60)">
        ${risoPath(die, 'var(--surface)', 2.1, 2.0, 2.2)}
        <circle cx="43.6" cy="43.6" r="6.6" fill="var(--art-coral)" /><circle cx="43" cy="43" r="6.6" fill="none" stroke="var(--ink-line)" stroke-width="1.8" />
        <circle cx="77.6" cy="43.6" r="6.6" fill="var(--art-sky)" /><circle cx="77" cy="43" r="6.6" fill="none" stroke="var(--ink-line)" stroke-width="1.8" />
        <circle cx="60.6" cy="60.6" r="7.0" fill="var(--art-ochre)" /><circle cx="60" cy="60" r="7.0" fill="none" stroke="var(--ink-line)" stroke-width="1.8" />
        <circle cx="43.6" cy="77.6" r="6.6" fill="var(--art-sage)" /><circle cx="43" cy="77" r="6.6" fill="none" stroke="var(--ink-line)" stroke-width="1.8" />
        <circle cx="77.6" cy="77.6" r="6.6" fill="var(--art-berry)" /><circle cx="77" cy="77" r="6.6" fill="none" stroke="var(--ink-line)" stroke-width="1.8" />
      </g></svg>`;
    },

    'lukumaarien-vertailu': () => {
      const card = 'M11,42 C11.5,33 16,31.5 26,32 C37,32.5 42.5,34 43,43 C43.5,58 43,75 41.5,82 C40,87.5 34,88.5 25,88 C15,87.5 10.5,86 10,77 C9.5,63 10.2,51 11,42 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-4.5 26 60)">${risoPath(card, 'var(--crayon-butter)', 2.2, 1.6, 2.0)}${glyph('1', 26.5, 60.5, 27)}</g>
        <path d="M62,50.5 C57.5,54.2 53.5,57.8 50.5,60 C53.8,62.4 58,66 62,69.8" fill="none" stroke="var(--ink-line)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
        <g transform="rotate(3.5 92 60)"><image href="${HANDS_BASE}hand-3.webp" x="70" y="26" width="44" height="68" preserveAspectRatio="xMidYMid meet" /></g>
      </svg>`;
    },

    lukusuora: () => {
      const m1 = 'M12.5,44 C12.5,35.8 18.6,29.8 26.2,30 C34,30.2 39.8,36.2 39.6,44.2 C39.4,52 33.5,58 25.8,57.8 C18.2,57.6 12.5,51.8 12.5,44 Z';
      const m2 = 'M46.4,42 C46.6,33.8 52.6,28 60.2,28.2 C67.8,28.4 73.6,34.4 73.5,42.2 C73.4,50 67.5,55.8 59.8,55.6 C52.2,55.4 46.2,49.6 46.4,42 Z';
      const m3 = 'M80.5,44 C80.5,36 86.4,30.2 94.2,30 C101.8,29.8 107.6,36 107.5,44 C107.4,51.8 101.5,57.6 93.8,57.8 C86.2,58 80.5,52 80.5,44 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M13,77 Q60,73.5 107,77" fill="none" stroke="var(--ink-line)" stroke-width="2.6" stroke-linecap="round" />
        <path d="M26,68.5 L26,84 M60,67 L60,83.5 M94,68.5 L94,84" fill="none" stroke="var(--ink-line)" stroke-width="2.2" stroke-linecap="round" />
        ${risoPath(m1, 'var(--surface)', 2.0, 1.4, 1.7)}
        ${risoPath(m2, 'var(--crayon-butter)', 2.0, 1.4, 1.7)}
        ${risoPath(m3, 'var(--crayon-sky)', 2.0, 1.4, 1.7)}
        ${glyph('1', 26, 44.5, 15.5)}${glyph('2', 60, 42.5, 15.5)}${glyph('3', 94, 44.5, 15.5)}
      </svg>`;
    },

    lukujonot: () => {
      const b1 = 'M11,61 C11.5,54 16,52.5 24,53 C33,53.5 38.5,55 39,62 C39.5,73 39,84 37.5,88 C36,91.5 30,92 23.5,91.5 C15,91 10.5,89.5 10,82 C9.5,73 10.5,66 11,61 Z';
      const b2 = 'M46,49 C46.5,42 51,40.5 60,41 C69,41.5 74.5,43 75,50 C75.5,61 75,72 73.5,76 C72,79.5 66,80 59.5,79.5 C51,79 46.5,77.5 46,70 C45.5,61 45.5,54 46,49 Z';
      const b3 = 'M81,37 C81.5,30 86,28.5 95,29 C104,29.5 109.5,31 110,38 C110.5,49 110,60 108.5,64 C107,67.5 101,68 94.5,67.5 C86,67 81.5,65.5 81,58 C80.5,49 80.5,42 81,37 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-3 24 72)">${risoPath(b1, 'var(--surface)', 2.0, 1.5, 1.8)}${glyph('1', 24.5, 72.5, 17)}</g>
        <g transform="rotate(2 60 60)">${risoPath(b2, 'var(--crayon-sky)', 2.0, 1.5, 1.8)}${glyph('2', 60.5, 60.5, 17)}</g>
        <g transform="rotate(3.5 95 48)">${risoPath(b3, 'var(--art-ochre)', 2.0, 1.5, 1.8)}${glyph('?', 95.5, 48.5, 18.5, 'var(--surface)')}</g>
      </svg>`;
    },

    sarjoittaminen: () => {
      const heart = 'M36,52.5 C34.8,52.5 18.5,42.2 18.5,30.2 C18.5,23.8 23.2,19.4 28.8,19.4 C32.2,19.4 34.7,21.2 36,23.4 C37.3,21.2 39.8,19.4 43.2,19.4 C48.8,19.4 53.5,23.8 53.5,30.2 C53.5,42.2 37.2,52.5 36,52.5 Z';
      const diamond = 'M84,18 C86.5,18.2 99,31.2 101.2,35.6 C101.6,37.8 87.5,51.2 84,53.4 C81.5,53.2 68.5,39.5 66.8,35.8 C66.5,33.5 80.5,19.5 84,18 Z';
      const star = 'M36,66 C37.5,66 40.4,74.4 41.8,75.8 C43.2,77 52.2,77.9 53.2,79.4 C54.1,80.8 47.3,86.7 46.8,88.6 C46.3,90.5 48.1,99.2 46.8,100.5 C45.4,101.6 37.9,96.9 36,96.9 C34.1,96.9 26.6,101.6 25.2,100.5 C23.9,99.2 25.7,90.5 25.2,88.6 C24.7,86.7 17.9,80.8 18.8,79.4 C19.8,77.9 28.8,77 30.2,75.8 C31.6,74.4 34.5,66 36,66 Z';
      const tri = 'M84,66.8 C85.8,66.8 87.3,68 88.2,69.6 C93,78 98.5,88 101.4,95 C102.5,97.5 100.8,100.2 98,100.2 C88.5,100.6 78.5,100.4 69.8,100.2 C67,100.2 65.4,97.5 66.5,95 C70,87 75.5,77.5 79.8,69.6 C80.7,68 82.2,66.8 84,66.8 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-2.5 60 60)">
        ${risoPath(heart, 'var(--art-berry)', 2.0, 1.5, 1.7)}
        ${risoPath(diamond, 'var(--art-ochre)', 2.0, 1.5, 1.7)}
        ${risoPath(star, 'var(--art-sky)', 2.0, 1.5, 1.7)}
        ${risoPath(tri, 'var(--art-coral)', 2.0, 1.5, 1.7)}
      </g></svg>`;
    },

    'yhteen-ja-vahennyslasku': () => {
      const plusBlk = 'M17.5,24.5 C18,18.2 22.8,16.8 41,17.2 C58.5,17.6 64.5,19.2 65,26.5 C65.6,41 65,57 63.5,61.5 C62,65.2 55.5,66 40.5,65.5 C24,65 17.5,63.5 17,55.5 C16.4,43 17,32 17.5,24.5 Z';
      const minusBlk = 'M55.5,62.5 C56,56.2 60.8,54.8 79,55.2 C96.5,55.6 102.5,57.2 103,64.5 C103.6,79 103,95 101.5,99.5 C100,103.2 93.5,104 78.5,103.5 C62,103 55.5,101.5 55,93.5 C54.4,81 55,70 55.5,62.5 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-6 41 41)">
          ${risoPath(plusBlk, 'var(--art-sage)', 2.1, 1.8, 2.0)}
          <path d="M41,30 L41,52.5 M29.8,41.2 L52.2,41.2" fill="none" stroke="var(--surface)" stroke-width="6.8" stroke-linecap="round" />
        </g>
        <g transform="rotate(5 79 79)">
          ${risoPath(minusBlk, 'var(--art-coral)', 2.1, 1.8, 2.0)}
          <path d="M67.5,79.2 L90.5,79.2" fill="none" stroke="var(--surface)" stroke-width="6.8" stroke-linecap="round" />
        </g>
      </svg>`;
    },

    laskumato: () => {
      const seg1 = 'M11,71 C11,60.5 18,54.5 27.5,54.5 C37.2,54.5 44.5,60.5 44.5,71 C44.5,81.5 37.5,88 27.5,88 C18,88 11,81.5 11,71 Z';
      const seg2 = 'M41.5,50 C41.5,39.2 49,32.5 59,32.5 C69.2,32.5 76.8,39.2 76.8,50 C76.8,60.8 69.2,67.5 59,67.5 C49,67.5 41.5,60.8 41.5,50 Z';
      const head = 'M72.5,66.5 C72.5,55.2 80.5,48 91,48 C101.8,48 109.5,55.2 109.5,66.5 C109.5,77.8 101.8,85 91,85 C80.5,85 72.5,77.8 72.5,66.5 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M22,87 L20,93 M32,87 L33.5,93 M54,67 L52,73 M64,67 L66,73" fill="none" stroke="var(--ink-line)" stroke-width="2.6" stroke-linecap="round" />
        <path d="M85.5,49 C84,41 81,35.5 76.5,34.5" fill="none" stroke="var(--ink-line)" stroke-width="2.2" stroke-linecap="round" />
        <circle cx="75.5" cy="34.5" r="2.7" fill="var(--ink-line)" />
        <path d="M96,49 C97.5,41 100.5,35.5 105,35" fill="none" stroke="var(--ink-line)" stroke-width="2.2" stroke-linecap="round" />
        <circle cx="106" cy="35" r="2.7" fill="var(--ink-line)" />
        <g transform="rotate(-7 28 71)">
          ${risoPath(seg1, 'var(--surface)', 2.1, 1.6, 1.8)}
          ${glyph('2', 27.8, 71.5, 16.5)}
        </g>
        <g transform="rotate(3 59 50)">
          ${risoPath(seg2, 'var(--crayon-butter)', 2.1, 1.6, 1.8)}
          ${glyph('3', 59.2, 50.5, 17)}
        </g>
        <g transform="rotate(4 91 66.5)">
          ${risoPath(head, 'var(--art-sage)', 2.1, 1.7, 1.9)}
          <circle cx="85" cy="62.5" r="2.8" fill="var(--ink-line)" />
          <circle cx="97.5" cy="62.5" r="2.8" fill="var(--ink-line)" />
          <path d="M85,71.2 Q91.2,76.8 97.5,71.2" fill="none" stroke="var(--ink-line)" stroke-width="2.3" stroke-linecap="round" />
        </g>
      </svg>`;
    },

    tavutus: () => {
      const leftBlk = 'M10,47 C10.6,40 16,38.8 29,39.2 C41,39.6 47.5,41 48,48.5 C48.5,59 48,71 46.5,76.5 C45,81 38,82 28,81.5 C16,81 10,79.5 9.4,71.5 C8.8,62 9.4,53 10,47 Z';
      const rightBlk = 'M72,44 C72.6,37 78,35.8 91,36.2 C103,36.6 109.5,38 110,45.5 C110.5,56 110,68 108.5,73.5 C107,78 100,79 90,78.5 C78,78 72,76.5 71.4,68.5 C70.8,59 71.4,50 72,44 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-4.5 28 60)">${risoPath(leftBlk, 'var(--art-fjord)', 2.0, 1.6, 1.9)}${glyph('T', 20.5, 60.5, 17, 'var(--surface)')}${glyph('A', 35.8, 60.5, 17, 'var(--surface)')}</g>
        <path d="M55,60 Q60,58.5 65,60" fill="none" stroke="var(--ink-line)" stroke-width="2.5" stroke-linecap="round" />
        <g transform="rotate(3.5 91 57)">${risoPath(rightBlk, 'var(--art-ochre)', 2.0, 1.6, 1.9)}${glyph('V', 82.8, 57.5, 17)}${glyph('U', 100.2, 57.5, 17)}</g>
      </svg>`;
    },

    'puuttuva-kirjain': () => {
      const t1 = 'M10.5,51 C11,44 15.5,42.5 24,43 C33,43.5 38.5,45 39,52 C39.5,63 39,74 37.5,78 C36,81.5 30,82 23.5,81.5 C15,81 10.5,79.5 10,72 C9.5,63 10,56 10.5,51 Z';
      const t2 = 'M45.5,45 C46,38 50.5,36.5 59.5,37 C68.5,37.5 74,39 74.5,46 C75,57 74.5,68 73,72 C71.5,75.5 65.5,76 59,75.5 C50.5,75 46,73.5 45.5,66 C45,57 45,50 45.5,45 Z';
      const t3 = 'M81,51 C81.5,44 86,42.5 94.5,43 C103.5,43.5 109,45 109.5,52 C110,63 109.5,74 108,78 C106.5,81.5 100.5,82 94,81.5 C85.5,81 81,79.5 80.5,72 C80,63 80.5,56 81,51 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-4 24.5 62)">${risoPath(t1, 'var(--surface)', 2.0, 1.5, 1.8)}${glyph('K', 24.8, 62.5, 17.5)}</g>
        <g transform="rotate(2.5 60 56)">${risoPath(t2, 'var(--art-ochre)', 2.0, 1.5, 1.8)}${glyph('?', 60, 56.5, 19, 'var(--surface)')}</g>
        <g transform="rotate(3.5 95 62)">${risoPath(t3, 'var(--crayon-butter)', 2.0, 1.5, 1.8)}${glyph('L', 95.5, 62.5, 17.5)}</g>
      </svg>`;
    },

    'tavut-sekaisin': () => {
      const leftBlk = 'M10,50 C10.6,43 16,41.8 29,42.2 C41,42.6 47.5,44 48,51.5 C48.5,62 48,74 46.5,79.5 C45,84 38,85 28,84.5 C16,84 10,82.5 9.4,74.5 C8.8,65 9.4,56 10,50 Z';
      const rightBlk = 'M72,42 C72.6,35 78,33.8 91,34.2 C103,34.6 109.5,36 110,43.5 C110.5,54 110,66 108.5,71.5 C107,76 100,77 90,76.5 C78,76 72,74.5 71.4,66.5 C70.8,57 71.4,48 72,42 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M44,32 Q60,17 76,28" fill="none" stroke="var(--ink-line)" stroke-width="2.4" stroke-linecap="round" />
        <path d="M70,21 L76.8,28.5 L67.8,31" fill="none" stroke="var(--ink-line)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M76,88 Q60,102 44,91" fill="none" stroke="var(--ink-line)" stroke-width="2.4" stroke-linecap="round" />
        <path d="M50,98 L43.2,90.5 L52.2,88" fill="none" stroke="var(--ink-line)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />
        <g transform="rotate(-6.5 28 63)">${risoPath(leftBlk, 'var(--crayon-butter)', 2.0, 1.6, 1.9)}${glyph('L', 21.2, 63.5, 16.5)}${glyph('A', 35.8, 63.5, 16.5)}</g>
        <g transform="rotate(6 91 55)">${risoPath(rightBlk, 'var(--art-fjord)', 2.0, 1.6, 1.9)}${glyph('K', 83.2, 55.5, 16.5, 'var(--surface)')}${glyph('A', 98.8, 55.5, 16.5, 'var(--surface)')}</g>
      </svg>`;
    }
  };

  function render(id) {
    return (ICONS[id] || ICONS.subitisaatio)();
  }

  return { render };
})();
