/* Eskaripelit — Atomic Offline PWA Service Worker (eskaripelit-cache-18959a49c4)
 * Versioned Cache-First for all HTML, JS, CSS, icons, fonts, and media from one atomic cache.
 * Updates are incremental: files whose content hash is unchanged are copied from the previous cache, only the
 * rest are downloaded ({ cache: 'reload' } bypasses HTTP caches). Activates on SKIP_WAITING from Hub.
 */
const CACHE_NAME = 'eskaripelit-cache-18959a49c4';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-192.svg',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './shared/palette.css',
  './shared/style.css',
  './shared/math.css',
  './shared/ui.js',
  './shared/games.js',
  './shared/hub-icons.js',
  './shared/scheduler.js',
  './shared/quantities.js',
  './shared/audio.js',
  './shared/words.js',
  './shared/art.js',
  './games/subitisaatio/',
  './games/subitisaatio/index.html',
  './games/subitisaatio/style.css',
  './games/subitisaatio/app.js',
  './games/lukumaarien-vertailu/',
  './games/lukumaarien-vertailu/index.html',
  './games/lukumaarien-vertailu/style.css',
  './games/lukumaarien-vertailu/app.js',
  './games/lukusuora/',
  './games/lukusuora/index.html',
  './games/lukusuora/style.css',
  './games/lukusuora/app.js',
  './games/lukujonot/',
  './games/lukujonot/index.html',
  './games/lukujonot/style.css',
  './games/lukujonot/app.js',
  './games/sarjoittaminen/',
  './games/sarjoittaminen/index.html',
  './games/sarjoittaminen/style.css',
  './games/sarjoittaminen/app.js',
  './games/yhteen-ja-vahennyslasku/',
  './games/yhteen-ja-vahennyslasku/index.html',
  './games/yhteen-ja-vahennyslasku/style.css',
  './games/yhteen-ja-vahennyslasku/app.js',
  './games/kello/',
  './games/kello/index.html',
  './games/kello/style.css',
  './games/kello/app.js',
  './games/laskumato/',
  './games/laskumato/index.html',
  './games/laskumato/style.css',
  './games/laskumato/app.js',
  './games/tavutus/',
  './games/tavutus/index.html',
  './games/tavutus/style.css',
  './games/tavutus/app.js',
  './games/puuttuva-kirjain/',
  './games/puuttuva-kirjain/index.html',
  './games/puuttuva-kirjain/style.css',
  './games/puuttuva-kirjain/app.js',
  './games/tavut-sekaisin/',
  './games/tavut-sekaisin/index.html',
  './games/tavut-sekaisin/style.css',
  './games/tavut-sekaisin/app.js',
  './games/etsi-kuva/',
  './games/etsi-kuva/index.html',
  './games/etsi-kuva/style.css',
  './games/etsi-kuva/app.js'
];

const MEDIA_ASSETS = [
  './fonts/andika-regular.woff2',
  './fonts/andika-bold.woff2',
  './img/textures/soy-ink-grain-2x.webp',
  './img/words/ampari.webp',
  './img/words/ananas.webp',
  './img/words/aurinko.webp',
  './img/words/aurinkolasit.webp',
  './img/words/auto.webp',
  './img/words/avain.webp',
  './img/words/banaani.webp',
  './img/words/dinosaurus.webp',
  './img/words/etana.webp',
  './img/words/hai.webp',
  './img/words/hamahakki.webp',
  './img/words/hammasharja.webp',
  './img/words/helikopteri.webp',
  './img/words/hevonen.webp',
  './img/words/hiiri.webp',
  './img/words/ikkuna.webp',
  './img/words/ilmapallo.webp',
  './img/words/jaatelo.webp',
  './img/words/joutsen.webp',
  './img/words/juna.webp',
  './img/words/kala.webp',
  './img/words/kilpikonna.webp',
  './img/words/kirahvi.webp',
  './img/words/kissa.webp',
  './img/words/kitara.webp',
  './img/words/koira.webp',
  './img/words/krokotiili.webp',
  './img/words/kukka.webp',
  './img/words/kuu.webp',
  './img/words/kuumailmapallo.webp',
  './img/words/kynttila.webp',
  './img/words/lammas.webp',
  './img/words/leipa.webp',
  './img/words/lentokone.webp',
  './img/words/leppakerttu.webp',
  './img/words/liikennevalot.webp',
  './img/words/lumihiutale.webp',
  './img/words/lumiukko.webp',
  './img/words/luu.webp',
  './img/words/mansikka.webp',
  './img/words/muki.webp',
  './img/words/mustekala.webp',
  './img/words/nalle.webp',
  './img/words/nena.webp',
  './img/words/norsu.webp',
  './img/words/omena.webp',
  './img/words/orava.webp',
  './img/words/paaryna.webp',
  './img/words/paloauto.webp',
  './img/words/perhonen.webp',
  './img/words/pilvi.webp',
  './img/words/poliisiauto.webp',
  './img/words/polkupyora.webp',
  './img/words/pollo.webp',
  './img/words/porkkana.webp',
  './img/words/poyta.webp',
  './img/words/puhelin.webp',
  './img/words/puu.webp',
  './img/words/raketti.webp',
  './img/words/rapu.webp',
  './img/words/reppu.webp',
  './img/words/robotti.webp',
  './img/words/sakset.webp',
  './img/words/sammakko.webp',
  './img/words/sateenvarjo.webp',
  './img/words/sieni.webp',
  './img/words/sormus.webp',
  './img/words/sukellusvene.webp',
  './img/words/sukka.webp',
  './img/words/suu.webp',
  './img/words/suurennuslasi.webp',
  './img/words/tahti.webp',
  './img/words/talo.webp',
  './img/words/tie.webp',
  './img/words/tietokone.webp',
  './img/words/traktori.webp',
  './img/words/tyyny.webp',
  './img/words/uimalasit.webp',
  './img/words/uuni.webp',
  './img/words/vasara.webp',
  './img/words/vene.webp',
  './img/words/vesimeloni.webp',
  './img/words/vyo.webp',
  './img/words/yksisarvinen.webp'
];

/* Generated by scripts/sync-sw-cache.mjs — SHA-256 prefix of every precached file */
const ASSET_HASHES = {
  './fonts/andika-bold.woff2': '3a04a1f525e932aa',
  './fonts/andika-regular.woff2': '9477bb13a3e7de3b',
  './games/etsi-kuva/app.js': '62bba218c32d915c',
  './games/etsi-kuva/index.html': '48e93f23d4dea988',
  './games/etsi-kuva/style.css': 'd4ad8658162a85cf',
  './games/kello/app.js': '01ddd9ad4a6220e2',
  './games/kello/index.html': '00fd98ecc1331f05',
  './games/kello/style.css': '816c5d136ead6d55',
  './games/laskumato/app.js': '9537fafce95c0b27',
  './games/laskumato/index.html': 'b1ed2df8e26ef24f',
  './games/laskumato/style.css': 'b18f78099002e978',
  './games/lukujonot/app.js': '3f9985bb76e42371',
  './games/lukujonot/index.html': '205705ccde8e5620',
  './games/lukujonot/style.css': 'afa1511b32635039',
  './games/lukumaarien-vertailu/app.js': 'ddac193ed21f9b55',
  './games/lukumaarien-vertailu/index.html': 'b66f31b86c5e3946',
  './games/lukumaarien-vertailu/style.css': '8a90312617a6cc8a',
  './games/lukusuora/app.js': '606fb4fb63f5c705',
  './games/lukusuora/index.html': '0f547aa5ad348e0c',
  './games/lukusuora/style.css': '9506df7113bc7c99',
  './games/puuttuva-kirjain/app.js': '8719a888479a14b2',
  './games/puuttuva-kirjain/index.html': 'dfd50a7de4a482b4',
  './games/puuttuva-kirjain/style.css': 'f3833349c5f31f98',
  './games/sarjoittaminen/app.js': '37cf2893bfe0fd44',
  './games/sarjoittaminen/index.html': '71d5e2bf432fb0b5',
  './games/sarjoittaminen/style.css': 'f687a27fd3db9691',
  './games/subitisaatio/app.js': '052e36cfe00af729',
  './games/subitisaatio/index.html': '183cabdc54af78a0',
  './games/subitisaatio/style.css': 'a4c79faaacde447d',
  './games/tavut-sekaisin/app.js': '2a0726e73a8b2509',
  './games/tavut-sekaisin/index.html': 'ef6ae433daf0d0bd',
  './games/tavut-sekaisin/style.css': '2027e32ad5a5dcf1',
  './games/tavutus/app.js': 'bfd008130c265ff2',
  './games/tavutus/index.html': '8930ebd97f89ee7c',
  './games/tavutus/style.css': '9bbd82c927d94411',
  './games/yhteen-ja-vahennyslasku/app.js': 'b1c0705bcc52c13c',
  './games/yhteen-ja-vahennyslasku/index.html': 'e4c9fe901c218ab9',
  './games/yhteen-ja-vahennyslasku/style.css': 'c5133eeae9c8f886',
  './icons/icon-180.png': 'a82da58af0628f2f',
  './icons/icon-192.png': '9c5232b038dbe4db',
  './icons/icon-192.svg': '04aebf9d436b5172',
  './icons/icon-512-maskable.png': '32718e201d431701',
  './icons/icon-512.png': 'bab702a4ae836964',
  './img/textures/soy-ink-grain-2x.webp': '3acce1cd84ab43de',
  './img/words/ampari.webp': 'ddf9dd3637e63065',
  './img/words/ananas.webp': '8808937706c626fe',
  './img/words/aurinko.webp': 'edb95ea6f84836f0',
  './img/words/aurinkolasit.webp': 'f97b7b81458257a5',
  './img/words/auto.webp': '2a663aca5f30ea76',
  './img/words/avain.webp': '340bbe0460df2ea5',
  './img/words/banaani.webp': '3a3a3b756cd2bec6',
  './img/words/dinosaurus.webp': '3ede41707116a8c2',
  './img/words/etana.webp': '167f8193d15073fa',
  './img/words/hai.webp': '707b122afd2439b6',
  './img/words/hamahakki.webp': 'f9ba8f885fb12093',
  './img/words/hammasharja.webp': 'a80006a6b103d8d6',
  './img/words/helikopteri.webp': '2155e360b24cf974',
  './img/words/hevonen.webp': 'd5eeab7f818bd134',
  './img/words/hiiri.webp': '426ce8477b0f6c4f',
  './img/words/ikkuna.webp': 'fed6873f9b81832f',
  './img/words/ilmapallo.webp': '217094951eef3945',
  './img/words/jaatelo.webp': 'e3c373544ffc91c4',
  './img/words/joutsen.webp': '72a9c60384229d41',
  './img/words/juna.webp': '6a25b88648839ff4',
  './img/words/kala.webp': '2451a71a5523b9b7',
  './img/words/kilpikonna.webp': '8a2b39b75edfa39c',
  './img/words/kirahvi.webp': '9d2c81af5d3c5df4',
  './img/words/kissa.webp': '55271d009acd1cd2',
  './img/words/kitara.webp': '77d9f88dc21588b4',
  './img/words/koira.webp': '0d9733dcc0528d40',
  './img/words/krokotiili.webp': '1fb8da1665cd28ea',
  './img/words/kukka.webp': '0f411f59a55784bc',
  './img/words/kuu.webp': 'fdab24190137e467',
  './img/words/kuumailmapallo.webp': '3a373c45718c826a',
  './img/words/kynttila.webp': '9c4ed54a2c7cc287',
  './img/words/lammas.webp': '441cb5bc6cb646a1',
  './img/words/leipa.webp': 'be794631a0402484',
  './img/words/lentokone.webp': '0374299985739fc3',
  './img/words/leppakerttu.webp': '572e83cf37c1d8bc',
  './img/words/liikennevalot.webp': 'f85d9381bd486b8d',
  './img/words/lumihiutale.webp': 'cf87bbc004be233d',
  './img/words/lumiukko.webp': 'e55896c03b767b41',
  './img/words/luu.webp': '81d6ef9ad03cabf6',
  './img/words/mansikka.webp': 'a372a68eec188764',
  './img/words/muki.webp': 'bc585011322184c4',
  './img/words/mustekala.webp': '06a03ba7cb516715',
  './img/words/nalle.webp': '6dab9edcccfc80b9',
  './img/words/nena.webp': '47aee3c10462ec80',
  './img/words/norsu.webp': '68fdd20a55a76b64',
  './img/words/omena.webp': '56a8527bba4cfacd',
  './img/words/orava.webp': '0a7c45b2ba99bf7b',
  './img/words/paaryna.webp': '95fa1184d16b4d71',
  './img/words/paloauto.webp': '9053ca86e2182ee4',
  './img/words/perhonen.webp': '3948bb301c0b43a0',
  './img/words/pilvi.webp': 'e4caf41c77075d50',
  './img/words/poliisiauto.webp': '2e241f4e3a34e54e',
  './img/words/polkupyora.webp': '7b3a37b80c8f45b7',
  './img/words/pollo.webp': '4262d5b89264bf29',
  './img/words/porkkana.webp': 'efe9731da0866b20',
  './img/words/poyta.webp': '521311a3665dc8c5',
  './img/words/puhelin.webp': '9d8ffa91b2f52cfe',
  './img/words/puu.webp': '2c89f2eea9c56a45',
  './img/words/raketti.webp': '7b0975f556311f3b',
  './img/words/rapu.webp': '4825b061b5e9b45e',
  './img/words/reppu.webp': '885139b1c76622ba',
  './img/words/robotti.webp': 'b90d5a084049270b',
  './img/words/sakset.webp': '8bc3df8d32b39885',
  './img/words/sammakko.webp': '76971fac07d93850',
  './img/words/sateenvarjo.webp': '624fb532d846bd9d',
  './img/words/sieni.webp': 'a384c3656decb0cf',
  './img/words/sormus.webp': 'cad40ecfe1353a33',
  './img/words/sukellusvene.webp': '138ac05a469d4d2a',
  './img/words/sukka.webp': '18f310e1ab07efb0',
  './img/words/suu.webp': '194f07efbb482628',
  './img/words/suurennuslasi.webp': 'fb67ad9f9faceb3e',
  './img/words/tahti.webp': '1c48fbde05ecd251',
  './img/words/talo.webp': '4d5d9fd394b0f565',
  './img/words/tie.webp': '83ec82181bc06ae1',
  './img/words/tietokone.webp': '9a55ae0a9cbef832',
  './img/words/traktori.webp': '639dab189eb5803d',
  './img/words/tyyny.webp': '2ac3486806a4fe4c',
  './img/words/uimalasit.webp': '178ac33860b21f6f',
  './img/words/uuni.webp': 'fc5d789d35b1e19a',
  './img/words/vasara.webp': 'a2680a2135530a85',
  './img/words/vene.webp': '5053d33a936f0e9f',
  './img/words/vesimeloni.webp': 'c2fc898878154864',
  './img/words/vyo.webp': 'a8a01b5d46f9db1e',
  './img/words/yksisarvinen.webp': '7d1366650a3f4caa',
  './index.html': '13588affa3843673',
  './manifest.json': '0e2672ef14f764af',
  './shared/art.js': '45369ac6d6e2f4b3',
  './shared/audio.js': '1086b3f75941d493',
  './shared/games.js': '19686c220718a15a',
  './shared/hub-icons.js': 'ad0dffcd3788f670',
  './shared/math.css': 'cd845ee5231b3a65',
  './shared/palette.css': '33c03fc85ca5d125',
  './shared/quantities.js': 'bce89e37c4d6ba22',
  './shared/scheduler.js': '2cfdd6cfa2172f5f',
  './shared/style.css': 'd03cad22a7a97fec',
  './shared/ui.js': 'a018d57931867efc',
  './shared/words.js': '52ab3adcdea7bffd'
};

let cachePromise = null;
function getCache() {
  if (!cachePromise) {
    cachePromise = caches.open(CACHE_NAME);
  }
  return cachePromise;
}

const CACHE_PREFIX = 'eskaripelit-cache-';
const PRECACHE_CONCURRENCY = 4; // leave bandwidth for whatever the child is opening right now
const FETCH_ATTEMPTS = 3;

function toFileUrl(url) {
  return url.endsWith('/') ? `${url}index.html` : url;
}

async function contentHash(res) {
  const digest = await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer());
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

async function openCandidateCaches() {
  const keys = await caches.keys();
  return Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX)).map(k => caches.open(k)));
}

/* A byte-identical copy already on this device (previous version, or an interrupted install of this one) */
async function findUnchanged(fileUrl, candidates) {
  for (const cache of candidates) {
    const res = await cache.match(fileUrl);
    if (res && await contentHash(res) === ASSET_HASHES[fileUrl]) return res;
  }
  return null;
}

async function download(fileUrl) {
  const expected = ASSET_HASHES[fileUrl];
  let lastError = null;
  let mismatched = null;
  for (let attempt = 0; attempt < FETCH_ATTEMPTS; attempt++) {
    try {
      // A CDN edge can briefly serve the previous deploy: retries use a unique URL to get past it
      const url = attempt === 0 ? fileUrl : `${fileUrl}?h=${expected}-${attempt}`;
      const res = await fetch(new Request(url, { cache: 'reload', priority: 'low' }));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (await contentHash(res) === expected) return res;
      mismatched = res;
      lastError = new Error('content does not match this version');
    } catch (err) {
      lastError = err;
    }
    if (attempt < FETCH_ATTEMPTS - 1) await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
  }
  // Still different after every retry: working offline matters more, and the next update re-checks the real content
  if (mismatched) return mismatched;
  throw new Error(`Precache failed for ${fileUrl}: ${lastError && lastError.message}`);
}

async function precache() {
  const urlsByFile = new Map();
  for (const url of [...CORE_ASSETS, ...MEDIA_ASSETS]) {
    const fileUrl = toFileUrl(url);
    if (!urlsByFile.has(fileUrl)) urlsByFile.set(fileUrl, []);
    urlsByFile.get(fileUrl).push(url);
  }

  const candidates = await openCandidateCaches();
  const cache = await getCache();
  const queue = [...urlsByFile.entries()];
  const worker = async () => {
    while (queue.length > 0) {
      const [fileUrl, urls] = queue.shift();
      const res = await findUnchanged(fileUrl, candidates) || await download(fileUrl);
      for (const url of urls) await cache.put(url, res.clone());
    }
  };
  await Promise.all(Array.from({ length: PRECACHE_CONCURRENCY }, worker));
}

self.addEventListener('install', event => {
  event.waitUntil(precache());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    getCache().then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) {
        return cached;
      }

      const res = await fetch(req);
      if (res && res.ok) {
        event.waitUntil(cache.put(req, res.clone()));
      }
      return res;
    })
  );
});
