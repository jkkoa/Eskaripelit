# Eskaripelit — 24 New Words (60 → 84)

Six 2×2 batches of new Finnish *esikoulu* words to add to [`shared/words.js`](./shared/words.js) (matching 640×640 transparent flat papercut `.webp` illustrations in `img/words/<id>.webp`).

## Selection Criteria
- Instantly recognizable silhouette for a Finnish 6-year-old (no ambiguous/abstract nouns).
- Clear, unambiguous Finnish syllabification (1–6 syllables; `kuumailmapallo` is the lone 6-syllable word).
- Zero ID collisions with the existing 60 words.
- Balanced to reduce `Puuttuva kirjain` final-letter skew (`I`/`A`) and boost underrepresented endings (`-E`, `-Ä`, `-S`, `-N`, `-T`, and first `-Y` word `tyyny`).

## 6 × (2×2) Image Batches

### Batch 1 — 1–2 syllables
| Slot | ID | Word | Syllables | Count | Visual note |
| :--- | :--- | :--- | :--- | :---: | :--- |
| TL | `tie` | Tie | `TIE` | 1 | Winding asphalt road with white dashed center line |
| TR | `nena` | Nenä | `NE-NÄ` | 2 | Friendly cartoon nose (clear profile/front silhouette) |
| BL | `rapu` | Rapu | `RA-PU` | 2 | Red crab with big claws |
| BR | `ilves` | Ilves | `IL-VES` | 2 | Lynx with distinct tufted ears and short bobbed tail |

### Batch 2 — 2 syllables
| Slot | ID | Word | Syllables | Count | Visual note |
| :--- | :--- | :--- | :--- | :---: | :--- |
| TL | `varis` | Varis | `VA-RIS` | 2 | Classic Finnish grey-and-black hooded crow |
| TR | `tyyny` | Tyyny | `TYY-NY` | 2 | Soft plump pillow |
| BL | `poyta` | Pöytä | `PÖY-TÄ` | 2 | Simple wooden table (4 legs, slight 3/4 view) |
| BR | `joutsen` | Joutsen | `JOUT-SEN` | 2 | White swan with curved neck |

### Batch 3 — 3 syllables
| Slot | ID | Word | Syllables | Count | Visual note |
| :--- | :--- | :--- | :--- | :---: | :--- |
| TL | `paaryna` | Päärynä | `PÄÄ-RY-NÄ` | 3 | Ripe green/yellow pear with stem and leaf |
| TR | `nuotio` | Nuotio | `NUO-TI-O` | 3 | Campfire with crossed logs and warm flames |
| BL | `vasara` | Vasara | `VA-SA-RA` | 3 | Classic claw hammer |
| BR | `hevonen` | Hevonen | `HE-VO-NEN` | 3 | Standing horse in clear side profile |

### Batch 4 — 3–4 syllables
| Slot | ID | Word | Syllables | Count | Visual note |
| :--- | :--- | :--- | :--- | :---: | :--- |
| TL | `raketti` | Raketti | `RA-KET-TI` | 3 | Toy space rocket pointing up with fins and window |
| TR | `vadelma` | Vadelma | `VA-DEL-MA` | 3 | Plump pink-red raspberry with small green stem |
| BL | `sammakko` | Sammakko | `SAM-MAK-KO` | 3 | Green sitting frog with big eyes |
| BR | `uimalasit` | Uimalasit | `UI-MA-LA-SIT` | 4 | Swim goggles with curved strap (distinct from sunglasses `aurinkolasit`) |

### Batch 5 — 4 syllables
| Slot | ID | Word | Syllables | Count | Visual note |
| :--- | :--- | :--- | :--- | :---: | :--- |
| TL | `tietokone` | Tietokone | `TIE-TO-KO-NE` | 4 | Open laptop computer in slight 3/4 view |
| TR | `hamahakki` | Hämähäkki | `HÄ-MÄ-HÄK-KI` | 4 | Friendly cartoon spider with 8 clear legs |
| BL | `lentokone` | Lentokone | `LEN-TO-KO-NE` | 4 | Passenger airplane in clear silhouette |
| BR | `mehilainen` | Mehiläinen | `ME-HI-LÄI-NEN` | 4 | Striped yellow-and-black bee with small wings |

### Batch 6 — 5–6 syllables
| Slot | ID | Word | Syllables | Count | Visual note |
| :--- | :--- | :--- | :--- | :---: | :--- |
| TL | `vesimeloni` | Vesimeloni | `VE-SI-ME-LO-NI` | 5 | Triangular watermelon slice with green rind and seeds |
| TR | `sukellusvene` | Sukellusvene | `SU-KEL-LUS-VE-NE` | 5 | Yellow submarine with periscope and round portholes |
| BL | `lumihiutale` | Lumihiutale | `LU-MI-HIU-TA-LE` | 5 | Symmetrical six-pointed light-blue snowflake |
| BR | `kuumailmapallo` | Kuumailmapallo | `KUU-MA-IL-MA-PAL-LO` | 6 | Colorful hot air balloon with wicker basket |

## Deck Balance After Adding (60 → 84)
- **Syllables:** `1`: 7 · `2`: 29 · `3`: 23 · `4`: 15 · `5`: 9 · `6`: 1
- **Short words (`Lyhyet`, 3–6 letters):** 35 → 44
- **Final letters:** `I`: 18 · `A`: 16 · `O`: 11 · `U`: 8 · `E`: 7 · `N`: 7 · `Ä`: 5 · `T`: 4 · `S`: 4 · `Ö`: 3 · `Y`: 1
- **Max word length:** 14 letters (`kuumailmapallo`, up from 13)

## Existing 60 Word IDs (avoid duplicates / keep visual distinction)
`kuu`, `luu`, `puu`, `suu`, `vyo`, `hai`, `kissa`, `koira`, `pilvi`, `sukka`, `vene`, `auto`, `avain`, `hiiri`, `juna`, `kala`, `kukka`, `leipa`, `muki`, `nalle`, `norsu`, `pollo`, `reppu`, `sakset`, `sieni`, `talo`, `tahti`, `uuni`, `banaani`, `kirahvi`, `kitara`, `omena`, `perhonen`, `ananas`, `aurinko`, `etana`, `ikkuna`, `jaatelo`, `mansikka`, `orava`, `puhelin`, `robotti`, `traktori`, `ampari`, `krokotiili`, `lumiukko`, `paloauto`, `sateenvarjo`, `dinosaurus`, `hammasharja`, `ilmapallo`, `leppakerttu`, `mustekala`, `polkupyora`, `helikopteri`, `suurennuslasi`, `liikennevalot`, `aurinkolasit`, `poliisiauto`, `yksisarvinen`

## Follow-Up Code Changes When Images Are Added
1. Append the 24 entries to `window.ESKARI_WORDS` in [`shared/words.js`](./shared/words.js).
2. Add the 24 sliced 640×640 transparent `.webp` files to `img/words/<id>.webp`.
3. Bump `Tavutus`'s `Tavut` top option from `1–5` to `1–6` in [`shared/games.js`](./shared/games.js).
4. Change `syllables.length === 5` to `>= 5` in [`games/tavut-sekaisin/app.js`](./games/tavut-sekaisin/app.js) and [`scripts/check-fairness.mjs`](./scripts/check-fairness.mjs) so `kuumailmapallo` is included in `3+` rounds.
5. Run `node scripts/sync-sw-cache.mjs` and `node scripts/check-ui.mjs`, and check `kuumailmapallo` (14 letters) on Portrait iPad (`768×1024`).
