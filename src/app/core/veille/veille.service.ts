import { DOCUMENT, inject, Injectable } from '@angular/core';

/** Garde l'écran allumé pendant une partie (API Screen Wake Lock), sans effet si elle manque. */
@Injectable({ providedIn: 'root' })
export class VeilleService {
  private readonly document = inject(DOCUMENT);
  private verrou: WakeLockSentinel | null = null;
  private actif = false;

  private readonly surChangementDeVisibilite = (): void => {
    // Le navigateur libère le verrou dès que la page est masquée : on le redemande au retour.
    if (this.actif && this.document.visibilityState === 'visible') {
      void this.demanderVerrou();
    }
  };

  activer(): void {
    if (this.actif) {
      return;
    }
    this.actif = true;
    this.document.addEventListener('visibilitychange', this.surChangementDeVisibilite);
    void this.demanderVerrou();
  }

  desactiver(): void {
    this.actif = false;
    this.document.removeEventListener('visibilitychange', this.surChangementDeVisibilite);
    this.liberer();
  }

  private async demanderVerrou(): Promise<void> {
    const navigateur = this.document.defaultView?.navigator;
    if (navigateur === undefined || !('wakeLock' in navigateur)) {
      return;
    }
    try {
      this.verrou = await navigateur.wakeLock.request('screen');
      if (!this.actif) {
        this.liberer();
      }
    } catch {
      this.verrou = null;
    }
  }

  private liberer(): void {
    this.verrou?.release().catch(() => undefined);
    this.verrou = null;
  }
}
