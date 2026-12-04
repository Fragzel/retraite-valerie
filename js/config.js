// ============================================================
//  Configuration technique de l'afficheur.
//  Les réglages de tous les jours (dernier jour, vendredis, congés…) se font
//  sur la page reglages.html : pas besoin de toucher à ce fichier pour ça.
// ============================================================
var CONFIG = {
  // Adresse du petit serveur Google Apps Script (README, étape 2).
  // Elle ressemble à https://script.google.com/macros/s/AKfy…/exec
  apiUrl: "https://script.google.com/macros/s/AKfycbxjMuX-yH5SEsEr2DZ5pTMTnHl7vkovtalY8t7-w5MSuza2-ppbaKO_DCOk4ka6GE_Q/exec",

  // Valeurs de départ, utilisées tant que le serveur n'a pas répondu.
  // Ensuite, ce sont celles de la page Réglages qui comptent.
  prenom: "Valérie",
  dernierJour: "2027-07-02",
  vendrediTravailleReference: "2026-10-16", // un vendredi travaillé ; "" = tous les vendredis
  lundiPentecoteFerie: true,
  heureFinJournee: 17,
  debutDecompte: "2026-10-01",
  nuitDebut: 20,
  nuitFin: 7,
  nuitLeWeekend: true,

  // Durée d'affichage de chaque phrase, en secondes.
  rotationSecondes: 30,

  // Fréquence à laquelle l'écran demande les nouveautés au serveur, en minutes.
  rafraichissementMinutes: 1
};
