// ============================================================
//  Afficheur « Bientôt la quille ! » : le petit serveur, hébergé gratuitement par Google.
//  À coller dans la feuille Google : Extensions › Apps Script (voir README, étape 2).
//
//  Il range tout dans la feuille, dans trois onglets créés automatiquement :
//    Réglages : prénom, dernier jour, vendredis…
//    Congés   : les congés posés
//    Phrases  : les phrases envoyées par les collègues (case « Masquée » pour en retirer une)
// ============================================================

// colonnesTexte : colonnes forcées en texte brut, pour que Google ne transforme pas les dates.
var ONGLETS = {
  reglages: { nom: "Réglages", entetes: ["Réglage", "Valeur", "À quoi ça sert"], colonnesTexte: [1, 2, 3] },
  conges: { nom: "Congés", entetes: ["Id", "Début", "Fin", "Commentaire"], colonnesTexte: [1, 2, 3, 4] },
  phrases: { nom: "Phrases", entetes: ["Id", "Envoyée le", "Phrase", "Prénom", "Masquée"], colonnesTexte: [1, 3, 4] }
};

// Les réglages que la page Réglages peut modifier.
var REGLAGES = {
  prenom: { type: "texte", defaut: "Valérie", aide: "Prénom affiché à l'écran" },
  dernierJour: { type: "date", defaut: "2027-07-02", aide: "Dernier jour de travail (AAAA-MM-JJ)" },
  vendrediTravailleReference: { type: "date", vide: true, defaut: "2026-10-16", aide: "Un vendredi travaillé (vide = tous les vendredis)" },
  lundiPentecoteFerie: { type: "booleen", defaut: true, aide: "Lundi de Pentecôte férié (oui/non)" },
  heureFinJournee: { type: "nombre", min: 0, max: 24, defaut: 17, aide: "Heure de fin de journée" },
  debutDecompte: { type: "date", defaut: "2026-10-01", aide: "Point de départ de la barre de progression" },
  nuitDebut: { type: "nombre", min: 0, max: 24, defaut: 20, aide: "Écran sombre à partir de (heure)" },
  nuitFin: { type: "nombre", min: 0, max: 24, defaut: 7, aide: "Écran normal à partir de (heure)" },
  nuitLeWeekend: { type: "booleen", defaut: true, aide: "Écran sombre le week-end (oui/non)" }
};

var LONGUEUR_PHRASE = 200;
var LONGUEUR_PRENOM = 40;
var LONGUEUR_COMMENTAIRE = 60;

// ---------- À lancer une fois depuis l'éditeur (bouton ▶ Exécuter) ----------

function installer() {
  Object.keys(ONGLETS).forEach(feuille);
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty("CODE_REGLAGES")) props.setProperty("CODE_REGLAGES", nouveauCode());
  afficherCode();
}

function afficherCode() {
  Logger.log("Code de la page Réglages : " + PropertiesService.getScriptProperties().getProperty("CODE_REGLAGES"));
  var url = ScriptApp.getService().getUrl();
  Logger.log(url ? "Adresse du serveur (apiUrl) : " + url : "Pas encore déployé : Déployer › Nouveau déploiement › Application Web.");
}

// Pour changer le code (si le lien a trop circulé), lancer cette fonction puis afficherCode.
function changerCode() {
  PropertiesService.getScriptProperties().setProperty("CODE_REGLAGES", nouveauCode());
  afficherCode();
}

function nouveauCode() {
  var lettres = "abcdefghjkmnpqrstuvwxyz23456789";
  var code = "";
  for (var i = 0; i < 10; i++) code += lettres.charAt(Math.floor(Math.random() * lettres.length));
  return code;
}

// ---------- Points d'entrée de l'application Web ----------

// GET ?action=etat          : ce dont l'écran a besoin (public)
// GET ?action=admin&code=…  : tout, pour la page Réglages
function doGet(e) {
  return repondre(function () {
    var p = (e && e.parameter) || {};
    if (p.action === "admin") {
      verifierCode(p.code);
      return etat(true);
    }
    return etat(false);
  });
}

// POST (corps JSON) : { action: "phrase", texte, auteur } (public)
// ou, avec le code : reglages, conge-ajouter, conge-supprimer, phrase-masquer.
function doPost(e) {
  return repondre(function () {
    var d;
    try { d = JSON.parse(e.postData.contents); } catch (err) { throw new Error("Requête illisible."); }
    var verrou = LockService.getScriptLock();
    verrou.waitLock(15000);
    try {
      if (d.action === "phrase") return ajouterPhrase(d);
      verifierCode(d.code);
      if (d.action === "reglages") enregistrerReglages(d.reglages || {});
      else if (d.action === "conge-ajouter") ajouterConge(d);
      else if (d.action === "conge-supprimer") supprimerLigne("conges", d.id);
      else if (d.action === "phrase-masquer") masquerPhrase(d.id, d.masquee);
      else throw new Error("Action inconnue : " + d.action);
      return etat(true);
    } finally {
      verrou.releaseLock();
    }
  });
}

function repondre(traitement) {
  var r;
  try {
    r = traitement();
    r.ok = true;
  } catch (err) {
    r = { ok: false, erreur: err.message };
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function verifierCode(code) {
  var attendu = PropertiesService.getScriptProperties().getProperty("CODE_REGLAGES");
  if (!attendu) throw new Error("Le serveur n'est pas installé : lancer la fonction « installer » dans l'éditeur.");
  if (String(code || "") !== attendu) throw new Error("Code incorrect.");
}

// ---------- Lecture ----------

function etat(admin) {
  var phrases = lignes("phrases").map(function (l) {
    return { id: String(l[0]), date: enISO(l[1], true), texte: String(l[2]), auteur: String(l[3] || ""), masquee: l[4] === true || /^(true|vrai|oui|x)$/i.test(String(l[4])) };
  }).filter(function (p) { return p.texte && (admin || !p.masquee); });
  if (!admin) {
    phrases = phrases.map(function (p) { return { id: p.id, texte: p.texte, auteur: p.auteur }; });
  }
  return { reglages: lireReglages(), conges: lireConges(), phrases: phrases };
}

function lireReglages() {
  var valeurs = {};
  Object.keys(REGLAGES).forEach(function (cle) { valeurs[cle] = REGLAGES[cle].defaut; });
  lignes("reglages").forEach(function (l) {
    var cle = String(l[0]).trim();
    if (!REGLAGES[cle]) return;
    // Une valeur abîmée à la main dans la feuille ne doit pas casser l'écran.
    try { valeurs[cle] = convertir(cle, l[1]); } catch (err) { /* on garde la valeur par défaut */ }
  });
  return valeurs;
}

function lireConges() {
  var conges = [];
  lignes("conges").forEach(function (l) {
    var debut = enISO(l[1]);
    if (!debut) return;
    var fin = enISO(l[2]) || debut;
    if (fin < debut) { var t = debut; debut = fin; fin = t; }
    conges.push({ id: String(l[0]), debut: debut, fin: fin, commentaire: String(l[3] || "") });
  });
  return conges.sort(function (a, b) { return a.debut < b.debut ? -1 : a.debut > b.debut ? 1 : 0; });
}

// ---------- Écriture ----------

function enregistrerReglages(nouveaux) {
  var f = feuille("reglages");
  var existantes = lignes("reglages");
  Object.keys(nouveaux).forEach(function (cle) {
    var valeur = convertir(cle, nouveaux[cle]);
    var texte = valeur === true ? "oui" : valeur === false ? "non" : String(valeur);
    for (var i = 0; i < existantes.length; i++) {
      if (String(existantes[i][0]).trim() === cle) {
        f.getRange(i + 2, 2).setValue(texte);
        return;
      }
    }
    f.appendRow([cle, texte, REGLAGES[cle].aide]);
    existantes.push([cle, texte]);
  });
}

function ajouterConge(d) {
  var debut = enISO(d.debut);
  if (!debut) throw new Error("Date de début manquante ou invalide.");
  var fin = enISO(d.fin) || debut;
  if (fin < debut) { var t = debut; debut = fin; fin = t; }
  if (joursEntre(debut, fin) > 366) throw new Error("Un congé de plus d'un an ? Vérifie les dates.");
  var commentaire = securiser(nettoyer(d.commentaire).slice(0, LONGUEUR_COMMENTAIRE));
  feuille("conges").appendRow([nouvelId(), debut, fin, commentaire]);
}

function ajouterPhrase(d) {
  var texte = nettoyer(d.texte);
  var auteur = nettoyer(d.auteur);
  if (texte.length < 3) throw new Error("La phrase est trop courte.");
  if (texte.length > LONGUEUR_PHRASE) throw new Error("La phrase est trop longue (" + LONGUEUR_PHRASE + " caractères maximum).");
  if (auteur.length > LONGUEUR_PRENOM) auteur = auteur.slice(0, LONGUEUR_PRENOM);
  var f = feuille("phrases");
  f.appendRow([nouvelId(), new Date(), securiser(texte), securiser(auteur), false]);
  f.getRange(f.getLastRow(), 5).insertCheckboxes();
  return {};
}

function masquerPhrase(id, masquee) {
  var i = trouverLigne("phrases", id);
  feuille("phrases").getRange(i, 5).setValue(masquee === true);
}

function supprimerLigne(onglet, id) {
  feuille(onglet).deleteRow(trouverLigne(onglet, id));
}

// ---------- Outils ----------

// Renvoie l'onglet, en le créant au besoin avec ses en-têtes.
function feuille(onglet) {
  var def = ONGLETS[onglet];
  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  var f = classeur.getSheetByName(def.nom);
  if (f) return f;
  f = classeur.insertSheet(def.nom);
  f.getRange(1, 1, 1, def.entetes.length).setValues([def.entetes]).setFontWeight("bold");
  f.setFrozenRows(1);
  def.colonnesTexte.forEach(function (c) { f.getRange(2, c, 999, 1).setNumberFormat("@"); });
  if (onglet === "reglages") {
    f.getRange(2, 1, Object.keys(REGLAGES).length, 3).setValues(Object.keys(REGLAGES).map(function (cle) {
      var v = REGLAGES[cle].defaut;
      return [cle, v === true ? "oui" : v === false ? "non" : String(v), REGLAGES[cle].aide];
    }));
  }
  if (onglet === "phrases") f.getRange(2, 2, 999, 1).setNumberFormat("dd/MM/yyyy HH:mm");
  return f;
}

function lignes(onglet) {
  var f = feuille(onglet);
  var n = f.getLastRow() - 1;
  if (n < 1) return [];
  return f.getRange(2, 1, n, ONGLETS[onglet].entetes.length).getValues();
}

function trouverLigne(onglet, id) {
  var l = lignes(onglet);
  for (var i = 0; i < l.length; i++) {
    if (String(l[i][0]) === String(id)) return i + 2;
  }
  throw new Error("Introuvable (déjà supprimé ?).");
}

function convertir(cle, brut) {
  var r = REGLAGES[cle];
  if (!r) throw new Error("Réglage inconnu : " + cle);
  if (r.type === "texte") {
    var t = nettoyer(brut);
    if (!t || t.length > LONGUEUR_PRENOM) throw new Error("Prénom vide ou trop long.");
    return t;
  }
  if (r.type === "date") {
    var d = enISO(brut);
    if (!d && r.vide && String(brut == null ? "" : brut).trim() === "") return "";
    if (!d) throw new Error("Date invalide pour « " + r.aide + " ».");
    return d;
  }
  if (r.type === "booleen") {
    return brut === true || /^(true|vrai|oui|1|x)$/i.test(String(brut).trim());
  }
  var n = Number(String(brut).replace(",", "."));
  if (String(brut).trim() === "" || !isFinite(n) || n < r.min || n > r.max) {
    throw new Error("Nombre invalide pour « " + r.aide + " ».");
  }
  return n;
}

// Date de la feuille ou texte (2027-07-02, 02/07/2027) → "2027-07-02", ou "" si invalide.
function enISO(v, avecHeure) {
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return "";
    var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    return Utilities.formatDate(v, tz, avecHeure ? "yyyy-MM-dd'T'HH:mm" : "yyyy-MM-dd");
  }
  var t = String(v == null ? "" : v).trim();
  var a, m, j, r;
  if ((r = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t))) { a = +r[1]; m = +r[2]; j = +r[3]; }
  else if ((r = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/.exec(t))) { j = +r[1]; m = +r[2]; a = +r[3]; }
  else return "";
  var d = new Date(Date.UTC(a, m - 1, j));
  if (d.getUTCFullYear() !== a || d.getUTCMonth() !== m - 1 || d.getUTCDate() !== j) return "";
  return a + "-" + (m < 10 ? "0" : "") + m + "-" + (j < 10 ? "0" : "") + j;
}

function joursEntre(debut, fin) {
  return Math.round((Date.parse(fin) - Date.parse(debut)) / 86400000);
}

function nettoyer(v) {
  return String(v == null ? "" : v).replace(/\s+/g, " ").trim();
}

// Un texte qui commence par = + - @ serait pris pour une formule par Google Sheets.
function securiser(texte) {
  return /^[=+\-@]/.test(texte) ? "'" + texte : texte;
}

function nouvelId() {
  return Utilities.getUuid().slice(0, 8);
}
