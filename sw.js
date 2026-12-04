// Service worker « réseau d'abord » : on prend toujours la dernière version en ligne,
// et on se rabat sur la copie en cache si le Wi-Fi est coupé.
var CACHE = "quille-v8";
var FICHIERS = [
  "./",
  "index.html",
  "css/style.css",
  "js/config.js",
  "js/api.js",
  "js/calendrier.js",
  "js/phrases.js",
  "js/app.js",
  "vendor/qrcode.js",
  "manifest.webmanifest",
  "icon.svg",
  "vacances.svg",
  "guirlande.svg",
  "bonnet.svg",
  "icon-192.png",
  "icon-512.png"
];

self.addEventListener("install", function (e) {
  // cache: "reload" : on ignore le cache du navigateur (GitHub Pages le garde 10 minutes).
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (cles) {
        return Promise.all(cles.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var requete = e.request;
  if (requete.method !== "GET") return;
  var url = new URL(requete.url);
  var memeSite = url.origin === self.location.origin;
  var police = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  // Les données du serveur Google ne passent pas par ici : app.js garde sa propre copie.
  if (!memeSite && !police) return;

  e.respondWith(
    // Fichiers du site : on demande toujours au serveur s'il y a plus récent.
    (memeSite ? fetch(requete.url, { cache: "no-cache", credentials: "same-origin" }) : fetch(requete))
      .then(function (reponse) {
        // Une page redirigée (adresse sans « / » final) ne peut pas servir de réponse de navigation.
        if (reponse.redirected && requete.mode === "navigate") return fetch(requete);
        return reponse;
      })
      .then(function (reponse) {
        if (reponse.ok || reponse.type === "opaque") {
          var copie = reponse.clone();
          caches.open(CACHE).then(function (c) { c.put(requete, copie); });
        }
        return reponse;
      })
      .catch(function () {
        return caches.match(requete, { ignoreSearch: memeSite });
      })
  );
});
