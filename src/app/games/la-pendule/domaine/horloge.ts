import type { Joueur } from './types';

/**
 * L'horloge à deux temps des jeux d'échecs (La pendule d’échecs, Échec et paire) : seul le temps du
 * joueur au trait s'écoule.
 */

/**
 * Un instant lu sur les deux horloges, en millisecondes. La monotone mesure le temps dans la page,
 * sans sauter quand l'heure de l'appareil change ; la murale seule a encore un sens après un
 * rechargement de la page.
 */
export interface Instant {
  readonly murale: number;
  readonly monotone: number;
}

export const adversaire = (joueur: Joueur): Joueur => (joueur === 0 ? 1 : 0);

/**
 * Le temps écoulé de `debut` à `instant`. L'horloge monotone s'arrête quand le téléphone se met en
 * veille : c'est donc le plus grand des deux écarts, monotone et mural, pour que les minutes de
 * veille comptent aussi. Jamais négatif.
 */
export function ecouleEntre(debut: Instant, instant: Instant): number {
  return Math.max(0, instant.monotone - debut.monotone, instant.murale - debut.murale);
}

/** Les temps restants, celui de `joueur` remplacé par `restant`, jamais sous zéro. */
export function avecRestant(
  restants: readonly number[],
  joueur: Joueur,
  restant: number,
): number[] {
  return restants.map((valeur, id) => (id === joueur ? Math.max(0, restant) : valeur));
}

/** Les temps restants à `instant`, quand le temps de `joueur` s'écoule depuis `debut`. */
export function restantsPendantLeTour(
  restants: readonly number[],
  joueur: Joueur,
  debut: Instant,
  instant: Instant,
): number[] {
  return avecRestant(restants, joueur, restants[joueur] - ecouleEntre(debut, instant));
}

/**
 * Le temps restant d'un tour commencé à `debut` sur une page qui a été rechargée : l'horloge
 * monotone de la nouvelle page ne vaut rien, seule l'heure murale `murale` fait foi. Négatif ou nul
 * si le temps est tombé entre-temps ; rien n'est décompté si l'heure de l'appareil a reculé.
 */
export function restantApresRechargement(restant: number, debut: Instant, murale: number): number {
  return restant - Math.max(0, murale - debut.murale);
}
