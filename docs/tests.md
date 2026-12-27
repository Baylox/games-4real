# Démarche de test

Les tests sont écrits avant le code. Ce qui peut être du TypeScript pur l'est, pour être testé vite
et sans navigateur.

## Domaine et modules purs

Fichiers `*.test.ts`, avec `node:test` (`npm run test:domaine`) : règles du jeu, déroulé de la
session (transitions autorisées et interdites, mot visible seulement par son propriétaire,
historique des paires, sérialisation), stockage tolérant, joueurs, scores, libellés. Le hasard est
toujours injecté (`alea`) : les tests rejouent des centaines de graines. L'heure l'est aussi
(`horloge`), pour le minuteur de discussion. Ils couvrent aussi `scripts/e2e-cibles.ts`, qui choisit
les scénarios e2e d'une pull request, et `scripts/csp.ts`, qui contrôle la politique de sécurité
du contenu de `src/index.html` (`scripts/csp.test.ts`).
`src/app/cles-stockees.test.ts` fige le nom exact de chaque clé `CLE_…` enregistrée : en
renommer une est un choix explicite, avec migration, pas un accident.

## Composants

Fichiers `*.spec.ts`, avec Vitest (`npm run test:composants`) : peu de tests, centrés sur ce qui
gâcherait une partie. Le mot n'existe dans le DOM que pendant l'appui (ou, en mode toucher, entre
deux touchers, et disparaît au passage du téléphone), « Joueur suivant » reste désactivé tant qu'on
n'a pas vu son mot, un civil et un intrus voient le même écran hormis le mot, le vote ne propose que
les joueurs en jeu et demande confirmation, l'écran de fin donne le vainqueur et les mots, sans
classement, un doublon de prénom est refusé avec le bon message.

## Scénarios de bout en bout

Dossier `e2e/`, avec Playwright (`npm run e2e`), sur un téléphone simulé.

- **L'intrus** (`e2e/intrus.spec.ts`) : une partie complète à 5 joueurs dans un téléphone simulé, en
  lisant les mots affichés pour savoir qui est l'intrus, une partie où le dindon se fait éliminer,
  une partie où les inséparables sortent ensemble, puis la reprise d'une partie après rechargement.
- **Les joueurs** (`e2e/joueurs.spec.ts`) : aucun prénom coupé en plein mot à 360 px, le tirage au
  sort de qui commence sans casser l'ordre de la tablée, et la couleur de chacun, la même partout.
- **Les mots de la famille** (`e2e/mots-famille.spec.ts`), à 360 px : écrire une paire, la cocher, la
  jouer.
- **Le podium** (`e2e/podium.spec.ts`), à 360 px : les marches et les ex æquo sans prénom coupé, chaque
  gage du dernier dans sa carte, la page du classement, « Nouvelle soirée » et la remise à zéro.
- **« Rejouer »** (`e2e/rejouer.spec.ts`) : les réglages retenus relancent une partie, et le bouton
  s'efface quand les joueurs présents ne permettent plus le jeu.
- **Le palmarès** (`e2e/palmares.spec.ts`) : deux soirées terminées jusqu'à « Nouvelle soirée », à
  des dates fixées par `page.clock`, puis lues au palmarès avec de longs prénoms, en affichage
  habituel, grand texte et fort contraste.
- **Les cinq affichages** (`AFFICHAGES`, `e2e/confort.ts`) : habituel, grand texte, fort contraste,
  lecture facile, et lecture facile avec grand texte. Les écrans des jeux, les joueurs,
  l'installation et « Rejouer » y passent tous.
- **Le confort de lecture** (`e2e/confort-lecture.spec.ts`) : les réglages gardés après un
  rechargement et jusque dans les jeux, le fort contraste qui suit le système tant que le joueur n'a
  rien choisi, la police et l'espacement de la lecture facile.
- **La bombe** (`e2e/la-bombe.spec.ts`) : l'horloge de la page est pilotée par `page.clock` : une
  partie complète de 3 manches à 3 joueurs jusqu'au gagnant, des manches jouées avec la seule
  famille « Souvenirs » (choix gardé après rechargement, lancement bloqué sans famille), la reprise
  après rechargement, la mèche en pause quand l'écran est quitté, le départage des ex æquo, un écran
  de mèche qui ne change pas d'un caractère tant que la bombe n'a pas explosé, les sons demandés au
  navigateur (un battement par seconde, rien quand le réglage « Sons » est coupé, rien avant un
  premier geste), et tous les écrans à 360 px avec de longs prénoms et les plus longs thèmes, en
  affichage habituel, grand texte et fort contraste.
- **L'accueil** (`e2e/accueil.spec.ts`) : l'ancienne adresse de De 1 à 10, jeu retiré, ramène à
  l'accueil, qui range les jeux par groupes, dans l'ordre, et propose un jeu à la tablée.
- **Les jeux retirés**, La guirlande et Le chrono à l’aveugle (`e2e/jeux-retires.spec.ts`) : un
  téléphone qui y a joué n'en propose plus ni la reprise ni « Rejouer », leurs adresses ramènent à
  l'accueil, la soirée entamée se termine, le palmarès nomme encore ces jeux, de même pour Le grain
  de sable, et un ancien texte de « Changer de téléphone » se reprend.
- **La carte d'installation** (`e2e/installation.spec.ts`) : `beforeinstallprompt` simulé,
  « Installer » qui ouvre l'invite, « Plus tard » tenu 30 jours (`page.clock`), Safari d'iPhone et
  ses deux étapes, rien en affichage autonome, et la carte à 360 × 740 dans les cinq affichages.
- **« Changer de téléphone »** (`e2e/changer-de-telephone.spec.ts`) : les réglages copiés,
  l'appareil vidé, les réglages recollés redonnent joueurs, pauses et mots de la famille ; les
  thèmes de la famille de La bombe et les alibis de la famille des Complices s'ajoutent sans doublon
  à ceux de l'autre téléphone ; un alibi écrit sur un téléphone arrive sur un téléphone vierge et
  l'option des Complices le propose aussitôt ; un ancien texte, sans thèmes ni alibis, se reprend
  sans toucher à ceux du téléphone ; un texte abîmé ne change rien ;
  le volet et sa confirmation tiennent à 360 px dans les cinq affichages.
- **Les complices** (`e2e/les-complices.spec.ts`) : une victoire de chaque camp, des complices qui
  se trompent de partenaire, une carte relue, un rechargement à chaque étape sans rien révéler, une
  partie commencée avec les anciennes questions ou dans l’ancien ordre, un téléphone qui a joué à
  l’ancien quiz, et chaque écran à 360 × 740 avec de longs prénoms dans les cinq affichages.
- **Ne quittez pas** (`e2e/ne-quittez-pas.spec.ts`) : la partie en exemple et le rappel des deux
  buts, une victoire de chaque camp à 5, un mensonge, une égalité tranchée par celui qui vient de
  raccrocher, deux égalités à l’aube, un rechargement en plein appel, une partie enregistrée avec
  trois appels, le dormeur à 4, les cinq récits à 6, le répondeur à 7, et chaque écran à 360 × 740
  dans tous les affichages, l’aide avant de raccrocher prenant la même place dans les deux camps.
- **La pendule d’échecs** (`e2e/la-pendule.spec.ts`) : l'horloge de la page est arrêtée puis avancée
  par `page.clock` : une partie perdue au temps (les 10 dernières secondes en rouge, la victoire au
  classement, la revanche et « Rejouer »), un mat puis une nulle déclarés avec « Fin de partie », la
  pause et la reprise après un rechargement, et, à 360 × 740 avec de longs prénoms, la pendule qui
  tient dans l'écran, ses deux moitiés grandes et sans recouvrement, celle du haut retournée, chaque
  écran ouvert en haut sans débordement, et le pari de la table à cinq (ses écrans sont mesurés ici
  et à Échecs au dé).
- **Échec et paire** (`e2e/echec-et-paire.spec.ts`), à 360 × 740 : une partie gagnée par la paire
  (les paires lues à l'appui maintenu, « Manqué », « Touché », la revanche et « Rejouer »), une
  accusation juste puis une fausse, la reprise après un rechargement avec la pendule (temps
  décompté, prises gardées), et, avec de longs prénoms, chaque écran ouvert en haut sans
  débordement, la pendule qui ne bouge pas quand un choix s'ouvre ou que le tour passe.
- **Échecs au dé** (`e2e/echecs-au-de.spec.ts`), à 360 × 740 avec de longs prénoms : la
  configuration et ses règles, quelques tours dont un « Relancer », la pièce tirée gardée après un
  rechargement, la victoire et ses points au classement, comptés une seule fois, puis la revanche,
  chaque écran sans débordement. Avec la pendule, dans les cinq affichages et l'horloge de la page
  pilotée (`page.clock`) : le temps qui attend « Commencer », coule pendant le lancer et la
  relance, l'ajout à « Coup joué », la page rechargée qui décompte le temps et reprend en pause,
  puis la fin au temps et ses points, comptés une seule fois.
- **La taupe** (`e2e/la-taupe.spec.ts`), à 360 × 740 : la taupe qui s'échappe, démasquée avec des
  jurés qui interrogent, ou dont le camp gagne, une nulle, un rechargement à chaque étape sans rien
  révéler, et chaque écran avec de longs prénoms dans les cinq affichages.
- **La démo d'échecs** (`e2e/demo-echecs.spec.ts`) : chaque démo parcourue d'un bout à l'autre à
  360 px, au clavier aussi, et la pièce qui ne glisse pas si le téléphone demande moins d'animations.
- **« Écouter »** (`e2e/ecouter-les-regles.spec.ts`) : les règles enregistrées se lisent même sans
  voix sur le téléphone, puis s'arrêtent.
- **Le clavier** (`e2e/focus-visible.spec.ts`) : l'élément qui a le focus reste au-dessus de la barre
  du bas.
- **Les menus déroulants** (`e2e/menus-deroulants.spec.ts`) : ils gardent la police et la taille du
  site.
- **Position à l'ouverture** : dans L'intrus et La bombe, en grand texte à 360 × 740, chaque écran
  de la partie s'ouvre en haut de page, même quitté tout en bas, et ne bouge pas pendant qu'on y
  agit.
- **Les faussaires** (`e2e/les-faussaires.spec.ts`) : une partie gagnée par chaque camp, une partie
  complète à 5 et deux à 4, les faux retrouvés en comparant les télégrammes lus aux camps et aux
  confirmations, une égalité tranchée par la table, la reprise en pleine nuit sans rien révéler, le
  minuteur du débat, et chaque écran à 360 × 740 avec de longs prénoms dans les cinq affichages.
- **Les filous** (`e2e/les-filous.spec.ts`) : une partie complète avec un contrat réussi, un
  découvert et un raté, les points de chacun, une annonce et des plis corrigés, une manche
  enregistrée sans annonces, la relecture d’un contrat, un rechargement à chaque étape sans rien
  révéler, une partie d’avant les points laissée de côté, et chaque écran à 360 × 740 avec cinq
  longs prénoms dans les cinq affichages.
- **Les points** : les scénarios les lisent avec `lignesDuClassement` (`e2e/classement.ts`), qui
  ouvre la page du classement puis revient : ils prouvent ainsi que recharger ou rouvrir un écran de
  fin ne les compte pas deux fois.

Les scénarios de bout en bout acceptent deux variables d'environnement :

- `E2E_BASE_URL` pour viser un site déjà en ligne, sans lancer de serveur local :
  `E2E_BASE_URL=https://baylox.github.io/games-4real/ npm run e2e`
- `E2E_CHANNEL` pour utiliser un navigateur installé sur la machine plutôt que celui de Playwright :
  `E2E_CHANNEL=chrome npm run e2e`

`E2E_CHANNEL` vaut aussi pour `npm run hors-ligne`.

## Hors ligne

Dossier `hors-ligne/`, avec Playwright (`npm run hors-ligne`) : le build de production, servi en
statique sous `/games-4real/` comme sur GitHub Pages, est visité une fois, puis rechargé réseau
coupé : joueurs, accueil, polices, lancement et reprise d'une partie, manifeste et icônes.

`hors-ligne/securite-du-contenu.spec.ts` vérifie sur ce même build la politique de sécurité du
contenu : la page servie la porte sans faute (`fautesDeLaPolitique`), et le parcours accueil,
installation, joueurs, règles écoutées, menu déroulant et écran de partie ne déclenche aucun
événement `securitypolicyviolation` ni erreur console de CSP. `npm run verifier` contrôle aussi le
`index.html` produit par le build (`scripts/verifier-csp.ts`) : un nouveau script en ligne ajouté
par Angular, sans son empreinte dans `script-src`, le fait échouer.

## Configuration TypeScript

Les fichiers `*.test.ts` et `aides-test.ts` ont leur propre configuration TypeScript
(`tsconfig.domaine.json`) et sont exclus du build et de Vitest.
