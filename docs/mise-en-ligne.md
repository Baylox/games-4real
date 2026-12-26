# Mise en ligne et mode hors ligne

## Déploiement

La CI (`.github/workflows/ci.yml`) tourne une fois par pull request et à chaque push sur `main`. Sur
une pull request, les scénarios de bout en bout se limitent aux jeux touchés (`e2e/<jeu>.spec.ts`) ;
un fichier commun ou inconnu (registre, `core`, `shared`, dépendances, réglages) lance toute la
suite, et la documentation seule n'en lance aucun (`scripts/e2e-cibles.ts`). Sur `main`, toute la
suite tourne. Si toutes les vérifications passent, scénarios de bout en bout compris, le job de
déploiement construit l'application avec `--base-href /games-4real/` et la publie sur la branche
`gh-pages`.

Une seule fois, dans les réglages du dépôt sur GitHub : **Settings > Pages > Build and deployment**,
source « Deploy from a branch », branche `gh-pages`, dossier `/ (root)`. Le site est alors servi sur
https://baylox.github.io/games-4real/.

Le routage utilise le fragment d'URL (`#/joueurs`), si bien qu'aucune configuration serveur n'est
nécessaire. La publication attend aussi le contrôle hors ligne : un service worker cassé resterait
dans les téléphones.

## Mode hors ligne

Après une première visite avec du réseau, le site se recharge et se joue entièrement sans réseau.

- **Comment** : le build de production embarque le service worker d'Angular
  (`@angular/service-worker`, réglé par `ngsw-config.json`). À la première visite, au plus 30
  secondes après l'affichage de l'application, il télécharge tout le site (page, scripts, styles,
  polices, icônes, manifeste, voix des règles : environ 5 Mo, dont 3,7 de voix) et le garde dans le
  cache du navigateur. Ensuite il répond lui-même, avec ou sans réseau. Les polices `.woff`, repli
  que `@fontsource` place derrière le `.woff2`, restent dans le build mais ne sont pas mises en
  cache : un navigateur qui fait tourner un service worker lit toujours le `.woff2`
  (`src/ngsw-config.test.ts`). Avant de partir sans réseau, laisser donc le site ouvert une minute,
  plus longtemps si le réseau est lent.
- **Où** : il est enregistré dans `src/app/app.config.ts` par un chemin relatif (`ngsw-worker.js`),
  résolu depuis `<base href>` : en ligne, sa portée est `/games-4real/`, comme le `start_url` et le
  `scope` du manifeste. Le site reste installable sur l'écran d'accueil.
- **Pas en développement** : `npm start` et les scénarios e2e tournent sans service worker. Pour
  l'essayer en local : `npm run build -- --base-href /games-4real/` puis
  `npx tsx hors-ligne/serveur-statique.ts`, et ouvrir http://localhost:4300/games-4real/.
- **Les données** : joueurs, scores, palmarès et partie en cours restent dans le `localStorage`,
  auquel le service worker ne touche pas.

## Installer sur l'écran d'accueil

L'accueil propose d'installer La Veillée avec une carte discrète, « Installer La Veillée sur ton
téléphone ». La décision est une règle pure (`core/installation/installation.ts`, `carteAMontrer`) :

- **Android, Chrome, Edge** : quand le navigateur envoie `beforeinstallprompt`,
  `InstallationService` le retient (sa propre bannière ne s'affiche pas) et la carte propose
  « Installer », qui ouvre l'invite du navigateur. L'invite ne sert qu'une fois ; un refus vaut
  « Plus tard ».
- **Safari sur iPhone et iPad** (iPad qui se présente comme un Mac compris) : pas d'invite, la carte
  explique en deux étapes le bouton Partager puis « Sur l'écran d'accueil ». Les autres navigateurs
  de l'iPhone (Chrome, Firefox…) n'ont pas la carte : leur menu diffère.
- **« Plus tard »** range la carte pour 30 jours (`DUREE_PLUS_TARD_EN_MS`), heure lue par `HORLOGE`
  et gardée sur l'appareil (clé `installation:plus-tard`).
- **Rien** quand l'appli est déjà ouverte depuis l'écran d'accueil (`display-mode: standalone`, ou
  `navigator.standalone` sur iPhone), ni sur un ordinateur sans invite.

Le service est branché dans `AppComponent` : Chrome peut envoyer l'événement avant l'arrivée sur
l'accueil. Le scénario `e2e/installation.spec.ts` simule l'événement et Safari d'iPhone ; un vrai
téléphone reste le seul moyen de voir l'invite du navigateur.

## Mises à jour

À chaque ouverture avec du réseau, le service worker regarde si une nouvelle version est publiée
(`ngsw.json`). Si oui, il la télécharge en arrière-plan pendant que l'onglet ouvert continue avec la
sienne : la page ne se recharge jamais d'elle-même, une partie en cours n'est pas coupée. La
nouvelle version est servie à l'ouverture suivante.

Pour forcer la mise à jour sur un téléphone :

1. ouvrir le site avec du réseau et attendre une minute ;
2. fermer l'onglet (ou l'application installée sur l'écran d'accueil), puis le rouvrir.

Ne pas « effacer les données du site » pour cela : les joueurs, les scores et la partie en cours
partiraient avec.

Un nouveau type de fichier dans `public/` (autre que `.png`, `objets/`, `voix/`, `favicon.svg` et le
manifeste) doit être ajouté à `ngsw-config.json`, sinon il manquera hors ligne.
