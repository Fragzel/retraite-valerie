const test = require("node:test");
const assert = require("node:assert");
const Cal = require("../js/calendrier.js");

const j = Cal.jour;
const config = {
  dernierJour: "2027-07-02",
  vendrediTravailleReference: "2026-10-16",
  lundiPentecoteFerie: true,
  heureFinJournee: 17,
  debutDecompte: "2026-10-01"
};

test("jours de la semaine", () => {
  assert.strictEqual(Cal.jourSemaine(j(2026, 10, 16)), 5); // vendredi
  assert.strictEqual(Cal.jourSemaine(j(2027, 7, 2)), 5); // vendredi
  assert.strictEqual(Cal.jourSemaine(j(2026, 10, 18)), 0); // dimanche
});

test("Pâques et fêtes mobiles", () => {
  assert.strictEqual(Cal.paques(2026), j(2026, 4, 5));
  assert.strictEqual(Cal.paques(2027), j(2027, 3, 28));
  assert.strictEqual(Cal.paques(2024), j(2024, 3, 31));
  const f = Cal.joursFeries(2027, true);
  assert.strictEqual(f[j(2027, 3, 29)], "Lundi de Pâques");
  assert.strictEqual(f[j(2027, 5, 6)], "Ascension");
  assert.strictEqual(f[j(2027, 5, 17)], "Lundi de Pentecôte");
  assert.strictEqual(Object.keys(f).length, 11);
  assert.strictEqual(Object.keys(Cal.joursFeries(2027, false)).length, 10);
});

test("un vendredi sur deux", () => {
  const s = (a, m, d) => Cal.statutJour(j(a, m, d), config, []);
  assert.strictEqual(s(2026, 10, 16).travaille, true);
  assert.strictEqual(s(2026, 10, 23).raison, "vendredi");
  assert.strictEqual(s(2026, 10, 30).travaille, true);
  assert.strictEqual(s(2026, 10, 9).raison, "vendredi");
  // Sans référence : tous les vendredis sont travaillés.
  const tous = Object.assign({}, config, { vendrediTravailleReference: "" });
  assert.strictEqual(Cal.statutJour(j(2026, 10, 23), tous, []).travaille, true);
});

test("fériés, week-ends et congés", () => {
  assert.deepStrictEqual(Cal.statutJour(j(2026, 11, 11), config, []), { travaille: false, raison: "ferie", detail: "11 novembre" });
  assert.strictEqual(Cal.statutJour(j(2026, 10, 17), config, []).raison, "weekend");
  const conges = [{ debut: j(2026, 10, 26), fin: j(2026, 10, 27), commentaire: "Toussaint" }];
  assert.deepStrictEqual(Cal.statutJour(j(2026, 10, 27), config, conges), { travaille: false, raison: "conge", detail: "Toussaint" });
  // Pentecôte travaillée si demandé
  const solidarite = Object.assign({}, config, { lundiPentecoteFerie: false });
  assert.strictEqual(Cal.statutJour(j(2027, 5, 17), solidarite, []).travaille, true);
});

test("décompte sur une période courte", () => {
  const court = Object.assign({}, config, { dernierJour: "2026-10-30" });
  const lundi10h = new Date(2026, 9, 19, 10, 0);
  // 19→22 (4 jours), ven. 23 off, 26→29 (4 jours), ven. 30 travaillé
  assert.strictEqual(Cal.joursTravaillesRestants(lundi10h, court, []), 9);
  // Après 17 h, la journée est faite
  assert.strictEqual(Cal.joursTravaillesRestants(new Date(2026, 9, 19, 17, 0), court, []), 8);
  // Congés du 26 au 27
  const conges = [{ debut: j(2026, 10, 26), fin: j(2026, 10, 27), commentaire: "" }];
  assert.strictEqual(Cal.joursTravaillesRestants(lundi10h, court, conges), 7);
});

test("dernier jour, y compris le soir et après", () => {
  // 2027-07-02 n'est pas un vendredi travaillé avec cette référence (37 semaines d'écart)
  assert.strictEqual(Cal.statutJour(j(2027, 7, 2), config, []).raison, "vendredi");
  assert.strictEqual(Cal.dernierJourTravaille(config, []), j(2027, 7, 1));

  const cfg = Object.assign({}, config, { vendrediTravailleReference: "2026-10-23" });
  const dernier10h = Cal.bilan(new Date(2027, 6, 2, 10, 0), cfg, []);
  assert.strictEqual(dernier10h.restants, 1);
  assert.strictEqual(dernier10h.estDernierJour, true);

  // Après 17 h, plus aucun jour restant : on garde l'écran « Dernier jour ! ».
  const dernier18h = Cal.bilan(new Date(2027, 6, 2, 18, 0), cfg, []);
  assert.strictEqual(dernier18h.restants, 0);
  assert.strictEqual(dernier18h.estDernierJour, true);

  const apres = Cal.bilan(new Date(2027, 8, 1, 10, 0), cfg, []);
  assert.strictEqual(apres.restants, 0);
  assert.strictEqual(apres.estDernierJour, true);
});

test("veille du dernier jour : 1 jour restant mais pas encore le dernier", () => {
  const cfg = Object.assign({}, config, { vendrediTravailleReference: "2026-10-23" });
  const b = Cal.bilan(new Date(2027, 6, 1, 18, 0), cfg, []);
  assert.strictEqual(b.restants, 1);
  assert.strictEqual(b.estDernierJour, false);
  assert.strictEqual(b.journeeTerminee, true);
});

test("progression", () => {
  const debut = Cal.bilan(new Date(2026, 9, 1, 8, 0), config, []);
  assert.strictEqual(debut.progression, 0);
  const fin = Cal.bilan(new Date(2027, 6, 5, 8, 0), config, []);
  assert.strictEqual(fin.progression, 1);
  const milieu = Cal.bilan(new Date(2027, 1, 15, 8, 0), config, []);
  assert.ok(milieu.progression > 0.4 && milieu.progression < 0.7, String(milieu.progression));
});
