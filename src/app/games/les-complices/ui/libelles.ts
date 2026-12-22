import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import type { Camp, CodeErreur } from '../domaine/types';

/** Les règles affichées sur l'écran de configuration : une idée par ligne, des phrases courtes. */
export function reglesDuJeu(): readonly string[] {
  return [
    'Dans L’intrus, la table cherche un seul joueur. Ici, deux complices se cherchent, et les autres se font passer pour eux.',
    `Le jeu se joue de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM}. Deux joueurs, tirés en secret, sont complices.`,
    'Chacun lit sa carte en secret. Elle dit son camp et son alibi : le lieu où il a passé la soirée.',
    'Les deux complices ont le même alibi. Mais ils ne savent pas qui est l’autre. Chaque innocent a un alibi différent.',
    'Le téléphone demande trois choses, une par une. Par exemple : un bruit, puis une couleur, puis un objet.',
    'À chaque fois, chacun répond à voix haute, en un seul mot. Ce mot va avec son alibi, ou il ment.',
    'Tout le monde a le droit de mentir. Un complice reste discret. Un innocent peut se faire passer pour un complice.',
    'Une carte oubliée se relit pendant la discussion.',
    'Puis chacun touche deux prénoms en secret : ceux des deux complices. Un complice touche son prénom et celui de l’autre.',
    'On compte ceux qui ont trouvé la bonne paire. Plus de complices que d’innocents : les complices gagnent.',
    'Sinon, les innocents gagnent, même à égalité. Il n’y a aucun point à compter.',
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
      'Le téléphone demande un bruit. Alice était au zoo. Elle dit la vérité : « Des cris. »',
      'Bruno reste discret : « Des voix. » Emma aussi : « Une sonnerie. »',
      'David était dans un phare : « Le vent. »',
      'Chloé était au bowling : « Un choc. »',
      'Le téléphone demande une couleur. Emma dit : « Rouge. » Bruno ose : « Vert. »',
      'Chloé est innocente, mais elle ment pour attirer Bruno : « Vert aussi. »',
      'Le téléphone demande une chose qu’on peut perdre. Emma dit : « Sa chemise. » Chloé dit : « Un pari. »',
      'La table accuse Chloé, qui proteste. Puis chacun vote en secret.',
      'Emma a trouvé Bruno. Mais Bruno a choisi Chloé : son mensonge a marché.',
      'David a trouvé Bruno et Emma. Un complice, un innocent : c’est l’égalité. Les innocents gagnent.',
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
  dernier ? 'Premier mot' : 'Joueur suivant';

export const libelleApresVote = (dernier: boolean): string =>
  dernier ? 'Finir le vote' : 'Joueur suivant';

export const libelleQuestion = (numero: number, nombre: number): string =>
  `Mot ${numero} sur ${nombre}`;

export const libelleApresQuestion = (numero: number, nombre: number): string =>
  numero < nombre ? 'Mot suivant' : 'Ouvrir le débat';

export const titreFin = (vainqueur: Camp): string =>
  vainqueur === 'complices' ? 'Les complices gagnent' : 'Les innocents gagnent';

/** Combien de complices ont trouvé l'autre, puis combien d'innocents ont trouvé la paire. */
export function chapeauFin(trouveurs: number, temoins: number): string {
  const phrases = [texteDesTrouveurs(trouveurs)];
  if (temoins > 0 || trouveurs > 0) {
    phrases.push(texteDesTemoins(temoins));
  }
  if (temoins > 0 && temoins === trouveurs) {
    phrases.push('À égalité, les innocents gagnent.');
  }
  return phrases.join(' ');
}

function texteDesTrouveurs(trouveurs: number): string {
  if (trouveurs === 0) {
    return 'Aucun complice n’a trouvé l’autre.';
  }
  return trouveurs === 1
    ? 'Un seul complice a trouvé l’autre.'
    : 'Les deux complices se sont trouvés.';
}

function texteDesTemoins(temoins: number): string {
  if (temoins === 0) {
    return 'Aucun innocent ne les a démasqués.';
  }
  return temoins === 1
    ? 'Un seul innocent les a démasqués.'
    : `${temoins} innocents les ont démasqués.`;
}

/** Combien d'innocents ont touché le prénom de celui qui bluffait. */
export const texteDesSoupcons = (soupcons: number): string =>
  soupcons === 1 ? 'Un innocent y a cru.' : `${soupcons} innocents y ont cru.`;
