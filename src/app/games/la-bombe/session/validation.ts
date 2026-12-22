import { demiTourDe, mecheDe, validerConfiguration } from '../domaine/configuration';
import { DUREES_DE_MECHE } from '../domaine/meche';
import { estSens } from '../domaine/passage';
import { enTete, pointsDeLaPartie } from '../domaine/points';
import type { Configuration } from '../domaine/types';
import { VERSION_SESSION, type SessionBombe } from './types';

type Objet = Record<string, unknown>;

export function estSessionBombe(valeur: unknown): valeur is SessionBombe {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, manche, joueur, theme, themesJoues, explosions, dernierGeste } =
    valeur;
  if (version !== VERSION_SESSION || !estConfiguration(configuration)) {
    return false;
  }
  const nombreJoueurs = configuration.prenoms.length;
  return (
    estEntier(manche) &&
    manche >= 1 &&
    manche <= configuration.manches &&
    estPosition(joueur, nombreJoueurs) &&
    typeof theme === 'string' &&
    theme.trim() !== '' &&
    estListeDeTextes(themesJoues) &&
    Array.isArray(explosions) &&
    explosions.every((perdant) => estPosition(perdant, nombreJoueurs)) &&
    estNombreFini(dernierGeste) &&
    estSensCoherent(valeur['sens'], valeur['demiTour'], configuration) &&
    (valeur['departage'] === undefined
      ? estEtapeCoherente(valeur['etape'], manche, joueur, explosions, dernierGeste, configuration)
      : estDepartageCoherent(
          valeur['departage'],
          valeur['etape'],
          manche,
          joueur,
          explosions,
          dernierGeste,
          configuration,
        ))
  );
}

/**
 * Le départage ne commence qu'après les manches prévues, entre plusieurs ex æquo en tête ; n'en
 * sortent que des ex æquo, chacun une fois. Tant qu'on joue, au moins deux restent en lice et le
 * téléphone est entre les mains de l'un d'eux ; à l'explosion, le dernier sorti tenait le
 * téléphone ; la partie ne finit qu'avec un seul joueur en lice.
 */
function estDepartageCoherent(
  departage: unknown,
  etape: unknown,
  manche: number,
  joueur: number,
  explosions: readonly number[],
  dernierGeste: number,
  configuration: Configuration,
): boolean {
  if (
    !Array.isArray(departage) ||
    !estObjet(etape) ||
    manche !== configuration.manches ||
    explosions.length !== manche
  ) {
    return false;
  }
  const exAequo = enTete(pointsDeLaPartie(configuration.prenoms.length, explosions, configuration));
  const sortis: unknown[] = departage;
  if (
    exAequo.length < 2 ||
    new Set(sortis).size !== sortis.length ||
    !sortis.every((perdant) => exAequo.includes(perdant as number))
  ) {
    return false;
  }
  const enLice = exAequo.filter((id) => !sortis.includes(id));
  switch (etape['phase']) {
    case 'passage':
    case 'theme':
      return enLice.length >= 2 && enLice.includes(joueur);
    case 'meche':
      return (
        enLice.length >= 2 &&
        enLice.includes(joueur) &&
        estHeureDeMeche(etape['heureExplosion'], dernierGeste, configuration) &&
        estTempsRestant(etape['tempsRestant'], configuration)
      );
    case 'explosion':
      return enLice.length >= 1 && sortis[sortis.length - 1] === joueur;
    case 'fin':
      return enLice.length === 1;
    default:
      return false;
  }
}

function estConfiguration(valeur: unknown): valeur is Configuration {
  if (!estObjet(valeur) || !estListeDeTextes(valeur['prenoms'])) {
    return false;
  }
  // Les sessions enregistrées avant les familles de thèmes n'ont pas ce champ.
  if (valeur['familles'] !== undefined && !estListeDeTextes(valeur['familles'])) {
    return false;
  }
  try {
    validerConfiguration(valeur as unknown as Configuration);
    return true;
  } catch {
    return false;
  }
}

/**
 * Sens et annonce sont absents des sessions enregistrées avant « Demi-tour ». Sans l'option,
 * le téléphone tourne toujours dans le sens de la tablée.
 */
function estSensCoherent(sens: unknown, demiTour: unknown, configuration: Configuration): boolean {
  if (sens !== undefined && !estSens(sens)) {
    return false;
  }
  if (demiTour !== undefined && typeof demiTour !== 'boolean') {
    return false;
  }
  return demiTourDe(configuration) || (sens !== 'inverse' && demiTour !== true);
}

/**
 * Tant que la manche se joue, il y a une explosion par manche déjà finie. Sur l'écran de
 * l'explosion, la dernière est celle du joueur en cours. La partie ne finit qu'à la dernière manche.
 */
function estEtapeCoherente(
  valeur: unknown,
  manche: number,
  joueur: number,
  explosions: readonly number[],
  dernierGeste: number,
  configuration: Configuration,
): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  switch (valeur['phase']) {
    case 'passage':
    case 'theme':
      return explosions.length === manche - 1;
    case 'meche':
      return (
        explosions.length === manche - 1 &&
        estHeureDeMeche(valeur['heureExplosion'], dernierGeste, configuration) &&
        estTempsRestant(valeur['tempsRestant'], configuration)
      );
    case 'explosion':
      return explosions.length === manche && explosions[manche - 1] === joueur;
    case 'fin':
      return manche === configuration.manches && explosions.length === manche;
    default:
      return false;
  }
}

/**
 * Chaque geste pendant la mèche a lieu avant l'explosion, et la mèche ne brûle jamais plus que
 * la durée maximale de la mèche choisie : une heure hors de cet intervalle ferait tourner le
 * tic-tac sans fin.
 */
function estHeureDeMeche(
  valeur: unknown,
  dernierGeste: number,
  configuration: Configuration,
): boolean {
  return (
    typeof valeur === 'number' &&
    valeur > dernierGeste &&
    valeur <= dernierGeste + DUREES_DE_MECHE[mecheDe(configuration)].maximum
  );
}

/** Absent tant que la mèche brûle ; en pause, il reste un peu de mèche, jamais plus qu'entière. */
function estTempsRestant(valeur: unknown, configuration: Configuration): boolean {
  return (
    valeur === undefined ||
    (typeof valeur === 'number' &&
      valeur > 0 &&
      valeur <= DUREES_DE_MECHE[mecheDe(configuration)].maximum)
  );
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estListeDeTextes(valeur: unknown): valeur is string[] {
  return Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');
}

function estNombreFini(valeur: unknown): valeur is number {
  return Number.isFinite(valeur);
}

function estEntier(valeur: unknown): valeur is number {
  return Number.isInteger(valeur);
}

function estPosition(valeur: unknown, nombre: number): valeur is number {
  return estEntier(valeur) && valeur >= 0 && valeur < nombre;
}
