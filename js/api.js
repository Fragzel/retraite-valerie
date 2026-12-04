// Échanges avec le petit serveur Google Apps Script (adresse : CONFIG.apiUrl).
(function (racine) {
  "use strict";

  function lireReponse(r) {
    if (!r.ok) throw new Error("Le serveur a répondu " + r.status + ".");
    return r.text().then(function (texte) {
      var d;
      try { d = JSON.parse(texte); } catch (e) {
        // Google renvoie une page de connexion si l'accès n'est pas « Tout le monde ».
        throw new Error("Réponse inattendue du serveur : vérifier le déploiement (accès « Tout le monde »).");
      }
      if (!d.ok) throw new Error(d.erreur || "Erreur inconnue.");
      return d;
    });
  }

  function verifierAdresse() {
    if (!racine.CONFIG || !racine.CONFIG.apiUrl) {
      return Promise.reject(new Error("L'adresse du serveur (apiUrl) n'est pas renseignée dans js/config.js."));
    }
    return null;
  }

  // Lecture : Api.lire({ action: "etat" })
  function lire(parametres) {
    var refus = verifierAdresse();
    if (refus) return refus;
    var qs = Object.keys(parametres || {}).map(function (k) {
      return encodeURIComponent(k) + "=" + encodeURIComponent(parametres[k]);
    }).join("&");
    var url = racine.CONFIG.apiUrl + (qs ? (racine.CONFIG.apiUrl.indexOf("?") >= 0 ? "&" : "?") + qs : "");
    return fetch(url, { cache: "no-store" }).then(lireReponse);
  }

  // Écriture : Api.envoyer({ action: "phrase", texte: "…" })
  // Corps en text/plain : pas de requête préalable CORS, que Google n'accepte pas.
  function envoyer(donnees) {
    var refus = verifierAdresse();
    if (refus) return refus;
    return fetch(racine.CONFIG.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(donnees)
    }).then(lireReponse);
  }

  racine.Api = { lire: lire, envoyer: envoyer };
})(this);
