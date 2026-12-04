// Affichage : décompte, phrases qui tournent, mises à jour, écran toujours allumé.
(function () {
  "use strict";

  var C = window.CONFIG;
  var Cal = window.Calendrier;
  var P = window.Phrases;
  var $ = function (id) { return document.getElementById(id); };

  var PALIERS = [200, 150, 100, 75, 50, 30, 20, 10, 5];
  var PHRASES_DEFAUT = P.PHRASES_DEFAUT.map(function (t) { return { texte: t, auteur: "" }; });

  // ---------- Date courante, simulable pour tester ----------
  // ?date=2027-07-02 ou ?date=2027-07-02T18:30 ; ?nuit=1 / ?nuit=0 force le mode nuit.
  var params = new URLSearchParams(location.search);
  var dateSimulee = params.get("date");

  function maintenant() {
    var vrai = new Date();
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(dateSimulee || "");
    if (!m) return vrai;
    return new Date(+m[1], +m[2] - 1, +m[3],
      m[4] ? +m[4] : vrai.getHours(), m[5] ? +m[5] : vrai.getMinutes(), vrai.getSeconds());
  }

  // ---------- Mémoire locale (dernières données connues, en cas de coupure) ----------
  function lire(cle) {
    try { return JSON.parse(localStorage.getItem(cle)); } catch (e) { return null; }
  }
  function ecrire(cle, valeur) {
    try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) { /* tant pis */ }
  }

  var phrasesCollegues = lire("phrases") || [];
  var conges = lire("conges") || [];
  var connues = lire("phrasesConnues"); // null au tout premier lancement
  var aMontrer = []; // nouvelles phrases, affichées en priorité
  var erreurSynchro = false;
  var bilan = null;

  // Les réglages de la page Réglages remplacent les valeurs de départ de config.js.
  function appliquerReglages(reglages) {
    Object.keys(reglages || {}).forEach(function (k) { C[k] = reglages[k]; });
  }
  appliquerReglages(lire("reglages"));

  // ---------- Décompte ----------
  function dateEnLettres(j) {
    var texte = Cal.versDateUTC(j).toLocaleDateString("fr-FR",
      { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    return texte.replace(/(^|\s)1 /, "$11er ");
  }

  function messageDuJour(b) {
    if (b.estDernierJour) return "";
    // Émojis limités à ceux qu'affiche Android 5 (la tablette) : voir tests/phrases.test.js.
    if (b.restants === 1) return "Le prochain jour de travail sera le dernier ! 🎉";
    var s = b.statut;
    if (s.raison === "weekend") return "C'est le week-end, il ne compte pas 😎";
    if (s.raison === "vendredi") return ""; // pas de bandeau les vendredis non travaillés
    if (s.raison === "ferie") return s.detail + " : férié, ça ne compte pas 🎈";
    if (s.raison === "conge") return "En congé" + (s.detail ? " (" + s.detail + ")" : "") + " 🌴";
    if (PALIERS.indexOf(b.restants) >= 0) return "🎯 Cap des " + b.restants + " jours !";
    if (b.journeeTerminee) return "Journée terminée : une de moins ✅";
    if (Cal.jourSemaine(b.aujourdhui) === 1) return "Encore un lundi de moins 💪";
    return "";
  }

  function afficherDecompte() {
    var b = bilan = Cal.bilan(maintenant(), C, conges);
    var titre, nombre, libelle;
    var enTexte = true;

    // Rien n'est prévu après le départ : l'écran « Dernier jour ! » reste affiché.
    if (b.estDernierJour) {
      titre = C.prenom + ", c'est le grand jour :";
      nombre = "Dernier jour !";
      libelle = "Ce soir, la quille ! 🌴";
    } else {
      enTexte = false;
      titre = C.prenom + ", plus que";
      nombre = String(b.restants);
      libelle = b.restants > 1 ? "jours de travail avant la quille" : "jour de travail avant la quille !";
    }

    $("titre").textContent = titre;
    $("nombre").textContent = nombre;
    $("nombre").classList.toggle("texte", enTexte);
    $("ligne-nombre").classList.toggle("texte", enTexte);
    $("libelle").textContent = libelle;

    var message = messageDuJour(b);
    $("badge").textContent = message;
    $("badge").hidden = !message;

    var avecProgression = b.progression !== null;
    $("progression").hidden = !avecProgression;
    if (avecProgression) {
      var pct = Math.floor(b.progression * 100);
      $("barre-remplie").style.width = pct + "%";
      $("progression-texte").textContent = pct + " % du chemin parcouru";
    }

    $("depart").textContent = "Dernier jour : " + dateEnLettres(Cal.dernierJourTravaille(C, conges));

    document.body.classList.toggle("dernier-jour", b.estDernierJour);
    confettis(b.estDernierJour);
    decoNoel(maintenant());
  }

  // Guirlande et neige légère du 1er décembre au 6 janvier.
  function decoNoel(d) {
    var actif = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
    var zone = $("noel");
    zone.hidden = !actif;
    document.body.classList.toggle("noel", actif);
    var flocons = zone.querySelectorAll(".flocon");
    if (!actif) {
      for (var k = 0; k < flocons.length; k++) zone.removeChild(flocons[k]);
      return;
    }
    if (flocons.length) return;
    for (var i = 0; i < 26; i++) {
      var f = document.createElement("span");
      var taille = 3 + Math.random() * 5;
      f.className = "flocon";
      f.style.width = f.style.height = taille + "px";
      f.style.left = Math.random() * 100 + "%";
      f.style.opacity = (0.35 + Math.random() * 0.45).toFixed(2);
      f.style.animationDuration = 14 + Math.random() * 12 + "s";
      f.style.animationDelay = -Math.random() * 26 + "s";
      f.style.setProperty("--derive", Math.round(Math.random() * 80 - 40) + "px");
      f.style.setProperty("--rotation", "0deg");
      zone.appendChild(f);
    }
  }

  function confettis(actifs) {
    var zone = $("confettis");
    if (!actifs) { zone.innerHTML = ""; return; }
    if (zone.childElementCount) return;
    var couleurs = ["#ffd166", "#f9a35b", "#e0607e", "#ffffff", "#7bdff2", "#b5e48c"];
    for (var i = 0; i < 70; i++) {
      var c = document.createElement("span");
      c.className = "confetti";
      c.style.left = Math.random() * 100 + "%";
      c.style.background = couleurs[i % couleurs.length];
      c.style.animationDuration = 5 + Math.random() * 6 + "s";
      c.style.animationDelay = -Math.random() * 10 + "s";
      c.style.setProperty("--derive", Math.round(Math.random() * 120 - 60) + "px");
      c.style.setProperty("--rotation", Math.round(360 + Math.random() * 720) + "deg");
      zone.appendChild(c);
    }
  }

  // ---------- Phrases ----------
  function cle(p) { return p.id ? "id:" + p.id : p.auteur + "|" + p.texte; }

  function melanger(liste) {
    var t = liste.slice();
    for (var i = t.length - 1; i > 0; i--) {
      var k = Math.floor(Math.random() * (i + 1));
      var x = t[i]; t[i] = t[k]; t[k] = x;
    }
    return t;
  }

  var sacDefaut = [];
  var sacCollegues = [];
  var precedente = null;

  function piocher(sac, source) {
    if (!sac.length) Array.prototype.push.apply(sac, melanger(source));
    return sac.shift();
  }

  function choisirPhrase() {
    if (aMontrer.length) return { phrase: aMontrer.shift(), nouveau: true };
    // Plus il y a de phrases des collègues, plus elles passent souvent (de 30 % à 75 %).
    var partCollegues = phrasesCollegues.length ? Math.min(0.75, 0.25 + phrasesCollegues.length * 0.05) : 0;
    var n = bilan ? bilan.restants : 0;
    var p = null;
    for (var essai = 0; essai < 10; essai++) {
      p = Math.random() < partCollegues
        ? piocher(sacCollegues, phrasesCollegues)
        : piocher(sacDefaut, PHRASES_DEFAUT);
      if (n < 2 && p.texte.indexOf("{n}") >= 0) continue;
      if (precedente && cle(p) === cle(precedente)) continue;
      break;
    }
    return { phrase: p, nouveau: false };
  }

  // Émojis récents (tapés par les collègues sur leur téléphone) : la tablette sous
  // Android 5 les afficherait comme un carré vide, on les retire.
  var EMOJIS_RECENTS = /[\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}\u{1F6D1}-\u{1F6FF}\u{1F3FB}-\u{1F3FF}‍]/gu;

  function remplir(texte) {
    return texte.replace(EMOJIS_RECENTS, "").replace(/\s{2,}/g, " ").trim()
      .replace(/\{prenom\}/g, C.prenom).replace(/\{n\}/g, bilan ? bilan.restants : "");
  }

  function afficherPhrase() {
    var choix = choisirPhrase();
    precedente = choix.phrase;
    var carte = $("carte");
    carte.classList.add("cache");
    setTimeout(function () {
      var texte = remplir(choix.phrase.texte);
      $("phrase").textContent = texte;
      $("phrase").className = texte.length > 160 ? "tres-longue" : texte.length > 90 ? "longue" : "";
      $("auteur").textContent = choix.phrase.auteur ? "— " + choix.phrase.auteur : "";
      $("nouveau").hidden = !choix.nouveau;
      carte.classList.remove("cache");
    }, 600);
  }

  var minuteurPhrase = null;
  function phraseSuivante() {
    clearTimeout(minuteurPhrase);
    afficherPhrase();
    minuteurPhrase = setTimeout(phraseSuivante, Math.max(5, C.rotationSecondes) * 1000);
  }

  function majPhrases(liste) {
    var dejaVues = {};
    (connues || []).forEach(function (k) { dejaVues[k] = true; });
    var actuelles = {};
    var arrivees = 0;
    liste.forEach(function (p) {
      actuelles[cle(p)] = true;
      // Au tout premier lancement, rien n'est « nouveau ».
      if (connues !== null && !dejaVues[cle(p)]) { aMontrer.push(p); arrivees++; }
      dejaVues[cle(p)] = true;
    });
    // Une phrase masquée entre-temps ne doit plus sortir.
    aMontrer = aMontrer.filter(function (p) { return actuelles[cle(p)]; });
    connues = Object.keys(dejaVues);
    phrasesCollegues = liste;
    sacCollegues = [];
    ecrire("phrases", phrasesCollegues);
    ecrire("phrasesConnues", connues);
    // Une phrase qui vient d'arriver s'affiche tout de suite, sans attendre la rotation.
    if (arrivees && aMontrer.length) phraseSuivante();
  }

  // ---------- Synchronisation avec le serveur (réglages, congés, phrases) ----------
  function convertirConges(liste) {
    var resultat = [];
    (liste || []).forEach(function (c) {
      var debut = Cal.depuisISO(c.debut);
      if (debut === null) return;
      var fin = Cal.depuisISO(c.fin);
      resultat.push({ debut: debut, fin: fin === null ? debut : fin, commentaire: c.commentaire || "" });
    });
    return resultat;
  }

  function synchroniser() {
    if (!C.apiUrl) return;
    Api.lire({ action: "etat" })
      .then(function (d) {
        appliquerReglages(d.reglages);
        ecrire("reglages", d.reglages);
        conges = convertirConges(d.conges);
        ecrire("conges", conges);
        majPhrases((d.phrases || []).map(function (p) {
          return { id: p.id, texte: p.texte, auteur: p.auteur || "" };
        }));
        erreurSynchro = false;
      }, function (e) {
        erreurSynchro = true;
        console.warn("Synchronisation impossible :", e);
      })
      .then(function () {
        afficherDecompte();
        afficherHorloge();
        afficherEtat();
      });
  }

  // ---------- Pied de page, horloge, mode nuit ----------
  function afficherEtat() {
    var n = phrasesCollegues.length;
    var texte = n ? "💬 " + n + " phrase" + (n > 1 ? "s" : "") + " des collègues" : "";
    if (erreurSynchro) texte += (texte ? " · " : "") + "⚠ hors ligne";
    $("etat").textContent = texte;
    $("etat").classList.toggle("erreur", erreurSynchro);
  }

  function afficherHorloge() {
    var d = maintenant();
    $("horloge").textContent = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
      .replace(/(^|\s)1 /, "$11er ") + " · " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

    var h = d.getHours();
    var weekend = d.getDay() === 0 || d.getDay() === 6;
    var nuit = h >= C.nuitDebut || h < C.nuitFin || (C.nuitLeWeekend && weekend);
    if (params.has("nuit")) nuit = params.get("nuit") === "1";
    else if (dateSimulee) nuit = false;
    document.body.classList.toggle("nuit", nuit);
  }

  // ---------- QR code vers la page phrase.html (à côté de celle-ci) ----------
  function afficherQR() {
    if (!C.apiUrl || typeof window.qrcode !== "function") return;
    var adresse = location.href.replace(/[?#].*$/, "").replace(/[^\/]*$/, "") + "phrase.html";
    var qr = window.qrcode(0, "M");
    qr.addData(adresse);
    qr.make();
    $("qr").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    $("qr-bloc").hidden = false;
  }

  // ---------- Entretien de l'écran ----------
  function garderEcranAllume() {
    if (!navigator.wakeLock) return;
    navigator.wakeLock.request("screen").catch(function () { /* non supporté ou refusé */ });
  }

  // Petit décalage régulier pour ne pas marquer l'écran (AMOLED).
  function decaler() {
    var s = $("ecran").style;
    s.setProperty("--dx", Math.round(Math.random() * 12 - 6) + "px");
    s.setProperty("--dy", Math.round(Math.random() * 12 - 6) + "px");
  }

  // Rechargement chaque nuit à 3 h 07 pour récupérer les mises à jour du site.
  function programmerRechargement() {
    var d = new Date();
    var cible = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 3, 7);
    if (cible <= d) cible.setDate(cible.getDate() + 1);
    setTimeout(function () { location.reload(); }, cible - d);
  }

  function enregistrerServiceWorker() {
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register("sw.js").catch(function () { /* hors ligne indisponible */ });
    }
  }

  // ---------- Démarrage ----------
  afficherQR();
  afficherDecompte();
  afficherHorloge();
  afficherEtat();
  phraseSuivante();
  synchroniser();

  setInterval(function () {
    afficherDecompte();
    afficherHorloge();
  }, 20000);
  setInterval(synchroniser, Math.max(1, C.rafraichissementMinutes) * 60000);
  setInterval(decaler, 4 * 60000);

  // Plein écran (utile dans Chrome ; Fully Kiosk est déjà en plein écran).
  function pleinEcran() {
    var el = document.documentElement;
    if (document.fullscreenElement || !el.requestFullscreen) return;
    el.requestFullscreen().catch(function () { /* refusé : tant pis */ });
  }

  // Toucher l'écran fait passer à la phrase suivante (et passe en plein écran).
  document.addEventListener("click", function () {
    pleinEcran();
    garderEcranAllume();
    phraseSuivante();
  });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") garderEcranAllume();
  });

  garderEcranAllume();
  programmerRechargement();
  enregistrerServiceWorker();
})();
