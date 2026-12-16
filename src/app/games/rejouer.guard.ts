import { inject, type ProviderToken } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { JoueursService } from '../core/joueurs/joueurs.service';
import type { Stockage } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';

/**
 * Route `/<id>/rejouer`, ouverte par « Rejouer » à l'accueil : lance aussitôt une partie avec les
 * réglages retenus et les joueurs présents, puis ouvre l'écran de jeu. Si ces joueurs ne
 * permettent pas le jeu, mène à sa configuration sans rien lancer. Une partie arrêtée en chemin
 * n'est jamais remplacée : la route mène alors à elle.
 */
export function rejouerGuard<C>(
  idJeu: string,
  store: ProviderToken<{ demarrer(configuration: C): void; aReprendre(): boolean }>,
  configurationRetenue: (stockage: Stockage, prenoms: readonly string[]) => C | null,
): CanActivateFn {
  return () => {
    const router = inject(Router);
    const session = inject(store);
    if (session.aReprendre()) {
      return router.createUrlTree(['/', idJeu, 'partie']);
    }
    const configuration = configurationRetenue(
      inject(StockageService),
      inject(JoueursService).presents(),
    );
    if (configuration === null) {
      return router.createUrlTree(['/', idJeu]);
    }
    session.demarrer(configuration);
    return router.createUrlTree(['/', idJeu, 'partie']);
  };
}
