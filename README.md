# Afficheur « Bientôt la quille ! » 🌴

Une tablette posée sur le bureau de Valérie affiche en permanence :

- le **nombre de jours de travail avant la quille**, à côté d'un dessin de plage (parasol, transat et livre). Le calcul exclut les week-ends, les jours fériés, ses vendredis non travaillés (elle travaille un vendredi sur deux) et ses congés ;
- des **petites phrases rigolotes** qui changent toutes les 30 secondes. Ses collègues peuvent en écrire en scannant le **QR code** de l'écran ;
- des messages du jour (« Encore un lundi de moins 💪 », « En congé 🌴 », « Cap des 100 jours ! »…), puis « Dernier jour ! » avec des confettis. Rien n'est prévu après le départ : l'écran « Dernier jour ! » reste affiché.
- du 1er décembre au 6 janvier, une **petite déco de Noël** : guirlande lumineuse en haut de l'écran, neige légère et bonnet de Père Noël sur l'encart des phrases. Elle s'enlève toute seule.

## Comment ça marche

```
                         ┌──────────── GitHub Pages (gratuit) ────────────┐
 tablette (Fully Kiosk) ─┤ index.html   : l'écran                         │
 téléphone des collègues ┤ phrase.html  : écrire une phrase (QR code)     ├──► Google Apps Script ──► Google Sheet
 téléphone de Valérie ───┤ reglages.html: dernier jour, vendredis, congés │    (petit serveur        (Réglages, Congés,
                         └────────────────────────────────────────────────┘     gratuit, ton compte)   Phrases)
```

Deux choses à héberger, toutes les deux gratuites et sans entretien :

1. **Les pages** (ce dossier) sur **GitHub Pages**.
2. **Les données** dans une **feuille Google**, avec un petit script (`apps-script/Code.gs`) qui sert de serveur. Il est hébergé par Google, dans ton compte.

Le QR code de l'écran pointe vers `phrase.html`, à côté de l'écran sur GitHub Pages : il n'y a rien d'autre à créer. Une phrase envoyée s'affiche sur l'écran en une minute environ, avec un badge « ✨ Nouveau ».

---

## 1. Créer la feuille Google et le serveur

1. Sur [sheets.google.com](https://sheets.google.com), créer une feuille vide, par exemple « La quille ».
2. *Fichier* › *Paramètres* : paramètres régionaux **France** et fuseau horaire **Paris**.
3. *Extensions* › **Apps Script**. Effacer le contenu de `Code.gs` et coller à la place celui de [`apps-script/Code.gs`](apps-script/Code.gs). Enregistrer (💾).
4. En haut, choisir la fonction **`installer`** puis cliquer sur **▶ Exécuter**. Google demande une autorisation : *Examiner les autorisations* › ton compte › *Paramètres avancés* › *Accéder à … (non sécurisé)* › *Autoriser*. C'est normal : le script est le tien et n'a pas été « vérifié » par Google.
   - Le **journal d'exécution** affiche le **code de la page Réglages** (10 caractères). Le noter.
   - Trois onglets apparaissent dans la feuille : *Réglages*, *Congés*, *Phrases*.
5. **Déployer** › *Nouveau déploiement* › ⚙ *Application Web* :
   - *Exécuter en tant que* : **Moi** ;
   - *Qui peut accéder* : **Tout le monde** (sinon la tablette et les collègues devraient se connecter à Google).

   Cliquer sur *Déployer* et copier l'**URL de l'application Web**. Elle ressemble à `https://script.google.com/macros/s/AKfy…/exec`.
6. Coller cette URL dans [`js/config.js`](js/config.js), dans `apiUrl`.

> **Si tu modifies `Code.gs` plus tard** : *Déployer* › *Gérer les déploiements* › ✏ › *Version* : **Nouvelle version** › *Déployer*. Sinon, Google continue à servir l'ancienne version. L'URL ne change pas.
>
> **Si le lien de réglages a trop circulé** : lancer la fonction `changerCode`, qui affiche un nouveau code dans le journal.

## 2. Mettre les pages en ligne sur GitHub Pages

```bash
git init
git add .
git commit -m "Afficheur de la quille de Valérie"
git branch -M main
git remote add origin https://github.com/<ton-pseudo>/retraite-valerie.git
git push -u origin main
```

Sur GitHub : dépôt › *Settings* › *Pages* › *Deploy from a branch* › `main` / `(root)` › *Save*. Les pages seront en ligne quelques minutes plus tard :

| Page | Adresse | Pour qui |
|---|---|---|
| Écran | `https://<ton-pseudo>.github.io/retraite-valerie/` | la tablette |
| Réglages | `https://<ton-pseudo>.github.io/retraite-valerie/reglages.html?code=LE_CODE` | Valérie |
| Phrase | `https://<ton-pseudo>.github.io/retraite-valerie/phrase.html` | les collègues (QR code) |

Pour une mise à jour du code : modifier, commit, push. La tablette recharge la page toutes les nuits à 3 h.
Le dépôt est public, mais il ne contient ni le code de réglages ni de données personnelles autres que le prénom.

## 3. Envoyer le lien des réglages à Valérie

Lui envoyer le lien **Réglages** (avec `?code=…` à la fin), par SMS par exemple. Sur son téléphone, elle l'ouvre et l'ajoute à ses favoris ou à son écran d'accueil (Chrome : ⋮ › *Ajouter à l'écran d'accueil*). Le code est retenu sur son téléphone.

Elle y règle elle-même :
- son **dernier jour** de travail ;
- ses **vendredis** : tous, ou un sur deux (« Ce vendredi, je travaille : oui / non ») ;
- l'heure de **fin de journée** et le **lundi de Pentecôte** ;
- ses **congés** : ajout et suppression, avec le nombre de jours de travail retirés ;
- les **phrases des collègues** : « Masquer » en retire une de l'écran.

En haut de la page, un aperçu montre le nombre de jours avec les réglages en cours. Après « Enregistrer », l'écran se met à jour dans la minute.

Les mêmes données sont aussi visibles et modifiables directement dans la feuille Google, si besoin.

## 4. Préparer la tablette

**Galaxy Tab 4 10.1" (SM-T530, Android 5.0.2)** : testée, tout fonctionne. Déjà fait sur la tablette :
- **Fully Kiosk Browser 1.59.2** installé. C'est la dernière version compatible avec Android 5 : ne pas la mettre à jour par le Play Store. APK officiel : `https://www.fully-kiosk.com/files/2025/10/Fully-Kiosk-Browser-v1.59.2.apk` ;
- Fully en **plein écran** (pas de barre d'adresse ni de barre d'état), **Keep Screen On** et **Launch on Boot** activés ;
- « Rester activé » (écran allumé en charge) activé dans Android.

- *Start URL* de Fully : `https://fragzel.github.io/retraite-valerie/`. Pour la changer : balayer depuis le bord gauche de l'écran › *Settings* › *Web Content Settings* › **Start URL** ;
- **certificat « ISRG Root X1 »** de Let's Encrypt installé dans Android (*Paramètres* › *Sécurité* › *Certificats de confiance* › *Utilisateur*). Sans lui, Android 5 refuse le site : ses certificats racines datent de 2014, et celui de GitHub Pages est plus récent. Android a imposé un **code PIN** de verrouillage pour l'installer ; Fully s'affiche quand même par-dessus l'écran de verrouillage. Certificat officiel : `https://letsencrypt.org/certs/isrgrootx1.der`, empreinte SHA-256 `96BCEC06…BDDF08C6`, valable jusqu'en 2035.

À savoir :
- Android 5 ne connaît pas les émojis récents (🥳, 🍾, 🫶…). L'écran retire ceux que tapent les collègues, et le code n'en utilise pas (vérifié par `node --test`).
- Brancher la tablette en permanence. Elle ne sait pas limiter la charge à 85 % : surveiller que la batterie ne gonfle pas.
- Couper les sons et les notifications.
- Toucher l'écran fait passer à la phrase suivante.
- Sans réseau, l'écran continue de fonctionner avec les derniers réglages, congés et phrases connus, et affiche « ⚠ hors ligne » en bas.

### Sur le Wi-Fi du bureau

La tablette sera sur le Wi-Fi du travail de Valérie. Avant de la laisser sur place :
- **Demander si c'est autorisé** : certaines entreprises refusent les appareils personnels sur leur réseau, ou ont un réseau « invités » prévu pour ça.
- **Vérifier que ces sites ne sont pas bloqués** : `github.io` (les pages), `script.google.com` et `script.googleusercontent.com` (les données), `fonts.googleapis.com` et `fonts.gstatic.com` (les polices, facultatif). Si l'écran affiche « ⚠ hors ligne » alors que le Wi-Fi est connecté, c'est sans doute un filtrage.
- **Portail de connexion** (page « J'accepte les conditions » ou identifiant à saisir) : s'il faut se reconnecter chaque jour, la tablette restera « hors ligne ». Mieux vaut un réseau sans portail.
- **Wi-Fi d'entreprise avec identifiant et mot de passe personnels** (WPA2-Entreprise) : Android 5 est ancien et peut ne pas réussir à s'y connecter.
- **L'heure** : vérifier qu'elle est juste. Dans *Paramètres* › *Date et heure*, laisser « automatique » et choisir le fuseau *Paris*.

Les collègues, eux, scannent le QR code avec leur propre téléphone (4G ou Wi-Fi) : la page `phrase.html` doit simplement être accessible depuis leur téléphone.

## 5. Tester sur l'ordinateur

- Ouvrir `index.html` dans Chrome pour voir l'écran. Sans `apiUrl`, il utilise les valeurs de départ de `js/config.js` et les phrases par défaut.
- Simuler une date en ajoutant un paramètre à l'adresse :
  - `index.html?date=2026-12-25` : jour férié ;
  - `index.html?date=2027-07-01T10:00` : dernier jour ;
  - `index.html?date=2027-06-30T18:00` : veille du dernier jour ;
  - `index.html?nuit=1` : mode nuit.
- Tests automatiques (calcul des jours, serveur Apps Script simulé, émojis) : `node --test` (Node 18 ou plus).

## Personnaliser

- Phrases par défaut : `js/phrases.js`. Les marqueurs `{prenom}` et `{n}` (jours restants) sont remplacés automatiquement.
- Couleurs : variables en haut de `css/style.css` (écran) et de `css/pages.css` (pages Réglages et Phrase).
- Si tu ajoutes un fichier à l'écran, ajoute-le aussi à la liste de `sw.js` et change le numéro de `CACHE` (`quille-v5`…).

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html`, `css/style.css`, `js/app.js` | L'écran de la tablette |
| `reglages.html`, `js/page-reglages.js` | La page Réglages de Valérie |
| `phrase.html`, `js/page-phrase.js` | La page des collègues (QR code) |
| `css/pages.css` | Style des pages Réglages et Phrase |
| `js/config.js` | Adresse du serveur et valeurs de départ |
| `js/api.js` | Échanges avec le serveur |
| `js/calendrier.js` | Calcul des jours travaillés (jours fériés, vendredis, congés) |
| `js/phrases.js` | Phrases par défaut |
| `apps-script/Code.gs` | Le serveur, à coller dans Google Apps Script |
| `sw.js`, `manifest.webmanifest`, `icon*` | Fonctionnement hors ligne et plein écran |
| `vendor/qrcode.js` | Génération du QR code (bibliothèque *qrcode-generator*, licence MIT) |
| `tests/` | Tests automatiques (`node --test`) ; `faux-google.js` imite Google pour tester `Code.gs` |
