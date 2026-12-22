import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import type { Camp, CodeErreur } from '../domaine/types';
import { GRANDE_TABLEE } from '../domaine/verdict';

/** Les règles affichées sur l'écran de configuration : une idée par ligne, des phrases courtes. */
export function reglesDuJeu(): readonly string[] {
  return [
    `Le jeu se joue de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM}. Deux joueurs, tirés en secret, sont complices.`,
    'Chacun lit sa carte en secret. Elle dit son camp et son alibi : le lieu où il a passé la soirée.',
    'Les deux complices ont le même alibi. Mais ils ne savent pas qui est l’autre. Chaque innocent a un alibi différent.',
    'Le téléphone pose deux questions sur la soirée. Chacun répond à voix haute, en une phrase.',
    'Tout le monde a le droit de mentir. Un complice reste discret. Un innocent peut se faire passer pour un complice.',
    'Une carte oubliée se relit pendant la discussion.',
    'Puis chacun touche deux prénoms en secret : ceux des deux complices. Un complice touche son prénom et celui de l’autre.',
    `Les complices gagnent s’ils se sont trouvés tous les deux, sans être démasqués. Il suffit que deux innocents les trouvent pour les démasquer. Il en faut trois à partir de ${GRANDE_TABLEE} joueurs.`,
    'Sinon, les innocents gagnent. Il n’y a aucun point à compter.',
  ].map(avecInsecables);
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
      'Première question : « Qu’est-ce qu’on entendait là-bas ? »',
      'Alice était au zoo. Elle dit la vérité : « Des cris. »',
      'Bruno reste discret : « Beaucoup de bruit, et quelqu’un qui râlait. »',
      'Chloé est innocente, mais elle ment pour l’attirer : « Chez moi aussi, ça râlait ! »',
      'David était dans un phare : « Le vent. » Emma répond : « Des petites sonneries. »',
      'Seconde question : « Qu’as-tu rapporté de ta soirée ? » Emma : « Rien. J’y ai laissé des plumes. »',
      'Chloé enchaîne : « Un mal de tête et des dettes. » La table l’accuse. Chacun vote en secret.',
      'Emma a bien trouvé Bruno. Mais Bruno a choisi Chloé : son mensonge a marché.',
      'Les complices ne se sont pas trouvés tous les deux. Les innocents gagnent.',
    ],
  };
  return { intro: avecInsecables(intro), etapes: etapes.map(avecInsecables) };
}

/** L'espace insécable avant « : », « ; », « ? », « ! » et à l'intérieur des guillemets. */
function avecInsecables(texte: string): string {
  return texte.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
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
  return 'Le téléphone vibre quand une carte s’ouvre.';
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

export const aideDeLaCarte = (complice: boolean): string =>
  complice ? 'Trouve l’autre complice.' : 'Tu as le droit de mentir.';

export const libelleApresLecture = (dernier: boolean): string =>
  dernier ? 'Première question' : 'Joueur suivant';

export const libelleApresVote = (dernier: boolean): string =>
  dernier ? 'Finir le vote' : 'Joueur suivant';

export const libelleQuestion = (numero: number): string => `Question ${numero} sur 2`;

export const libelleApresQuestion = (numero: number): string =>
  numero === 1 ? 'Question suivante' : 'Ouvrir le débat';

export const titreFin = (vainqueur: Camp): string =>
  vainqueur === 'complices' ? 'Les complices gagnent' : 'Les innocents gagnent';

export interface RaisonDeLaFin {
  readonly vainqueur: Camp;
  readonly seSontTrouves: boolean;
  /** Combien d'innocents ont trouvé la paire, et combien il en fallait. */
  readonly temoins: number;
  readonly requis: number;
}

export function chapeauFin({ vainqueur, seSontTrouves, temoins, requis }: RaisonDeLaFin): string {
  if (vainqueur === 'complices') {
    return `Ils se sont trouvés. ${texteDesTemoins(temoins, requis)}`;
  }
  if (seSontTrouves) {
    return `Les complices se sont trouvés. Mais ${temoins} innocents les ont démasqués.`;
  }
  const rate = 'Les complices ne se sont pas trouvés.';
  return temoins >= requis ? `${rate} En plus, ${temoins} innocents les ont démasqués.` : rate;
}

function texteDesTemoins(temoins: number, requis: number): string {
  if (temoins === 0) {
    return 'Personne ne les a démasqués.';
  }
  return temoins === 1
    ? `Un seul innocent les a démasqués, il en fallait ${requis}.`
    : `Seuls ${temoins} innocents les ont démasqués, il en fallait ${requis}.`;
}

/** Combien d'innocents ont touché le prénom de celui qui bluffait. */
export const texteDesSoupcons = (soupcons: number): string =>
  soupcons === 1 ? 'Un innocent y a cru.' : `${soupcons} innocents y ont cru.`;
