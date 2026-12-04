// Calcul des jours travaillés restants. Aucune dépendance à la page :
// utilisable dans le navigateur (window.Calendrier) et sous Node (tests).
(function (racine) {
  "use strict";

  var MS_PAR_JOUR = 86400000;

  // Un « jour » est un entier : le nombre de jours depuis le 1er janvier 1970.
  // On évite ainsi les pièges des changements d'heure.
  function jour(annee, mois, j) {
    return Math.round(Date.UTC(annee, mois - 1, j) / MS_PAR_JOUR);
  }

  function depuisDate(date) {
    return jour(date.getFullYear(), date.getMonth() + 1, date.getDate());
  }

  function depuisISO(texte) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(texte || "").trim());
    return m ? jour(+m[1], +m[2], +m[3]) : null;
  }

  function versDateUTC(j) {
    return new Date(j * MS_PAR_JOUR);
  }

  // 0 = dimanche … 6 = samedi (le 1er janvier 1970 était un jeudi).
  function jourSemaine(j) {
    return (((j + 4) % 7) + 7) % 7;
  }

  // Dimanche de Pâques (algorithme de Meeus / Jones / Butcher).
  function paques(annee) {
    var a = annee % 19;
    var b = Math.floor(annee / 100);
    var c = annee % 100;
    var d = Math.floor(b / 4);
    var e = b % 4;
    var f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4);
    var k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var n = h + l - 7 * m + 114;
    return jour(annee, Math.floor(n / 31), (n % 31) + 1);
  }

  function joursFeries(annee, lundiPentecoteFerie) {
    var p = paques(annee);
    var feries = {};
    feries[jour(annee, 1, 1)] = "Jour de l'an";
    feries[p + 1] = "Lundi de Pâques";
    feries[jour(annee, 5, 1)] = "Fête du travail";
    feries[jour(annee, 5, 8)] = "8 mai";
    feries[p + 39] = "Ascension";
    if (lundiPentecoteFerie) feries[p + 50] = "Lundi de Pentecôte";
    feries[jour(annee, 7, 14)] = "14 juillet";
    feries[jour(annee, 8, 15)] = "Assomption";
    feries[jour(annee, 11, 1)] = "Toussaint";
    feries[jour(annee, 11, 11)] = "11 novembre";
    feries[jour(annee, 12, 25)] = "Noël";
    return feries;
  }

  var cacheFeries = {};
  function nomFerie(j, config) {
    var annee = versDateUTC(j).getUTCFullYear();
    var pentecote = config.lundiPentecoteFerie !== false;
    var cle = annee + (pentecote ? "+" : "-");
    if (!cacheFeries[cle]) cacheFeries[cle] = joursFeries(annee, pentecote);
    return cacheFeries[cle][j] || null;
  }

  // conges : liste de { debut, fin, commentaire } (debut et fin en « jours », inclus).
  function trouverConge(j, conges) {
    for (var i = 0; conges && i < conges.length; i++) {
      if (j >= conges[i].debut && j <= conges[i].fin) return conges[i];
    }
    return null;
  }

  // Un vendredi sur deux : même parité de semaine que le vendredi de référence.
  function vendrediTravaille(j, config) {
    var ref = depuisISO(config.vendrediTravailleReference);
    if (ref === null) return true;
    return (((j - ref) % 14) + 14) % 14 === 0;
  }

  function statutJour(j, config, conges) {
    var js = jourSemaine(j);
    if (js === 0 || js === 6) return { travaille: false, raison: "weekend" };
    var ferie = nomFerie(j, config);
    if (ferie) return { travaille: false, raison: "ferie", detail: ferie };
    var conge = trouverConge(j, conges);
    if (conge) return { travaille: false, raison: "conge", detail: conge.commentaire || "" };
    if (js === 5 && !vendrediTravaille(j, config)) return { travaille: false, raison: "vendredi" };
    return { travaille: true };
  }

  function compterJoursTravailles(debut, fin, config, conges) {
    var n = 0;
    for (var j = debut; j <= fin; j++) {
      if (statutJour(j, config, conges).travaille) n++;
    }
    return n;
  }

  // Premier jour encore « à faire » : aujourd'hui, ou demain si la journée est finie.
  function premierJourRestant(maintenant, config) {
    var heureFin = config.heureFinJournee == null ? 24 : config.heureFinJournee;
    var heure = maintenant.getHours() + maintenant.getMinutes() / 60;
    var aujourdhui = depuisDate(maintenant);
    return heure >= heureFin ? aujourdhui + 1 : aujourdhui;
  }

  function joursTravaillesRestants(maintenant, config, conges) {
    var fin = depuisISO(config.dernierJour);
    return compterJoursTravailles(premierJourRestant(maintenant, config), fin, config, conges);
  }

  // Si le dernier jour configuré n'est pas travaillé, on recule jusqu'au précédent.
  function dernierJourTravaille(config, conges) {
    var fin = depuisISO(config.dernierJour);
    for (var j = fin; j > fin - 60; j--) {
      if (statutJour(j, config, conges).travaille) return j;
    }
    return fin;
  }

  // Tout ce dont l'écran a besoin, en un seul appel.
  function bilan(maintenant, config, conges) {
    var aujourdhui = depuisDate(maintenant);
    var premier = premierJourRestant(maintenant, config);
    var fin = depuisISO(config.dernierJour);
    var restants = compterJoursTravailles(premier, fin, config, conges);

    var progression = null;
    var debut = depuisISO(config.debutDecompte);
    if (debut !== null) {
      var total = compterJoursTravailles(debut, fin, config, conges);
      progression = total ? Math.max(0, Math.min(1, (total - restants) / total)) : 1;
    }

    return {
      aujourdhui: aujourdhui,
      restants: restants,
      statut: statutJour(aujourdhui, config, conges),
      journeeTerminee: premier > aujourdhui,
      // Vrai pendant le dernier jour, et aussi après : rien n'est prévu après le départ.
      estDernierJour: restants === 0 || (premier === aujourdhui && aujourdhui === dernierJourTravaille(config, conges)),
      progression: progression
    };
  }

  var api = {
    jour: jour,
    depuisDate: depuisDate,
    depuisISO: depuisISO,
    versDateUTC: versDateUTC,
    jourSemaine: jourSemaine,
    paques: paques,
    joursFeries: joursFeries,
    statutJour: statutJour,
    compterJoursTravailles: compterJoursTravailles,
    joursTravaillesRestants: joursTravaillesRestants,
    dernierJourTravaille: dernierJourTravaille,
    bilan: bilan
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  else racine.Calendrier = api;
})(this);
