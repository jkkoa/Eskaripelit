/* Eskaripelit — Unified Game Registry & Declarative Option Schemas (v8 Final)
 * Single source of truth for Hub rendering, Asetukset controls, config validation,
 * and Day-1 esikoulu defaults across all domains (math, literacy, extensible).
 */
(() => {
  const ESKARI_DOMAINS = [
    { id: 'math', label: 'Matikka' },
    { id: 'literacy', label: 'Kirjaimet' }
  ];

  const KUVAT_SUBIT = [
    { id: 'subgroups', label: 'Pisteet' },
    { id: 'dots',      label: 'Lautaset' },
    { id: 'tenframe',  label: 'Ruudukko' },
    { id: 'fingers',   label: 'Sormet' },
    { id: 'dice',      label: 'Nopat' }
  ];

  const KUVAT_VERTAILU = [
    ...KUVAT_SUBIT,
    { id: 'numeral', label: 'Numerot' }
  ];

  const ESKARI_GAMES = [
    {
      id: 'subitisaatio',
      domain: 'math',
      title: 'Subitisaatio',
      tint: 'butter',
      bgVar: 'var(--crayon-butter)',
      defaults: {
        range: '1-5',
        formats: ['subgroups', 'dots', 'tenframe', 'fingers', 'dice'],
        speed: 'normal'
      },
      groups: [
        {
          key: 'range',
          label: 'Luvut',
          type: 'seg',
          opts: [
            { v: '1-5',  l: '1–5' },
            { v: '1-10', l: '1–10' },
            { v: '5-10', l: '5–10' }
          ]
        },
        {
          key: 'formats',
          label: 'Kuvat',
          type: 'kuvat',
          cols: 5,
          opts: KUVAT_SUBIT
        },
        {
          key: 'speed',
          label: 'Aika',
          type: 'seg',
          opts: [
            { v: 'slow',   l: '2 s' },
            { v: 'normal', l: '1,5 s' },
            { v: 'fast',   l: '1 s' }
          ]
        }
      ]
    },
    {
      id: 'lukumaarien-vertailu',
      domain: 'math',
      title: 'Vertailu',
      tint: 'sky',
      bgVar: 'var(--crayon-sky)',
      defaults: {
        range: '1-5',
        formats: ['subgroups', 'dots', 'tenframe', 'fingers', 'dice'],
        task: 'more'
      },
      groups: [
        {
          key: 'range',
          label: 'Luvut',
          type: 'seg',
          opts: [
            { v: '1-5',  l: '1–5' },
            { v: '1-10', l: '1–10' },
            { v: '5-10', l: '5–10' },
            { v: '1-20', l: '1–20' }
          ]
        },
        {
          key: 'formats',
          label: 'Kuvat',
          type: 'kuvat',
          cols: 3,
          opts: KUVAT_VERTAILU,
          forcedWhen: (cfg) => (cfg.range === '1-20' ? ['numeral'] : null),
          disabledWhen: (cfg, optId) => cfg.range === '1-20' && optId !== 'numeral'
        },
        {
          key: 'task',
          label: 'Tapa',
          type: 'seg',
          opts: [
            { v: 'more',   l: 'Enemmän' },
            { v: 'less',   l: 'Vähemmän' },
            { v: 'symbol', l: '> = <' }
          ]
        }
      ]
    },
    {
      id: 'lukusuora',
      domain: 'math',
      title: 'Lukusuora',
      tint: 'sage',
      bgVar: 'var(--crayon-sage)',
      defaults: {
        range: '0-10',
        scale: 'puolivali',
        task: 'sijoita'
      },
      groups: [
        {
          key: 'range',
          label: 'Luvut',
          type: 'seg',
          opts: [
            { v: '0-10',  l: '0–10' },
            { v: '0-20',  l: '0–20' },
            { v: '10-20', l: '10–20' },
            { v: '0-100', l: '0–100' }
          ]
        },
        {
          key: 'scale',
          label: 'Asteikko',
          type: 'seg',
          opts: [
            { v: 'viivat',    l: 'Viivat' },
            { v: 'puolivali', l: 'Puoliväli' },
            { v: 'tyhja',     l: 'Tyhjä' }
          ]
        },
        {
          key: 'task',
          label: 'Tapa',
          type: 'seg',
          opts: [
            { v: 'sijoita', l: 'Sijoita' },
            { v: 'arvioi',  l: 'Arvioi' },
            { v: 'hypyt',   l: 'Hypyt' }
          ]
        }
      ]
    },
    {
      id: 'lukujonot',
      domain: 'math',
      title: 'Lukujonot',
      tint: 'apricot',
      bgVar: 'var(--crayon-apricot)',
      defaults: {
        range: '0-10',
        task: 'jarjesta',
        step: '2',
        dir: 'eteen'
      },
      groups: [
        {
          key: 'range',
          label: 'Luvut',
          type: 'seg',
          opts: [
            { v: '0-10',  l: '0–10' },
            { v: '0-20',  l: '0–20' },
            { v: '10-20', l: '10–20' },
            { v: '0-100', l: '0–100' }
          ]
        },
        {
          key: 'task',
          label: 'Tapa',
          type: 'seg',
          opts: [
            { v: 'jarjesta', l: 'Järjestä' },
            { v: 'puuttuva', l: 'Puuttuva' },
            { v: 'askeleet', l: 'Askeleet' }
          ]
        },
        {
          key: 'step',
          label: 'Askel',
          type: 'seg',
          visibleWhen: (cfg) => cfg.task === 'askeleet',
          disabledWhen: (cfg, optVal) => {
            if (cfg.range === '0-10' || cfg.range === '10-20') return optVal !== '2';
            if (cfg.range === '0-20') return optVal === '10';
            return false;
          },
          fallbackValue: '2',
          opts: [
            { v: '2',        l: '2' },
            { v: '5',        l: '5' },
            { v: '10',       l: '10' },
            { v: 'sekoitus', l: 'Sekoitus' }
          ]
        },
        {
          key: 'dir',
          label: 'Suunta',
          type: 'seg',
          opts: [
            { v: 'eteen',    l: 'Eteen' },
            { v: 'taakse',   l: 'Taakse' },
            { v: 'sekoitus', l: 'Sekoitus' }
          ]
        }
      ]
    },
    {
      id: 'sarjoittaminen',
      domain: 'math',
      title: 'Sarjoittaminen',
      tint: 'berry',
      bgVar: 'var(--crayon-berry)',
      defaults: {
        task: 'jatka',
        tier: 'tri',
        matrixTier: '2x2'
      },
      groups: [
        {
          key: 'task',
          label: 'Tapa',
          type: 'seg',
          opts: [
            { v: 'jatka',    l: 'Jatka' },
            { v: 'puuttuva', l: 'Puuttuva' },
            { v: 'matriisi', l: 'Matriisi' }
          ]
        },
        {
          key: 'tier',
          label: 'Sarja',
          type: 'seg',
          visibleWhen: (cfg) => cfg.task !== 'matriisi',
          opts: [
            { v: 'tri',  l: 'AAB · ABC' },
            { v: 'quad', l: 'AABB · ABCD' },
            { v: 'hard', l: 'Haaste' }
          ]
        },
        {
          key: 'matrixTier',
          label: 'Taso',
          type: 'seg',
          visibleWhen: (cfg) => cfg.task === 'matriisi',
          opts: [
            { v: '2x2',  l: '2×2' },
            { v: '3x3',  l: '3×3' },
            { v: 'hard', l: 'Haaste' }
          ]
        }
      ]
    },
    {
      id: 'tavutus',
      domain: 'literacy',
      title: 'Tavutus',
      tint: 'butter',
      bgVar: 'var(--crayon-butter)',
      defaults: {
        round: '8',
        audio: 'on'
      },
      groups: [
        {
          key: 'round',
          label: 'Kierros',
          type: 'seg',
          opts: [
            { v: '8',     l: '8' },
            { v: 'vapaa', l: '∞', ariaLabel: 'Vapaa' }
          ]
        },
        {
          key: 'audio',
          label: 'Äänet',
          type: 'seg',
          opts: [
            { v: 'on',  l: 'Päällä' },
            { v: 'off', l: 'Hiljainen' }
          ]
        }
      ]
    }
  ];

  window.ESKARI_DOMAINS = ESKARI_DOMAINS;
  window.ESKARI_GAMES = ESKARI_GAMES;
})();
