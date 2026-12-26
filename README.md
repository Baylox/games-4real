<p align="center">
  <img src="public/favicon.svg" alt="" width="96" height="96">
</p>

<h1 align="center">La Veillée</h1>

<p align="center">
  Des jeux de Noël pour toute la tablée, sur un seul téléphone qu'on se passe.<br>
  <a href="https://baylox.github.io/games-4real/"><strong>Jouer en ligne</strong></a>
</p>

Dix jeux de bluff, de cartes et d'échecs, à jouer entre adultes autour de la table. Le site est
entièrement statique : ni serveur, ni compte, ni publicité. Les joueurs, les scores et la partie en
cours restent dans le téléphone, et tout marche sans réseau après une première visite.

<p align="center">
  <img src="docs/captures/accueil.png" alt="L'accueil : les cinq joueurs, puis la liste des jeux" width="240">
  <img src="docs/captures/les-faussaires.png" alt="Les faussaires : passer le téléphone et lire son télégramme en secret" width="240">
  <img src="docs/captures/la-bombe.png" alt="La bombe : le thème, la mèche allumée et le bouton « Passé ! »" width="240">
</p>

## Les jeux

| Jeu                 | Joueurs | Matériel      | En une phrase                                                                |
| ------------------- | ------- | ------------- | ---------------------------------------------------------------------------- |
| L'intrus            | 3 à 12  | Aucun         | Tout le monde a le même mot, sauf l'intrus : un indice chacun, puis un vote. |
| Les faussaires      | 4 à 10  | Aucun         | Des télégrammes disent qui est honnête, mais certains sont faux.             |
| Les complices       | 4 à 10  | Aucun         | Deux complices se cherchent, les autres mentent pour les tromper.            |
| Ne quittez pas      | 4 à 8   | Aucun         | Décrochez pour obtenir des indices, et trouvez qui vole les tableaux.        |
| Les filous          | 3 à 5   | Jeu de cartes | Remplis ton contrat secret sans que les autres le devinent.                  |
| La bombe            | 3 à 12  | Aucun         | Dis un mot sur le thème et passe le téléphone avant l'explosion.             |
| La taupe            | 4 à 8   | Échiquier     | Deux contre deux, et l'un des quatre veut faire perdre son camp.             |
| Échec et paire      | 2       | Échiquier     | Prends la paire de pièces secrète de l'autre, ou fais mat.                   |
| Échecs au dé        | 2       | Échiquier     | Le dé choisit quelle sorte de pièce tu joues ; prends le roi pour gagner.    |
| La pendule d'échecs | 2       | Échiquier     | Une partie d'échecs, avec le téléphone pour pendule.                         |

Dans les jeux d'échecs à deux, ceux qui regardent peuvent parier en secret sur la partie. Les règles
complètes s'affichent dans l'application ; les options de chaque jeu sont décrites dans
[Les jeux en détail](docs/jeux.md).

## Démarrer

Il faut Node.js 22.12 ou plus récent (`nvm use` prend la version de `.nvmrc`) et npm.

```bash
npm install
npm start
```

Le site s'ouvre sur http://localhost:4200.

## Commandes utiles

| Commande             | Rôle                                                                       |
| -------------------- | -------------------------------------------------------------------------- |
| `npm start`          | Serveur de développement                                                   |
| `npm run verifier`   | Format, lint, typage, tests et build : à lancer avant de pousser           |
| `npm test`           | Tests du domaine (`test:domaine`), puis des composants (`test:composants`) |
| `npm run e2e`        | Scénarios Playwright sur un téléphone simulé                               |
| `npm run hors-ligne` | Contrôle du site construit, réseau coupé                                   |
| `npm run lint:fix`   | ESLint avec corrections automatiques                                       |
| `npm run format`     | Formatage de tout le code avec Prettier                                    |
| `npm run build`      | Build de production dans `dist/games-4real/browser`                        |

`npm run` affiche la liste complète. Les scénarios peuvent aussi viser le site en ligne ou un autre
navigateur : voir [Démarche de test](docs/tests.md).

## Organisation du code

Le site est écrit en TypeScript avec Angular.

```
src/app/
  core/        état commun : joueurs, scores, préférences, sons, voix, stockage
  shared/      composants et règles partagés entre les jeux
  accueil/     liste des jeux et « On joue à quoi ? »
  games/       un dossier par jeu, déclaré dans registre.ts
    <jeu>/
      domaine/   règles du jeu, TypeScript pur
      session/   déroulé d'une partie, TypeScript pur
      ui/        écrans Angular
e2e/           scénarios de bout en bout
docs/          documentation détaillée
```

`ui` dépend de `session`, qui dépend de `domaine`, jamais l'inverse. Les règles et le déroulé
n'importent pas Angular : ils se testent sans navigateur.

## Documentation

| Page                                                     | Contenu                                                         |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| [Les jeux en détail](docs/jeux.md)                       | Déroulé et options de chaque jeu, points, accueil               |
| [Architecture](docs/architecture.md)                     | Dossiers, dépendances, sessions, réglages, changer de téléphone |
| [Démarche de test](docs/tests.md)                        | Les niveaux de tests et ce que couvre chaque scénario           |
| [Ajouter du contenu](docs/contenu.md)                    | Un jeu, des mots, des thèmes, des questions                     |
| [La voix des règles](docs/contenu.md#la-voix-des-règles) | Réenregistrer une phrase des règles                             |
| [Mise en ligne](docs/mise-en-ligne.md)                   | Déploiement, mode hors ligne, installation, mises à jour        |

Tout changement commence par ses tests, et passe par une branche et une pull request.

## Licence

Code sous licence [MIT](LICENSE). Les voix enregistrées viennent de
[Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (licence OpenRAIL-M).
