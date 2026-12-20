import { listerPrenoms } from '../../../shared/ui/format';
import {
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  TOURS_PAR_DEFAUT,
  TOURS_POSSIBLES,
} from '../domaine/configuration';
import type { Papillote } from '../domaine/couleurs';
import { POINTS_DU_DERNIER_EN_LICE, POINTS_PAR_PAPILLOTE_JUSTE } from '../domaine/points';
import type { CodeErreur, NombreDeTours } from '../domaine/types';

const NOM_DU_JEU = 'La guirlande';

/** Le nom de l'option, tel qu'affiché dans l'écran de configuration. */
export const OPTION_DEUX_PAPILLOTES = 'Deux papillotes à la fois';

/** Le nom de l'option qui fait rejouer la guirlande de la fin au début. */
export const OPTION_A_REBOURS = 'À rebours';

/** Rappel glissé dans les consignes d'une partie « À rebours ». */
const A_REBOURS = 'à rebours, de la dernière à la première';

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
    `De ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs présents (les joueurs en pause ne jouent pas), dans l’ordre de la tablée. ${enumerer(TOURS_POSSIBLES)} tours de table (${TOURS_PAR_DEFAUT} par défaut)${INS}: autant de manches que de joueurs, ou deux fois plus.`,
    `Chaque manche commence par une guirlande vide${INS}; le premier joueur ajoute simplement une papillote. Le joueur qui ouvre la manche change à chaque manche, en suivant la tablée${INS}: chacun ouvre une manche par tour de table.`,
    `À son tour, le joueur rejoue toute la guirlande dans l’ordre, puis ajoute une papillote au bout. L’écran ne montre jamais la guirlande à rejouer${INS}: chaque papillote touchée s’illumine en grand, c’est ainsi que la table la mémorise.`,
    `Une papillote fausse élimine le joueur pour la manche${INS}; le téléphone montre alors la papillote qu’il fallait toucher et celle qui a été touchée, jamais toute la guirlande. Les autres continuent avec la même guirlande.`,
    `Quand il ne reste qu’un joueur, la manche s’arrête${INS}: il marque ${points(POINTS_DU_DERNIER_EN_LICE)} de plus. ${points(POINTS_PAR_PAPILLOTE_JUSTE)} par papillote rejouée juste, pour tout le monde.`,
    `Les points vont au classement de la soirée${INS}; en fin de partie, le téléphone montre les points de chacun et le classement.`,
    `Les six papillotes se reconnaissent aussi sans leur couleur, à leur symbole et à leur nom${INS}: cœur rouge, sapin vert, étoile or, flocon bleu, lune violette, cloche orange.`,
    `Pour corser le jeu, l’option ${cite(OPTION_DEUX_PAPILLOTES)}${INS}: chacun rejoue la guirlande puis en accroche deux au bout au lieu d’une, le premier joueur de la manche aussi. Le téléphone passe après la deuxième papillote${INS}; les points ne changent pas.`,
    `Autre option, ${cite(OPTION_A_REBOURS)}${INS}: chacun rejoue la guirlande de la dernière papillote à la première, puis en ajoute une au bout comme d’habitude. Avec ${cite(OPTION_DEUX_PAPILLOTES)}, les deux dernières accrochées se rejouent donc en premier, la dernière d’abord. Les points ne changent pas.`,
  ];
}

export interface Exemple {
  readonly intro: string;
  readonly etapes: readonly string[];
  /** Le début de la même manche, joué avec « Deux papillotes à la fois ». */
  readonly deuxPapillotes: string;
  /** Une guirlande rejouée avec « À rebours ». */
  readonly aRebours: string;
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
    aRebours: `Avec ${cite(OPTION_A_REBOURS)}, la guirlande est ${cite('rouge, vert, bleu')}. Chloé touche ${cite('bleu, vert, rouge')}, juste, puis ajoute ${cite('or')}. Alice doit alors toucher ${cite('or, bleu, vert, rouge')}, puis en ajoute une.`,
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
    case 'NOMBRE_DE_TOURS_INVALIDE':
      return `Choisis ${enumerer(TOURS_POSSIBLES)} tours de table.`;
  }
}

/** Le choix tel qu'affiché : « 1 tour », « 2 tours ». */
export function libelleTours(tours: NombreDeTours): string {
  return tours === 1 ? '1 tour' : `${tours} tours`;
}

/** Ce que donnent ces tours avec les joueurs présents : « 4 manches : chacun ouvre une manche. » */
export function descriptionTours(tours: NombreDeTours, nombreJoueurs: number): string {
  const ouvertes = tours === 1 ? 'une manche' : 'deux manches';
  return `${tours * nombreJoueurs} manches${INS}: chacun ouvre ${ouvertes}.`;
}

export function descriptionDeuxPapillotes(): string {
  return 'Chacun rejoue la guirlande puis en accroche deux au bout au lieu d’une. Les points ne changent pas.';
}

export function descriptionARebours(): string {
  return 'Chacun rejoue la guirlande de la dernière papillote à la première, puis en ajoute au bout comme d’habitude. Les points ne changent pas.';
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
 * ensuite, deux avec « Deux papillotes à la fois ». `aRebours` : rappel de l'ordre, dès qu'il y a
 * un ordre à respecter (deux papillotes ou plus).
 */
export function consignePassage(
  prenom: string,
  longueur: number,
  parTour: 1 | 2 = 1,
  aRebours = false,
): string {
  if (longueur === 0) {
    const aAccrocher = parTour === 2 ? 'les deux premières papillotes' : 'la première papillote';
    return `${prenom}, tu ouvres la manche${INS}: touche ${cite('C’est moi')}, puis accroche ${aAccrocher}.`;
  }
  const aRejouer = longueur === 1 ? 'la papillote' : `les ${longueur} papillotes`;
  const ordre = aRebours && longueur >= 2 ? ` ${A_REBOURS}` : '';
  return `${prenom}, touche ${cite('C’est moi')} quand tu tiens le téléphone${INS}: rejoue ${aRejouer} de la guirlande${ordre}, puis ajoutes-en ${parTour === 2 ? 'deux' : 'une'}.`;
}

export function tourDe(prenom: string): string {
  return `À toi, ${prenom}${INS}!`;
}

/**
 * Ce que le joueur doit faire, d'après sa seule progression : rien de la guirlande elle-même.
 * `longueur` : papillotes à rejouer ; `ajoutees` : papillotes déjà accrochées pendant ce tour ;
 * `parTour` : papillotes à accrocher, deux avec « Deux papillotes à la fois » ; `aRebours` : la
 * guirlande se rejoue de la fin au début.
 */
export function consigneJeu(
  rejouees: number,
  longueur: number,
  ajoutees = 0,
  parTour: 1 | 2 = 1,
  aRebours = false,
): string {
  if (rejouees < longueur) {
    const comment = aRebours && longueur >= 2 ? A_REBOURS : 'de mémoire';
    return `Rejoue la guirlande ${comment}, papillote ${rejouees + 1} sur ${longueur}.`;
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

/**
 * `rang` : position, à partir de 0, de la papillote manquée dans l'ordre où elle se rejoue ; avec
 * `aRebours`, en partant de la fin.
 */
export function texteErreur(
  prenom: string,
  touchee: Papillote,
  attendue: Papillote,
  rang: number,
  aRebours = false,
): string {
  const debut = aRebours ? 'En partant de la fin, la' : 'La';
  return `${debut} ${ordinal(rang + 1)} papillote était ${attendue.libelle}, pas ${touchee.libelle}. ${prenom} quitte la manche.`;
}

/** Légende, après une erreur, de la papillote qu'il fallait toucher. */
export function libellePapilloteAttendue(): string {
  return 'Il fallait toucher';
}

/** Légende, après une erreur, de la papillote touchée à sa place. */
export function libellePapilloteTouchee(): string {
  return 'Touchée par erreur';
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
