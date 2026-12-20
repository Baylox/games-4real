import { listerPrenoms } from '../../../shared/ui/format';
import {
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
} from '../domaine/configuration';
import type { Papillote } from '../domaine/couleurs';
import { POINTS_DU_DERNIER_EN_LICE, POINTS_PAR_PAPILLOTE_JUSTE } from '../domaine/points';
import type { CodeErreur } from '../domaine/types';

const NOM_DU_JEU = 'La guirlande';

/** Le nom de l'option, tel qu'affiché dans l'écran de configuration. */
export const OPTION_DEUX_PAPILLOTES = 'Deux papillotes à la fois';

/** Espace insécable, avant « : », « ; », « ! », « ? » et à l'intérieur des guillemets. */
const INS = ' ';

/** « 3 ou 5 », « 3, 5 ou 10 » */
function enumerer(nombres: readonly number[]): string {
  return `${nombres.slice(0, -1).join(', ')} ou ${nombres[nombres.length - 1]}`;
}

function points(nombre: number): string {
  return `${nombre} ${nombre >= 2 ? 'points' : 'point'}`;
}

function cite(texte: string): string {
  return `«${INS}${texte}${INS}»`;
}

/**
 * Les règles affichées sur l'écran de configuration. Les nombres viennent du domaine : une règle
 * qui change dans le jeu change ici aussi.
 */
export function reglesDuJeu(): readonly string[] {
  return [
    `Chacun rejoue de mémoire la guirlande de papillotes, puis en ajoute une${INS}; qui se trompe est éliminé.`,
    `De ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs présents (les joueurs en pause ne jouent pas), dans l’ordre de la tablée. ${enumerer(MANCHES_POSSIBLES)} manches (${MANCHES_PAR_DEFAUT} par défaut).`,
    `Chaque manche commence par une guirlande vide${INS}; le premier joueur ajoute simplement une papillote. Le joueur qui ouvre la manche change à chaque manche, en suivant la tablée.`,
    `À son tour, le joueur rejoue toute la guirlande dans l’ordre, puis ajoute une papillote au bout. L’écran ne montre jamais la guirlande à rejouer${INS}: chaque papillote touchée s’illumine en grand, c’est ainsi que la table la mémorise.`,
    `Une papillote fausse élimine le joueur pour la manche${INS}; le téléphone montre alors la bonne guirlande. Les autres continuent avec la même guirlande.`,
    `Quand il ne reste qu’un joueur, la manche s’arrête${INS}: il marque ${points(POINTS_DU_DERNIER_EN_LICE)} de plus. ${points(POINTS_PAR_PAPILLOTE_JUSTE)} par papillote rejouée juste, pour tout le monde.`,
    `Les points vont au classement de la soirée${INS}; en fin de partie, le téléphone montre les points de chacun et le classement.`,
    `Les six papillotes se reconnaissent aussi sans leur couleur, à leur symbole et à leur nom${INS}: cœur rouge, sapin vert, étoile or, flocon bleu, lune violette, cloche orange.`,
    `Pour corser le jeu, l’option ${cite(OPTION_DEUX_PAPILLOTES)}${INS}: chacun rejoue la guirlande puis en accroche deux au bout au lieu d’une, le premier joueur de la manche aussi. Le téléphone passe après la deuxième papillote${INS}; les points ne changent pas.`,
  ];
}

export interface Exemple {
  readonly intro: string;
  readonly etapes: readonly string[];
  /** Le début de la même manche, joué avec « Deux papillotes à la fois ». */
  readonly deuxPapillotes: string;
}

/** La manche de l'issue, racontée pas à pas sous les règles. */
export function exempleDeManche(): Exemple {
  return {
    intro: 'Alice, Bruno et Chloé jouent.',
    etapes: [
      `Alice touche une papillote parmi les six couleurs${INS}: rouge. La guirlande, c’est ${cite('rouge')}.`,
      `Bruno reçoit le téléphone, l’écran ne montre rien de la guirlande. Il touche ${cite('rouge')}${INS}: juste. Il ajoute ${cite('vert')}.`,
      `Chloé touche ${cite('rouge, vert')}${INS}: juste. Elle ajoute ${cite('or')}.`,
      `Alice touche ${cite('rouge, or')}${INS}: erreur. Le téléphone le dit tout de suite et Alice est éliminée de la manche.`,
      `On continue jusqu’à ce qu’il ne reste qu’un joueur. Chaque papillote rejouée juste rapporte ${points(POINTS_PAR_PAPILLOTE_JUSTE)}${INS}; le dernier en lice marque ${points(POINTS_DU_DERNIER_EN_LICE)} de plus.`,
    ],
    deuxPapillotes: `Avec ${cite(OPTION_DEUX_PAPILLOTES)}, Alice ouvre et accroche ${cite('rouge, vert')}. Bruno rejoue ${cite('rouge, vert')}, juste, puis accroche ${cite('or, bleu')}. Chloé doit rejouer ${cite('rouge, vert, or, bleu')}, puis en accroche deux.`,
  };
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer à ${NOM_DU_JEU}.`;
    case 'TROP_DE_JOUEURS':
      return `${NOM_DU_JEU} se joue à ${JOUEURS_MAXIMUM} joueurs au plus.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'PRENOM_EN_DOUBLE':
      return 'Deux joueurs portent le même prénom.';
    case 'NOMBRE_DE_MANCHES_INVALIDE':
      return `Choisis ${enumerer(MANCHES_POSSIBLES)} manches.`;
  }
}

export function descriptionDeuxPapillotes(): string {
  return 'Chacun rejoue la guirlande puis en accroche deux au bout au lieu d’une. Les points ne changent pas.';
}

export function descriptionSons(): string {
  return 'Chaque papillote a sa note, une papillote fausse sonne autrement, et une fanfare salue la fin de la partie.';
}

export function descriptionVibrations(): string {
  return 'Le téléphone vibre quand une papillote est fausse.';
}

export function titrePassage(prenom: string): string {
  return `Passe le téléphone à ${prenom}`;
}

export function libelleManche(manche: number, manches: number): string {
  return `Manche ${manche} sur ${manches}`;
}

/**
 * `longueur` : nombre de papillotes de la guirlande à rejouer. `parTour` : papillotes à accrocher
 * ensuite, deux avec « Deux papillotes à la fois ».
 */
export function consignePassage(prenom: string, longueur: number, parTour: 1 | 2 = 1): string {
  if (longueur === 0) {
    const aAccrocher = parTour === 2 ? 'les deux premières papillotes' : 'la première papillote';
    return `${prenom}, tu ouvres la manche${INS}: touche ${cite('C’est moi')}, puis accroche ${aAccrocher}.`;
  }
  const aRejouer = longueur === 1 ? 'la papillote' : `les ${longueur} papillotes`;
  return `${prenom}, touche ${cite('C’est moi')} quand tu tiens le téléphone${INS}: rejoue ${aRejouer} de la guirlande, puis ajoutes-en ${parTour === 2 ? 'deux' : 'une'}.`;
}

export function tourDe(prenom: string): string {
  return `À toi, ${prenom}${INS}!`;
}

/**
 * Ce que le joueur doit faire, d'après sa seule progression : rien de la guirlande elle-même.
 * `longueur` : papillotes à rejouer ; `ajoutees` : papillotes déjà accrochées pendant ce tour ;
 * `parTour` : papillotes à accrocher, deux avec « Deux papillotes à la fois ».
 */
export function consigneJeu(
  rejouees: number,
  longueur: number,
  ajoutees = 0,
  parTour: 1 | 2 = 1,
): string {
  if (rejouees < longueur) {
    return `Rejoue la guirlande de mémoire, papillote ${rejouees + 1} sur ${longueur}.`;
  }
  if (ajoutees > 0) {
    return 'Ajoute encore une papillote.';
  }
  const nombre = parTour === 2 ? 'deux papillotes' : 'une papillote';
  if (longueur === 0) {
    return `Touche ${nombre} pour commencer la guirlande.`;
  }
  return `Bravo${INS}! Ajoute ${nombre} au bout de la guirlande.`;
}

export function titreErreur(prenom: string): string {
  return `Raté, ${prenom}${INS}!`;
}

/** « 1re », « 2e »… */
function ordinal(rang: number): string {
  return rang === 1 ? '1re' : `${rang}e`;
}

/** `rang` : position, à partir de 0, de la papillote manquée. */
export function texteErreur(
  prenom: string,
  touchee: Papillote,
  attendue: Papillote,
  rang: number,
): string {
  return `La ${ordinal(rang + 1)} papillote était ${attendue.libelle}, pas ${touchee.libelle}. ${prenom} quitte la manche.`;
}

/** `suivant` : celui qui reprend la guirlande, `null` quand il ne reste qu'un joueur. */
export function consigneApresErreur(suivant: string | null): string {
  return suivant === null
    ? 'Plus qu’une personne en lice.'
    : `${suivant} reprend la même guirlande.`;
}

export function libelleSuiteErreur(finDeManche: boolean): string {
  return finDeManche ? 'Fin de la manche' : 'Joueur suivant';
}

export function titreBilan(prenom: string): string {
  return `${prenom} remporte la manche`;
}

export function texteBilan(longueur: number): string {
  return `La guirlande comptait ${longueur} ${longueur >= 2 ? 'papillotes' : 'papillote'}.`;
}

export function libelleJustes(nombre: number): string {
  if (nombre === 0) {
    return 'aucune papillote juste';
  }
  return nombre === 1 ? '1 papillote juste' : `${nombre} papillotes justes`;
}

export function consigneBilan(ouvreur: string, derniere: boolean): string {
  return derniere ? 'C’était la dernière manche.' : `${ouvreur} ouvre la manche suivante.`;
}

export function libelleSuiteBilan(derniere: boolean): string {
  return derniere ? 'Voir les résultats' : 'Manche suivante';
}

/** `gagnants` : ceux qui ont le plus de points. S'ils sont tous là, personne ne gagne. */
export function titreFin(gagnants: readonly string[], nombreJoueurs: number): string {
  if (gagnants.length >= nombreJoueurs) {
    return 'Égalité parfaite';
  }
  return `${listerPrenoms(gagnants)} ${gagnants.length >= 2 ? 'gagnent' : 'gagne'} la partie`;
}

export function bilanFin(manches: number): string {
  return `${manches} ${manches >= 2 ? 'manches jouées' : 'manche jouée'}.`;
}

export function libelleDerniersEnLice(nombre: number): string {
  if (nombre === 0) {
    return 'aucune manche remportée';
  }
  return nombre === 1 ? '1 manche remportée' : `${nombre} manches remportées`;
}
