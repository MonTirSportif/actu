/* MonTirSportif – site Actu : fonctionnement hors connexion (application installable).
   À chaque modification importante du site, augmenter VERSION pour que les téléphones récupèrent la nouvelle version. */
var VERSION = 'mts-actu-2026-12-27-challenges-video13';
var PRECACHE = [
  "./",
  "clubs.html",
  "ligues.html",
  "comites.html",
  "regionaux.html",
  "img/icones.svg",
  "49e-cdf-10-18m-chalons.html",
  "49e-cdf-ras-le-cut.html",
  "49e-cdf-plan-de-tir.html",
  "qui-tire-quand.html",
  "img/schemas/creneau.svg",
  "22e-cdf-clubs-10m-narbonne.html",
  "img/schemas/chemin-cdfc.svg",
  "41e-cdf-ecoles-de-tir-2027-cnts.html",
  "41e-cdf-edt-ras-le-cut.html",
  "cdf-ecoles-de-tir-2026-beziers.html",
  "a-propos.html",
  "c-est-nouveau.html",
  "calendrier-fftir-2026-2027.html",
  "index.html",
  "plan-du-site.html",
  "offline.html",
  "css/site.css?v=20261213stab2",
  "fonts/barlow-condensed-latin-600-normal.woff2",
  "fonts/barlow-condensed-latin-700-normal.woff2",
  "fonts/inter-latin-400-normal.woff2",
  "fonts/inter-latin-500-normal.woff2",
  "fonts/inter-latin-600-normal.woff2",
  "img/49e-cdf-10-18m-chalons.webp",
  "img/app/apple-touch-icon-v2.png",
  "img/app/icone-192-v2.png",
  "img/app/icone-512-v2.png",
  "img/logo-fftir.webp",
  "img/logo.webp",
  "img/picto-actu.webp",
  "js/calendrier-data.js",
  "js/calendrier.js",
  "js/calendrier-vues.js",
  "js/calendrier-cartes.js",
  "js/calendrier-tuto.js",
  "mode-d-emploi-calendrier.html",
  "css/calendrier.css?v=1",
  "js/listen.js",
  "js/nav.js?v=20261224mlaic",
  "js/pdt-app.js?v=20261224v4",
  "js/cdf-jalons.js?v=20261213sp",
  "js/pdt-cdf10-2027.js?v=20261224v4",
  "js/search.js?v=20261212arbq14",
  "js/share.js?v=20261201bq14",
  "manifest.webmanifest"
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(PRECACHE.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('mts-actu-') === 0 && k !== VERSION; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function fromCache(req) {
  return caches.match(req).then(function (r) { return r || caches.match(req, { ignoreSearch: true }); });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return; /* Google, YouTube… : jamais interceptés */

  /* Pages : réseau d'abord (pour avoir la dernière version), sinon la copie enregistrée */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () {
      return fromCache(req).then(function (r) { return r || caches.match('offline.html'); });
    }));
    return;
  }

  /* Fichiers (CSS, JS, images, polices) : la copie enregistrée tout de suite, mise à jour en arrière-plan */
  if (/\.(pdf|mp4|ics)$/i.test(url.pathname)) return; /* gros documents et agendas : pas enregistrés */
  /* Une adresse exacte déjà enregistrée sert tout de suite. Une nouvelle adresse (ex. site.css?v=nouvelle)
     passe par le réseau : changer le ?v= d'un fichier le met donc à jour immédiatement. */
  e.respondWith(caches.match(req).then(function (cached) {
    var net = fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    });
    if (cached) { net.catch(function () {}); return cached; }
    return net.catch(function () { return caches.match(req, { ignoreSearch: true }); });
  }));
});
