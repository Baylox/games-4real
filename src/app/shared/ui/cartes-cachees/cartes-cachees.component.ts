import { Component, input } from '@angular/core';
import { CarteComponent } from '../carte/carte.component';
import { SceneLibreComponent } from '../scene-libre/scene-libre.component';
import type { Teinte } from '../teintes';

/** La carte d'un joueur connu, à sa couleur, ou celle de quelqu'un que la table cherche encore. */
export type CarteCachee = Teinte | 'inconnue';

/**
 * Des cartes de dos, juste avant de savoir. Une carte inconnue a sa propre couleur, celle d'aucun
 * joueur : le décor ne désigne personne.
 */
@Component({
  selector: 'app-cartes-cachees',
  imports: [CarteComponent, SceneLibreComponent],
  template: `
    <app-scene-libre>
      @for (carte of cartes(); track $index) {
        @if (carte === 'inconnue') {
          <span class="cachee cachee--inconnue"><app-carte taille="moyenne" /></span>
        } @else {
          <span class="cachee"><app-carte taille="moyenne" [teinte]="carte" /></span>
        }
      }
    </app-scene-libre>
  `,
  styleUrl: './cartes-cachees.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class CartesCacheesComponent {
  readonly cartes = input.required<readonly CarteCachee[]>();
}
