const test = require("node:test");
const assert = require("node:assert");
const { chargerServeur } = require("./faux-google.js");

function installe() {
  const s = chargerServeur();
  s.contexte.installer();
  return { s, code: s.proprietes.CODE_REGLAGES };
}

test("installation : onglets, réglages par défaut, code", () => {
  const { s, code } = installe();
  assert.deepStrictEqual(Object.keys(s.feuilles).sort(), ["Congés", "Phrases", "Réglages"]);
  assert.match(code, /^[a-z2-9]{10}$/);
  assert.ok(s.journal.some((l) => l.includes(code)));
  const e = s.get({ action: "etat" });
  assert.strictEqual(e.ok, true);
  assert.strictEqual(e.reglages.prenom, "Valérie");
  assert.strictEqual(e.reglages.lundiPentecoteFerie, true);
  assert.strictEqual(e.reglages.heureFinJournee, 17);
  assert.deepStrictEqual(e.conges, []);
  assert.deepStrictEqual(e.phrases, []);
});

test("la page Réglages exige le bon code", () => {
  const { s, code } = installe();
  assert.strictEqual(s.get({ action: "admin", code: "faux" }).ok, false);
  assert.strictEqual(s.get({ action: "admin", code }).ok, true);
  const r = s.post({ action: "reglages", code: "faux", reglages: { prenom: "Pirate" } });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(s.get().reglages.prenom, "Valérie");
});

test("enregistrer des réglages", () => {
  const { s, code } = installe();
  const r = s.post({ action: "reglages", code, reglages: {
    dernierJour: "2027-06-30", vendrediTravailleReference: "", lundiPentecoteFerie: false, heureFinJournee: "16,5"
  } });
  assert.strictEqual(r.ok, true, r.erreur);
  assert.strictEqual(r.reglages.dernierJour, "2027-06-30");
  assert.strictEqual(r.reglages.vendrediTravailleReference, "");
  assert.strictEqual(r.reglages.lundiPentecoteFerie, false);
  assert.strictEqual(r.reglages.heureFinJournee, 16.5);
  // Valeurs refusées
  assert.strictEqual(s.post({ action: "reglages", code, reglages: { dernierJour: "2027-02-30" } }).ok, false);
  assert.strictEqual(s.post({ action: "reglages", code, reglages: { heureFinJournee: 30 } }).ok, false);
  assert.strictEqual(s.post({ action: "reglages", code, reglages: { inconnu: 1 } }).ok, false);
  assert.strictEqual(s.post({ action: "reglages", code, reglages: { prenom: "  " } }).ok, false);
});

test("une valeur abîmée à la main dans la feuille ne casse pas l'écran", () => {
  const { s } = installe();
  const f = s.feuilles["Réglages"];
  const ligne = f.cellules.findIndex((l) => l && l[0] === "dernierJour");
  f.cellules[ligne][1] = "n'importe quoi";
  f.cellules[ligne + 1][1] = "16/10/2026"; // format français accepté
  const e = s.get();
  assert.strictEqual(e.reglages.dernierJour, "2027-07-02");
  assert.strictEqual(e.reglages.vendrediTravailleReference, "2026-10-16");
});

test("congés : ajout, ordre, inversion, suppression", () => {
  const { s, code } = installe();
  s.post({ action: "conge-ajouter", code, debut: "2027-02-15", fin: "2027-02-19", commentaire: "Ski" });
  s.post({ action: "conge-ajouter", code, debut: "2026-12-31", fin: "2026-12-24", commentaire: "  Noël  " });
  const r = s.post({ action: "conge-ajouter", code, debut: "2027-03-05", commentaire: "RTT" });
  assert.deepStrictEqual(r.conges.map((c) => [c.debut, c.fin, c.commentaire]), [
    ["2026-12-24", "2026-12-31", "Noël"],
    ["2027-02-15", "2027-02-19", "Ski"],
    ["2027-03-05", "2027-03-05", "RTT"]
  ]);
  assert.strictEqual(s.post({ action: "conge-ajouter", code, debut: "" }).ok, false);
  assert.strictEqual(s.post({ action: "conge-ajouter", code, debut: "2026-01-01", fin: "2028-01-01" }).ok, false);
  const apres = s.post({ action: "conge-supprimer", code, id: r.conges[1].id });
  assert.deepStrictEqual(apres.conges.map((c) => c.commentaire), ["Noël", "RTT"]);
  assert.strictEqual(s.post({ action: "conge-supprimer", code, id: "inexistant" }).ok, false);
});

test("phrases des collègues : envoi public, masquage", () => {
  const { s, code } = installe();
  assert.strictEqual(s.post({ action: "phrase", texte: "  Vive   la sieste !  ", auteur: "Paul" }).ok, true);
  assert.strictEqual(s.post({ action: "phrase", texte: "=IMPORTXML(\"x\")", auteur: "" }).ok, true);
  assert.strictEqual(s.post({ action: "phrase", texte: "ok" }).ok, false);
  assert.strictEqual(s.post({ action: "phrase", texte: "x".repeat(201) }).ok, false);

  let e = s.get();
  assert.deepStrictEqual(e.phrases.map((p) => [p.texte, p.auteur]), [["Vive la sieste !", "Paul"], ["'=IMPORTXML(\"x\")", ""]]);
  assert.strictEqual(e.phrases[0].masquee, undefined); // l'écran ne voit pas les détails

  const admin = s.get({ action: "admin", code });
  assert.match(admin.phrases[0].date, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  const r = s.post({ action: "phrase-masquer", code, id: admin.phrases[0].id, masquee: true });
  assert.strictEqual(r.phrases[0].masquee, true);
  e = s.get();
  assert.deepStrictEqual(e.phrases.map((p) => p.auteur), [""]);
  s.post({ action: "phrase-masquer", code, id: admin.phrases[0].id, masquee: false });
  assert.strictEqual(s.get().phrases.length, 2);
});

test("requêtes invalides", () => {
  const { s, code } = installe();
  assert.strictEqual(s.post({ action: "inconnue", code }).ok, false);
  const r = JSON.parse(s.contexte.doPost({ postData: { contents: "pas du json" } }).texte);
  assert.deepStrictEqual(r, { ok: false, erreur: "Requête illisible." });
});

test("sans installation, la page Réglages explique quoi faire", () => {
  const s = chargerServeur();
  const r = s.get({ action: "admin", code: "x" });
  assert.strictEqual(r.ok, false);
  assert.match(r.erreur, /installer/);
  assert.strictEqual(s.get().ok, true); // l'écran fonctionne quand même
});
