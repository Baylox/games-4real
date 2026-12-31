# La Veillée (dépôt games-4real)

Mini-jeux de Noël à jouer en famille, entre adultes (le plus jeune a la trentaine), sur un seul téléphone qu'on se passe. Application Angular statique, sans serveur ni compte : tout reste dans le `localStorage` de l'appareil. Publiée sur https://baylox.github.io/games-4real/.

Le [README](README.md) présente le projet et les commandes. Le détail est dans `docs/`, à tenir à jour dans le même changement : [les jeux](docs/jeux.md), [l'architecture](docs/architecture.md), [les tests](docs/tests.md), [l'ajout d'un jeu ou de mots](docs/contenu.md) et [la mise en ligne](docs/mise-en-ligne.md). Ce fichier ne garde que les règles de travail.

## Langue

Tout est en français : interface (tutoiement, ton chaleureux et court), identifiants du code, commentaires, tests, messages de commit, PR. Accents et typographie française compris (apostrophe « ’ », espaces insécables avant « : » et « ? »).

## Tests d'abord (TDD)

Pour tout changement de comportement, dans cet ordre :

1. écrire les tests qui décrivent le comportement voulu ;
2. les lancer et constater qu'ils échouent ;
3. écrire le code jusqu'à ce qu'ils passent ;
4. nettoyer.

Ne pas présenter de code qui n'est pas passé par cette boucle.

| Niveau                                 | Fichiers                                | Commande                  |
| -------------------------------------- | --------------------------------------- | ------------------------- |
| Domaine et modules purs (`node:test`)  | `src/**/*.test.ts`, `scripts/*.test.ts` | `npm run test:domaine`    |
| Composants (Vitest, jsdom)             | `src/**/*.component.spec.ts`            | `npm run test:composants` |
| Scénarios de bout en bout (Playwright) | `e2e/*.spec.ts`                         | `npm run e2e`             |

- Sortir la logique des composants vers des modules purs (`libelles.ts`, `familles.ts`, `vue-partie.ts`…) pour la tester sans Angular.
- Dans les tests de composants, cibler les éléments par `data-testid` ou par leur libellé, pas par leurs classes CSS.
- `npm run verifier` enchaîne format, lint, typage, tests et build : c'est ce que fait la CI.

## Règles du jeu toujours à jour

Toute nouvelle fonctionnalité et tout changement de comportement d'un jeu mettent à jour les règles affichées aux joueurs, dans le même changement : nouveau rôle, nouveaux points, nouveau geste, nouveau jeu.

Pour L'intrus, les règles vivent à trois endroits, tous couverts par des tests :

- le bloc « Les règles du jeu » de l'écran de configuration (`reglesDuJeu` dans `libelles.ts`, affiché par `app-regles`) ;
- la description des rôles en option, `descriptionRoleEnOption` dans `libelles.ts`, reprise sous chaque option et dans les règles ;
- le rappel affiché à l'écran des indices du premier tour, `rappelDeLaPartie` dans `libelles.ts`.

Commencer par les tests des règles, et dire dans la PR ce qui a changé dans les règles, ou pourquoi rien n'avait à changer.

## Public : des adultes

Les joueurs sont une famille d'adultes, pas des enfants. Pas d'option, de famille de mots ou de réglage « pour les petits », pas de ton enfantin ; des thèmes, des mots et des durées pensés pour des adultes qui aiment se chambrer. Un jeu où chacun attend son tour en regardant les autres est à revoir : toute la table doit avoir quelque chose à faire ou à miser à chaque tour. On conçoit pour le plaisir de la partie, pas pour le classement de la soirée : gagner ou perdre la partie suffit, ne pas inventer de points pour alimenter le total.

## Lecture facile

Tout le monde joue à armes égales, quelle que soit sa vitesse de lecture. Pour chaque jeu et chaque écran :

- **Rien à écrire sans faute** : une réponse se dit à voix haute ou se touche, et la table tranche avec une règle courte.
- **Rien de nouveau à lire pendant que le temps court** : ce qu'il faut lire s'affiche avant le chrono, sans limite de temps.
- **Règles** : `reglesDuJeu` écrites avec `ecrireRegles` et affichées par `app-regles` (`shared/ui/regles/`). Un but en une phrase, six étapes au plus, une idée par phrase, les cas rares dans `details`. Chaque jeu vérifie `fautesDeLectureFacile` dans ses tests.
- **Un écran, une consigne** principale ; les explications secondaires plus bas, ou en moins.
- **Secret** (mot, rôle, carte) en quelques mots, à relire tant que le téléphone est entre ses mains. Relire ou prendre son temps ne se remarque pas : ni vibration, ni son, ni écran différent.
- **Texte** aligné à gauche, 60 caractères par ligne au plus, interligne d'au moins 1,5. Ni italique ni texte tout en capitales (un test le refuse) : la graisse ou la couleur, doublées d'un mot.
- **Affichages** : tester les écrans à 360 px avec `AFFICHAGES` (`e2e/confort.ts`), « Lecture facile » comprise, seule et avec « Grand texte ». Ce réglage change la police et l'espacement : jamais de taille calculée sur une police, jamais de hauteur fixe sans la vérifier dans ces affichages.
- **Écouter** (`core/voix/`) ne lit que les règles, jamais un secret.

## Concevoir un nouveau jeu

Cas d'école : « De 1 à 10 » (numéro secret, réponse « à la hauteur » de son numéro, capitaine qui range les joueurs) a été codé, testé, publié… puis retiré, parce qu'une famille ne le comprenait pas et ne pouvait pas trancher sans dispute. Avant d'écrire l'issue d'un nouveau jeu, vérifier et écrire dans l'issue que :

- la règle tient en une phrase, et une manche se raconte avec un exemple concret que toute la table suit du premier coup ;
- chaque décision se tranche objectivement (vote, chrono, bonne réponse affichée par le téléphone), jamais sur une impression (« un chien, c'est 5 ou 6 ? ») ;
- tricher est impossible ou inutile avec un seul téléphone qu'on se passe ;
- chacun marque grâce à ce qu'il fait lui-même, pas grâce au geste d'un autre ;
- une partie se déroule à la main, à voix haute, en dix lignes, sans trou.

S'il manque un critère, retravailler l'idée ou l'écarter au lieu de la coder. Des tests verts ne disent pas qu'un jeu est jouable.

## Branches, PR et fusion

- Jamais de commit direct ni de fusion locale dans `main` : une branche partie de `origin/main` à jour, puis une pull request.
- Messages de commit et titres de PR au format `type(portée): résumé` en français (`feat(intrus): …`, `fix(ui): …`, `test(e2e): …`, `chore(deps): …`).
- Aucune mention de l'assistant dans git ni sur GitHub : ni dans les messages de commit, ni en co-auteur, ni dans les PR, les issues ou les commentaires. Un garde-fou bloque les commandes qui en contiennent.
- Chaque PR reçoit ses labels dès l'ouverture : `fonctionnalité`, `interface`, `correctif`, `tests`, `dépendances`, `sécurité`, `documentation`.
- Ne jamais fusionner soi-même, même CI verte. Dans une vague, la porte de fusion s'en charge, une fois le dernier commit relu et sa CI verte. Dans une session, le propriétaire le demande pour une PR précise ; la fusion se fait alors en squash, un seul commit par PR sur `main`, jamais CI en cours ou rouge.
- Une PR prête contient le dernier `origin/main` (`git merge-base --is-ancestor origin/main HEAD`) ; sinon, rebaser, repousser et réattendre la CI. Deux PR vertes chacune peuvent casser `main` une fois réunies : c'est arrivé avec #93 et #94.
- Après une fusion dans `main`, la CI publie le site. Pour vérifier la mise en ligne, utiliser le skill `site-a-jour`.

## Pièges connus

- **Scénarios e2e en local** : ils demandent le navigateur de Playwright (`npx playwright install chromium`). Sans lui, ils ne tournent que dans la CI : le dire au lieu de les supposer verts.
- **`prettier --check` sous Windows** : avec `core.autocrlf`, les fichiers ont des fins de ligne CRLF en local et le contrôle signale presque tout le dépôt. Contrôler ses fichiers avec `npx prettier --check --end-of-line auto <fichiers>` ; la CI, sous Linux, fait foi.
- **Identifiants de commit SHA-256** : le dépôt n'utilise pas SHA-1, les identifiants complets font 64 caractères. La CI définit `GIT_DEFAULT_HASH=sha256` pour cette raison.
- **Écran de configuration** : les réglages sont dans des volets `<details>` repliés. Un test qui agit sur une option doit d'abord ouvrir son volet.
- **Lecture du mot** : l'appui se fait sur le bouton sous la carte (`data-testid="bouton-mot"`), jamais sur la carte, pour que le doigt ne couvre pas le mot.
