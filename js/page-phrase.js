// Page phrase.html : les collègues y arrivent en scannant le QR code de l'écran.
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var C = window.CONFIG;

  function afficherPrenom(prenom) {
    var elts = document.querySelectorAll(".prenom");
    for (var i = 0; i < elts.length; i++) elts[i].textContent = prenom;
  }

  function afficherDecompte(reglages, congesISO) {
    var config = {};
    Object.keys(C).forEach(function (k) { config[k] = C[k]; });
    Object.keys(reglages || {}).forEach(function (k) { config[k] = reglages[k]; });
    var conges = (congesISO || []).map(function (c) {
      return { debut: Calendrier.depuisISO(c.debut), fin: Calendrier.depuisISO(c.fin), commentaire: "" };
    });
    var n = Calendrier.bilan(new Date(), config, conges).restants;
    if (n < 1) return;
    $("decompte").innerHTML = "Plus que <strong>" + n + "</strong> jour" + (n > 1 ? "s" : "") + " de travail !";
    $("decompte").hidden = false;
  }

  afficherPrenom(C.prenom);
  Api.lire({ action: "etat" }).then(function (d) {
    afficherPrenom(d.reglages.prenom);
    afficherDecompte(d.reglages, d.conges);
  }, function () { /* pas grave : le formulaire marche quand même */ });

  // Le prénom est retenu pour la prochaine fois.
  try { $("auteur").value = localStorage.getItem("auteur") || ""; } catch (e) { /* navigation privée */ }

  $("texte").addEventListener("input", function () {
    $("compteur").textContent = $("texte").value.length;
  });

  function message(texte, type) {
    $("message").textContent = texte;
    $("message").className = "message" + (type ? " " + type : "");
  }

  $("formulaire").addEventListener("submit", function (e) {
    e.preventDefault();
    var texte = $("texte").value.replace(/\s+/g, " ").trim();
    var auteur = $("auteur").value.trim();
    if (texte.length < 3) {
      message("Écris au moins quelques mots 🙂", "erreur");
      $("texte").focus();
      return;
    }
    try { localStorage.setItem("auteur", auteur); } catch (err) { /* tant pis */ }
    $("envoyer").disabled = true;
    message("Envoi en cours…");
    Api.envoyer({ action: "phrase", texte: texte, auteur: auteur })
      .then(function () {
        message("");
        $("texte").value = "";
        $("compteur").textContent = "0";
        $("formulaire").hidden = true;
        $("merci").hidden = false;
      }, function (err) {
        message("Oups : " + err.message, "erreur");
      })
      .then(function () { $("envoyer").disabled = false; });
  });

  $("encore").addEventListener("click", function () {
    $("merci").hidden = true;
    $("formulaire").hidden = false;
    $("texte").focus();
  });
})();
