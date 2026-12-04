const test = require("node:test");
const assert = require("node:assert");
const P = require("../js/phrases.js");

test("phrases par défaut", () => {
  assert.ok(P.PHRASES_DEFAUT.length >= 40);
  assert.strictEqual(new Set(P.PHRASES_DEFAUT).size, P.PHRASES_DEFAUT.length, "doublon");
});

test("pas d'émoji récent, illisible sur la tablette (Android 5)", () => {
  const fs = require("fs");
  const path = require("path");
  // Émojis ajoutés après Unicode 8 (🥳, 🥂, 🤪, 🫶…) : carré vide sur Android 5.
  const recents = /[\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}\u{1F6D1}-\u{1F6FF}]/u;
  ["js/app.js", "js/phrases.js", "index.html"].forEach((f) => {
    const texte = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
    assert.ok(!recents.test(texte), f + " contient un émoji récent");
  });
});
