/* Eskaripelit — Unified Lineless Paper-Cutout Hub Icons
 * Clean, calm SVG paper cutouts using the limited illustration-matched palette
 * from shared/palette.css. Zero dark outlines, zero riso grain, zero random animals/trees.
 * Laskumato mirrors the actual 2x2 target + connected sum-loop grid gameplay.
 */
window.EskariHubIcons = (() => {
  const GLYPHS = {
    '1': 'M30.8 50L-30.2 50L-30.2 33.9L-9.2 33.9L-9.2 -30.1L-28.4 -19.7L-30.8 -37.5L-9.2 -50L9.7 -50L9.7 33.9L30.8 33.9L30.8 50Z',
    '2': 'M33.7 33L33.7 50.9L-33.4 50.9L-33.4 35.8Q-26.4 30.8 -18.7 24.2Q-11 17.6 -4.2 10.2Q2.5 2.8 6.7 -4.7Q11 -12.1 11 -18.7Q11 -24.8 7.3 -29.2Q3.6 -33.7 -4.3 -33.7Q-10.6 -33.7 -17.6 -30.2Q-24.7 -26.6 -29.3 -21.1L-33.7 -37.5Q-30.6 -41.3 -25.5 -44.3Q-20.4 -47.4 -14.4 -49.1Q-8.4 -50.9 -2.6 -50.9Q7.4 -50.9 14.9 -47.3Q22.4 -43.8 26.5 -37.4Q30.7 -30.9 30.7 -22.1Q30.7 -13.7 26.8 -5.6Q23 2.5 17 9.8Q10.9 17.2 4.2 23.4Q-2.4 29.6 -8 34.1L10.1 34.1Q16.9 34.1 21.1 34Q25.2 33.9 28.1 33.7Q31 33.5 33.7 33Z',
    '3': 'M-15.1 -10.6L-8.9 -10.6Q-2.7 -10.6 2.1 -12.8Q6.9 -15 9.7 -18.4Q12.4 -21.8 12.4 -25.5Q12.4 -30.1 8 -32.9Q3.7 -35.6 -1.4 -35.6Q-9.2 -35.6 -15.9 -33.3Q-22.6 -31 -28.4 -25L-30.8 -40.8Q-26.7 -45.4 -18.7 -48.6Q-10.6 -51.7 -2.1 -51.7Q7.8 -51.7 15.4 -48.9Q22.9 -46 27.2 -40.7Q31.5 -35.4 31.5 -28.1Q31.5 -21.8 28 -16.6Q24.6 -11.4 19.5 -7.9Q14.5 -4.5 9.6 -3.4Q13.2 -2.8 17.6 -1.3Q22 0.3 25.9 3.2Q29.9 6.1 32.4 10.8Q34.9 15.4 34.9 22.3Q34.9 30.3 29.8 37Q24.7 43.7 15.8 47.7Q6.8 51.7 -4.5 51.7Q-13.6 51.7 -21.5 48.9Q-29.5 46.1 -34.9 41.1L-32.5 22.3Q-26.9 28.6 -19.1 32.1Q-11.3 35.6 -3.1 35.6Q1.8 35.6 6.1 33.8Q10.3 32.1 12.8 28.8Q15.4 25.5 15.4 20.9Q15.4 14.6 9.1 10.2Q2.7 5.8 -8.9 5.8L-15.1 5.8L-15.1 -10.6Z',
    '4': 'M4 -50L25 -50L25 12L38 12L38 28L25 28L25 50L5 50L5 28L-38 28L-38 13L4 -50ZM5 12L5 -22L-18 12L5 12Z',
    '5': 'M-28 -50L31 -50L29 -33L-11 -33L-13 -12Q-7 -15 2 -15Q17 -15 26 -6Q35 3 35 18Q35 33 25 42Q15 51 -4 51Q-20 51 -33 43L-29 25Q-18 34 -4 34Q5 34 10 29Q15 25 15 18Q15 10 10 6Q5 2 -5 2Q-14 2 -23 6L-31 1L-28 -50Z',
    '?': 'M-27 -24C-24 -42 -12 -51 2 -51C20 -51 31 -40 31 -24C31 -12 24 -4 14 3C8 7 7 11 7 17L7 20L-10 20L-10 15C-10 5 -6 -2 3 -9C10 -14 13 -18 13 -24C13 -31 8 -36 0 -36C-7 -36 -12 -32 -15 -23Z M-11.5 39.5A10.5 10.5 0 1 0 9.5 39.5A10.5 10.5 0 1 0 -11.5 39.5Z',
    'T': 'M-40.2 -50L40.2 -50L40.2 -32.9Q36.5 -33.8 32.6 -34Q28.7 -34.2 24.5 -34.2L9.6 -34.2L9.6 21.7Q9.6 31.3 9.9 38.7Q10.1 46.1 11 50L-11.3 50Q-10.4 46.1 -10.1 38.7Q-9.9 31.3 -9.9 21.7L-9.9 -34.2L-24.5 -34.2Q-28.6 -34.2 -32.6 -34Q-36.5 -33.8 -40.2 -32.9L-40.2 -50Z',
    'A': 'M-26 50L-46.4 50Q-44.6 45.8 -42.7 40.6Q-40.8 35.4 -37.5 25.7L-12.2 -50L12.2 -50L37.5 25.7Q40.8 35.3 42.7 40.6Q44.7 45.9 46.4 50L26.4 50L18.8 25.7L-18.5 25.7L-26 50ZM14.1 11L0 -34.1L-14 11L14.1 11Z',
    'V': 'M26.9 -50L47.8 -50Q45.9 -45.8 43.8 -40.4Q41.7 -35 38.2 -25L11.5 50L-11.5 50L-38.2 -25Q-41.7 -34.9 -43.9 -40.4Q-46.1 -45.8 -47.8 -50L-26.9 -50L0 32.2L26.9 -50Z',
    'U': 'M19.3 -50.9L39.9 -50.9Q39.2 -46.7 39 -39.2Q38.9 -31.7 38.9 -21.1L38.9 13.9Q38.9 30.6 29.1 40.7Q19.4 50.9 0.2 50.9Q-19.3 50.9 -29.1 40.7Q-38.9 30.6 -38.9 13.9L-38.9 -21.1Q-38.9 -31.2 -39 -39Q-39.1 -46.7 -39.9 -50.9L-19.3 -50.9L-19.3 10.8Q-19.3 18.2 -17.6 23.7Q-15.9 29.1 -11.7 32.2Q-7.4 35.2 0.2 35.2Q7.6 35.2 11.8 32.2Q15.9 29.1 17.6 23.7Q19.3 18.2 19.3 10.8L19.3 -50.9Z',
    'K': 'M-35 -50L-15 -50L-15 -7L15 -50L38 -50L4 -3L40 50L16 50L-10 10L-15 17L-15 50L-35 50Z',
    'L': 'M-31 -50L-11 -50L-11 33L33 33L33 50L-31 50Z'
  };

  function glyph(ch, x, y, h, fill = 'var(--cutout-petrol)') {
    return `<path d="${GLYPHS[ch]}" fill="${fill}" transform="translate(${x} ${y}) scale(${(h / 100).toFixed(3)})" />`;
  }

  const ICONS = {
    /* 1. Subitisaatio — crisp white paper-cutout die with 5 petrol pips */
    subitisaatio: () => `
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(4.5 60 60)">
          <rect x="24" y="25" width="76" height="76" rx="18" fill="var(--cutout-coral)" opacity="0.92" />
          <rect x="20" y="20" width="76" height="76" rx="18" fill="var(--surface)" />
          <circle cx="40" cy="40" r="6.8" fill="var(--cutout-petrol)" />
          <circle cx="76" cy="40" r="6.8" fill="var(--cutout-petrol)" />
          <circle cx="58" cy="58" r="7.2" fill="var(--cutout-petrol)" />
          <circle cx="40" cy="76" r="6.8" fill="var(--cutout-petrol)" />
          <circle cx="76" cy="76" r="6.8" fill="var(--cutout-petrol)" />
        </g>
      </svg>`,

    /* 2. Vertailu — cutout '1' card < lineless 3-finger hand (matches Nanobanana style) */
    'lukumaarien-vertailu': () => `
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-4.5 27 60)">
          <rect x="10" y="33" width="35" height="54" rx="11" fill="var(--surface)" />
          ${glyph('1', 27.5, 60.5, 27)}
        </g>
        <path d="M64,49 L52,60 L64,71" fill="none" stroke="var(--cutout-petrol)" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round" />
        <g transform="translate(89 60) rotate(3)">
          <rect x="-15" y="-33" width="9.2" height="32" rx="4.6" fill="var(--cutout-peach)" transform="rotate(-7 -10.5 -17)" />
          <rect x="-4.6" y="-37" width="9.2" height="35" rx="4.6" fill="var(--cutout-peach)" />
          <rect x="5.8" y="-33" width="9.2" height="32" rx="4.6" fill="var(--cutout-peach)" transform="rotate(7 10.5 -17)" />
          <rect x="-17" y="-9" width="34" height="33" rx="14" fill="var(--cutout-peach)" />
          <rect x="-10.5" y="19" width="21" height="16" rx="6" fill="var(--cutout-peach)" />
          <rect x="-17" y="-1" width="19" height="9.6" rx="4.8" fill="var(--cutout-caramel)" opacity="0.24" transform="rotate(-12 -7.5 3.8)" />
          <rect x="8.5" y="-4" width="9.5" height="13" rx="4.7" fill="var(--cutout-caramel)" opacity="0.22" transform="rotate(10 13 2.5)" />
        </g>
      </svg>`,

    /* 3. Lukusuora — bold rounded petrol track with 1, 2, 3 paper bubbles */
    lukusuora: () => `
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <line x1="12" y1="81" x2="108" y2="81" stroke="var(--cutout-petrol)" stroke-width="5.5" stroke-linecap="round" />
        <line x1="25" y1="72" x2="25" y2="90" stroke="var(--cutout-petrol)" stroke-width="4.5" stroke-linecap="round" />
        <line x1="60" y1="71" x2="60" y2="91" stroke="var(--cutout-petrol)" stroke-width="4.5" stroke-linecap="round" />
        <line x1="95" y1="72" x2="95" y2="90" stroke="var(--cutout-petrol)" stroke-width="4.5" stroke-linecap="round" />
        <circle cx="25" cy="45" r="15.5" fill="var(--surface)" />
        <circle cx="60" cy="40" r="16.5" fill="var(--cutout-yellow)" />
        <circle cx="95" cy="45" r="15.5" fill="var(--cutout-coral)" />
        ${glyph('1', 25, 45.5, 16.5)}
        ${glyph('2', 60, 40.5, 17.5)}
        ${glyph('3', 95, 45.5, 16.5, 'var(--surface)')}
      </svg>`,

    /* 4. Lukujonot — ascending 1, 2, ? paper cards (matches setup icon) */
    lukujonot: () => `
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-3.5 25 76)">
          <rect x="9" y="57" width="32" height="38" rx="9" fill="var(--surface)" />
          ${glyph('1', 25, 76.5, 19.5)}
        </g>
        <g transform="rotate(1.5 60 60)">
          <rect x="44" y="41" width="32" height="38" rx="9" fill="var(--surface)" />
          ${glyph('2', 60, 60.5, 19.5)}
        </g>
        <g transform="rotate(4 95 44)">
          <rect x="79" y="25" width="32" height="38" rx="9" fill="var(--cutout-coral)" />
          ${glyph('?', 95, 44.5, 20.5, 'var(--surface)')}
        </g>
      </svg>`,

    /* 5. Sarjoittaminen — 2x2 lineless geometric paper shapes in limited palette */
    sarjoittaminen: () => {
      const heart = 'M36,52 C34.8,52 18.5,41.8 18.5,30 C18.5,23.6 23.2,19.2 28.8,19.2 C32.2,19.2 34.7,21 36,23.2 C37.3,21 39.8,19.2 43.2,19.2 C48.8,19.2 53.5,23.6 53.5,30 C53.5,41.8 37.2,52 36,52 Z';
      const star = 'M36,66 C37.5,66 40.4,74.4 41.8,75.8 C43.2,77 52.2,77.9 53.2,79.4 C54.1,80.8 47.3,86.7 46.8,88.6 C46.3,90.5 48.1,99.2 46.8,100.5 C45.4,101.6 37.9,96.9 36,96.9 C34.1,96.9 26.6,101.6 25.2,100.5 C23.9,99.2 25.7,90.5 25.2,88.6 C24.7,86.7 17.9,80.8 18.8,79.4 C19.8,77.9 28.8,77 30.2,75.8 C31.6,74.4 34.5,66 36,66 Z';
      const tri = 'M84,66.8 C85.8,66.8 87.3,68 88.2,69.6 C93,78 98.5,88 101.4,95 C102.5,97.5 100.8,100.2 98,100.2 L70,100.2 C67.2,100.2 65.5,97.5 66.6,95 C70,87 75.5,77.5 79.8,69.6 C80.7,68 82.2,66.8 84,66.8 Z';
      return `<svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-2 60 60)">
          <path d="${heart}" fill="var(--cutout-coral)" />
          <rect x="69.5" y="21" width="29" height="29" rx="6" fill="var(--cutout-yellow)" transform="rotate(45 84 35.5)" />
          <path d="${star}" fill="var(--cutout-petrol)" />
          <path d="${tri}" fill="var(--cutout-green)" />
        </g>
      </svg>`;
    },

    /* 6. Laskut — overlapping coral '+' and petrol '−' cutout discs */
    'yhteen-ja-vahennyslasku': () => `
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="44" cy="44" r="28" fill="var(--cutout-coral)" />
        <path d="M44,31 L44,57 M31,44 L57,44" fill="none" stroke="var(--surface)" stroke-width="7.4" stroke-linecap="round" />
        <circle cx="76" cy="76" r="30.5" fill="var(--tile-butter)" />
        <circle cx="76" cy="76" r="28" fill="var(--cutout-petrol)" />
        <path d="M63,76 L89,76" fill="none" stroke="var(--surface)" stroke-width="7.4" stroke-linecap="round" />
      </svg>`,

    /* 7. Laskumato — matches real gameplay: prominent 2x2 petrol target '5' + colored sum loops (2+3 & 1+4) */
    laskumato: () => `
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <rect x="11" y="11" width="63" height="29" rx="14.5" fill="var(--cutout-yellow)" />
        ${glyph('2', 26, 25.8, 17)}
        ${glyph('3', 59.5, 25.8, 17)}
        <rect x="80" y="11" width="29" height="29" rx="10" fill="var(--surface)" />
        ${glyph('3', 94.5, 25.8, 16.5)}
        <rect x="11" y="46" width="29" height="63" rx="14.5" fill="var(--cutout-green)" />
        ${glyph('1', 25.5, 60.8, 17, 'var(--surface)')}
        ${glyph('4', 25.5, 94.2, 17, 'var(--surface)')}
        <rect x="46" y="46" width="63" height="63" rx="16" fill="var(--cutout-petrol)" />
        ${glyph('5', 77.5, 78, 35, 'var(--surface)')}
      </svg>`,

    /* 8. Tavutus — TA - VU lineless syllable cutout blocks */
    tavutus: () => `
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-4 29 60)">
          <rect x="9" y="38" width="41" height="44" rx="12" fill="var(--cutout-petrol)" />
          ${glyph('T', 21.2, 60.5, 18, 'var(--surface)')}
          ${glyph('A', 37.5, 60.5, 18, 'var(--surface)')}
        </g>
        <line x1="55.5" y1="60" x2="64.5" y2="60" stroke="var(--cutout-petrol)" stroke-width="5" stroke-linecap="round" />
        <g transform="rotate(3.5 91 58)">
          <rect x="70" y="36" width="41" height="44" rx="12" fill="var(--cutout-yellow)" />
          ${glyph('V', 82.2, 58.5, 18)}
          ${glyph('U', 99.5, 58.5, 18)}
        </g>
      </svg>`,

    /* 9. Puuttuva kirjain — K [?] L lineless letter cutout tiles */
    'puuttuva-kirjain': () => `
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-4 24.5 63)">
          <rect x="9" y="42" width="31" height="42" rx="10" fill="var(--surface)" />
          ${glyph('K', 24.8, 63.5, 18.5)}
        </g>
        <g transform="rotate(2 60 56)">
          <rect x="44.5" y="35" width="31" height="42" rx="10" fill="var(--cutout-yellow)" />
          ${glyph('?', 60, 56.5, 20)}
        </g>
        <g transform="rotate(3.5 95.5 63)">
          <rect x="80" y="42" width="31" height="42" rx="10" fill="var(--surface)" />
          ${glyph('L', 95.8, 63.5, 18.5)}
        </g>
      </svg>`,

    /* 10. Tavut sekaisin — LA / KA cutout blocks with smooth petrol swap arrows */
    'tavut-sekaisin': () => `
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M43,31 Q60,15 77,27" fill="none" stroke="var(--cutout-petrol)" stroke-width="4.4" stroke-linecap="round" />
        <path d="M69.5,19.5 L78,27.5 L67.8,30.2" fill="none" stroke="var(--cutout-petrol)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M77,89 Q60,104 43,92" fill="none" stroke="var(--cutout-petrol)" stroke-width="4.4" stroke-linecap="round" />
        <path d="M50.5,99.5 L42,91.5 L52.2,88.8" fill="none" stroke="var(--cutout-petrol)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
        <g transform="rotate(-5.5 29 63)">
          <rect x="9" y="41" width="40" height="44" rx="12" fill="var(--cutout-yellow)" />
          ${glyph('L', 21.5, 63.5, 17.5)}
          ${glyph('A', 36.8, 63.5, 17.5)}
        </g>
        <g transform="rotate(5.5 91 56)">
          <rect x="71" y="34" width="40" height="44" rx="12" fill="var(--cutout-petrol)" />
          ${glyph('K', 83.2, 56.5, 17.5, 'var(--surface)')}
          ${glyph('A', 99.2, 56.5, 17.5, 'var(--surface)')}
        </g>
      </svg>`
  };

  function render(id) {
    return (ICONS[id] || ICONS.subitisaatio)();
  }

  return { render };
})();
