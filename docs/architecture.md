# Architecture

## Arborescence

```
src/app/
  core/                 état transverse
    stockage/           lecture et écriture JSON tolérantes (localStorage ou mémoire)
    joueurs/            liste des prénoms, joueurs en pause, qui commence : règles pures + JoueursService
    scores/             cumul et classement : règles pures + ScoresService
    historique/         parties terminées et titres de la soirée : règles pures + HistoriqueService
    dernier-jeu/        le dernier jeu lancé, pour « Rejouer » et « Reprendre la partie » : pur
    palmares/           soirées archivées (au plus 30, relues soirée par soirée) et tableau des
                        victoires : règles pures + PalmaresService, qui date l'archive avec HORLOGE
    preferences/        réglages mémorisés (affichage du mot, sons, vibrations, confort de lecture) : règles pures + services
    voix/               lecture des règles à voix haute, sans réseau : phrases enregistrées dans
                        `public/voix/`, sinon la voix française du téléphone
    veille/             l'écran reste allumé sur toute route `/<jeu>/partie` : règle pure, branchée une
                        seule fois dans AppComponent (Screen Wake Lock, sans effet s'il manque)
    vibration/          fait vibrer le téléphone, sans effet s'il ne sait pas vibrer
    navigation/         après un changement d'écran, rend le focus perdu au titre du nouvel écran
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
                        le `ui/demo.ts` de chaque jeu d'échecs ; un arbitre, dans les tests, vérifie
                        que chaque coup montré est légal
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
      session/          déroulé d'une partie (machine à états), réglage retenu et alibis de la
                        famille (alibis-famille.ts) : TypeScript pur
      ui/               écrans Angular, SessionComplicesStore et AlibisFamilleService ; l'écran
                        des alibis de la famille (alibis-famille/)
    ne-quittez-pas/
      domaine/          partage selon la tablée, voleurs, indices toujours vrais (`Tuyau` dans le code), verdict : TypeScript pur
      data/             questions de l’informateur, réactions et petits jeux (informateur.json)
      session/          déroulé d'une partie (machine à états), TypeScript pur
      ui/               écrans Angular et SessionNuitStore
    la-pendule/
      domaine/          temps proposés, affichage de la pendule, 10 dernières secondes, points, et
                        l'horloge à deux temps (horloge.ts) : TypeScript pur, partagé avec Échec et paire
                        et Échecs au dé
      session/          déroulé d'une partie (machine à états), TypeScript pur
      ui/               écrans Angular et SessionPenduleStore ; la pendule à deux moitiés
                        (pendule/), le choix de « Fin de partie » (declaration/) et les bips
                        (bips.ts) servent aussi à Échec et paire
    echec-et-paire/
      domaine/          tirage des paires, prises déclarées, accusations (duel.ts), configuration : TypeScript pur
      session/          déroulé d'une partie (machine à états), avec ou sans la pendule, TypeScript pur
      ui/               écrans Angular et SessionPaireStore
    echecs-au-de/
      domaine/          le dé des pièces (hasard injecté), anti double toucher, points, configuration : TypeScript pur
      session/          déroulé d'une partie (machine à états) : trait, pièce tirée, tours joués, et
                        les temps avec la pendule, TypeScript pur
      ui/               écrans Angular et SessionEchecsAuDeStore ; reprend le choix de « Fin de
                        partie » (la-pendule/ui/declaration/) et les bips de La pendule d'échecs,
                        sans copie
    la-taupe/
      domaine/          camps, tirage de la taupe et des places, votants, verdict, configuration : TypeScript pur
      session/          déroulé d'une partie (machine à états) : rôles, pendule des camps, questions
                        des jurés, jugement et votes, TypeScript pur
      ui/               écrans Angular et SessionTaupeStore ; reprend la pendule, « Fin de partie » et
                        les bips de La pendule d'échecs, sans copie
```

## Règles de dépendance

Règle de dépendance : `domaine` ne dépend de rien, `session` dépend de `domaine`, l'interface dépend
de `session`. Le domaine, la session et les modules purs de `core` n'importent jamais Angular :
ESLint le refuse (`no-restricted-imports`). Dans `core`, seuls les fichiers `*.service.ts` et
`*.token.ts` sont des enveloppes Angular : de fines couches de signaux autour des fonctions pures.

`core` ne connaît aucun jeu : il n'importe jamais `src/app/games/`, et ESLint le refuse aussi
(`no-restricted-imports`). Quand le cœur de l'application a besoin d'un jeu, il définit
l'abstraction (une interface et son jeton) et le jeu la fournit dans `app.config.ts`. Ainsi, le
volet « Changer de téléphone » emporte les mots de la famille par l'interface `MotsAEmporter` et le
jeton `MOTS_A_EMPORTER` (`core/transfert/`), fournis par le `MotsFamilleService` de L'intrus
(`fournirMotsFamilleAuTransfert()`), et les thèmes de la famille par `ThemesAEmporter` et
`THEMES_A_EMPORTER`, fournis par le `ThemesFamilleService` de La bombe
(`fournirThemesFamilleAuTransfert()`), et les alibis de la famille par `AlibisAEmporter` et
`ALIBIS_A_EMPORTER`, fournis par l'`AlibisFamilleService` des Complices
(`fournirAlibisFamilleAuTransfert()`). Ces services ne tirent pas les données du jeu, que seules
les routes des jeux chargent, à une exception près : celui des Complices tire la courte liste des
alibis du jeu (`alibis.json`, quelques kilo-octets, sans les questions), qui sert à écarter un alibi apporté que le jeu
a déjà.

Sur les trois écrans où la famille écrit son contenu (mots, thèmes, alibis), un « Retirer » touché
moins d'une demi-seconde après le retrait précédent est ignoré (`toucherTropRapproche`,
`core/toucher/`) : la ligne suivante remonte sous le doigt, et un double toucher l'effacerait aussi.

## Déroulé des parties

Chaque jeu est une machine à états pure et sérialisable : une partie reprend après un rechargement.

### L'intrus

La session de L'intrus est une suite d'états sérialisables (`distribution`, `indices`, `vote`,
`revelation`, `devinette`, `fin`). Chaque action est une fonction pure `(session, …) => session` qui
lève une `ErreurSession` (ou une `ErreurJeu` du domaine) si elle est interdite à ce moment. Le
`SessionIntrusStore`, fourni sur la route du jeu, applique ces transitions, enregistre la session
après chacune d'elles et, en fin de partie, ajoute les points au classement (jamais montré sur
l'écran de fin) et la partie à l'historique de la soirée : une partie reprend telle quelle après un
rechargement de la page.

Un signal discret marque le passage à l'écran de fin, une seule fois : réafficher une partie déjà
finie ne le rejoue pas.

La session retient l'instant d'arrivée de chaque écran (`arriveeEcran`) : « Joueur suivant »,
« Passer aux indices », « Passer au vote », « Continuer » et la fin de la devinette sont ignorés
s'ils suivent cette arrivée de moins d'une demi-seconde, pour qu'un double toucher ne saute pas
l'écran des indices.

La devinette ne s'écrit pas : l'éliminé dit son mot à voix haute, touche « J'ai dit mon mot » (la
session retient `reponseDite`, sans retour possible, même après un rechargement), et seulement alors
le téléphone montre le mot des civils. Si la partie finit quelle que soit la réponse, toute la table
le voit et tranche ; sinon (`motMontrableATous`, `domaine/devinette.ts`), seul l'éliminé le vérifie,
par un appui, puisqu'un autre joueur aura peut-être à le deviner à son tour.

### La bombe

La session de La bombe suit le même principe, avec les états `passage` (« Passe le téléphone à … »),
`theme` (le thème à lire à voix haute, rien ne brûle encore), `meche`, `explosion` et `fin`. L'heure
de l'explosion est tirée quand on allume la mèche, dans les bornes de la mèche choisie, et gardée
dans la session : après un rechargement la manche reprend, et si l'heure est passée la bombe a
explosé dans les mains du joueur en cours.

Quand l'écran de la partie est quitté pendant la mèche (page cachée, `pagehide`, retour arrière), la
session garde le temps restant à la place de l'heure, et la mèche repart avec ce temps au retour ;
une page fermée sans événement de sortie retombe sur l'heure enregistrée.

Le champ facultatif `departage` garde les perdants des manches de départage entre ex æquo ; une
session enregistrée sans lui se relit comme avant. L'heure de l'explosion ne quitte jamais la
session : la vue donnée aux écrans (`ui/vue-partie.ts`) ne contient aucune donnée de temps, et
l'étincelle de la mèche tourne en boucle à durée fixe. Chaque geste de la zone du pouce est ignoré
s'il suit le précédent de moins d'une demi-seconde, pour qu'un double toucher ne saute pas un
joueur.

### Les complices

La session des Complices passe par les états `cartes` (chacun lit la sienne), `question` (deux
fois), `debat`, `question` (le dernier mot), `debat`, `vote`, `depouillement` et `fin` ; seul le
premier débat porte `resteUnMot`, si bien qu'une partie enregistrée au débat dans l'ancien ordre
mène au vote. `relecture` interrompt la discussion pour rouvrir une seule carte, puis revient où la
table en était. La vue donnée aux écrans (`ui/vue-partie.ts`) ne contient, avant la fin, que la
carte de celui qui tient le téléphone.

Au vote, complices et innocents ont le même écran, la même consigne et la même liste, votant
compris ; le téléphone ne refuse aucun choix, car un refus trahirait un camp. Le prénom d’un joueur
passe toujours par `app-prenom`, qui l’accompagne de sa couleur, et une carte ouverte ne se referme
pas toute seule. Rien ne va au classement ni à l’historique.

La route `#/les-complices/alibis-de-la-famille` (`AlibisFamilleComponent`, `ui/alibis-famille/`)
écrit les alibis de la famille par l’`AlibisFamilleService` (`ui/alibis-famille.service.ts`), que
la configuration lit aussi pour n’afficher l’option qu’à partir du premier. Les règles d’un alibi
et la relecture tolérante sont dans `session/alibis-famille.ts` : la clé
`les-complices:alibis-famille` est relue avec une garde, une valeur abîmée donne une liste vide et
une entrée refusée par les règles est oubliée. Le store relit cette liste à chaque nouvelle partie
et la passe à `alibisAJouer`, qui la mêle aux alibis du jeu quand `avecAlibisFamille` est coché :
complices et innocents tirent dans la même liste. La session garde ses alibis tirés, si bien
qu’une partie enregistrée se reprend même si un alibi a été retiré depuis. Sur la carte secrète,
un lieu plus long que ceux du jeu (plus de 30 caractères, `estUnLieuLong`) s’écrit plus petit : il
tient sans que la carte, de hauteur fixe, grandisse.

### Ne quittez pas

La session de Ne quittez pas passe par les états `cartes`, `annonce`, puis `sonnerie`, `appel` (cinq
écrans) et `recit` pour chaque appel, avec `debat` et `designation` entre deux (`repondeur` à 7 et
8), enfin `aube`, `compte`, `accusation`, `accuses`, `nuit` (la nuit rejouée appel par appel) et
`fin` ; `relecture` rouvre une carte pendant un débat.

Les deux camps voient les mêmes écrans d’appel, dans le même ordre, sans aucun temps limité. Un
appel interrompu (rechargement, page en arrière-plan) revient couvert : l’indice attend « Reprendre
l’appel ». Avant de raccrocher, une phrase rappelle à chacun ce qu’il a le droit de dire
(`aideDuRecit`) : celles des deux camps ont la même longueur et la même place, en « Lecture facile »
aussi, pour ne pas se distinguer de loin.

Un indice ne reprend jamais une paire déjà racontée, et personne ne peut la redire : un doublon ne
trahit donc personne. Le nombre d’appels d’une partie est celui de ses `fiches` : une partie
enregistrée à 5 avec trois appels, ou à 6 avec quatre, se termine ainsi. La vue (`ui/vue-partie.ts`)
ne contient aucun camp avant que la nuit soit rejouée, sauf pour celui qui tient le téléphone, sur
sa carte et dans cette phrase. L’appel se joue à l’écran, pas à l’oreille : une page web ne choisit
pas l’écouteur du téléphone.

### La pendule d’échecs

La session de La pendule d’échecs passe par les états `pret` (avant « Commencer »), `tour` (le temps
du joueur au trait s'écoule), `pause` et `fin` (temps tombé, mat ou abandon, nulle). Elle garde les
temps restants, le joueur au trait et l'instant où son tour a commencé, lu sur les deux horloges
injectées : `HORLOGE_MONOTONE` (`core/horloge-monotone.token.ts`, `performance.now()`) mesure le
temps dans la page, `HORLOGE` (l'heure murale) sert seule après un rechargement.

Un tour trouvé en cours à la création du store (page rechargée, écran quitté puis repris) est
décompté à l'heure murale, et la partie revient en pause en le disant ; si le temps est tombé
entre-temps, la partie est perdue au temps. La pendule se redessine au dixième tant qu'un temps
s'écoule (`RAFRAICHISSEMENT_EN_MS`), et sa minuterie s'arrête en pause.

Toucher la moitié de celui dont ce n'est pas le tour ne fait rien : il n'y a pas d'anti-rebond, mais
un double toucher ne rend pas le tour. L'écran reste allumé par `VeilleService` (Screen Wake Lock),
redemandé au retour sur la page, sans rien afficher de plus sur un appareil qui ne le connaît pas.

### Le pari de la table

Le pari de la table s’enregistre à côté de la session, sous `<jeu>:paris`, jamais dedans : une
partie enregistrée avant lui se reprend telle quelle, et des paris illisibles ou pris sur un autre
duel sont oubliés sans toucher à la partie. Le store du jeu ouvre les paris au lancement et à la
revanche ; tant qu’il en manque un, l’écran de partie montre la prise des paris.

### Échec et paire

La session d’Échec et paire reprend celle de La pendule d’échecs et ses horloges
(`la-pendule/domaine/horloge.ts`, sans copie) : `decouverte` (« Passe le téléphone à … », puis la
paire à l'appui maintenu, les blancs d'abord), `pret`, `tour`, `pause` et `fin` (paire prise, temps
tombé, mat ou abandon, nulle). Elle garde les paires tirées avec `ALEA`, les prises déclarées par
type (deux au plus), les accusations restantes, les paires fragiles et la dernière annonce, effacée
quand le trait revient à son auteur.

Sans la pendule, aucun temps ne compte et un rechargement ne change rien ; avec, mêmes règles que La
pendule d’échecs. La vue donnée aux écrans (`ui/vue-partie.ts`) ne nomme une paire qu'à celui qui la
découvre, une fois touchée (connue de tous), et à la fin.

L'écran de partie est la pendule partagée (`la-pendule/ui/pendule/`), à laquelle le jeu ajoute, sous
chaque moitié et tourné avec elle, l'état de la paire, l'annonce et, au joueur au trait seulement,
« J’ai pris… » et « J’accuse ». Ces actions ont la même hauteur sur les deux moitiés et dans chaque
état : passer le tour ou ouvrir un choix ne déplace rien sous le doigt, et la rangée sous le pouce
ne déclare jamais rien.

### Échecs au dé

La session d’Échecs au dé passe par les états `pret` (avant « Commencer », avec la pendule
seulement), `tour` (le joueur au trait, la pièce tirée avec `ALEA` et l'heure du lancer, ou rien
avant « Lancer le dé »), `pause` (avec la pendule seulement, le dé du tour gardé tel quel) et `fin`
(vainqueur, temps tombé ou nulle). Elle compte les tours joués. Un second lancer dans le même tour
est ignoré, comme « Coup joué » et « Relancer » sans lancer, ou moins d'une demi-seconde après
lui : un double toucher ne fait pas sauter un tour.

La pièce tirée est enregistrée aussitôt, relance comprise : recharger la page ne la retire pas.
« Relancer » tire une autre pièce que celles déclarées bloquées pendant ce tour, sans passer le
trait : l'étape garde la liste des pièces écartées (`ecartees`), vidée à « Coup joué ». Cinq pièces
écartées donnent d'office la sixième. Une partie enregistrée sans cette liste se reprend sans pièce
écartée.

Avec la pendule, la session garde les temps restants (`restants`) et, pendant un tour, l'instant où
le temps du joueur au trait s'est mis à couler (`debut`), lu sur les deux horloges comme à La pendule
d’échecs. Le calcul vient de `la-pendule/domaine/horloge.ts`, sans copie : le temps compte du début
du tour à « Coup joué », lancer et relances compris, et « Coup joué » y ajoute l'ajout. Un lancer,
une relance, « Coup joué » ou « Pause » après la chute du temps constatent la défaite au temps. Un
tour trouvé en cours à la création du store est décompté à l'heure murale (`interrompre`), et la
partie revient en pause, ou est perdue au temps. Sans la pendule, aucun temps ne compte et un
rechargement ne change rien.

L'écran de partie reste celui du dé, lu à l'endroit à côté de l'échiquier : la pendule face à face
(`la-pendule/ui/pendule/`) n'est pas reprise, puisque c'est « Coup joué », et non le toucher d'une
moitié, qui passe le trait. Le jeu en reprend les temps proposés, l'affichage des temps
(`MoitieAffichee`), les bips des 10 dernières secondes (`SuiviDesBips`), les mots de la pause et de
l'alerte, et `VeilleService`, qui garde l'écran allumé avec la pendule. « Fin de partie » met
d'abord la pendule en pause.

Une session enregistrée avant l'option n'a ni `avecPendule`, ni `restants`, ni `pret`, ni `pause` :
elle se reprend sans limite de temps. La validation refuse des temps restants dans une partie sans
la pendule, et un temps tombé sans elle.

### La taupe

La session de La taupe passe par les états `roles`, `pret`, `tour`, `pause`, `question` (un juré
interroge, pendule arrêtée), `jugement` (le débat, compté à l'heure murale), `vote`, `depouillement`
(tout est joué, rien n'est révélé) et `fin`. Une nulle va droit au `depouillement`. Les quatre
premiers prénoms de la configuration sont à l'échiquier, dans l'ordre de jeu (blancs, noirs, blancs,
noirs), les suivants sont jurés ; le nombre de coups joués suffit à dire à qui de jouer. La session
compte le temps pris par chacun, montré au jugement.

Le jugement suit toute défaite, que la taupe soit ou non chez les battus : la vue donnée aux écrans
(`ui/vue-partie.ts`) est la même, quelle que soit la taupe, jusqu'à la révélation, sauf pour celui
qui lit son rôle (vérifié par `vue-partie.test.ts`). Taupe ou non, l'écran du rôle a la même mise en
page, les mêmes gestes et la même vibration. Une fin déclarée par erreur s'annule tant qu'on n'a pas
voté. La pendule se reprend après un rechargement comme à La pendule d’échecs.

### Les faussaires

La session des Faussaires passe par les états `nuit` (lire, dire à qui l'on se fie, puis lire la
confirmation, sauf la dernière nuit), `debat`, `vote`, `depouillement` ou `egalite`, `revelation` et
`fin`. Les télégrammes d'une nuit sont tirés à son début et gardés dans la session, avec leurs
auteurs : un rechargement ne les change pas. La vue donnée aux écrans (`ui/vue-partie.ts`) ne dit
jamais, avant la fin, quel télégramme est faux. Hors de la carte à maintenir, un honnête et un
faussaire ont le même écran, et la carte a la même hauteur pour les deux : garder cette règle dans
tout changement.

L'annonce du matin (`fauxAnnonces`, `domaine/nuit.ts`) ne se déduit que de ce que toute la table
sait déjà, et doit rester vraie : si un faussaire touche son complice, un honnête tiré au sort est
truqué à sa place (`victimeDe`), et la confirmation le lui dit. Le second faussaire de la nuit lit
sous son télégramme qui le premier a déjà truqué (`dejaTruque`), dans une phrase aussi longue que
celle des autres : les deux peuvent ainsi se répartir les victimes. Un faussaire démasqué le jour
même perd son dernier truquage. Un lecteur ne lit jamais deux télégrammes sur la même personne, tant
qu'il en reste une autre.

La chance d'avoir un ou deux faux la première nuit dépend du nombre de joueurs
(`CHANCE_D_UN_SEUL_FAUX`, `domaine/nuit.ts`) : elle vient de simulations décrites dans l'issue du
jeu et équilibre les deux camps. Ce qui change avec la taille de la table tient dans `formatDe`
(`domaine/format.ts`) : nombre de faussaires, de nuits, d'erreurs permises, moment de l'accusation
et façon de voter.

À 4 et à 5, l'état `designation` remplace `vote`, `depouillement` et `egalite` : la table touche une
fois le joueur le plus montré du doigt. À 4, le premier débat mène droit à la seconde nuit. Les
règles et l'exemple affichés (`reglesDuJeu`, `exempleDePartie`) ne disent que ce qui vaut pour les
joueurs présents. Ne pas changer ces réglages sans refaire les simulations, décrites dans la PR qui
a ajouté les petites tables.

### Les filous

La session des Filous passe, à chaque manche, par les états `donne`, `choix` (chacun garde un de ses
deux contrats), `annonces` (un toucher par joueur, puis la table relit et corrige), `plis`, `compte`
(la table vérifie et corrige), `debat`, `accusation`, `soupcons` puis `revelation` (un joueur à la
fois, le plus accusé en dernier) et `bilan`, puis `fin`. La vue donnée aux écrans
(`ui/vue-partie.ts`) ne contient aucun contrat choisi avant la révélation ; à l’accusation, l’écran
propose les six contrats à tous, sans dire lesquels sont remplis.

Ces contrats se recoupent exprès, pour que le compte des plis ne trahisse personne : ne changer ni
un contrat, ni les points (`domaine/verdict.ts`), ni l’objectif sans refaire les simulations
décrites dans l’issue du jeu (#327) et dans la PR qui a ajouté les points.

Une partie enregistrée avant ces points (`version: 1`) est ignorée. Une manche enregistrée sans
annonces notées (`annonces` absent) se finit avec l’ancien décompte, 2 points par contrat réussi et
rien pour un découvert ; la manche suivante les note.

Ce jeu suit des règles de lecture facile : une idée par écran, phrases courtes (`libelles.test.ts`
les mesure), rien à écrire, aucun temps limité, un nom et un pictogramme par contrat, une couleur à
côté de chaque prénom.

## Les sons

Les sons (`core/son/`) sont fabriqués par le navigateur : `sons.ts` décrit chaque son note par note
(forme d'onde, hauteur, durée, volume) et `SonService` les joue avec Web Audio. Aucun fichier audio
n'est téléchargé, le mode hors ligne n'est donc pas concerné. Le contexte audio n'est ouvert qu'au
premier geste du joueur, et sans Web Audio la partie se joue en silence. Le tic-tac de La bombe bat
à période fixe (`PERIODE_DU_TIC_TAC_EN_MS`), sans rien connaître de l'heure de l'explosion.

## Politique de sécurité du contenu

GitHub Pages n'envoie pas d'en-tête CSP : la politique est une balise meta de `src/index.html`,
placée avant tout script et toute feuille de style. Tout vient du site (`default-src 'self'`),
avec `object-src 'none'`, `base-uri 'self'` et `form-action 'none'`. Les seules exceptions :

- `script-src` ajoute l'empreinte SHA-256 du seul script en ligne du build, celui qui bascule les
  styles critiques de `media="print"` à `all`. Jamais `'unsafe-inline'` ni `'unsafe-eval'`.
  `security.autoCsp` d'Angular n'est pas utilisé : il ajoute `'unsafe-inline'` et `https:` pour
  les anciens navigateurs, et ne pose pas `default-src`. Si une mise à jour d'Angular change ce
  script, `npm run verifier` et le contrôle hors ligne échouent en donnant la nouvelle empreinte.
- `style-src 'unsafe-inline'` : Angular injecte les styles des composants dans des `<style>`.
- `img-src data:` : la flèche des menus déroulants (`styles/_formulaires.scss`).
- `media-src blob:` : les règles enregistrées sont lues par une URL `blob:` (`core/voix/`).

`frame-ancestors` est sans effet dans une balise meta : la politique ne protège pas d'un cadre.

## Réglages retenus et « Rejouer »

À chaque lancement de partie, le téléphone retient la configuration choisie sous une clé par jeu
(`intrus:reglages`, `la-bombe:reglages`, `la-pendule:reglages`, `echec-et-paire:reglages`,
`echecs-au-de:reglages`, `la-taupe:reglages`, `les-faussaires:reglages`, `les-filous:reglages`,
`les-complices:reglages`),
ainsi que le dernier jeu lancé (`dernier-jeu`). Pour La bombe, ce sont le nombre de manches et la
mèche (`normale` ou `courte`) ; une session enregistrée avant le choix de la mèche se joue avec la
mèche normale. Les complices ne retiennent que l’option « Avec les alibis de la famille »
(`{ avecAlibisFamille }`) : une valeur abîmée ou absente la laisse décochée, et le choix ne compte
pas tant que la famille n’a écrit aucun alibi. Ne quittez pas n’a pas
de réglage.

Le téléphone ne retient pas les joueurs, sauf La pendule d’échecs, Échec et paire et Échecs au dé,
qui retiennent les deux joueurs à leurs couleurs (La taupe retient ses quatre places) : s'ils sont
tous deux présents, la partie suivante les reprend, sinon elle prend les deux premiers présents. La
pendule d’échecs retient aussi l’option « Armageddon » ; une session ou des réglages enregistrés
avant l’option se relisent sans elle. Échecs au dé retient aussi le choix du temps, le temps de
chacun et l’ajout, même sans la pendule ; des réglages enregistrés avant l’option se relisent sans
limite de temps, à 5 minutes chacun et sans ajout. L’option « Le pari de la table » est commune aux
trois (`paris-de-la-table`), cochée sur un appareil neuf.

L'écran de configuration reprend ces réglages la fois suivante. La lecture est validée champ par
champ : une valeur illisible, ou devenue impossible avec les joueurs présents (deux intrus à cinq,
par exemple), retombe sur sa valeur par défaut, sans erreur. Les catégories de L'intrus qui
n'existent plus sont écartées ; s'il n'en reste aucune, ce sont les mots du jeu.

En tête de l'accueil, « Rejouer à La bombe » (nom du dernier jeu lancé) ouvre `/<jeu>/rejouer`, qui
lance aussitôt une partie avec les réglages retenus et les joueurs présents. Le bouton ne s'affiche
pas quand une partie est en cours (« Reprendre la partie » passe avant), ni quand les joueurs
présents ne permettent pas ce jeu ; si la route est ouverte quand même, elle mène à la configuration
du jeu.

## Changer de téléphone

Tout reste sur l'appareil, mais on peut emporter ses réglages sur un autre téléphone sans serveur.
Sur l'écran des joueurs, le volet « Changer de téléphone » propose « Copier mes réglages » (feuille
de partage du téléphone s'il en a une, presse-papiers sinon, texte à copier à la main en dernier
recours) et une zone où coller ce texte, avec un aperçu (« 6 joueurs, 12 paires de mots, 8 thèmes, 3 alibis »)
avant « Reprendre ces réglages ».

- **Ce qui voyage** : les joueurs, les joueurs en pause, les mots de la famille de L'intrus, les
  thèmes de la famille de La bombe, les alibis de la famille des Complices et les préférences (affichage du mot, sons, vibrations, grand
  texte, lecture facile, fort contraste s'il a été choisi). Jamais les scores, l'historique ni une
  partie en cours.
- **Le texte** : `PAPILLOTES:<version>:<données>:<contrôle>` (le préfixe garde l'ancien nom du site,
  pour rester lisible par les téléphones pas encore à jour), les données étant le JSON des réglages
  en base64url et le contrôle une somme FNV-1a de 32 bits qui repère un texte abîmé ou tronqué. Les
  espaces et retours à la ligne ajoutés par une messagerie, ou du texte autour, sont tolérés.
- **La validation** (`core/transfert/transfert.ts`) se fait en entier avant tout changement, avec
  les règles de chaque donnée (`estListeDePrenoms`, `lirePauses`, gardes des préférences, et pour
  les mots de la famille les règles de L'intrus, `lirePairesFamille`, reçues par
  `MOTS_A_EMPORTER`, pour les thèmes celles de La bombe, reçues par `THEMES_A_EMPORTER`, et pour
  les alibis celles des Complices, `lireAlibisFamille`, reçues par `ALIBIS_A_EMPORTER`) : un
  texte vide, étranger, d'une autre version ou abîmé est refusé avec un message clair et rien n'est
  modifié.
- **La reprise** remplace les joueurs (avec confirmation s'il y en a déjà ; ceux qui ne sont plus
  dans la liste quittent le classement, comme un joueur retiré) et ajoute les mots de la famille
  sans doublon, dans la limite de 100 paires (`fusionnerMotsFamille`, côté L'intrus), puis les
  thèmes de la famille sans doublon, dans la limite de 50 (`fusionnerThemesFamille`, côté La bombe),
  et les alibis de la famille sans doublon, dans la limite de 50 (`fusionnerAlibisFamille`, côté
  Les complices). Le bilan (`BilanDeReprise`) dit ce qui est nouveau, ce qui était déjà là et ce qui n'a pas trouvé
  de place.
- **La compatibilité** : les thèmes sont dans une clé facultative `t` du JSON, et les alibis dans
  une clé facultative `a`, sans changer `VERSION_TRANSFERT`. Un ancien texte, sans `t` ou sans `a`,
  se reprend et ne touche pas aux thèmes ou aux alibis du téléphone ; un texte récent reste lisible
  par une ancienne version, qui ignore ces clés. Une liste `t` ou `a` abîmée (pas une liste, ou une
  entrée refusée par les règles du jeu, comme un alibi que le jeu a déjà) fait refuser tout le
  texte.

Une évolution du format passe par un nouveau numéro de `VERSION_TRANSFERT` : un texte d'une autre
version est refusé plutôt que mal lu.
