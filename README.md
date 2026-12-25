# games-4real

**La Veillée** : mini-jeux de Noël à jouer en famille, entre adultes, autour de la table, sur un seul téléphone qu'on se passe de
main en main. Le site est entièrement statique (pas de serveur, pas de base de données) : les joueurs,
les scores, l'historique des parties, le palmarès des soirées passées et la partie en cours sont
gardés dans le `localStorage` du téléphone.

Premier jeu : **L'intrus**. Tout le monde reçoit le même mot, sauf l'intrus qui en reçoit un proche.
À chaque tour, chacun donne un indice d'un seul mot, puis la table vote pour éliminer un suspect.
Un intrus éliminé a une dernière chance : s'il dit le mot des civils, son camp gagne. Les civils gagnent
quand tous les intrus sont éliminés, les intrus dès qu'il ne reste qu'un seul civil. Les règles montrent
un bon indice, un trop précis et un trop vague, puis racontent une partie.
D'ordinaire, l'intrus ne sait pas qu'il l'est ; avec l'option « L’intrus le sait », il lit « Tu es
l’intrus » sous son mot et doit bluffer pour ne pas se faire repérer. Avec l'option « Vote secret »,
la table ne vote plus à main levée : chacun vote à son tour sur le téléphone qu'on se passe, jamais
pour soi, puis le téléphone révèle le nombre de voix de chacun et l'éliminé ; une égalité se revote
en secret entre les ex æquo. Avec l'option « Indices chronométrés », chacun a 10 secondes pour
donner son indice, compte à rebours à l'écran ; la table lit l'écran, puis lance le chrono du
premier ; le temps ne bloque rien, un dépassement s'affiche,
et « Au tour de … » passe la parole au suivant (un bip marque la fin du temps si les sons sont
activés). Avec le rôle de l'enquêteur (dès 5 joueurs, avec le vote secret), un civil tiré au sort
lit « Tu es l’enquêteur » sous son mot ; une seule fois dans la partie, devant son bulletin, il
demande au téléphone si un joueur a le mot des civils, et lui seul voit la réponse : oui pour le
dindon, non pour le joueur sans mot et les intrus. Il gagne avec les civils.
Avec le rôle du dindon, un joueur reçoit le mot des civils et cherche à se faire éliminer : s'il y
arrive, il gagne, quel que soit le camp vainqueur ; sinon, il perd.

Deuxième jeu : **La bombe**. Celui qui commence lit le thème à voix haute, sans se presser, puis
allume la mèche ; le thème reste affiché. Celui qui tient le téléphone dit un mot qui
va avec le thème, touche « Passé ! » et le donne à son voisin. La mèche brûle un temps secret, de 20 à
60 secondes, ou de 10 à 30 secondes avec la mèche courte, à choisir dans la configuration pour un
rythme plus nerveux ou quand on est peu nombreux : celui qui tient le téléphone quand la bombe explose perd la
manche, tous les autres marquent 1 point, ou 2 à la dernière manche avec l’option « Dernière
manche explosive ». Avec l’option « Demi-tour », chaque « Passé ! » peut, une fois sur cinq,
inverser le sens du passage : l’écran l’annonce et dit à qui rendre le téléphone, et chaque manche
repart dans le sens de la tablée. La table juge les mots ; en cas de doute, un mot est accepté. Si
elle le refuse, celui qui tient le téléphone le garde et en cherche un autre. Une fois « Passé ! »
touché, c’est trop tard. Quitter l’écran (téléphone verrouillé, appel, retour arrière) met la mèche
en pause. En cas d’égalité en tête entre une partie des joueurs, des manches de départage en mort subite
désignent le gagnant, sans rapporter de points ; une égalité parfaite ne se départage pas. Les thèmes sont rangés en familles à cocher (À la maison,
Nature et animaux, À table, Fêtes et Noël, Loisirs et culture, Voyages, Souvenirs, Travail et
quotidien, Jeux de lettres), pensés pour des adultes.

Troisième jeu : **Les complices**, de 4 à 10 joueurs, le contraire de L’intrus : deux joueurs se
cherchent, et les autres se font passer pour eux. Deux complices tirés en secret ont le même alibi (« au
casino »), sans savoir qui est l’autre ; chaque innocent a un alibi à lui. Le téléphone demande deux
choses (« Un bruit », « Une couleur »), chacun répond à voix haute, en un seul mot, et tout le monde a
le droit de mentir. Après une première discussion, il demande une dernière chose, plus concrète (« Un
souvenir à rapporter ») : chacun redit ses deux premiers mots, puis ajoute le nouveau. Une dernière
discussion, courte, puis chacun touche deux prénoms en secret : un complice, le sien et celui de l’autre
; un innocent, les deux qu’il soupçonne. Les complices gagnent s’ils sont plus nombreux que les
innocents à avoir trouvé la paire ; sinon, même à égalité, les innocents gagnent. Ce jeu ne rapporte
aucun point : l’écran de fin nomme les complices, puis le plus beau piège, puis ceux qui ont trouvé. Il
remplace Le complice, un quiz.

Quatrième jeu : **La pendule d’échecs**. Le téléphone sert de pendule pour une vraie partie d’échecs,
jouée sur un vrai échiquier : ton temps ne s’écoule que pendant ton tour ; s’il tombe à zéro, tu as
perdu. Deux joueurs choisis parmi les présents, chacun avec son temps (1 à 30 minutes) et un ajout
après chaque coup (aucun, 2 ou 5 secondes). Le mat, l’abandon et la nulle se déclarent avec « Fin de
partie ». Avec l’option « Armageddon », décochée par
défaut, il n’y a pas de nulle : une nulle fait gagner les noirs, et les règles conseillent
de donner plus de temps aux blancs ; quand on inverse les couleurs, avant la partie ou à la revanche,
les temps restent aux couleurs.

Cinquième jeu : **Échec et paire**. Une variante d’échecs, sur un vrai échiquier, le téléphone posé
à côté : chacun a en secret une paire (ses tours, ses fous ou ses cavaliers), et le premier qui prend
les deux pièces de la paire adverse, ou qui fait mat, gagne. On déclare ses prises avec « J’ai
pris… » avant de finir son tour ; « J’accuse », une fois par partie, rend fragile la paire adverse si
l’on a deviné juste, la sienne sinon. On n’accuse que tant que le doute est permis : deux types de pièces pris sans
« Touché », et il faut prendre les deux pièces du troisième. Une prise ou une accusation par tour, pas les deux. Avec la pendule ou sans limite de temps. L’option « Touché en silence », dans les variantes, fait taire le
« Touché » : toute prise qui ne gagne pas s’annonce « Prise notée », la paire touchée reste secrète,
et chacun peut toujours accuser et être accusé.

Sixième jeu : **Échecs au dé**. Une variante d’échecs, sur un vrai échiquier, le téléphone posé à
côté : à chaque tour, « Lancer le dé » tire une pièce (pion, cavalier, fou, tour, dame ou roi, une
chance sur six chacune) et l’on doit jouer une pièce de ce type, puis toucher « Coup joué ». Si
aucune ne peut bouger, « Relancer » tire une autre pièce, pas encore écartée ce tour-ci, autant de fois qu’il le faut. Il n’y a ni échec ni mat : on
gagne en prenant le roi adverse, déclaré avec « Fin de partie », comme l’abandon et la nulle. La
revanche inverse les couleurs.

Dans ces trois jeux d’échecs à deux, **le pari de la table** fait jouer ceux qui regardent. À trois
présents ou plus, une option cochée par défaut leur passe le téléphone avant le premier coup : en
secret, chacun parie sur le vainqueur, sur celui qui perd sa dame en premier (ou personne) et sur la
façon dont la partie finit (pas de pari sur la fin à Échecs au dé, qui ne connaît que la victoire et
la nulle). Une dame sacrifiée ou échangée compte, celle d’un pion promu non. On commente et on
chambre, sans jamais souffler un coup. À la fin, la table dit qui a perdu sa dame en premier, le
téléphone dévoile les paris et nomme le meilleur flair, qui peut défier le vainqueur. Rien ne
s’ajoute au classement.

Septième jeu : **La taupe**. Une vraie partie d’échecs à deux contre deux : dans chaque camp, on
joue un coup sur deux, et l’un des quatre joueurs, tiré en secret, est la taupe. Le téléphone sert
de pendule (5, 10 ou 15 minutes par camp) et dit à qui de jouer. À plus de quatre, les autres sont
jurés : chacun peut arrêter la pendule deux fois pour faire justifier un coup déjà joué. Le camp
battu passe en jugement : 2 minutes de débat, puis les vainqueurs et les jurés votent en secret
contre l’un des deux battus. Si la taupe a plus de voix que son partenaire, tous les autres gagnent ;
sinon, elle gagne seule. Si son camp gagne aux échecs, seul son partenaire gagne ; une nulle ne fait
gagner personne. Le jeu ne rapporte aucun point : il n’entre ni au classement ni dans l’historique.

Huitième jeu : **Les faussaires**. De 4 à 10 joueurs. À partir de 6, deux faussaires qui se connaissent, et trois
nuits au plus. La nuit, chacun lit en secret son camp et un télégramme (« Paul est honnête »), qui peut
être faux sans qu’il le sache, puis touche le prénom de celui à qui il fait le plus confiance : c’est ainsi
qu’un faussaire truque le télégramme suivant de l’honnête qu’il touche. Le second des deux faussaires lit sur
sa carte qui le premier a déjà truqué. Une carte secrète confirme ensuite
à chacun l’effet de son choix. Le matin, le téléphone annonce si un honnête a lu un faux, ou « un ou
deux ». Le jour, chacun raconte son télégramme et passe la parole, la table débat, puis
vote en secret ; le camp du joueur désigné est révélé, et personne n’est éliminé. Les honnêtes gagnent
en démasquant les deux faussaires, les faussaires à la seconde erreur. À 5, les règles sont les mêmes,
mais la table vote en montrant du doigt, sans faire tourner le téléphone. À 4, un seul faussaire se
cache : deux nuits, deux débats, puis une seule accusation. Comme La taupe, ce jeu ne rapporte aucun point : l’écran de fin
raconte qui a truqué quoi.

Neuvième jeu : **Les filous**. De 3 à 5 joueurs, un vrai jeu de cartes et six plis par manche, sans
atout. Chacun garde en secret un contrat parmi deux, tirés d’une liste de six que tous connaissent,
puis en annonce un à voix haute, vrai ou faux ; un toucher sur le téléphone, au milieu de la table, note
l’annonce, qui se relit ensuite jusqu’à la révélation. Qui ramasse un pli touche son prénom sur le
téléphone. À la fin, chacun accuse en secret un seul joueur d’un contrat, rempli ou raté. Un contrat
rempli rapporte 1 point, même deviné ; 1 de plus si personne ne l’a deviné, et 1 de plus si l’annonce
était vraie. Une accusation juste rapporte 1 point, et être accusé à tort 1 point, une seule fois par
manche. Le premier à 7 points, seul en tête, gagne (10 pour une partie longue). Ces
points ne sortent pas de la partie : rien pour la soirée. Les règles montrent un pli carte par carte et
expliquent les six contrats un par un, pour qui n’a jamais joué à un jeu de plis.

Dixième jeu : **Ne quittez pas**, de 4 à 8 joueurs, réglé d’abord pour 5. Chacun lit son camp une seule
fois, en secret : honnête, ou voleur ; les voleurs se connaissent (deux voleurs jusqu’à 6 joueurs,
trois à 7 et 8). Puis le téléphone sonne : c’est un témoin, joué par l’écran, qui sait qui est voleur et
donne des indices. Trois appels, quatre à 5 joueurs et cinq à 6, où un voleur au
moins décroche donc toujours. Le sort désigne le premier, et la table choisit les suivants en pointant du
doigt ; en cas d’égalité, la personne qui vient de raccrocher choisit à voix haute. Avant ce choix, quelqu’un
qui n’a pas décroché lui pose une question : l’écran en propose qui l’obligent à prendre parti. Celui qui décroche répond à voix haute à des questions que lui seul voit, et lit un
indice toujours vrai sur deux autres personnes : même camp, ou camps opposés. Il raccroche et raconte. Un
honnête dit toujours vrai, un voleur peut mentir, et un voleur qui décroche vole un tableau. À l’aube, le
téléphone dit combien de tableaux ont disparu : autant de voleurs à trouver parmi ceux qui ont décroché,
que l’écran nomme.
Un seul honnête accusé, et les voleurs gagnent. À 4, un cinquième client dort : il a un camp, mais ne décroche
pas. L’écran de fin rejoue la nuit, questions comprises. Ce jeu ne rapporte aucun point.

Seule la partie compte : l’écran de fin dit qui gagne et ce qui s’est passé, sans classement. Les
points ne s’y affichent que dans le jeu où ils désignent le gagnant (La bombe). Pour les familles qui veulent quand même compter, les points de
toutes les parties s’additionnent en silence (une victoire aux échecs à deux en vaut 3, une nulle
rien ; à L’intrus, 2 par civil gagnant, 6 par intrus ou dindon gagnant, 8 pour le joueur sans mot) :
le lien « Le classement de la soirée », en bas de l’accueil, mène à la page qui les montre, puis au
podium, au gage du dernier, à « Nouvelle soirée » et au palmarès.

L’accueil range les jeux par envie et par matériel, dans cet ordre : « Qui ment ? » (L’intrus, Les
faussaires, Les complices, Ne quittez pas), « Avec un jeu de cartes » (Les filous), « Vite joué »
(La bombe), puis « Avec un échiquier » (La taupe, Échec et paire, Échecs au dé, La
pendule d’échecs). Chaque jeu a son dessin (`src/app/accueil/icone-jeu/`), et l’accueil dit s’il
manque des joueurs ou s’ils sont trop. Chaque jeu porte sa `famille` dans le registre ;
les intitulés et l’ordre des groupes vivent dans `src/app/games/groupes.ts`.

Sous la tablée, « On joue à quoi ? » propose un seul jeu, et « Un autre » en change. Le tirage
(`src/app/accueil/choix/choix.ts`) ne regarde que le nombre de joueurs présents et le matériel coché,
un jeu de cartes ou un échiquier, retenu sur l’appareil. Un duel d’échecs n’est proposé qu’à deux. Le
dernier jeu joué et les jeux écartés ne reviennent qu’une fois les autres passés.

## Prérequis

- Node.js 22.12 ou plus récent (la version de référence est dans `.nvmrc` : `nvm use`)
- npm

## Démarrage

```bash
npm install
npm start
# puis ouvrir http://localhost:4200
```

## Scripts

| Script                       | Rôle                                                                         |
| ---------------------------- | ---------------------------------------------------------------------------- |
| `npm start`                  | Serveur de développement sur http://localhost:4200                           |
| `npm run build`              | Build de production dans `dist/games-4real/browser`                          |
| `npm test`                   | Tous les tests unitaires : domaine puis composants                           |
| `npm run test:domaine`       | Tests du TypeScript pur avec `node:test` (rapides, sans navigateur)          |
| `npm run test:domaine:watch` | Les mêmes, relancés à chaque modification                                    |
| `npm run test:composants`    | Tests des composants Angular avec Vitest et jsdom                            |
| `npm run e2e`                | Scénarios Playwright sur un téléphone simulé (lance le serveur de dev)       |
| `npm run hors-ligne`         | Build de production servi sous `/games-4real/`, puis rechargé sans réseau    |
| `npm run lint`               | ESLint : TypeScript, templates (accessibilité) et règles d'architecture      |
| `npm run lint:fix`           | ESLint avec corrections automatiques                                         |
| `npm run format`             | Formate tout le code avec Prettier                                           |
| `npm run format:check`       | Vérifie le formatage sans rien modifier                                      |
| `npm run typecheck`          | Contrôle de types de l'application, des tests, du code pur et des e2e        |
| `npm run verifier`           | Tout ce que fait la CI, dans l'ordre : la commande à lancer avant de pousser |

Les scénarios de bout en bout acceptent deux variables d'environnement :

- `E2E_BASE_URL` pour viser un site déjà en ligne, sans lancer de serveur local :
  `E2E_BASE_URL=https://baylox.github.io/games-4real/ npm run e2e`
- `E2E_CHANNEL` pour utiliser un navigateur installé sur la machine plutôt que celui de Playwright :
  `E2E_CHANNEL=chrome npm run e2e`

`E2E_CHANNEL` vaut aussi pour `npm run hors-ligne`.

## Architecture

```
src/app/
  core/                 état transverse
    stockage/           lecture et écriture JSON tolérantes (localStorage ou mémoire)
    joueurs/            liste des prénoms, joueurs en pause, qui commence : règles pures + JoueursService
    scores/             cumul et classement : règles pures + ScoresService
    historique/         parties terminées et titres de la soirée : règles pures + HistoriqueService
    palmares/           soirées archivées (au plus 30, relues soirée par soirée) et tableau des
                        victoires : règles pures + PalmaresService, qui date l'archive avec HORLOGE
    preferences/        réglages mémorisés (affichage du mot, sons, vibrations, confort de lecture) : règles pures + services
    voix/               lecture des règles à voix haute, sans réseau : phrases enregistrées dans
                        `public/voix/`, sinon la voix française du téléphone
    veille/             l'écran reste allumé sur toute route `/<jeu>/partie` : règle pure, branchée une
                        seule fois dans AppComponent (Screen Wake Lock, sans effet s'il manque)
    vibration/          fait vibrer le téléphone, sans effet s'il ne sait pas vibrer
    son/                sons décrits note par note (pur) et joués par Web Audio, sans fichier audio
    installation/       faut-il proposer d'installer l'appli, et comment : règle pure + InstallationService,
                        branché dans AppComponent, qui écoute `beforeinstallprompt` et `appinstalled`
    partage/            feuille de partage de l'appareil ou presse-papiers : règles pures + PartageService
    toucher/            anti double toucher : ignorer un doigt qui retombe sur l'écran suivant (pur)
    transfert/          texte des réglages à emporter sur un autre téléphone : encodage, décodage et
                        validation purs + TransfertService ; les mots de la famille passent par le
                        jeton MOTS_A_EMPORTER, que L'intrus fournit
  shared/ui/            composants de présentation : carte, modale, classement et son partage,
                        titres de la soirée, tablée, règles du jeu (but, étapes, détails repliés)
                        et « Voir une démo » (demo-echecs/) : un échiquier parcouru pas à pas, nourri par
                        le `ui/demo.ts` de chacun des quatre jeux d'échecs, La pendule d’échecs
                        comprise ; un arbitre, dans les tests, vérifie que chaque coup montré est
                        légal. Une démo peut donner le temps de chaque camp (`temps`) : il s'affiche
                        près des prénoms, celui qui s'écoule mis en avant, l'alerte doublée d'un signe
  shared/paris/         le pari de la table, commun à La pendule d’échecs, Échec et paire et Échecs au
                        dé : règles pures (paris.ts), enregistrement (paris-du-jeu.ts), option, prise
                        des paris et bilan à glisser dans l'écran de fin
  accueil/              liste des jeux par groupes, joueurs, « On joue à quoi ? », reprise de partie, carte
                        d'installation, et un lien discret vers le classement s'il y a de quoi
  soiree/               page du classement de la soirée (#/soiree) : points, partage, titres, remise à
                        zéro, et liens vers le podium et le palmarès
  podium/               fin de soirée : répartition des joueurs sur les marches (pure), écran du podium
                        et gage du dernier : tirage pur (gage.ts), gages dans data/gages.json ;
                        « Nouvelle soirée » archive la soirée au palmarès avant la remise à zéro
  palmares/             écran du palmarès (#/palmares, lien depuis la page du classement dès qu'une
                        soirée est archivée) : soirées passées et leur podium, victoires par prénom
  joueurs/              ajout, renommage, ordre, pause et retrait des joueurs ; tirage au sort de
                        qui commence (la tablée tourne, l'ordre reste) ; volet « Changer de téléphone »
  games/
    registre.ts         les jeux proposés à l'accueil, leur famille et leurs routes ; le nom des jeux
                        retirés, que les soirées archivées citent encore
    groupes.ts          groupes de l'accueil (« Qui ment ? », « Avec un jeu de cartes »…)
                        et leur ordre, pur
    intrus/
      domaine/          règles du jeu, TypeScript pur
      data/             paires de mots (paires.json)
      session/          déroulé d'une partie (machine à états), TypeScript pur
      ui/               écrans Angular et SessionIntrusStore
    les-faussaires/
      domaine/          tirage des camps, télégrammes et faux de chaque nuit, votes, égalité, vainqueur : TypeScript pur
      session/          déroulé d'une partie (machine à états), TypeScript pur
      ui/               écrans Angular et SessionFaussairesStore
    les-filous/
      domaine/          les six contrats et ce qui les remplit, offres, verdicts, points de la partie : TypeScript pur
      session/          déroulé d'une partie (machine à états), TypeScript pur
      ui/               écrans Angular et SessionFilousStore ; un pictogramme par contrat (pictogramme/)
    la-bombe/
      domaine/          mèche secrète, passage du téléphone, tirage des thèmes, points : TypeScript pur
      data/             thèmes (themes.json)
      session/          déroulé d'une partie (machine à états), TypeScript pur
      ui/               écrans Angular et SessionBombeStore
    les-complices/
      domaine/          tirage des complices et des alibis, verdict, meilleurs bluffs : TypeScript pur
      data/             alibis (alibis.json) et questions posées à la table (questions.json)
      session/          déroulé d'une partie (machine à états), TypeScript pur
      ui/               écrans Angular et SessionComplicesStore
    ne-quittez-pas/
      domaine/          partage selon la tablée, voleurs, indices toujours vrais (`Tuyau` dans le code), verdict : TypeScript pur
      data/             questions de l’informateur, réactions et petits jeux (informateur.json)
      session/          déroulé d'une partie (machine à états), TypeScript pur
      ui/               écrans Angular et SessionNuitStore
    la-pendule/
      domaine/          temps proposés, affichage de la pendule, 10 dernières secondes, points, et
                        l'horloge à deux temps (horloge.ts) : TypeScript pur, partagé avec Échec et paire
      session/          déroulé d'une partie (machine à états), TypeScript pur
      ui/               écrans Angular et SessionPenduleStore ; la pendule à deux moitiés
                        (pendule/), le choix de « Fin de partie » (declaration/) et les bips
                        (bips.ts) servent aussi à Échec et paire ; la démo (demo.ts) rejoue la
                        vraie session, geste après geste, pour afficher les temps de la pendule
    echec-et-paire/
      domaine/          tirage des paires, prises déclarées, accusations (duel.ts), configuration : TypeScript pur
      session/          déroulé d'une partie (machine à états), avec ou sans la pendule, TypeScript pur
      ui/               écrans Angular et SessionPaireStore
    echecs-au-de/
      domaine/          le dé des pièces (hasard injecté), anti double toucher, points, configuration : TypeScript pur
      session/          déroulé d'une partie (machine à états) : trait, pièce tirée, tours joués, TypeScript pur
      ui/               écrans Angular et SessionEchecsAuDeStore ; reprend le choix de « Fin de
                        partie » de La pendule d'échecs (la-pendule/ui/declaration/), sans copie
    la-taupe/
      domaine/          camps, tirage de la taupe et des places, votants, verdict, configuration : TypeScript pur
      session/          déroulé d'une partie (machine à états) : rôles, pendule des camps, questions
                        des jurés, jugement et votes, TypeScript pur
      ui/               écrans Angular et SessionTaupeStore ; reprend la pendule, « Fin de partie » et
                        les bips de La pendule d'échecs, sans copie
```

Règle de dépendance : `domaine` ne dépend de rien, `session` dépend de `domaine`, l'interface
dépend de `session`. Le domaine, la session et les modules purs de `core` n'importent jamais
Angular : ESLint le refuse (`no-restricted-imports`). Dans `core`, seuls les fichiers
`*.service.ts` et `*.token.ts` sont des enveloppes Angular : de fines couches de signaux autour
des fonctions pures.

`core` ne connaît aucun jeu : il n'importe jamais `src/app/games/`, et ESLint le refuse aussi
(`no-restricted-imports`). Quand le cœur de l'application a besoin d'un jeu, il définit
l'abstraction (une interface et son jeton) et le jeu la fournit dans `app.config.ts`. Ainsi, le
volet « Changer de téléphone » emporte les mots de la famille par l'interface `MotsAEmporter` et
le jeton `MOTS_A_EMPORTER` (`core/transfert/`), fournis par le `MotsFamilleService` de L'intrus
(`fournirMotsFamilleAuTransfert()`). Ce service ne tire pas les mots du jeu : seule la route de
L'intrus les charge.

La session de L'intrus est une suite d'états sérialisables (`distribution`, `indices`, `vote`,
`revelation`, `devinette`, `fin`). Chaque action est une fonction pure `(session, …) => session`
qui lève une `ErreurSession` (ou une `ErreurJeu` du domaine) si elle est interdite à ce moment.
Le `SessionIntrusStore`, fourni sur la route du jeu, applique ces transitions, enregistre la
session après chacune d'elles et, en fin de partie, ajoute les points au classement (jamais
montré sur l'écran de fin) et la partie à l'historique de la soirée : une partie reprend telle quelle après un rechargement de la page.
Un signal discret marque le passage à l'écran de fin, une seule fois : réafficher une partie déjà finie ne
le rejoue pas. La session retient l'instant d'arrivée de chaque écran (`arriveeEcran`) : « Joueur
suivant », « Passer aux indices », « Passer au vote », « Continuer » et la fin de la devinette sont
ignorés s'ils suivent cette arrivée de moins d'une demi-seconde, pour qu'un double toucher ne saute
pas l'écran des indices.

La devinette ne s'écrit pas : l'éliminé dit son mot à voix haute, touche « J'ai dit mon mot » (la
session retient `reponseDite`, sans retour possible, même après un rechargement), et seulement alors
le téléphone montre le mot des civils. Si la partie finit quelle que soit la réponse, toute la table
le voit et tranche ; sinon (`motMontrableATous`, `domaine/devinette.ts`), seul l'éliminé le vérifie,
par un appui, puisqu'un autre joueur aura peut-être à le deviner à son tour.

La session de La bombe suit le même principe, avec les états `passage` (« Passe le téléphone
à … »), `theme` (le thème à lire à voix haute, rien ne brûle encore), `meche`, `explosion` et `fin`. L'heure de l'explosion est tirée quand on allume la mèche,
dans les bornes de la mèche choisie, et gardée dans la session : après un rechargement la manche reprend, et si l'heure est passée la
bombe a explosé dans les mains du joueur en cours. Quand l'écran de la partie est quitté pendant
la mèche (page cachée, `pagehide`, retour arrière), la session garde le temps restant à la place
de l'heure, et la mèche repart avec ce temps au retour ; une page fermée sans événement de sortie
retombe sur l'heure enregistrée. Le champ facultatif `departage` garde les perdants des manches de
départage entre ex æquo ; une session enregistrée sans lui se relit comme avant. Cette heure ne quitte jamais la session : la
vue donnée aux écrans (`ui/vue-partie.ts`) ne contient aucune donnée de temps, et l'étincelle de
la mèche tourne en boucle à durée fixe. Chaque geste de la zone du pouce est ignoré s'il suit le
précédent de moins d'une demi-seconde, pour qu'un double toucher ne saute pas un joueur.

La session des Complices passe par les états `cartes` (chacun lit la sienne), `question` (deux fois),
`debat`, `question` (le dernier mot), `debat`, `vote`, `depouillement` et `fin` ; seul le premier débat
porte `resteUnMot`, si bien qu'une partie enregistrée au débat dans l'ancien ordre mène au vote.
`relecture` interrompt la discussion pour rouvrir une seule carte, puis revient où la table en était. La vue donnée aux écrans (`ui/vue-partie.ts`) ne contient,
avant la fin, que la carte de celui qui tient le téléphone. Au vote, complices et innocents ont le même
écran, la même consigne et la même liste, votant compris ; le téléphone ne refuse aucun choix, car un
refus trahirait un camp. Le prénom d’un joueur passe toujours par `app-prenom`, qui l’accompagne de sa
couleur, et une carte ouverte ne se referme pas toute seule. Rien ne va au classement ni à l’historique.

La session de Ne quittez pas passe par les états `cartes`, `annonce`, puis `sonnerie`, `appel` (cinq
écrans) et `recit` pour chaque appel, avec `debat` et `designation` entre deux (`repondeur` à 7 et 8),
enfin `aube`, `compte`, `accusation`, `accuses`, `nuit` (la nuit rejouée appel par appel) et `fin` ;
`relecture` rouvre une carte pendant un débat. Les deux camps voient les mêmes écrans d’appel, dans le même
ordre, sans aucun temps limité. Un appel interrompu (rechargement, page en arrière-plan) revient couvert :
l’indice attend « Reprendre l’appel ». Avant de raccrocher, une phrase rappelle à chacun ce qu’il a le
droit de dire (`aideDuRecit`) : celles des deux camps ont la même longueur et la même place, en « Lecture
facile » aussi, pour ne pas se distinguer de loin. Un indice ne reprend jamais une paire déjà racontée, et
personne ne peut la redire : un doublon ne trahit donc personne. Le nombre d’appels d’une partie est celui
de ses `fiches` : une partie enregistrée à 5 avec trois appels, ou à 6 avec quatre, se termine ainsi. La
vue (`ui/vue-partie.ts`) ne contient aucun camp avant que la nuit soit rejouée, sauf pour celui qui tient
le téléphone, sur sa carte et dans cette phrase. L’appel se joue à l’écran, pas à
l’oreille : une page web ne choisit pas l’écouteur du téléphone.

La session de La pendule d’échecs passe par les états `pret` (avant « Commencer »), `tour` (le
temps du joueur au trait s'écoule), `pause` et `fin` (temps tombé, mat ou abandon, nulle). Elle
garde les temps restants, le joueur au trait et l'instant où son tour a commencé, lu sur les deux
horloges injectées : `HORLOGE_MONOTONE` (`core/horloge-monotone.token.ts`,
`performance.now()`) mesure le temps dans la page, `HORLOGE` (l'heure murale)
sert seule après un rechargement. Un tour trouvé en cours à la création du store (page rechargée,
écran quitté puis repris) est décompté à l'heure murale, et la partie revient en pause en le disant ;
si le temps est tombé entre-temps, la partie est perdue au temps. La pendule se redessine au dixième
tant qu'un temps s'écoule (`RAFRAICHISSEMENT_EN_MS`), et sa minuterie s'arrête en pause. Toucher la
moitié de celui dont ce n'est pas le tour ne fait rien : il n'y a pas d'anti-rebond, mais un double
toucher ne rend pas le tour. L'écran reste allumé par `VeilleService` (Screen Wake Lock), redemandé
au retour sur la page, sans rien afficher de plus sur un appareil qui ne le connaît pas.

Le pari de la table s’enregistre à côté de la session, sous `<jeu>:paris`, jamais dedans : une partie
enregistrée avant lui se reprend telle quelle, et des paris illisibles ou pris sur un autre duel sont
oubliés sans toucher à la partie. Le store du jeu ouvre les paris au lancement et à la revanche ; tant
qu’il en manque un, l’écran de partie montre la prise des paris.

La session d’Échec et paire reprend celle de La pendule d’échecs et ses horloges
(`la-pendule/domaine/horloge.ts`, sans copie) : `decouverte` (« Passe le téléphone à … », puis la
paire à l'appui maintenu, les blancs d'abord), `pret`, `tour`, `pause` et `fin` (paire prise, temps
tombé, mat ou abandon, nulle). Elle garde les paires tirées avec `ALEA`, les prises déclarées par type
(deux au plus), les accusations restantes, les paires fragiles et la dernière annonce, effacée quand le
trait revient à son auteur. Sans la pendule, aucun temps ne compte et un rechargement ne change rien ;
avec, mêmes règles que La pendule d’échecs. La vue donnée aux écrans (`ui/vue-partie.ts`) ne nomme
une paire qu'à celui qui la découvre, une fois touchée (connue de tous), et à la fin. L'écran de
partie est la pendule partagée (`la-pendule/ui/pendule/`), à laquelle le jeu ajoute, sous chaque
moitié et tourné avec elle, l'état de la paire, l'annonce et, au joueur au trait seulement, « J’ai
pris… » et « J’accuse ». Ces actions ont la même hauteur sur les deux moitiés et dans chaque état :
passer le tour ou ouvrir un choix ne déplace rien sous le doigt, et la rangée sous le pouce ne
déclare jamais rien.

La session d’Échecs au dé n'a que deux états : `tour` (le joueur au trait, la pièce tirée avec
`ALEA` et l'heure du lancer, ou rien avant « Lancer le dé ») et `fin` (vainqueur ou nulle). Elle
compte les tours joués. Un second lancer dans le même tour est ignoré, comme « Coup joué » et
« Relancer » sans lancer, ou moins d'une demi-seconde après lui : un double toucher ne fait
pas sauter un tour. La pièce tirée est enregistrée aussitôt, relance comprise : recharger la page ne la retire pas.
« Relancer » tire une autre pièce que celles déclarées bloquées pendant ce tour, sans passer le trait :
l'étape garde la liste des pièces écartées (`ecartees`), vidée à « Coup joué ». Cinq pièces écartées
donnent d'office la sixième. Une partie enregistrée sans cette liste se reprend sans pièce écartée.

La session de La taupe passe par les états `roles`, `pret`, `tour`, `pause`, `question` (un juré
interroge, pendule arrêtée), `jugement` (le débat, compté à l'heure murale), `vote`, `depouillement`
(tout est joué, rien n'est révélé) et `fin`. Une nulle va droit au `depouillement`. Les quatre
premiers prénoms de la configuration sont à l'échiquier, dans l'ordre de jeu (blancs, noirs, blancs,
noirs), les suivants sont jurés ; le nombre de coups joués suffit à dire à qui de jouer. La session
compte le temps pris par chacun, montré au jugement. Le jugement suit toute défaite, que la taupe
soit ou non chez les battus : la vue donnée aux écrans (`ui/vue-partie.ts`) est la même, quelle que
soit la taupe, jusqu'à la révélation, sauf pour celui qui lit son rôle (vérifié par
`vue-partie.test.ts`). Taupe ou non, l'écran du rôle a la même mise en page, les mêmes gestes et la
même vibration. Une fin déclarée par erreur s'annule tant qu'on n'a pas voté. La pendule se reprend
après un rechargement comme à La pendule d’échecs.

La session des Faussaires passe par les états `nuit` (lire, dire à qui l'on se fie, puis lire la
confirmation, sauf la dernière nuit), `debat`,
`vote`, `depouillement` ou `egalite`, `revelation` et `fin`. Les télégrammes d'une nuit sont tirés à son
début et gardés dans la session, avec leurs auteurs : un rechargement ne les change pas. La vue donnée
aux écrans (`ui/vue-partie.ts`) ne dit jamais, avant la fin, quel télégramme est faux. Hors de la carte
à maintenir, un honnête et un faussaire ont le même écran, et la carte a la même hauteur pour les deux :
garder cette règle dans tout changement. L'annonce du matin (`fauxAnnonces`, `domaine/nuit.ts`) ne se
déduit que de ce que toute la table sait déjà, et doit rester vraie : si un faussaire touche son
complice, un honnête tiré au sort est truqué à sa place (`victimeDe`), et la confirmation le lui dit. Le
second faussaire de la nuit lit sous son télégramme qui le premier a déjà truqué (`dejaTruque`), dans une
phrase aussi longue que celle des autres : les deux peuvent ainsi se répartir les victimes. Un
faussaire démasqué le jour même perd son dernier truquage. Un lecteur ne lit jamais deux télégrammes sur
la même personne, tant qu'il en reste une autre. La chance d'avoir un ou deux faux la première nuit dépend du
nombre de joueurs (`CHANCE_D_UN_SEUL_FAUX`, `domaine/nuit.ts`) : elle vient de simulations décrites
dans l'issue du jeu et équilibre les deux camps. Ce qui change avec la taille de la table tient dans
`formatDe` (`domaine/format.ts`) : nombre de faussaires, de nuits, d'erreurs permises, moment de
l'accusation et façon de voter. À 4 et à 5, l'état `designation` remplace `vote`, `depouillement` et
`egalite` : la table touche une fois le joueur le plus montré du doigt. À 4, le premier débat mène droit
à la seconde nuit. Les règles et l'exemple affichés (`reglesDuJeu`, `exempleDePartie`) ne disent que ce
qui vaut pour les joueurs présents. Ne pas changer ces réglages sans refaire les simulations, décrites
dans la PR qui a ajouté les petites tables.

La session des Filous passe, à chaque manche, par les états `donne`, `choix` (chacun garde un de ses deux
contrats), `annonces` (un toucher par joueur, puis la table relit et corrige), `plis`, `compte` (la table
vérifie et corrige), `debat`, `accusation`, `soupcons` puis `revelation` (un joueur à la fois, le plus accusé en dernier) et `bilan`, puis `fin`.
La vue donnée aux écrans (`ui/vue-partie.ts`) ne contient aucun contrat choisi avant la révélation ; à
l’accusation, l’écran propose les six contrats à tous, sans dire lesquels sont remplis. Ces contrats se
recoupent exprès, pour que le compte des plis ne trahisse personne : ne changer ni un contrat, ni les
points (`domaine/verdict.ts`), ni l’objectif sans refaire les simulations décrites dans l’issue du jeu
(#327) et dans la PR qui a ajouté les points. Une partie enregistrée avant ces points (`version: 1`) est
ignorée. Une manche enregistrée sans annonces notées (`annonces` absent) se finit avec l’ancien décompte,
2 points par contrat réussi et rien pour un découvert ; la manche suivante les note. Ce jeu suit des règles de lecture
facile : une idée par écran, phrases courtes (`libelles.test.ts` les mesure), rien à écrire, aucun
temps limité, un nom et un pictogramme par contrat, une couleur à côté de chaque prénom.

Les sons (`core/son/`) sont fabriqués par le navigateur : `sons.ts` décrit chaque son note par note
(forme d'onde, hauteur, durée, volume) et `SonService` les joue avec Web Audio. Aucun fichier audio
n'est téléchargé, le mode hors ligne n'est donc pas concerné. Le contexte audio n'est ouvert qu'au
premier geste du joueur, et sans Web Audio la partie se joue en silence. Le tic-tac de La bombe bat
à période fixe (`PERIODE_DU_TIC_TAC_EN_MS`), sans rien connaître de l'heure de l'explosion.

## Démarche de test

Les tests sont écrits avant le code. Ce qui peut être du TypeScript pur l'est, pour être testé vite
et sans navigateur :

- **`*.test.ts` avec `node:test`** (`npm run test:domaine`) : règles du jeu, déroulé de la session
  (transitions autorisées et interdites, mot visible seulement par son propriétaire, historique des
  paires, sérialisation), stockage tolérant, joueurs, scores, libellés. Le hasard est toujours
  injecté (`alea`) : les tests rejouent des centaines de graines. L'heure l'est aussi (`horloge`),
  pour le minuteur de discussion.
  Ils couvrent aussi `scripts/e2e-cibles.ts`, qui choisit les scénarios e2e d'une pull request.
- **`*.spec.ts` avec Vitest** (`npm run test:composants`) : peu de tests, centrés sur ce qui
  gâcherait une partie. Le mot n'existe dans le DOM que pendant l'appui (ou, en mode toucher, entre
  deux touchers, et disparaît au passage du téléphone), « Joueur suivant » reste
  désactivé tant qu'on n'a pas vu son mot, un civil et un intrus voient le même écran hormis le mot,
  le vote ne propose que les joueurs en jeu et demande confirmation, l'écran de fin donne le vainqueur
  et les mots, sans classement, un doublon de prénom est refusé avec le bon message.
- **`e2e/` avec Playwright** (`npm run e2e`) : une partie complète à 5 joueurs dans un téléphone
  simulé, en lisant les mots affichés pour savoir qui est l'intrus, une partie où le dindon se fait
  éliminer, une partie où les inséparables sortent ensemble, puis la reprise d'une partie après
  rechargement. Sur un téléphone de 360 px de large : les prénoms, le confort de lecture et les
  mots de la famille (écrire une paire, la cocher, la jouer), et le podium, où chaque gage du
  dernier doit tenir dans sa carte, en gros et bien contrasté. Le palmarès (`e2e/palmares.spec.ts`) :
  deux soirées terminées jusqu'à « Nouvelle soirée », à des dates fixées par `page.clock`, puis lues
  au palmarès avec de longs prénoms, en affichage habituel, grand texte et fort contraste. Les
  écrans des jeux, les joueurs et l'installation se vérifient aussi en lecture facile, seule et avec
  le grand texte (`AFFICHAGES`, `e2e/confort.ts`). Pour La bombe
  (`e2e/la-bombe.spec.ts`), l'horloge de la page est pilotée par `page.clock` : une partie
  complète de 3 manches à 3 joueurs jusqu'au gagnant, des manches jouées avec la seule famille
  « Pour les petits » (choix gardé après rechargement, lancement bloqué sans famille), la reprise après rechargement, la
  mèche en pause quand l'écran est quitté, le départage des ex æquo, un écran de mèche qui ne change pas d'un caractère tant que
  la bombe n'a pas explosé, les sons demandés au navigateur (un battement par seconde, rien quand
  le réglage « Sons » est coupé, rien avant un premier geste), et tous les écrans à 360 px avec de longs prénoms et les plus longs
  thèmes, en affichage habituel, grand texte et fort contraste. L'ancienne adresse de De 1 à 10, jeu retiré, ramène à l'accueil,
  qui range les jeux par groupes, dans l'ordre, et propose un jeu à la tablée (`e2e/accueil.spec.ts`). Pour La guirlande et Le chrono à
  l’aveugle, retirés eux aussi (`e2e/jeux-retires.spec.ts`) : un téléphone qui y a joué n'en propose plus
  ni la reprise ni « Rejouer », leurs adresses ramènent à l'accueil, la soirée entamée se termine, le
  palmarès nomme encore ces jeux, de même pour Le grain de sable, et un ancien texte de « Changer de téléphone » se reprend. La carte d'installation (`e2e/installation.spec.ts`) : `beforeinstallprompt`
  simulé, « Installer » qui ouvre l'invite, « Plus tard » tenu 30 jours (`page.clock`), Safari d'iPhone
  et ses deux étapes, rien en affichage autonome, et la carte à 360 × 740 dans les trois affichages. « Changer de téléphone » (`e2e/changer-de-telephone.spec.ts`) : les réglages
  copiés, l'appareil vidé, les réglages recollés redonnent joueurs, pauses et mots de la famille ; un
  texte abîmé ne change rien ; le volet et sa confirmation tiennent à 360 px dans les trois affichages. Pour Les complices (`e2e/les-complices.spec.ts`) :
  une victoire de chaque camp, des complices qui se trompent de partenaire, une carte relue, un rechargement
  à chaque étape sans rien révéler, une partie commencée avec les anciennes questions ou dans
  l’ancien ordre, un téléphone qui a joué à l’ancien quiz, et chaque écran à 360 × 740 avec de longs prénoms dans les trois affichages.
  Pour Ne quittez pas (`e2e/ne-quittez-pas.spec.ts`) :
  la partie en exemple et le rappel des deux buts, une victoire de chaque camp à 5, un mensonge, une égalité tranchée par celui qui vient de raccrocher, deux
  égalités à l’aube, un rechargement en plein appel, une partie enregistrée avec trois appels, le dormeur à
  4, les cinq récits à 6, le répondeur à 7, et chaque écran à 360 × 740 dans tous les affichages, l’aide
  avant de raccrocher prenant la même place dans les deux camps. Pour La pendule d’échecs
  (`e2e/la-pendule.spec.ts`), l'horloge de la page est arrêtée puis avancée par `page.clock` : une
  partie perdue au temps (les 10 dernières secondes en rouge, la victoire au classement, la revanche
  et « Rejouer »), un mat puis une nulle déclarés avec « Fin de partie », la pause et la reprise après
  un rechargement, et, à 360 × 740 avec de longs prénoms, la pendule qui tient dans l'écran, ses deux
  moitiés grandes et sans recouvrement, celle du haut retournée, chaque écran ouvert en haut sans
  débordement, et le pari de la table à cinq (ses écrans sont mesurés ici et à Échecs au dé).
  « Voir une démo » (`e2e/demo-echecs.spec.ts`) : les quatre démos d'échecs parcourues d'un bout à
  l'autre à 360 × 740 dans les cinq affichages (échiquier, boutons et début du texte visibles
  ensemble, rien sous « Lancer la partie », « Suivant » qui ne bouge pas), le clavier, la pièce qui
  ne glisse pas avec `prefers-reduced-motion`, et, pour La pendule d’échecs, le temps de chacun
  près de son prénom, celui qui s'écoule et l'alerte des 10 dernières secondes.
  Pour Échec et paire (`e2e/echec-et-paire.spec.ts`), à 360 × 740 : une partie gagnée par
  la paire (les paires lues à l'appui maintenu, « Manqué », « Touché », la revanche et « Rejouer »), une
  accusation juste puis une fausse, la reprise après un rechargement avec la pendule (temps décompté,
  prises gardées), et, avec de longs prénoms, chaque écran ouvert en haut sans débordement, la pendule
  qui ne bouge pas quand un choix s'ouvre ou que le tour passe. Pour Échecs au dé
  (`e2e/echecs-au-de.spec.ts`), à 360 × 740 avec de longs prénoms : la configuration et ses règles,
  quelques tours dont un « Relancer », la pièce tirée gardée après un rechargement, la
  victoire et ses points au classement, comptés une seule fois, puis la revanche, chaque écran sans
  débordement. Pour La taupe (`e2e/la-taupe.spec.ts`), à 360 × 740 : la taupe qui s'échappe, démasquée
  avec des jurés qui interrogent, ou dont le camp gagne, une nulle, un rechargement à chaque étape
  sans rien révéler, et chaque écran avec de longs prénoms dans les trois affichages. Dans L'intrus et
  La bombe, en grand texte à 360 × 740, chaque écran de la partie s'ouvre en haut de page, même
  quitté tout en bas, et ne bouge pas pendant qu'on y agit.
  Pour Les faussaires (`e2e/les-faussaires.spec.ts`) : une partie gagnée par chaque camp, une partie
  complète à 5 et deux à 4, les faux
  retrouvés en comparant les télégrammes lus aux camps et aux confirmations, une égalité tranchée par la table, la reprise en
  pleine nuit sans rien révéler, le minuteur du débat, et chaque écran à 360 × 740 avec de longs
  prénoms dans les trois affichages.
  Pour Les filous (`e2e/les-filous.spec.ts`) : une partie complète avec un contrat réussi, un découvert
  et un raté, les points de chacun, une annonce et des plis corrigés, une manche enregistrée sans
  annonces, la relecture d’un contrat, un rechargement à chaque étape sans rien révéler, une partie d’avant les points laissée de
  côté, et chaque écran à 360 × 740 avec cinq longs prénoms dans les trois affichages.
  Les scénarios lisent les points avec `lignesDuClassement` (`e2e/classement.ts`), qui ouvre la page du
  classement puis revient : ils prouvent ainsi que recharger ou rouvrir un écran de fin ne les compte
  pas deux fois.
- **`hors-ligne/` avec Playwright** (`npm run hors-ligne`) : le build de production, servi en
  statique sous `/games-4real/` comme sur GitHub Pages, est visité une fois, puis rechargé réseau
  coupé : joueurs, accueil, polices, lancement et reprise d'une partie, manifeste et icônes.

Les fichiers `*.test.ts` et `aides-test.ts` ont leur propre configuration TypeScript
(`tsconfig.domaine.json`) et sont exclus du build et de Vitest.

## Ajouter un jeu

1. Créer `src/app/games/<jeu>/` avec `domaine/` (règles pures et leurs tests), puis `session/`
   (déroulé de la partie, pur et sérialisable) et `ui/` (écrans).
2. Écrire `<jeu>.routes.ts` qui exporte les routes du jeu. Si le jeu garde une partie en cours,
   y fournir son store (`providers`) comme le fait `intrus.routes.ts`.
3. Déclarer le jeu dans `src/app/games/registre.ts` avec `disponible: true`, sa `famille` (le
   groupe de l'accueil où il apparaît : `menteurs`, `cartes`, `vite` ou `echiquier`), son dessin dans
   `src/app/accueil/icone-jeu/`, sa fonction `routes`
   (import paresseux), la clé de stockage de sa session et `partieAReprendre`, qui dit si la
   session lue est une partie arrêtée en chemin : l'accueil l'affiche et propose
   « Reprendre la partie » tout seul, sauf pour une partie terminée. Quand plusieurs jeux ont
   une partie en cours, celle du dernier jeu lancé passe avant (`src/app/accueil/reprise.ts`).
   Y déclarer aussi `chargerConfigurationRetenue`, qui importe à la demande
   `configurationRetenue(stockage, prenoms)` (module pur `session/reglages.ts`, à tester) : elle
   monte la configuration d'une nouvelle partie à partir des réglages retenus et des joueurs
   présents, ou rend `null` si ces joueurs ne permettent pas le jeu. Jamais d'import statique d'un
   module de jeu qui tire ses données (questions, paires, thèmes) depuis le registre ou
   `app.config.ts` : elles entreraient dans le chargement initial du site. Le registre n'importe
   statiquement d'un jeu que `session/cles.ts`, `session/reprise.ts` et, pour les bornes de joueurs,
   `domaine/joueurs.ts` (réexporté par `domaine/configuration.ts`) : des modules légers
   (vérifié par `src/app/games/chargement-initial.test.ts`). Ajouter dans les routes du jeu la route `rejouer`, gardée par
   `rejouerGuard('<id>', <Store>, configurationRetenue)` (`src/app/games/rejouer.guard.ts`), et
   faire enregistrer par le `demarrer` du store les réglages (`enregistrerReglages` : sans les
   joueurs, sauf pour les jeux à deux joueurs choisis, qui retiennent les deux et leurs couleurs)
   et le dernier jeu lancé (`enregistrerDernierJeu`, `core/dernier-jeu/`).
   Écrire les règles avec `ecrireRegles` (`reglesDuJeu` dans `ui/libelles.ts`) : le but en une
   phrase, six étapes au plus, les cas rares dans `details`. `app-regles` (`shared/ui/regles/`) les
   affiche ; `fautesDeLectureFacile`, dans les tests du jeu, refuse les phrases trop longues.
4. Ajouter les points de fin de partie avec `ScoresService.ajouter` : le classement est commun
   à tous les jeux. Il ne s'affiche que sur sa page (#/soiree) : l'écran de fin et les règles n'en
   parlent pas, et ne montrent des points que s'ils désignent le gagnant de la partie. Enregistrer aussi la partie avec `HistoriqueService.ajouter` (rôle de chaque
   joueur, tour d'élimination, vainqueur) : les titres de la soirée (`core/historique/titres.ts`)
   en sont tirés. Les deux services ignorent les prénoms qui ne sont plus inscrits : un joueur
   renommé ou retiré pendant la partie ne revient pas en fantôme au classement ni dans
   l'historique, et ne reçoit pas les points de cette partie-là.
   Un jeu sans points pour la soirée, comme La taupe, Les faussaires, Les complices, Les filous et Ne quittez pas, n'appelle ni l'un ni l'autre.

Retirer un jeu, c'est supprimer son dossier, ses scénarios et son entrée du registre, puis ajouter son
nom à `JEUX_RETIRES` (`registre.ts`) pour que le palmarès le nomme encore. Son ancienne adresse ramène
à l'accueil d'elle-même (celle d'un jeu remplacé se redirige dans `app.routes.ts`), et ce qu'il a laissé dans le stockage du téléphone est ignoré.

## Réglages retenus et « Rejouer »

À chaque lancement de partie, le téléphone retient la configuration choisie sous une clé par jeu
(`intrus:reglages`, `la-bombe:reglages`,
`la-pendule:reglages`, `echec-et-paire:reglages`, `echecs-au-de:reglages`,
`la-taupe:reglages`, `les-faussaires:reglages`, `les-filous:reglages`), ainsi que le dernier jeu
lancé (`dernier-jeu`). Pour La bombe, ce sont le nombre de manches et la mèche (`normale` ou
`courte`) ; une session enregistrée avant le choix de la mèche se joue avec la mèche normale. Les complices et Ne quittez pas n’ont pas de réglage. Le
téléphone ne retient pas les joueurs, sauf La pendule d’échecs, Échec et paire et Échecs au dé,
qui retiennent les deux joueurs à leurs couleurs (La taupe retient ses quatre places) : s'ils sont tous deux présents, la partie suivante
les reprend, sinon elle prend les deux premiers présents. La pendule d’échecs retient aussi l’option
« Armageddon » ; une session ou des réglages enregistrés avant l’option se relisent sans elle. L’option
« Le pari de la table » est commune aux trois (`paris-de-la-table`), cochée sur un appareil neuf. L'écran de configuration reprend ces
réglages la fois suivante. La lecture est validée champ par champ : une valeur illisible,
ou devenue impossible avec les joueurs présents (deux intrus à cinq, par exemple), retombe sur sa
valeur par défaut, sans erreur. Les catégories de L'intrus qui n'existent plus sont écartées ; s'il
n'en reste aucune, ce sont les mots du jeu.

En tête de l'accueil, « Rejouer à La bombe » (nom du dernier jeu lancé) ouvre `/<jeu>/rejouer`, qui
lance aussitôt une partie avec les réglages retenus et les joueurs présents. Le bouton ne s'affiche
pas quand une partie est en cours (« Reprendre la partie » passe avant), ni quand les joueurs
présents ne permettent pas ce jeu ; si la route est ouverte quand même, elle mène à la
configuration du jeu.

## Ajouter ou modifier des thèmes de La bombe

Les thèmes sont dans `src/app/games/la-bombe/data/themes.json`, rangés par famille :

```json
{
  "familles": [
    {
      "id": "souvenirs",
      "nom": "Souvenirs",
      "themes": ["Un tube des années 80", "Un métier d’autrefois"]
    }
  ]
}
```

Un thème s'adresse à des adultes : on y trouve vite des mots, sans grossièreté ni ton enfantin. Il
tient en 60 caractères et commence par une majuscule, sans ponctuation finale. Le test
`themes.test.ts` vérifie le fichier (familles connues, dans l'ordre de l'écran, au moins 90 thèmes
et 10 par famille, aucun mot qui trahit un thème pour enfants, aucun doublon même d'une famille à
l'autre, longueur) : lancez `npm run test:domaine` après
chaque modification. Une nouvelle famille doit aussi être ajoutée à la liste attendue de ce test.

Dans la configuration de La bombe, le volet « Les thèmes » propose les familles à cocher, toutes
cochées par défaut sauf « Jeux de lettres », qui demande d'épeler. Un appareil qui a déjà joué garde
ses familles : seul un appareil neuf part de ce choix, écrit au lancement de sa première partie
(`fixerLesFamilles`). Le choix est gardé sur l'appareil (clé `la-bombe:familles-ecartees`, qui
retient les familles décochées : une famille ajoutée plus tard arrive cochée). Seuls les thèmes
des familles cochées sont tirés, et un thème n'est pas rejoué tant qu'il en reste de nouveaux dans
la sélection : les thèmes déjà joués sont gardés sur l'appareil. Une partie enregistrée avant les
familles se reprend avec tous les thèmes.

La famille « Pour les petits » a été retirée. Une partie enregistrée qui ne gardait qu'elle se
termine en tirant dans tous les thèmes ; si elle gardait d'autres familles, seules celles-ci
comptent. Un appareil qui ne gardait qu'elle revient aux familles par défaut, toutes cochées.
Pour les distinguer d'un choix récent, chaque choix enregistré depuis compte `pour-les-petits`
parmi les familles écartées.

## Ajouter ou modifier des alibis et des consignes des Complices

Les alibis sont dans `src/app/games/les-complices/data/alibis.json`. Chacun se lit après « Tu étais » :
« au casino », « sur une péniche ». Un bon alibi évoque des bruits, des odeurs, des gens, et tient en
quelques mots courts (30 caractères au plus), sans mettre personne mal à l’aise. Les consignes, dans
`questions.json`, demandent une chose concrète, jamais intime, à dire en un mot : « Un bruit ». Une bonne
consigne a, pour tous les alibis, des réponses vagues qui vont à beaucoup de lieux et des réponses précises
qui trahissent. Les `questions` servent aux deux premiers mots. Les `relances`, une dizaine, servent au
troisième, après la première discussion : du concret qui met une histoire à l’épreuve et marche avec tous
les alibis (« Quelqu’un que tu as croisé »). « Un moyen d’y aller » n’y va pas : il trahit trop. Une
partie enregistrée avec les deux questions d’avant se termine avec elles. Le
test `donnees.test.ts` vérifie les deux fichiers. Un alibi ou une consigne déjà passés sur l’appareil ne
reviennent pas tant qu’il en reste assez de nouveaux (`les-complices:deja-vus`).

## Ajouter ou modifier des questions de Ne quittez pas

Tout est dans `src/app/games/ne-quittez-pas/data/informateur.json`. Les `questions` et les `reactions`
(posées juste après l’indice) sont banales pour celui qui répond, et étranges pour la table qui n’entend
que ses réponses : « C’est lourd, à votre avis ? ». Huit mots au plus, une réponse libre et courte, rien
d’intime, et rien qui parle des camps. Les `jeux` (« Parle tout bas. ») sont demandés aux deux camps, sans
jamais presser personne. Le test `donnees.test.ts` vérifie le fichier. Une question déjà passée sur
l’appareil ne revient pas tant qu’il en reste assez de nouvelles (`ne-quittez-pas:deja-vus`).

## Ajouter ou modifier des mots

Les paires de L'intrus sont dans `src/app/games/intrus/data/paires.json`, rangées par catégorie :

```json
{ "id": "noel-et-fetes", "nom": "Noël et fêtes", "paires": [["Sapin", "Guirlande"]] }
```

Chaque paire réunit deux mots proches mais distincts, pensés pour des adultes (trois mots et
30 caractères au plus pour chacun). Le test `paires.test.ts` vérifie le fichier (forme, longueur,
typographie, doublons même inversés, au moins 20 paires par catégorie, aucun mot dans plus de deux paires) : lancez
`npm run test:domaine` après chaque modification. Une nouvelle catégorie apparaît d'elle-même
dans l'écran de configuration, dans la famille « Pour tout le monde » ; les univers qui demandent
de connaître l'œuvre (Star Wars, comics, heroic fantasy) sont rangés dans « Pour les fans »
(`ui/familles.ts`).

L'ancienne catégorie « Pour les petits » a été retirée. Des réglages retenus qui la cochaient
l'écartent ; s'ils ne gardaient qu'elle, toutes les catégories du jeu sont cochées. Une partie
enregistrée qui l'utilise se reprend et se termine avec ses mots, et « Rejouer » tire la suivante
dans les autres catégories cochées, ou dans toutes s'il n'en reste aucune.

Chaque famille peut aussi écrire ses propres paires depuis le téléphone : dans la configuration de
L'intrus, volet « Les mots », le lien « Mots de la famille » ouvre l'écran qui les gère. Elles sont
gardées sur l'appareil (clé `intrus:mots-famille`), suivent les mêmes règles (deux mots distincts,
trois mots et 30 caractères au plus chacun, pas de doublon même inversé, 100 paires au plus) et
forment la catégorie « Mots de la famille », décochée par défaut, fusionnée aux mots du jeu au
moment de tirer la paire (`session/mots-famille.ts`).

## La voix des règles

« Écouter » lit le but et les étapes de chaque jeu avec des phrases enregistrées à l'avance, dans
`public/voix/` : un fichier MP3 par phrase, gardé hors ligne. Le nom du fichier vient du texte
(`src/app/core/voix/enregistrements.ts`). S'il en manque un, la voix du téléphone lit à la place.

Changer une phrase de `but` ou de `etapes` demande donc un nouvel enregistrement. Le test
`enregistrements.test.ts` nomme les phrases à enregistrer et les fichiers à supprimer.

Les enregistrements viennent de [Supertonic 3](https://huggingface.co/Supertone/supertonic-3)
(licence OpenRAIL-M) : voix `M5`, langue `fr`, 16 étapes, vitesse 1. Avant l'enregistrement, on retire
les guillemets, on écrit les nombres en lettres, et on corrige la prononciation de quelques mots
(« gagnent » écrit « gagne », « camps » écrit « kan »). Une transcription automatique relit ensuite
chaque son. Les fichiers sont en mono, à 48 kbit/s. La licence
demande de signaler une voix de synthèse : l'écran l'écrit sous le bouton.

## Changer de téléphone

Tout reste sur l'appareil, mais on peut emporter ses réglages sur un autre téléphone sans serveur.
Sur l'écran des joueurs, le volet « Changer de téléphone » propose « Copier mes réglages » (feuille de
partage du téléphone s'il en a une, presse-papiers sinon, texte à copier à la main en dernier recours)
et une zone où coller ce texte, avec un aperçu (« 6 joueurs, 12 paires de mots ») avant « Reprendre
ces réglages ».

- **Ce qui voyage** : les joueurs, les joueurs en pause, les mots de la famille et les préférences
  (affichage du mot, sons, vibrations, grand texte, lecture facile, fort contraste s'il a été choisi). Jamais les
  scores, l'historique ni une partie en cours.
- **Le texte** : `PAPILLOTES:<version>:<données>:<contrôle>` (le préfixe garde l'ancien nom du site, pour rester lisible par les téléphones pas encore à jour), les données étant le JSON des réglages en
  base64url et le contrôle une somme FNV-1a de 32 bits qui repère un texte abîmé ou tronqué. Les
  espaces et retours à la ligne ajoutés par une messagerie, ou du texte autour, sont tolérés.
- **La validation** (`core/transfert/transfert.ts`) se fait en entier avant tout changement, avec les
  règles de chaque donnée (`estListeDePrenoms`, `lirePauses`, gardes des préférences, et pour les
  mots de la famille les règles de L'intrus, `lirePairesFamille`, reçues par `MOTS_A_EMPORTER`) : un
  texte vide, étranger, d'une autre version ou abîmé est refusé avec un message clair et rien n'est
  modifié.
- **La reprise** remplace les joueurs (avec confirmation s'il y en a déjà ; ceux qui ne sont plus dans
  la liste quittent le classement, comme un joueur retiré) et ajoute les mots de la famille sans
  doublon, dans la limite de 100 paires (`fusionnerMotsFamille`, côté L'intrus).

Une évolution du format passe par un nouveau numéro de `VERSION_TRANSFERT` : un texte d'une autre
version est refusé plutôt que mal lu.

## Déploiement

La CI (`.github/workflows/ci.yml`) tourne une fois par pull request et à chaque push sur `main`.
Sur une pull request, les scénarios de bout en bout se limitent aux jeux touchés
(`e2e/<jeu>.spec.ts`) ; un fichier commun ou inconnu (registre, `core`, `shared`, dépendances,
réglages) lance toute la suite, et la documentation seule n'en lance aucun
(`scripts/e2e-cibles.ts`). Sur `main`, toute la suite tourne. Si toutes les vérifications
passent, scénarios de bout en bout compris, le job de déploiement construit l'application avec `--base-href /games-4real/` et la
publie sur la branche `gh-pages`. Une seule fois, dans les réglages du dépôt sur GitHub :
**Settings > Pages > Build and deployment**, source « Deploy from a branch », branche `gh-pages`,
dossier `/ (root)`. Le site est alors servi sur https://baylox.github.io/games-4real/.

Le routage utilise le fragment d'URL (`#/joueurs`), si bien qu'aucune configuration serveur n'est
nécessaire. La publication attend aussi le contrôle hors ligne : un service worker cassé resterait
dans les téléphones.

## Mode hors ligne

Après une première visite avec du réseau, le site se recharge et se joue entièrement sans réseau.

- **Comment** : le build de production embarque le service worker d'Angular
  (`@angular/service-worker`, réglé par `ngsw-config.json`). À la première visite, quelques
  secondes après l'affichage de l'application, il télécharge tout le site (page, scripts, styles,
  polices, icônes, manifeste, moins de 1 Mo) et le garde dans le cache du navigateur. Ensuite il
  répond lui-même, avec ou sans réseau. Les polices `.woff`, repli que `@fontsource` place
  derrière le `.woff2`, restent dans le build mais ne sont pas mises en cache : un navigateur
  qui fait tourner un service worker lit toujours le `.woff2` (`src/ngsw-config.test.ts`). Avant de partir sans réseau, laisser donc le site ouvert
  une dizaine de secondes.
- **Où** : il est enregistré dans `src/app/app.config.ts` par un chemin relatif
  (`ngsw-worker.js`), résolu depuis `<base href>` : en ligne, sa portée est `/games-4real/`,
  comme le `start_url` et le `scope` du manifeste. Le site reste installable sur l'écran
  d'accueil.
- **Pas en développement** : `npm start` et les scénarios e2e tournent sans service worker. Pour
  l'essayer en local : `npm run build -- --base-href /games-4real/` puis
  `npx tsx hors-ligne/serveur-statique.ts`, et ouvrir http://localhost:4300/games-4real/.
- **Les données** : joueurs, scores, palmarès et partie en cours restent dans le `localStorage`, auquel le
  service worker ne touche pas.

### Installer sur l'écran d'accueil

L'accueil propose d'installer La Veillée avec une carte discrète, « Installer La Veillée sur ton
téléphone ». La décision est une règle pure (`core/installation/installation.ts`,
`carteAMontrer`) :

- **Android, Chrome, Edge** : quand le navigateur envoie `beforeinstallprompt`, `InstallationService`
  le retient (sa propre bannière ne s'affiche pas) et la carte propose « Installer », qui ouvre
  l'invite du navigateur. L'invite ne sert qu'une fois ; un refus vaut « Plus tard ».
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

### Mises à jour

À chaque ouverture avec du réseau, le service worker regarde si une nouvelle version est publiée
(`ngsw.json`). Si oui, il la télécharge en arrière-plan pendant que l'onglet ouvert continue avec
la sienne : la page ne se recharge jamais d'elle-même, une partie en cours n'est pas coupée. La
nouvelle version est servie à l'ouverture suivante.

Pour forcer la mise à jour sur un téléphone :

1. ouvrir le site avec du réseau et attendre une dizaine de secondes ;
2. fermer l'onglet (ou l'application installée sur l'écran d'accueil), puis le rouvrir.

Ne pas « effacer les données du site » pour cela : les joueurs, les scores et la partie en cours
partiraient avec.

Un nouveau type de fichier dans `public/` (autre que `.png`, `objets/`, `voix/`, `favicon.svg` et le manifeste) doit
être ajouté à `ngsw-config.json`, sinon il manquera hors ligne.
