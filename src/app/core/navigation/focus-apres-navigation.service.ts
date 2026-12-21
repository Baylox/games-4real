import { afterNextRender, Injectable, Injector, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, skip } from 'rxjs';
import { rattraperLeFocus } from '../../shared/ui/haut-de-page';

/**
 * À chaque changement d'adresse, le lien ou le bouton qu'on vient d'activer disparaît avec l'ancien
 * écran et le focus retombe sur `<body>` : la tabulation repartirait du haut du document et le
 * lecteur d'écran n'annoncerait rien. Le focus perdu va alors sur le titre `h1` du nouvel écran.
 * Un focus que l'écran a posé lui-même reste, et le tout premier chargement n'est pas touché.
 * Branché une fois pour toute l'application.
 */
@Injectable({ providedIn: 'root' })
export class FocusApresNavigationService {
  constructor() {
    const injector = inject(Injector);
    inject(Router)
      .events.pipe(
        filter((evenement) => evenement instanceof NavigationEnd),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        // Phase de lecture, la dernière : les écrans qui placent eux-mêmes le focus l'ont déjà fait.
        afterNextRender({ read: () => rattraperLeFocus(document.body) }, { injector });
      });
  }
}
