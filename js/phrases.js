// Phrases par défaut, mélangées avec celles des collègues.
// Utilisable dans le navigateur (window.Phrases) et sous Node (tests).
(function (racine) {
  "use strict";

  // {prenom} et {n} (jours restants) sont remplacés à l'affichage.
  // Les phrases contenant {n} ne s'affichent que s'il reste au moins 2 jours.
  var PHRASES_DEFAUT = [
    "Bientôt, le seul réveil que tu entendras sera celui des oiseaux.",
    "Encore {n} jours de réunions qui auraient pu être un mail.",
    "La quille : des vacances, mais à durée indéterminée.",
    "Plus que {n} jours à dire « je regarde ça et je reviens vers toi ».",
    "Bientôt, le dimanche soir sera un soir comme les autres.",
    "Bientôt, le lundi ne sera plus que le lendemain du dimanche.",
    "Après la quille : plus une minute à soi, et on adore ça.",
    "L'imprimante ne te manquera pas. Promis.",
    "Futur métier : experte en grasses matinées.",
    "Bientôt, « télétravail » voudra dire arroser les tomates.",
    "Attention : les réunions de service vont devoir apprendre à vivre sans toi.",
    "Le badge d'entrée attend la quille, lui aussi.",
    "Bientôt, plus aucun mail « URGENT » ne te concernera.",
    "Agenda 2028 : rien. Agenda 2029 : toujours rien. Magnifique.",
    "Compte à rebours en cours… merci de ne pas déranger.",
    "Le réveil du lundi a reçu sa lettre de préavis.",
    "Plus que {n} jours à chercher un stylo qui marche.",
    "Prochaine étape : le marché le mardi matin, quand il n'y a personne.",
    "Bientôt, la seule deadline sera l'heure de la sieste.",
    "Les collègues : « Tu vas t'ennuyer ! » {prenom} : « Essayez pour voir. »",
    "Bientôt, les bouchons de 8 h ne seront plus qu'un lointain souvenir.",
    "Changer son mot de passe tous les 90 jours ? Plus pour longtemps.",
    "{n} jours… mais qui compte ? Ah oui : ce téléphone.",
    "Bientôt, ton seul tableau de bord sera la météo des plages.",
    "La quille, c'est quand « je n'ai pas le temps » devient « j'ai tout mon temps ».",
    "La machine à café va bientôt pouvoir souffler.",
    "Dans {n} jours, « jour ouvré » ne voudra plus rien dire.",
    "Tu as le droit de commencer à faire tes cartons… dans ta tête.",
    "Bientôt, ton bureau sera une chaise longue.",
    "« On fait un point ? » Réponse bientôt disponible : non.",
    "Après la quille, le seul tableau Excel sera la liste des voyages.",
    "Objectif quille : battre le record de la plus longue pause-café de l'histoire.",
    "Ce téléphone compte les jours pour que tu n'aies pas à le faire.",
    "Quille en approche. Gardez vos ceintures attachées jusqu'à l'arrêt complet de l'appareil.",
    "Chaque matin, un jour de moins. Chaque soir, un sourire de plus.",
    "Même la photocopieuse a commencé à te dire au revoir.",
    "Les vendredis off, c'était l'entraînement. Le vrai programme arrive bientôt.",
    "Bientôt, ton open space sera une terrasse au soleil.",
    "Dans {n} jours : réveil libre, journée libre, forfait illimité.",
    "Bientôt, les seuls dossiers à traiter seront ceux des chaises longues.",
    "Bientôt, le mot « réunion » voudra dire « déjeuner entre copines ».",
    "Le transat est réservé. Le parasol aussi. Il ne manque plus que toi.",
    "Encore {n} jours, et le seul choix difficile sera : quel livre pour la plage ?",
    "Bientôt, la seule marée à surveiller sera celle de l'océan.",
    "Prochaine réunion importante : toi, un transat et un bon bouquin."
  ];

  var api = {
    PHRASES_DEFAUT: PHRASES_DEFAUT
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  else racine.Phrases = api;
})(this);
