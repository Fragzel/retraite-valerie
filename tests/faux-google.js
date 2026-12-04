// Imitation minimale de Google Sheets / Apps Script, pour tester apps-script/Code.gs
// sans compte Google (tests automatiques et serveur de développement local).
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function fausseFeuille(nom) {
  const cellules = []; // cellules[ligne][colonne], indices à partir de 0
  const f = {
    nom,
    cellules,
    getName: () => nom,
    getLastRow: () => {
      for (let i = cellules.length - 1; i >= 0; i--) {
        if (cellules[i] && cellules[i].some((v) => v !== "" && v !== undefined)) return i + 1;
      }
      return 0;
    },
    getRange: (ligne, col, nbLignes = 1, nbCols = 1) => {
      const plage = {
        getValues: () => Array.from({ length: nbLignes }, (_, i) =>
          Array.from({ length: nbCols }, (_, j) => {
            const v = (cellules[ligne - 1 + i] || [])[col - 1 + j];
            return v === undefined ? "" : v;
          })),
        setValues: (valeurs) => {
          valeurs.forEach((l, i) => l.forEach((v, j) => {
            cellules[ligne - 1 + i] = cellules[ligne - 1 + i] || [];
            cellules[ligne - 1 + i][col - 1 + j] = v;
          }));
          return plage;
        },
        setValue: (v) => plage.setValues([[v]]),
        setNumberFormat: () => plage,
        setFontWeight: () => plage,
        insertCheckboxes: () => plage
      };
      return plage;
    },
    appendRow: (valeurs) => { cellules[f.getLastRow()] = valeurs.slice(); return f; },
    deleteRow: (ligne) => { cellules.splice(ligne - 1, 1); return f; },
    setFrozenRows: () => f
  };
  return f;
}

// Charge Code.gs dans un bac à sable et renvoie ses fonctions + la fausse feuille.
function chargerServeur() {
  const feuilles = {};
  const proprietes = {};
  const journal = [];
  const contexte = {
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getSheetByName: (nom) => feuilles[nom] || null,
        insertSheet: (nom) => (feuilles[nom] = fausseFeuille(nom)),
        getSpreadsheetTimeZone: () => "Europe/Paris"
      })
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in proprietes ? proprietes[k] : null),
        setProperty: (k, v) => { proprietes[k] = String(v); }
      })
    },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (texte) => ({ texte, setMimeType() { return this; } })
    },
    Utilities: {
      getUuid: () => require("crypto").randomUUID(),
      formatDate: (d, tz, motif) => {
        const p = new Intl.DateTimeFormat("sv-SE", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
        return motif.includes("HH") ? p.replace(" ", "T") : p.slice(0, 10);
      }
    },
    ScriptApp: { getService: () => ({ getUrl: () => null }) },
    Logger: { log: (t) => journal.push(t) }
  };
  vm.createContext(contexte);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "apps-script", "Code.gs"), "utf8"), contexte);

  return {
    contexte,
    feuilles,
    proprietes,
    journal,
    get: (parametres = {}) => JSON.parse(contexte.doGet({ parameter: parametres }).texte),
    post: (corps) => JSON.parse(contexte.doPost({ postData: { contents: JSON.stringify(corps) } }).texte)
  };
}

module.exports = { chargerServeur };
