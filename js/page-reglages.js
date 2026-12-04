// Page reglages.html : Valérie y règle son afficheur depuis son téléphone.
// Le lien contient un code (reglages.html?code=…) ; il est retenu sur le téléphone.
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var Cal = window.Calendrier;

  var code = lireCode();
  var donnees = null; // dernier état reçu du serveur
  var modifie = false; // réglages changés mais pas encore enregistrés

  function lireCode() {
    var m = /[?&]code=([^&#]+)/.exec(location.search);
    if (m) {
      var c = decodeURIComponent(m[1]).trim();
      memoriserCode(c);
      return c;
    }
    try { return localStorage.getItem("codeReglages") || ""; } catch (e) { return ""; }
  }
  function memoriserCode(c) {
    try { localStorage.setItem("codeReglages", c); } catch (e) { /* navigation privée */ }
  }

  // ---------- Dates ----------
  var aujourdhui = Cal.depuisDate(new Date());
  var anneeEnCours = new Date().getFullYear();
  // Vendredi de la semaine en cours (semaine du lundi au dimanche).
  var js = Cal.jourSemaine(aujourdhui);
  var vendredi = aujourdhui + 5 - (js === 0 ? 7 : js);

  function versISO(j) { return Cal.versDateUTC(j).toISOString().slice(0, 10); }

  function enLettres(j, court) {
    var d = Cal.versDateUTC(j);
    var options = court
      ? { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }
      : { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" };
    if (court && d.getUTCFullYear() !== anneeEnCours) options.year = "numeric";
    return d.toLocaleDateString("fr-FR", options).replace(/(^|\s)1 /, "$11er ");
  }

  function vendrediTravaille(f, ref) {
    return (((f - ref) % 14) + 14) % 14 === 0;
  }

  // ---------- Listes d'heures ----------
  function heureEnTexte(h) {
    var hh = Math.floor(h);
    var mm = Math.round((h - hh) * 60);
    return hh + " h" + (mm ? " " + (mm < 10 ? "0" : "") + mm : "");
  }
  function remplirHeures(id, de, a, pas) {
    for (var h = de; h <= a + 1e-9; h += pas) {
      var o = document.createElement("option");
      o.value = String(h);
      o.textContent = heureEnTexte(h);
      $(id).appendChild(o);
    }
  }
  function choisirHeure(id, valeur) {
    var s = $(id);
    var v = String(valeur);
    for (var i = 0; i < s.options.length; i++) {
      if (s.options[i].value === v) { s.value = v; return; }
    }
    var o = document.createElement("option"); // valeur inhabituelle saisie dans la feuille
    o.value = v;
    o.textContent = heureEnTexte(Number(valeur));
    s.appendChild(o);
    s.value = v;
  }
  remplirHeures("heureFinJournee", 11, 20, 0.5);
  remplirHeures("nuitDebut", 17, 23, 1);
  remplirHeures("nuitFin", 4, 10, 1);

  // ---------- Formulaire des réglages ----------
  function cocher(nom, valeur) {
    var boutons = document.querySelectorAll('input[name="' + nom + '"]');
    for (var i = 0; i < boutons.length; i++) boutons[i].checked = boutons[i].value === valeur;
  }
  function valeurCochee(nom) {
    var b = document.querySelector('input[name="' + nom + '"]:checked');
    return b ? b.value : null;
  }

  function remplirFormulaire(r) {
    $("prenom").value = r.prenom;
    $("dernierJour").value = r.dernierJour;
    $("debutDecompte").value = r.debutDecompte || "";
    choisirHeure("heureFinJournee", r.heureFinJournee);
    choisirHeure("nuitDebut", r.nuitDebut);
    choisirHeure("nuitFin", r.nuitFin);
    $("lundiPentecoteFerie").checked = !!r.lundiPentecoteFerie;
    $("nuitLeWeekend").checked = !!r.nuitLeWeekend;
    var ref = Cal.depuisISO(r.vendrediTravailleReference);
    cocher("vendredis", ref === null ? "tous" : "alternes");
    cocher("ce-vendredi", ref === null || vendrediTravaille(vendredi, ref) ? "oui" : "non");
    modifie = false;
    majVendredis();
    majApercu();
  }

  function lireFormulaire() {
    var ref = "";
    if (valeurCochee("vendredis") === "alternes") {
      ref = versISO(valeurCochee("ce-vendredi") === "non" ? vendredi + 7 : vendredi);
    }
    var r = {
      prenom: $("prenom").value.trim(),
      dernierJour: $("dernierJour").value,
      vendrediTravailleReference: ref,
      lundiPentecoteFerie: $("lundiPentecoteFerie").checked,
      heureFinJournee: Number($("heureFinJournee").value),
      debutDecompte: $("debutDecompte").value,
      nuitDebut: Number($("nuitDebut").value),
      nuitFin: Number($("nuitFin").value),
      nuitLeWeekend: $("nuitLeWeekend").checked
    };
    if (!r.debutDecompte) delete r.debutDecompte;
    return r;
  }

  // Configuration complète pour le calcul : valeurs de départ + formulaire.
  function configCalcul() {
    var config = {};
    Object.keys(window.CONFIG).forEach(function (k) { config[k] = window.CONFIG[k]; });
    if (donnees) Object.keys(donnees.reglages).forEach(function (k) { config[k] = donnees.reglages[k]; });
    var f = lireFormulaire();
    Object.keys(f).forEach(function (k) { config[k] = f[k]; });
    return config;
  }

  function congesCalcul() {
    return (donnees ? donnees.conges : []).map(function (c) {
      return { debut: Cal.depuisISO(c.debut), fin: Cal.depuisISO(c.fin), commentaire: c.commentaire };
    });
  }

  function majVendredis() {
    var alternes = valeurCochee("vendredis") === "alternes";
    $("bloc-alternes").hidden = !alternes;
    if (!alternes) return;
    var date = enLettres(vendredi, true).replace(/^ven\.? /, "");
    $("question-vendredi").textContent = vendredi >= aujourdhui
      ? "Ce vendredi " + date + ", je travaille :"
      : "Vendredi dernier (" + date + "), j'ai travaillé :";
    var ref = Cal.depuisISO(lireFormulaire().vendrediTravailleReference);
    var prochains = [];
    for (var f = vendredi >= aujourdhui ? vendredi : vendredi + 7; prochains.length < 4; f += 7) {
      if (vendrediTravaille(f, ref)) prochains.push(enLettres(f, true));
    }
    $("vendredis-suivants").textContent = "Prochains vendredis travaillés : " + prochains.join(", ") + ".";
  }

  function majApercu() {
    var config = configCalcul();
    var el = $("apercu");
    if (!Cal.depuisISO(config.dernierJour)) {
      el.textContent = "Indique ton dernier jour de travail.";
      return;
    }
    var conges = congesCalcul();
    var b = Cal.bilan(new Date(), config, conges);
    var dernier = Cal.dernierJourTravaille(config, conges);
    el.innerHTML = "";
    el.appendChild(document.createTextNode(modifie ? "Avec ces réglages, plus que" : "Sur l'écran : plus que"));
    var n = document.createElement("span");
    n.className = "nombre";
    n.textContent = b.restants;
    el.appendChild(n);
    el.appendChild(document.createTextNode(
      (b.restants > 1 ? "jours" : "jour") + " de travail. Dernier jour : " + enLettres(dernier) + "."));
    if (modifie) {
      var avertissement = document.createElement("span");
      avertissement.className = "non-enregistre";
      avertissement.textContent = "Pas encore enregistré : touche « Enregistrer ».";
      el.appendChild(avertissement);
    }
  }

  function surModification() {
    modifie = true;
    message("message-reglages", "");
    majVendredis();
    majApercu();
    afficherConges(); // le nombre de jours de chaque congé dépend des vendredis
  }
  var champs = document.querySelectorAll("#contenu input:not([id^='conge-']), #contenu select");
  for (var i = 0; i < champs.length; i++) {
    champs[i].addEventListener("change", surModification);
    champs[i].addEventListener("input", surModification);
  }

  $("enregistrer").addEventListener("click", function () {
    var r = lireFormulaire();
    if (!r.dernierJour) return message("message-reglages", "Indique ton dernier jour de travail.", "erreur");
    if (!r.prenom) return message("message-reglages", "Indique le prénom à afficher.", "erreur");
    var bouton = this;
    bouton.disabled = true;
    message("message-reglages", "Enregistrement…");
    Api.envoyer({ action: "reglages", code: code, reglages: r })
      .then(function (d) {
        recevoir(d, true);
        message("message-reglages", "Enregistré ✅ L'écran se met à jour dans la minute.", "ok");
      }, function (err) {
        message("message-reglages", "Pas enregistré : " + err.message, "erreur");
      })
      .then(function () { bouton.disabled = false; });
  });

  window.addEventListener("beforeunload", function (e) {
    if (!modifie) return;
    e.preventDefault();
    e.returnValue = "";
  });

  // ---------- Congés ----------
  function afficherConges() {
    if (!donnees) return;
    var config = configCalcul();
    var aVenir = [];
    var passes = [];
    donnees.conges.forEach(function (c) {
      (Cal.depuisISO(c.fin) < aujourdhui ? passes : aVenir).push(c);
    });
    remplirListeConges($("conges-a-venir"), aVenir, config, "Aucun congé à venir.");
    remplirListeConges($("conges-passes"), passes.reverse(), config, "");
    $("nb-conges-passes").textContent = passes.length;
    $("bloc-conges-passes").hidden = !passes.length;
  }

  function remplirListeConges(ul, liste, config, texteVide) {
    ul.innerHTML = "";
    if (!liste.length && texteVide) {
      var vide = document.createElement("li");
      vide.className = "vide";
      vide.textContent = texteVide;
      ul.appendChild(vide);
    }
    liste.forEach(function (c) {
      var debut = Cal.depuisISO(c.debut);
      var fin = Cal.depuisISO(c.fin);
      var nb = Cal.compterJoursTravailles(debut, fin, config, []);
      var li = document.createElement("li");
      var contenu = document.createElement("span");
      contenu.className = "contenu";
      contenu.textContent = debut === fin
        ? "Le " + enLettres(debut, true)
        : "Du " + enLettres(debut, true) + " au " + enLettres(fin, true);
      var detail = document.createElement("span");
      detail.className = "detail";
      detail.textContent = (c.commentaire ? c.commentaire + " · " : "") +
        (nb ? nb + " jour" + (nb > 1 ? "s" : "") + " de travail en moins" : "aucun jour de travail");
      contenu.appendChild(detail);
      var bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "petit-bouton danger";
      bouton.textContent = "Supprimer";
      bouton.addEventListener("click", function () {
        if (!window.confirm("Supprimer ce congé ?\n" + contenu.firstChild.textContent)) return;
        bouton.disabled = true;
        Api.envoyer({ action: "conge-supprimer", code: code, id: c.id })
          .then(function (d) { recevoir(d, false); }, function (err) {
            bouton.disabled = false;
            window.alert("Pas supprimé : " + err.message);
          });
      });
      li.appendChild(contenu);
      li.appendChild(bouton);
      ul.appendChild(li);
    });
  }

  $("form-conge").addEventListener("submit", function (e) {
    e.preventDefault();
    var debut = $("conge-debut").value;
    if (!debut) return message("message-conge", "Indique au moins la date de début.", "erreur");
    var bouton = this.querySelector("button");
    bouton.disabled = true;
    message("message-conge", "Ajout…");
    Api.envoyer({
      action: "conge-ajouter",
      code: code,
      debut: debut,
      fin: $("conge-fin").value,
      commentaire: $("conge-commentaire").value
    }).then(function (d) {
      $("form-conge").reset();
      recevoir(d, false);
      message("message-conge", "Congé ajouté ✅", "ok");
    }, function (err) {
      message("message-conge", "Pas ajouté : " + err.message, "erreur");
    }).then(function () { bouton.disabled = false; });
  });

  // ---------- Phrases des collègues ----------
  function afficherPhrases() {
    var ul = $("liste-phrases");
    ul.innerHTML = "";
    var phrases = donnees.phrases.slice().reverse(); // les plus récentes d'abord
    if (!phrases.length) {
      var vide = document.createElement("li");
      vide.className = "vide";
      vide.textContent = "Aucune phrase pour l'instant.";
      ul.appendChild(vide);
    }
    phrases.forEach(function (p) {
      var li = document.createElement("li");
      if (p.masquee) li.className = "masquee";
      var contenu = document.createElement("span");
      contenu.className = "contenu";
      contenu.textContent = "« " + p.texte + " »";
      var detail = document.createElement("span");
      detail.className = "detail";
      var quand = p.date ? enLettres(Cal.depuisISO(p.date.slice(0, 10)), true) : "";
      detail.textContent = [p.auteur ? "— " + p.auteur : "", quand].filter(Boolean).join(" · ");
      contenu.appendChild(detail);
      var bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "petit-bouton";
      bouton.textContent = p.masquee ? "Réafficher" : "Masquer";
      bouton.addEventListener("click", function () {
        bouton.disabled = true;
        Api.envoyer({ action: "phrase-masquer", code: code, id: p.id, masquee: !p.masquee })
          .then(function (d) { recevoir(d, false); }, function (err) {
            bouton.disabled = false;
            window.alert("Erreur : " + err.message);
          });
      });
      li.appendChild(contenu);
      li.appendChild(bouton);
      ul.appendChild(li);
    });
  }

  // ---------- Réception des données ----------
  // avecReglages = false : on ne touche pas au formulaire (modifications en cours).
  function recevoir(d, avecReglages) {
    donnees = d;
    if (avecReglages || !modifie) remplirFormulaire(d.reglages);
    afficherConges();
    afficherPhrases();
    majApercu();
  }

  function message(id, texte, type) {
    $(id).textContent = texte;
    $(id).className = "message" + (type ? " " + type : "");
  }

  // ---------- Accès et chargement ----------
  function demanderCode(texte) {
    $("apercu").hidden = true;
    $("contenu").hidden = true;
    $("acces").hidden = false;
    $("acces-texte").textContent = texte;
    $("code").focus();
  }

  function charger() {
    $("apercu").hidden = false;
    $("apercu").textContent = "Chargement…";
    Api.lire({ action: "admin", code: code }).then(function (d) {
      $("acces").hidden = true;
      $("contenu").hidden = false;
      recevoir(d, true);
    }, function (err) {
      if (/code/i.test(err.message)) {
        demanderCode("Ce code ne fonctionne pas. Vérifie-le et réessaie :");
        $("acces-message").textContent = "";
      } else {
        $("apercu").textContent = "Impossible de joindre le serveur. " + err.message;
      }
    });
  }

  $("acces").addEventListener("submit", function (e) {
    e.preventDefault();
    code = $("code").value.trim();
    if (!code) return;
    memoriserCode(code);
    charger();
  });

  if (code) charger();
  else demanderCode("Ce lien est incomplet. Tape le code qu'on t'a donné :");
})();
