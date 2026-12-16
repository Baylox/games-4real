import { inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { ecranAllumePour } from './ecran-allume';
import { VeilleService } from './veille.service';

/**
 * Garde l'écran allumé sur les écrans de partie, et seulement là : à chaque changement d'écran,
 * l'adresse d'arrivée décide. Branché une fois pour toute l'application, il vaut pour chaque
 * jeu sans que ses écrans aient à s'en occuper.
 */
@Injectable({ providedIn: 'root' })
export class EcranAllumeService {
  private readonly veille = inject(VeilleService);

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((evenement) => {
        if (!(evenement instanceof NavigationEnd)) {
          return;
        }
        // L'adresse après redirection : une partie refusée par sa garde renvoie ailleurs.
        if (ecranAllumePour(evenement.urlAfterRedirects)) {
          this.veille.activer();
        } else {
          this.veille.desactiver();
        }
      });
  }
}
