import { InjectionToken } from '@angular/core';

/**
 * Temps écoulé en millisecondes sur une horloge monotone : elle ne recule ni ne saute quand
 * l'heure de l'appareil change. Sert à chronométrer ; ses valeurs n'ont de sens que dans la page
 * qui les a lues. Injectée pour que les tests maîtrisent le temps.
 */
export const HORLOGE_MONOTONE = new InjectionToken<() => number>('HORLOGE_MONOTONE', {
  providedIn: 'root',
  factory: () => () => performance.now(),
});
