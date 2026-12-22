import { dePrenom, formaterPoints, listerPrenoms } from '../../../shared/ui/format';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM, MANCHES_POSSIBLES } from '../domaine/configuration';
import { DUREES_DE_MECHE } from '../domaine/meche';
import {
  POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE,
  POINTS_PAR_EXPLOSION_EVITEE,
} from '../domaine/points';
import type { CodeErreur, Meche } from '../domaine/types';

const NOM_DU_JEU = 'La bombe';

/** « 3, 5 ou 10 » */
function enumerer(nombres: readonly number[]): string {
  return `${nombres.slice(0, -1).join(', ')} ou ${nombres[nombres.length - 1]}`;
}

const OPTION_DERNIERE_MANCHE = '«\u00a0Dernière manche explosive\u00a0»';

/** Ce que change « Dernière manche explosive », sans majuscule : repris sous la case et dans les règles. */
function effetDerniereMancheExplosive(): string {
  return `la dernière manche rapporte ${formaterPoints(POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE)} à chaque joueur épargné au lieu de ${POINTS_PAR_EXPLOSION_EVITEE}`;
}

const OPTION_DEMI_TOUR = '«\u00a0Demi-tour\u00a0»';

/**
 * Ce que change « Demi-tour », sans majuscule : repris sous la case et dans les règles.
 * « Une fois sur cinq » : `CHANCE_DE_DEMI_TOUR`, vérifié par les tests.
 */
function effetDemiTour(): string {
  return 'à chaque «\u00a0Passé\u00a0!\u00a0» le téléphone peut, une fois sur cinq, inverser le sens du passage';
}

/**
 * Les règles affichées sur l'écran de configuration. Les nombres viennent du domaine : une règle
 * qui change dans le jeu change ici aussi.
 */
export function reglesDuJeu(): readonly string[] {
  const { normale, courte } = DUREES_DE_MECHE;
  const secondes = `entre ${normale.minimum / 1000} et ${normale.maximum / 1000} secondes, ou entre ${courte.minimum / 1000} et ${courte.maximum / 1000} secondes si l’on a choisi la mèche courte`;
  return [
    'Celui qui commence lit le thème à toute la table, par exemple «\u00a0Une excuse pour arriver en retard\u00a0». Prenez le temps qu’il faut\u00a0: la mèche ne brûle pas encore.',
    'Il allume la mèche. Le thème reste affiché. Celui qui tient le téléphone dit à voix haute un mot qui convient, touche «\u00a0Passé\u00a0!\u00a0» et donne le téléphone à son voisin.',
    'Un mot déjà dit dans la manche ne compte pas. C’est la table qui juge si un mot convient\u00a0: si elle refuse ton mot, garde le téléphone et trouve-en un autre.',
    'Le thème est tiré au sort dans les familles cochées, et ne revient pas tant qu’il en reste d’autres.',
    `La mèche brûle un temps secret, ${secondes}. Pas de compte à rebours\u00a0: rien à l’écran ne dit quand elle va sauter.`,
    'Le tic-tac bat toujours au même rythme, du début à la fin de la mèche\u00a0: lui non plus ne dit rien du temps qui reste.',
    'Si l’écran de la partie est quitté pendant que la mèche brûle (téléphone verrouillé, appel, retour arrière…), ou si l’on touche «\u00a0Abandonner la partie\u00a0», la mèche se met en pause. Au retour, ou si l’on continue la partie, elle repart avec le temps qui lui restait, toujours secret.',
    `Quand la bombe explose, celui qui tient le téléphone perd la manche\u00a0: tous les autres marquent ${formaterPoints(POINTS_PAR_EXPLOSION_EVITEE)}.`,
    'Le perdant commence la manche suivante.',
    `Avec l’option ${OPTION_DERNIERE_MANCHE}, ${effetDerniereMancheExplosive()}.`,
    `Avec l’option ${OPTION_DEMI_TOUR}, ${effetDemiTour()}\u00a0: l’écran annonce «\u00a0Demi-tour\u00a0» et dit à qui rendre le téléphone. Le sens reste inversé jusqu’au prochain demi-tour, et chaque manche repart dans le sens de la tablée.`,
    `Une partie se joue de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs, dans l’ordre de la tablée, en ${enumerer(MANCHES_POSSIBLES)} manches.`,
    'À la fin, celui qui a le plus de points gagne.',
    'En cas d’égalité en tête, une manche de départage se joue entre les ex æquo seuls\u00a0: celui qui tient le téléphone quand la bombe explose sort du départage, et l’on recommence jusqu’à ce qu’il n’en reste qu’un. Il gagne la partie\u00a0; le départage ne rapporte aucun point. Si tout le monde est à égalité, pas de départage\u00a0: c’est une égalité parfaite.',
  ];
}

export function libelleNombreDeManches(manches: number): string {
  return `${manches} ${manches >= 2 ? 'manches' : 'manche'}`;
}

/** Sous le choix du nombre de manches : ce que dure une manche avec la mèche choisie. */
export function aideManches(meche: Meche): string {
  const { minimum, maximum } = DUREES_DE_MECHE[meche];
  return `Une manche dure de ${minimum / 1000} à ${maximum / 1000} secondes, le temps que la mèche brûle.`;
}

/** Sous la case « Dernière manche explosive ». */
export function aideDerniereMancheExplosive(): string {
  const effet = effetDerniereMancheExplosive();
  return `${effet.charAt(0).toLocaleUpperCase('fr')}${effet.slice(1)}.`;
}

/** Sous la case « Demi-tour ». */
export function aideDemiTour(): string {
  const effet = effetDemiTour();
  return `${effet.charAt(0).toLocaleUpperCase('fr')}${effet.slice(1)}.`;
}

/** À l'écran de la mèche, quand le « Passé ! » qui a amené le téléphone a inversé le sens. */
export function annonceDemiTour(): string {
  return 'Demi-tour';
}

/** Au passage du téléphone, avant la dernière manche d'une partie avec l'option. */
export function annonceDerniereMancheExplosive(): string {
  return `Dernière manche\u00a0: ${formaterPoints(POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE)} pour chaque épargné`;
}

export function libelleMeche(meche: Meche): string {
  return meche === 'courte' ? 'Courte' : 'Normale';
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
    case 'AUCUN_THEME':
      return 'Il n’y a aucun thème à jouer.';
    case 'AUCUNE_FAMILLE':
      return 'Coche au moins une famille de thèmes pour lancer la partie.';
    case 'MECHE_INVALIDE':
      return 'Choisis la mèche normale ou la courte.';
    case 'DERNIERE_MANCHE_INVALIDE':
      return `Coche ou décoche ${OPTION_DERNIERE_MANCHE}.`;
    case 'DEMI_TOUR_INVALIDE':
      return `Coche ou décoche ${OPTION_DEMI_TOUR}.`;
  }
}

/** Résumé du volet « Les thèmes » replié. */
export function resumeFamilles(nomsCoches: readonly string[], total: number): string {
  const [premiere] = nomsCoches;
  if (premiere === undefined) {
    return 'Aucune famille';
  }
  if (nomsCoches.length === total) {
    return 'Toutes les familles';
  }
  return nomsCoches.length === 1 ? premiere : `${nomsCoches.length} familles`;
}

export function descriptionSons(): string {
  return 'Un tic-tac pendant que la mèche brûle, et une détonation à la fin.';
}

export function descriptionVibrations(): string {
  return 'Le téléphone vibre quand la bombe explose.';
}

export function titrePassage(prenom: string): string {
  return `Passe le téléphone à ${prenom}`;
}

export function consignePassage(prenom: string): string {
  return `${prenom}, quand tout le monde écoute, touche «\u00a0Voir le thème\u00a0» et lis-le à voix haute.`;
}

/** Le thème est affiché, la mèche attend. */
export function titreTheme(): string {
  return 'Lis le thème à toute la table';
}

export function consigneTheme(prenom: string): string {
  return `La mèche ne brûle pas encore. Quand tu l’allumes, c’est à toi de jouer, ${prenom}.`;
}

export function libelleManche(manche: number, manches: number, departage = false): string {
  return departage ? 'Manche de départage' : `Manche ${manche} sur ${manches}`;
}

/** Au passage du téléphone, avant chaque manche de départage : ceux qui la jouent. */
export function annonceDepartage(enLice: readonly string[]): string {
  return `Départage entre ${listerPrenoms(enLice)}\u00a0: le dernier qui reste gagne la partie.`;
}

export function tourDe(prenom: string): string {
  return `À toi, ${prenom}`;
}

export function annonceSuivant(prenom: string): string {
  return `Puis passe le téléphone à ${prenom}.`;
}

export function titreExplosion(): string {
  return 'La bombe a explosé';
}

export function texteExplosion(prenom: string): string {
  return `Elle était dans les mains ${dePrenom(prenom)}.`;
}

export function pointsDeLaManche(gagnants: readonly string[], points: number): string {
  return `${formaterPoints(points)} pour ${listerPrenoms(gagnants)}.`;
}

/** À l'explosion de la dernière manche prévue, quand plusieurs joueurs finissent en tête. */
export function annonceExAequo(exAequo: readonly string[]): string {
  return `${listerPrenoms(exAequo)} sont ex æquo en tête\u00a0: le départage les attend.`;
}

/** À l'explosion d'une manche de départage : à la place des points, qui n'en rapporte aucun. */
export function sortieDuDepartage(prenom: string): string {
  return `${prenom} sort du départage.`;
}

/** `enLice` : ceux qui restent après l'explosion. Le dernier gagne. */
export function suiteDuDepartage(enLice: readonly string[]): string {
  return enLice.length === 1
    ? `${listerPrenoms(enLice)} gagne le départage.`
    : `Le départage continue entre ${listerPrenoms(enLice)}.`;
}

export function libelleSuiteExplosion(derniere: boolean): string {
  return derniere ? 'Voir les résultats' : 'Manche suivante';
}

export function consigneApresExplosion(prenom: string, derniere: boolean): string {
  return derniere ? 'C’était la dernière manche.' : `${prenom} commence la manche suivante.`;
}

/** `gagnants` : ceux qui ont le plus de points. S'ils sont tous là, personne ne gagne. */
export function titreFin(gagnants: readonly string[], nombreJoueurs: number): string {
  if (gagnants.length >= nombreJoueurs) {
    return 'Égalité parfaite';
  }
  return `${listerPrenoms(gagnants)} ${gagnants.length >= 2 ? 'gagnent' : 'gagne'} la partie`;
}

export function bilanFin(manches: number, departages = 0): string {
  const bilan = `${libelleNombreDeManches(manches)} jouées, autant d’explosions`;
  if (departages === 0) {
    return `${bilan}.`;
  }
  return `${bilan}, et ${departages} ${departages >= 2 ? 'manches' : 'manche'} de départage.`;
}

export function libelleExplosions(nombre: number): string {
  if (nombre === 0) {
    return 'aucune explosion';
  }
  return `${nombre} ${nombre >= 2 ? 'explosions' : 'explosion'}`;
}
