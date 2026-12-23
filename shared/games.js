/* Eskaripelit — Unified Game Registry & Declarative Option Schemas
 * Single source of truth for Hub rendering, per-game blob setup cards,
 * config validation, and Day-1 esikoulu defaults across all domains.
 */
(() => {
  const ESKARI_DOMAINS = [
    { id: 'math', label: 'Matikka' },
    { id: 'literacy', label: 'Kirjaimet' }
  ];

  const KUVAT_SUBIT = [
    { id: 'subgroups', label: 'Pisteet' },
    { id: 'tenframe',  label: 'Ruudukko' },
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
      defaults: {
        range: '1-5',
        formats: ['subgroups', 'tenframe', 'dice'],
        speed: 'slow'
      },
      groups: [
        {
          key: 'range',
          label: 'Luvut',
          type: 'seg',
          opts: [
            { v: '1-5',  l: '1–5' },
            { v: '1-10', l: '1–10' }
          ]
        },
        {
          key: 'formats',
          label: 'Kuvat',
          type: 'kuvat',
          cols: 3,
          opts: KUVAT_SUBIT
        },
        {
          key: 'speed',
          label: 'Aika',
          type: 'seg',
          opts: [
            { v: 'slow',   l: '2 s' },
            { v: 'normal', l: '1 s' },
            { v: 'fast',   l: '0,7 s' }
          ]
        }
      ]
    },
    {
      id: 'lukumaarien-vertailu',
      domain: 'math',
      title: 'Vertailu',
      defaults: {
        range: '1-5',
        formats: ['subgroups', 'tenframe', 'dice'],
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
            { v: '1-20', l: '1–20' }
          ]
        },
        {
          key: 'formats',
          label: 'Kuvat',
          type: 'kuvat',
          cols: 4,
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
            { v: 'symbol', l: '&gt; = &lt;', ariaLabel: 'Vertailumerkit' }
          ]
        }
      ]
    },
    {
      id: 'lukusuora',
      domain: 'math',
      title: 'Lukusuora',
      defaults: {
        range: '0-10',
        scale: 'viivat',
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
          pair: 'step-dir',
          pairFlex: 3,
          visibleWhen: (cfg) => cfg.task === 'askeleet',
          disabledWhen: (cfg, optVal) => {
            if (cfg.range === '0-10' || cfg.range === '0-20') return optVal !== '2';
            return false;
          },
          fallbackValue: '2',
          opts: [
            { v: '2',  l: '2' },
            { v: '5',  l: '5' },
            { v: '10', l: '10' }
          ]
        },
        {
          key: 'dir',
          label: 'Suunta',
          type: 'seg',
          pair: 'step-dir',
          pairFlex: 2,
          opts: [
            { v: 'eteen',  l: 'Eteen' },
            { v: 'taakse', l: 'Taakse' }
          ]
        }
      ]
    },
    {
      id: 'sarjoittaminen',
      domain: 'math',
      title: 'Sarjoittaminen',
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
            { v: 'quad', l: 'AABB · ABCD' }
          ]
        },
        {
          key: 'matrixTier',
          label: 'Taso',
          type: 'seg',
          visibleWhen: (cfg) => cfg.task === 'matriisi',
          opts: [
            { v: '2x2', l: '2×2' },
            { v: '3x3', l: '3×3' }
          ]
        }
      ]
    },
    {
      id: 'yhteen-ja-vahennyslasku',
      domain: 'math',
      title: 'Laskut',
      defaults: {
        mode: 'calc',
        range: '1-5',
        op: 'add',
        support: 'none'
      },
      groups: [
        {
          key: 'mode',
          label: 'Tapa',
          type: 'seg',
          opts: [
            { v: 'calc',    l: 'Laske' },
            { v: 'missing', l: 'Puuttuva' },
            { v: 'tens',    l: 'Kymppiparit' }
          ]
        },
        {
          key: 'range',
          label: 'Luvut',
          type: 'seg',
          pair: 'range-op',
          pairFlex: 2,
          visibleWhen: (cfg) => cfg.mode !== 'tens',
          opts: [
            { v: '1-5',  l: '1–5' },
            { v: '1-10', l: '1–10' }
          ]
        },
        {
          key: 'op',
          label: 'Lasku',
          type: 'seg',
          pair: 'range-op',
          pairFlex: 3,
          visibleWhen: (cfg) => cfg.mode !== 'tens',
          opts: [
            { v: 'add', l: '+',   ariaLabel: 'Yhteenlasku' },
            { v: 'sub', l: '−',   ariaLabel: 'Vähennyslasku' },
            { v: 'mix', l: '+ −', ariaLabel: 'Yhteen- ja vähennyslasku' }
          ]
        },
        {
          key: 'support',
          label: 'Tuki',
          type: 'seg',
          opts: [
            { v: 'grid', l: 'Ruudukko' },
            { v: 'none', l: 'Ei' }
          ]
        }
      ]
    },
    {
      id: 'laskumato',
      domain: 'math',
      title: 'Laskumato',
      defaults: {
        range: '1-5'
      },
      groups: [
        {
          key: 'range',
          label: 'Luvut',
          type: 'seg',
          opts: [
            { v: '1-5',  l: '1–5' },
            { v: '1-10', l: '1–10' },
            { v: '1-20', l: '1–20' }
          ]
        }
      ]
    },
    {
      id: 'kello',
      domain: 'math',
      title: 'Kello',
      defaults: {
        times: 'tasa',
        task: 'lue'
      },
      groups: [
        {
          key: 'times',
          label: 'Kellonajat',
          type: 'seg',
          opts: [
            { v: 'tasa',   l: 'Tasatunnit' },
            { v: 'puolet', l: 'Puolet' },
            { v: 'sekoitus', l: 'Sekoitus' }
          ]
        },
        {
          key: 'task',
          label: 'Tapa',
          type: 'seg',
          opts: [
            { v: 'lue',   l: 'Lue' },
            { v: 'aseta', l: 'Aseta' }
          ]
        }
      ]
    },
    {
      id: 'tavutus',
      domain: 'literacy',
      title: 'Tavutus',
      defaults: {
        syllables: '1-6',
        round: '8'
      },
      groups: [
        {
          key: 'syllables',
          label: 'Tavut',
          type: 'seg',
          opts: [
            { v: '1-3', l: '1–3' },
            { v: '1-4', l: '1–4' },
            { v: '1-6', l: '1–6' }
          ]
        },
        {
          key: 'round',
          label: 'Kierros',
          type: 'seg',
          opts: [
            { v: '8',     l: '8' },
            { v: 'vapaa', l: '', icon: 'infinity', ariaLabel: 'Vapaa' }
          ]
        }
      ]
    },
    {
      id: 'puuttuva-kirjain',
      domain: 'literacy',
      title: 'Puuttuva kirjain',
      defaults: {
        mode: 'alku',
        words: 'lyhyet',
        round: '8'
      },
      groups: [
        {
          key: 'mode',
          label: 'Tapa',
          type: 'seg',
          opts: [
            { v: 'alku',     l: 'Alku' },
            { v: 'loppu',    l: 'Loppu' },
            { v: 'sekoitus', l: 'Sekoitus' }
          ]
        },
        {
          key: 'words',
          label: 'Sanat',
          type: 'seg',
          opts: [
            { v: 'lyhyet', l: 'Lyhyet' },
            { v: 'kaikki', l: 'Kaikki' }
          ]
        },
        {
          key: 'round',
          label: 'Kierros',
          type: 'seg',
          opts: [
            { v: '8',     l: '8' },
            { v: 'vapaa', l: '', icon: 'infinity', ariaLabel: 'Vapaa' }
          ]
        }
      ]
    },
    {
      id: 'tavut-sekaisin',
      domain: 'literacy',
      title: 'Tavut sekaisin',
      defaults: {
        syllables: '2',
        distractor: 'off',
        round: '8'
      },
      groups: [
        {
          key: 'syllables',
          label: 'Tavut',
          type: 'seg',
          opts: [
            { v: '2',  l: '2' },
            { v: '3+', l: '3+' }
          ]
        },
        {
          key: 'distractor',
          label: 'Lisätavu',
          type: 'seg',
          disabledWhen: (cfg, optVal) => cfg.syllables !== '3+' && optVal === 'on',
          fallbackValue: 'off',
          opts: [
            { v: 'off', l: 'Ei' },
            { v: 'on',  l: 'Kyllä' }
          ]
        },
        {
          key: 'round',
          label: 'Kierros',
          type: 'seg',
          opts: [
            { v: '8',     l: '8' },
            { v: 'vapaa', l: '', icon: 'infinity', ariaLabel: 'Vapaa' }
          ]
        }
      ]
    },
    {
      id: 'etsi-kuva',
      domain: 'literacy',
      title: 'Etsi kuva',
      defaults: {
        mode: 'alku',
        words: 'lyhyet',
        round: '8'
      },
      groups: [
        {
          key: 'mode',
          label: 'Tapa',
          type: 'seg',
          opts: [
            { v: 'alku',     l: 'Alku' },
            { v: 'tavu',     l: 'Tavu' },
            { v: 'sana',     l: 'Sana' },
            { v: 'kuvasana', l: 'Kuva → sana', wide: true }
          ]
        },
        {
          key: 'words',
          label: 'Sanat',
          type: 'seg',
          opts: [
            { v: 'lyhyet', l: 'Lyhyet' },
            { v: 'kaikki', l: 'Kaikki' }
          ]
        },
        {
          key: 'round',
          label: 'Kierros',
          type: 'seg',
          opts: [
            { v: '8',     l: '8' },
            { v: 'vapaa', l: '', icon: 'infinity', ariaLabel: 'Vapaa' }
          ]
        }
      ]
    }
  ];

  window.ESKARI_DOMAINS = ESKARI_DOMAINS;
  window.ESKARI_GAMES = ESKARI_GAMES;
})();
