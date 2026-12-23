import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { avecInsecables, ecrireRegles, type ReglesDuJeu } from '../../../shared/ui/regles/regles';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import type { CodeErreur } from '../domaine/types';
import { MOTS_AVANT_LA_DISCUSSION } from '../session/session';

/** Les règles affichées sur l'écran de configuration : une idée par ligne, des phrases courtes. */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Deux complices se cherchent, et les autres se font passer pour eux.',
    etapes: [
      'Chacun lit en secret son camp et son alibi : le lieu où il a passé la soirée.',
      'Les deux complices ont le même alibi. Mais ils ne savent pas qui est l’autre.',
      'Le téléphone demande une chose, comme un bruit. Chacun répond à voix haute, en un seul mot. Tout le monde a le droit de mentir.',
      'Après deux mots, discutez. Vous pouvez dire où vous étiez, en vrai ou en faux. Personne n’est obligé de répondre.',
      'Le téléphone demande un dernier mot. Chacun redit ses deux premiers mots, puis ajoute le nouveau. Discutez encore un peu.',
      'Votez en secret : chacun touche les deux complices. Les complices gagnent s’ils sont plus nombreux que les innocents à les trouver. À égalité, les innocents gagnent.',
    ],
    details: [
      {
        titre: 'Avant de jouer',
        lignes: [
          `Le jeu se joue de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM}. Deux joueurs, tirés en secret, sont complices.`,
          'Chaque innocent a un alibi différent.',
          'Dans L’intrus, la table cherche un seul joueur. Ici, il y en a deux, et ils se cherchent aussi.',
        ],
      },
      {
        titre: 'Bien mentir',
        lignes: [
          'Ton mot va avec ton alibi, ou tu mens.',
          'Un complice reste discret.',
          'Un innocent peut se faire passer pour un complice. S’il en trompe un, ce complice vote faux.',
          'Au dernier tour, on redit tout : « Craquement, souffler, cousin. »',
        ],
      },
      {
        titre: 'Ta carte',
        lignes: ['Une carte oubliée se relit pendant la discussion.'],
      },
      {
        titre: 'Le vote',
        lignes: [
          'Un complice touche son prénom et celui de l’autre.',
          'Le téléphone compte ceux qui ont touché les deux bons prénoms, camp par camp.',
          'Il n’y a aucun point à compter.',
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
      'Alice, Bruno, Chloé, David et Emma jouent. Bruno et Emma étaient tous les deux au casino.',
    etapes: [
      'Le téléphone demande un bruit. Alice était au zoo. Elle dit la vérité : « Des cris. »',
      'Bruno reste discret : « Des voix. » Emma aussi : « Une sonnerie. »',
      'David était dans un phare : « Le vent. »',
      'Chloé était au bowling : « Un choc. »',
      'Le téléphone demande une couleur. Emma dit : « Rouge. » Bruno ose : « Vert. »',
      'Chloé est innocente, mais elle ment pour attirer Bruno : « Vert aussi. »',
      'Première discussion. Chloé dit qu’elle était au casino. Emma ne répond pas : elle a le droit.',
      'Le téléphone demande un souvenir à rapporter. Emma redit tout : « Sonnerie, rouge, jeton. »',
      'Dernière discussion, plus courte. David repense à la sonnerie d’Emma. Puis chacun vote en secret.',
      'Emma a trouvé Bruno. Mais Bruno a choisi Chloé : son mensonge a marché.',
      'David a trouvé Bruno et Emma. Un complice, un innocent : c’est l’égalité. Les innocents gagnent.',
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
      ? 'Trouve l’autre complice. Méfie-toi des innocents : ils mentent pour te tromper.'
      : 'Trouve les deux complices. Tu peux te faire passer pour l’un d’eux : ils se tromperont.',
  );

export const libelleApresLecture = (dernier: boolean): string =>
  dernier ? 'Premier mot' : 'Joueur suivant';

export const libelleApresVote = (dernier: boolean): string =>
  dernier ? 'Finir le vote' : 'Joueur suivant';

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
