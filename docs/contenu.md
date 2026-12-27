# Ajouter ou modifier du contenu

## Un jeu

1. Créer `src/app/games/<jeu>/` avec `domaine/` (règles pures et leurs tests), puis `session/`
   (déroulé de la partie, pur et sérialisable) et `ui/` (écrans).
2. Écrire `<jeu>.routes.ts` qui exporte les routes du jeu. Si le jeu garde une partie en cours, y
   fournir son store (`providers`) comme le fait `intrus.routes.ts`.
3. Déclarer le jeu dans `src/app/games/registre.ts` avec `disponible: true`, sa `famille` (le groupe
   de l'accueil où il apparaît : `menteurs`, `cartes`, `vite` ou `echiquier`), son dessin dans
   `src/app/accueil/icone-jeu/`, sa fonction `routes` (import paresseux), la clé de stockage de sa
   session et `partieAReprendre`, qui dit si la session lue est une partie arrêtée en chemin :
   l'accueil l'affiche et propose « Reprendre la partie » tout seul, sauf pour une partie terminée.

   Quand plusieurs jeux ont une partie en cours, celle du dernier jeu lancé passe avant
   (`src/app/accueil/reprise.ts`).

   Y déclarer aussi `chargerConfigurationRetenue`, qui importe à la demande
   `configurationRetenue(stockage, prenoms)` (module pur `session/reglages.ts`, à tester) : elle
   monte la configuration d'une nouvelle partie à partir des réglages retenus et des joueurs
   présents, ou rend `null` si ces joueurs ne permettent pas le jeu.

   Jamais d'import statique d'un module de jeu qui tire ses données (questions, paires, thèmes)
   depuis le registre ou `app.config.ts` : elles entreraient dans le chargement initial du site. Le
   registre n'importe statiquement d'un jeu que `session/cles.ts`, `session/reprise.ts` et, pour les
   bornes de joueurs, `domaine/joueurs.ts` (réexporté par `domaine/configuration.ts`) : des modules
   légers (vérifié par `src/app/games/chargement-initial.test.ts`).

   Ajouter dans les routes du jeu la route `rejouer`, gardée par
   `rejouerGuard('<id>', <Store>, configurationRetenue)` (`src/app/games/rejouer.guard.ts`), et
   faire enregistrer par le `demarrer` du store les réglages (`enregistrerReglages` : sans les
   joueurs, sauf pour les jeux à deux joueurs choisis, qui retiennent les deux et leurs couleurs) et
   le dernier jeu lancé (`enregistrerDernierJeu`, `core/dernier-jeu/`).

   Écrire les règles avec `ecrireRegles` (`reglesDuJeu` dans `ui/libelles.ts`) : le but en une
   phrase, six étapes au plus, les cas rares dans `details`. `app-regles` (`shared/ui/regles/`) les
   affiche ; `fautesDeLectureFacile`, dans les tests du jeu, refuse les phrases trop longues.

4. Ajouter les points de fin de partie avec `ScoresService.ajouter` : le classement est commun à
   tous les jeux.

   Il ne s'affiche que sur sa page (#/soiree) : l'écran de fin et les règles n'en parlent pas, et ne
   montrent des points que s'ils désignent le gagnant de la partie.

   Enregistrer aussi la partie avec `HistoriqueService.ajouter` (rôle de chaque joueur, tour
   d'élimination, vainqueur) : les titres de la soirée (`core/historique/titres.ts`) en sont tirés.
   Les deux services ignorent les prénoms qui ne sont plus inscrits : un joueur renommé ou retiré
   pendant la partie ne revient pas en fantôme au classement ni dans l'historique, et ne reçoit pas
   les points de cette partie-là.

   Un jeu sans points pour la soirée, comme La taupe, Les faussaires, Les complices, Les filous et
   Ne quittez pas, n'appelle ni l'un ni l'autre.

### Retirer un jeu

Retirer un jeu, c'est supprimer son dossier, ses scénarios et son entrée du registre, puis ajouter
son nom à `JEUX_RETIRES` (`registre.ts`) pour que le palmarès le nomme encore. Son ancienne adresse
ramène à l'accueil d'elle-même (celle d'un jeu remplacé se redirige dans `app.routes.ts`), et ce
qu'il a laissé dans le stockage du téléphone est ignoré.

## Les mots de L'intrus

Les paires de L'intrus sont dans `src/app/games/intrus/data/paires.json`, rangées par catégorie :

```json
{ "id": "noel-et-fetes", "nom": "Noël et fêtes", "paires": [["Sapin", "Guirlande"]] }
```

Chaque paire réunit deux mots proches mais distincts, pensés pour des adultes (trois mots et 30
caractères au plus pour chacun). Le test `paires.test.ts` vérifie le fichier (forme, longueur,
typographie, doublons même inversés, au moins 20 paires par catégorie, aucun mot dans plus de deux
paires) : lancez `npm run test:domaine` après chaque modification. Une nouvelle catégorie apparaît
d'elle-même dans l'écran de configuration, dans la famille « Pour tout le monde » ; les univers qui
demandent de connaître l'œuvre (Star Wars, comics, heroic fantasy) sont rangés dans « Pour les
fans » (`ui/familles.ts`).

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

## Les thèmes de La bombe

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
l'autre, longueur) : lancez `npm run test:domaine` après chaque modification. Une nouvelle famille
doit aussi être ajoutée à la liste attendue de ce test.

Dans la configuration de La bombe, le volet « Les thèmes » propose les familles à cocher, toutes
cochées par défaut sauf « Jeux de lettres », qui demande d'épeler. Un appareil qui a déjà joué garde
ses familles : seul un appareil neuf part de ce choix, écrit au lancement de sa première partie
(`fixerLesFamilles`). Le choix est gardé sur l'appareil (clé `la-bombe:familles-ecartees`, qui
retient les familles décochées : une famille ajoutée plus tard arrive cochée). Seuls les thèmes des
familles cochées sont tirés, et un thème n'est pas rejoué tant qu'il en reste de nouveaux dans la
sélection : les thèmes déjà joués sont gardés sur l'appareil. Une partie enregistrée avant les
familles se reprend avec tous les thèmes.

Dans le volet « Les thèmes », le lien « Thèmes de la famille » ouvre l'écran (`#/la-bombe/themes-de-la-famille`)
où la famille écrit ses propres thèmes. Un thème est nettoyé (espaces en trop retirés), non vide, de
60 caractères au plus, sans doublon (sans tenir compte de la casse, des accents ni de l'apostrophe),
et la liste compte 50 thèmes au plus. Les thèmes sont gardés sur l'appareil (clé
`la-bombe:themes-famille`) ; ils forment la famille « Thèmes de la famille », qui n'apparaît dans le
volet qu'à partir d'un thème et qui est décochée par défaut (son état coché est gardé sous la clé
`la-bombe:themes-famille-coches`). Si on la vide, elle disparaît du choix et ne compte plus. Ces
thèmes voyagent avec « Changer de téléphone », comme les mots de L'intrus : au collage, ils
s'ajoutent à ceux du téléphone sans doublon, dans la limite de 50, et le bilan dit combien n'ont pas
trouvé de place. Sur la carte du thème, un mot plus large que l'écran se coupe plutôt que de
déborder.

La famille « Pour les petits » a été retirée. Une partie enregistrée qui ne gardait qu'elle se
termine en tirant dans tous les thèmes ; si elle gardait d'autres familles, seules celles-ci
comptent. Un appareil qui ne gardait qu'elle revient aux familles par défaut, toutes cochées. Pour
les distinguer d'un choix récent, chaque choix enregistré depuis compte `pour-les-petits` parmi les
familles écartées.

## Les alibis et les consignes des Complices

Les alibis sont dans `src/app/games/les-complices/data/alibis.json`. Chacun se lit après « Tu
étais » : « au casino », « sur une péniche ». Un bon alibi évoque des bruits, des odeurs, des gens,
et tient en quelques mots courts (30 caractères au plus), sans mettre personne mal à l’aise. Les
consignes, dans `questions.json`, demandent une chose concrète, jamais intime, à dire en un mot :
« Un bruit ». Une bonne consigne a, pour tous les alibis, des réponses vagues qui vont à beaucoup de
lieux et des réponses précises qui trahissent. Les `questions` servent aux deux premiers mots. Les
`relances`, une dizaine, servent au troisième, après la première discussion : du concret qui met une
histoire à l’épreuve et marche avec tous les alibis (« Quelqu’un que tu as croisé »). « Un moyen d’y
aller » n’y va pas : il trahit trop. Une partie enregistrée avec les deux questions d’avant se
termine avec elles. Le test `donnees.test.ts` vérifie les deux fichiers. Un alibi ou une consigne
déjà passés sur l’appareil ne reviennent pas tant qu’il en reste assez de nouveaux
(`les-complices:deja-vus`).

Dans le volet « Les alibis », le lien « Alibis de la famille » ouvre l’écran
(`#/les-complices/alibis-de-la-famille`) où la famille écrit ses propres lieux, à lire après « Tu
étais » : « chez mamie Jeanne ». Un alibi est nettoyé (`nettoyerMot` : espaces en trop retirés),
non vide, de 40 caractères au plus, et ne double ni un autre alibi de la famille ni un alibi du jeu
(`memeMot` : sans tenir compte de la casse, des accents, des espaces en trop ni de l’apostrophe) ;
la liste compte 50 alibis au plus (`session/alibis-famille.ts`). Les alibis sont gardés sur
l’appareil (clé `les-complices:alibis-famille`) et voyagent avec « Changer de téléphone », comme
les thèmes de La bombe : au collage, ils s’ajoutent à ceux du téléphone sans doublon, dans la
limite de 50, et le bilan dit combien n’ont pas trouvé de place. L’option « Avec les alibis de la
famille », décochée par défaut, les mêle à ceux du jeu au moment du tirage (`alibisAJouer`), et la
règle des alibis déjà vus vaut pour eux aussi.

## Les questions de Ne quittez pas

Tout est dans `src/app/games/ne-quittez-pas/data/informateur.json`. Les `questions` et les
`reactions` (posées juste après l’indice) sont banales pour celui qui répond, et étranges pour la
table qui n’entend que ses réponses : « C’est lourd, à votre avis ? ». Huit mots au plus, une
réponse libre et courte, rien d’intime, et rien qui parle des camps. Les `jeux` (« Parle tout
bas. ») sont demandés aux deux camps, sans jamais presser personne. Le test `donnees.test.ts`
vérifie le fichier. Une question déjà passée sur l’appareil ne revient pas tant qu’il en reste assez
de nouvelles (`ne-quittez-pas:deja-vus`).

## La voix des règles

« Écouter » lit le but et les étapes de chaque jeu avec des phrases enregistrées à l'avance, dans
`public/voix/` : un fichier MP3 par phrase, gardé hors ligne. Le nom du fichier vient du texte
(`src/app/core/voix/enregistrements.ts`). S'il en manque un, la voix du téléphone lit à la place.

Changer une phrase de `but` ou de `etapes` demande donc un nouvel enregistrement. Le test
`enregistrements.test.ts` nomme les phrases à enregistrer et les fichiers à supprimer.

Les enregistrements viennent de [Supertonic 3](https://huggingface.co/Supertone/supertonic-3)
(licence OpenRAIL-M) : voix `M5`, langue `fr`, 16 étapes, vitesse 1. Avant l'enregistrement, on
retire les guillemets, on écrit les nombres en lettres, et on corrige la prononciation de quelques
mots (« gagnent » écrit « gagne », « camps » écrit « kan »). Une transcription automatique relit
ensuite chaque son. Les fichiers sont en mono, à 48 kbit/s. La licence demande de signaler une voix
de synthèse : l'écran l'écrit sous le bouton.
