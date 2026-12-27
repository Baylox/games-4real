import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { avecInsecables, ecrireRegles, type ReglesDuJeu } from '../../../shared/ui/regles/regles';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import type { CodeErreur } from '../domaine/types';
import { MOTS_AVANT_LA_DISCUSSION } from '../session/session';

/** Les règles affichées sur l'écran de configuration : une idée par ligne, des phrases courtes. */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Les deux complices doivent se trouver, et les innocents doivent les démasquer ou les tromper.',
    etapes: [
      'Chacun lit sa carte en secret : son camp et son alibi. L’alibi est le lieu où tu as passé la soirée.',
      'Les deux complices ont le même alibi, mais ils ne savent pas qui est l’autre. Chaque innocent a un alibi différent.',
      'Le téléphone demande une chose, comme un bruit. Chacun répond à voix haute, en un seul mot qui rappelle son alibi. Tout le monde a le droit de mentir.',
      'Tu es innocent : mens pour ressembler à un complice. Un complice qui te prend pour l’autre rate son vote. C’est bon pour les innocents.',
      'Après deux mots chacun, discutez. Le téléphone demande alors une dernière chose. Chacun redit ses deux premiers mots et ajoute le nouveau. Discutez encore un peu.',
      'Votez en secret : chacun touche les deux complices. Le téléphone compte qui a trouvé les deux. Si plus de complices que d’innocents ont trouvé, les complices gagnent. Sinon, même à égalité, les innocents gagnent.',
    ],
    details: [
      {
        titre: 'Avant de jouer',
        lignes: [
          `Le jeu se joue de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM}. Deux joueurs, tirés en secret, sont complices.`,
          'Dans L’intrus, la table cherche un seul joueur. Ici, il y en a deux, et ils se cherchent aussi.',
          'Tu peux ajouter tes propres alibis dans le volet « Les alibis ». Ils sont tirés comme ceux du jeu.',
        ],
      },
      {
        titre: 'Ta carte',
        lignes: [
          'Personne ne montre sa carte.',
          'Une carte oubliée se relit avant le vote : touche « Relire une carte ».',
        ],
      },
      {
        titre: 'Dire un mot',
        lignes: [
          'L’écran nomme la personne qui répond en premier. Ensuite, faites le tour de la table.',
          'Tout le monde dit un mot. Un petit mot devant est permis, comme dans « un choc ».',
          'Tu peux redire le mot d’un autre.',
          'Au dernier tour, on redit tout : « Craquement, souffler, cousin. »',
        ],
      },
      {
        titre: 'Discuter',
        lignes: [
          'Vous pouvez dire où vous étiez, en vrai ou en faux. Personne n’est obligé de répondre.',
          'Un complice reste discret : trop clair, il se fait repérer par les innocents.',
        ],
      },
      {
        titre: 'Pourquoi un innocent ment',
        lignes: [
          'C’est permis, jamais obligé. Un innocent peut aussi dire la vérité.',
          'Un complice trompé touche un mauvais prénom : il ne compte pas parmi ceux qui ont trouvé.',
          'Si aucun complice ne trouve l’autre, les innocents gagnent, même sans avoir trouvé la paire.',
        ],
      },
      {
        titre: 'Le vote',
        lignes: [
          'Chacun touche deux prénoms. Il faut les deux bons : un seul ne compte pas.',
          'Un complice touche son prénom et celui de l’autre, qu’il a dû deviner.',
          'Un innocent ne touche jamais son propre prénom : son vote serait forcément faux.',
          'Il n’y a aucun point à garder pour la partie suivante.',
        ],
      },
    ],
  });
}

export interface Exemple {
  readonly intro: string;
  readonly etapes: readonly string[];
}

/** Une partie racontée pas à pas, affichée sous les règles. */
export function exempleDePartie(): Exemple {
  const { intro, etapes } = {
    intro:
      'Alice, Bruno, Chloé, David et Emma jouent. Bruno et Emma sont complices : ils étaient au casino.',
    etapes: [
      'Le téléphone demande un bruit. Alice était au zoo. Elle dit la vérité : « Des cris. »',
      'Bruno reste discret : « Des voix. » Chloé était au bowling : « Un choc. »',
      'David était dans un phare : « Le vent. » Emma dit : « Une sonnerie. »',
      'Le téléphone demande une couleur. Bruno pense au tapis de jeu : « Vert. »',
      'Chloé est innocente, mais elle ment pour attirer Bruno : « Vert », elle aussi. Emma dit : « Rouge. »',
      'Première discussion. Chloé tente sa chance : « J’étais au casino. » C’est faux. Emma se tait : elle a le droit.',
      'Le téléphone demande un souvenir à rapporter. Emma redit tout : « Sonnerie, rouge, jeton. »',
      'Dernière discussion, plus courte. Puis chacun vote en secret.',
      'Emma touche Emma et Bruno : elle a trouvé. Bruno touche Bruno et Chloé : il s’est fait piéger.',
      'David touche Bruno et Emma : il a trouvé. Alice et Chloé se sont trompées.',
      'Un complice et un innocent ont trouvé. C’est l’égalité : les innocents gagnent.',
      'Sans le mensonge de Chloé, Bruno trouvait Emma. Deux complices contre un innocent : les complices gagnaient.',
    ],
  };
  return { intro: avecInsecables(intro), etapes: etapes.map(avecInsecables) };
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer aux Complices.`;
    case 'TROP_DE_JOUEURS':
      return `Les complices se jouent à ${JOUEURS_MAXIMUM} joueurs au plus.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'PRENOM_EN_DOUBLE':
      return 'Deux joueurs portent le même prénom.';
    case 'LISTE_TROP_COURTE':
      return 'Il n’y a pas assez d’alibis pour cette partie.';
    case 'CHOIX_INVALIDE':
      return 'Touche deux prénoms différents.';
  }
}

/** Les alibis du jeu en ont 30 au plus ; la carte est taillée pour eux. */
const LONGUEUR_D_UN_LIEU_COURT = 30;

/**
 * Un alibi de la famille peut être plus long que ceux du jeu : la carte l'écrit alors plus petit,
 * pour qu'il tienne sans qu'elle grandisse.
 */
export function estUnLieuLong(alibi: string): boolean {
  return alibi.length > LONGUEUR_D_UN_LIEU_COURT;
}

/** Le résumé du volet « Les alibis », lisible volet replié. */
export function resumeAlibis(avecAlibisFamille: boolean): string {
  return avecAlibisFamille ? 'Avec les alibis de la famille' : 'Les alibis du jeu';
}

/** Sous la case « Avec les alibis de la famille ». */
export function descriptionAlibisFamille(): string {
  return 'Tes alibis rejoignent ceux du jeu. Chaque carte est tirée dans cette liste.';
}

/** Au-dessus du lien vers l'écran « Alibis de la famille ». */
export function aideAlibisFamille(): string {
  return 'Une maison, une fête, une voiture de la famille\u00a0: écris tes propres alibis.';
}

export function descriptionSons(): string {
  return 'Deux notes à la fin de la partie.';
}

export function descriptionVibrations(): string {
  return 'Le téléphone vibre la première fois qu’une carte s’ouvre, jamais quand on la relit.';
}

export function consigneLecture(mode: ModeAffichageMot, visible: boolean): string {
  if (mode === 'toucher') {
    return visible ? 'Touche encore pour cacher ta carte' : 'Touche ici pour lire ta carte';
  }
  return visible ? 'Relâche pour cacher ta carte' : 'Maintiens ici pour lire ta carte';
}

export const texteDuCamp = (complice: boolean): string => (complice ? 'Complice' : 'Innocent');

/** Juste au-dessus du lieu. « Vous » rappelle au complice qu'il n'était pas seul. */
export const introDeLAlibi = (complice: boolean): string => (complice ? 'Vous étiez' : 'Tu étais');

/** La mission. Aussi longue pour les deux camps : de loin, les deux cartes se ressemblent. */
export const aideDeLaCarte = (complice: boolean): string =>
  avecInsecables(
    complice
      ? 'Trouve l’autre complice. Conseil : méfie-toi des innocents, ils te piègent.'
      : 'Trouve les deux complices. Conseil : fais semblant d’en être un, ils se tromperont.',
  );

export const libelleApresLecture = (dernier: boolean): string =>
  dernier ? 'Premier mot' : 'Joueur suivant';

export const libelleApresVote = (dernier: boolean): string =>
  dernier ? 'Finir le vote' : 'Joueur suivant';

/**
 * Ce qu'un lecteur d'écran dit après chaque toucher du vote : le prénom enlevé, le prénom
 * choisi, puis le décompte. Tutoiement, pour éviter tout accord de genre sur le prénom.
 */
export function annonceDuVote({
  choisi,
  retire,
  nombre,
}: {
  readonly choisi?: string;
  readonly retire?: string;
  readonly nombre: number;
}): string {
  const gestes = [
    ...(retire === undefined ? [] : [`tu enlèves ${retire}`]),
    ...(choisi === undefined ? [] : [`tu choisis ${choisi}`]),
  ].join(' et ');
  return `${gestes.charAt(0).toUpperCase()}${gestes.slice(1)}. ${nombre} choix sur 2.`;
}

export const libelleQuestion = (numero: number, nombre: number): string =>
  `Mot ${numero} sur ${nombre}`;

export function libelleApresQuestion(numero: number, nombre: number): string {
  if (numero === nombre) {
    return 'Dernière discussion';
  }
  return numero === MOTS_AVANT_LA_DISCUSSION ? 'Ouvrir la discussion' : 'Mot suivant';
}

export const consigneDuMot = (numero: number): string =>
  numero > MOTS_AVANT_LA_DISCUSSION
    ? 'Chacun redit ses deux premiers mots, puis ajoute le nouveau.'
    : 'Pense à ton alibi. Chacun dit un seul mot. Mentir est permis.';

export const libelleDebat = (resteUnMot: boolean): string =>
  resteUnMot ? 'Première discussion' : 'Dernière discussion';

export const consigneDuDebat = (resteUnMot: boolean): string =>
  resteUnMot
    ? 'Vous pouvez dire où vous étiez, en vrai ou en faux. Personne n’est obligé de répondre.'
    : 'Faites court. Repensez aux premiers mots de chacun, puis votez en secret.';

export const libelleApresDebat = (resteUnMot: boolean): string =>
  resteUnMot ? 'Dernier mot' : 'Passer au vote';

const NOMBRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit'];

/** « Un partout : les innocents gagnent. » Le plus grand nombre d'abord. */
export function verdictEnChiffres(trouveurs: number, temoins: number): string {
  const plus = NOMBRES[Math.max(trouveurs, temoins)];
  const compte =
    trouveurs === temoins
      ? `${plus} partout`
      : `${plus} contre ${NOMBRES[Math.min(trouveurs, temoins)]}`;
  const vainqueur = trouveurs > temoins ? 'complices' : 'innocents';
  return avecInsecables(
    `${compte.charAt(0).toUpperCase()}${compte.slice(1)} : les ${vainqueur} gagnent.`,
  );
}
