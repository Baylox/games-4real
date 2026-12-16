import type { LigneClassement } from '../core/scores/scores';
import { dePrenom, listerPrenoms } from '../shared/ui/format';

/**
 * Les prénoms de la dernière place, ex æquo compris. Personne quand il n'y a pas de classement
 * ou que tout le monde est à égalité : il n'y a alors pas de dernier à qui donner un gage.
 */
export function derniersDuClassement(classement: readonly LigneClassement[]): string[] {
  const dernierRang = Math.max(1, ...classement.map((ligne) => ligne.rang));
  if (dernierRang === 1) {
    return [];
  }
  return classement.filter((ligne) => ligne.rang === dernierRang).map((ligne) => ligne.prenom);
}

/** Le bouton qui tire le premier gage : « Tirer un gage pour Emma ». */
export function libelleDuTirage(derniers: readonly string[]): string {
  return derniers.length >= 2
    ? `Tirer un gage pour les derniers\u00a0: ${listerPrenoms(derniers)}`
    : `Tirer un gage pour ${listerPrenoms(derniers)}`;
}

/**
 * L'en-tête de la carte : « Le gage d’Emma », « Le gage de Chloé et Emma, chacun son tour ».
 * Les gages sont écrits pour une seule personne : des ex æquo le font l'un après l'autre.
 */
export function titreDuGage(derniers: readonly string[]): string {
  const titre = `Le gage ${dePrenom(listerPrenoms(derniers))}`;
  return derniers.length >= 2 ? `${titre}, chacun son tour` : titre;
}

/**
 * Tire au hasard un gage qui n'est pas encore sorti ; `null` quand ils sont tous sortis.
 * Le hasard est injecté : `alea` rend un nombre de [0, 1[.
 */
export function tirerUnGage(
  gages: readonly string[],
  dejaSortis: readonly string[],
  alea: () => number,
): string | null {
  const restants = gages.filter((gage) => !dejaSortis.includes(gage));
  if (restants.length === 0) {
    return null;
  }
  return restants[Math.min(restants.length - 1, Math.floor(alea() * restants.length))];
}
