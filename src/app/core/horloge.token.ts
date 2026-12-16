import { InjectionToken } from '@angular/core';

/** Heure courante en millisecondes, injectée pour que les tests maîtrisent le temps. */
export const HORLOGE = new InjectionToken<() => number>('HORLOGE', {
  providedIn: 'root',
  factory: () => () => Date.now(),
});
