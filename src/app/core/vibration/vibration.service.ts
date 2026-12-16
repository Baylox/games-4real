import { DOCUMENT, inject, Injectable } from '@angular/core';

/** Fait vibrer le téléphone (API Vibration), sans effet si elle manque, comme sur iPhone. */
@Injectable({ providedIn: 'root' })
export class VibrationService {
  private readonly navigateur = inject(DOCUMENT).defaultView?.navigator;

  /** Faux quand l'appareil ne sait pas vibrer : le réglage n'a alors pas à être proposé. */
  readonly disponible = typeof this.navigateur?.vibrate === 'function';

  /** Durées en millisecondes, vibrations et pauses alternées. */
  vibrer(motif: readonly number[]): void {
    if (!this.disponible) {
      return;
    }
    try {
      this.navigateur?.vibrate([...motif]);
    } catch {
      // Un navigateur qui refuse de vibrer ne doit pas gêner la partie.
    }
  }
}
