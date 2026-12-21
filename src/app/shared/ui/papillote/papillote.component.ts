import { Component, input } from '@angular/core';
import { CarteComponent } from '../carte/carte.component';
import type { Teinte } from '../teintes';

/**
 * Ancien nom de la carte, gardé pour les écrans qui écrivent encore `<app-papillote>`
 * (La guirlande) : mêmes entrées, et c'est une carte qui s'affiche.
 */
@Component({
  selector: 'app-papillote',
  imports: [CarteComponent],
  template: `<app-carte [teinte]="teinte()" [taille]="taille()" [ouverte]="ouverte()"
    ><ng-content
  /></app-carte>`,
  host: {
    style: 'display: contents',
    '[attr.data-teinte]': 'teinte()',
  },
})
export class PapilloteComponent {
  readonly teinte = input<Teinte>('or');
  readonly taille = input<'mini' | 'moyenne' | 'grande'>('grande');
  readonly ouverte = input(false);
}
