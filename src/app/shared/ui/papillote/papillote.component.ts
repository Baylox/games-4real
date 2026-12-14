import { Component, input } from '@angular/core';
import type { Teinte } from '../teintes';

@Component({
  selector: 'app-papillote',
  templateUrl: './papillote.component.html',
  styleUrl: './papillote.component.scss',
  host: {
    '[attr.data-teinte]': 'teinte()',
    '[class.papillote--mini]': 'taille() === "mini"',
    '[class.papillote--moyenne]': 'taille() === "moyenne"',
    '[class.papillote--ouverte]': 'ouverte()',
    '[attr.aria-hidden]': 'taille() === "grande" ? null : "true"',
  },
})
export class PapilloteComponent {
  readonly teinte = input<Teinte>('or');
  readonly taille = input<'mini' | 'moyenne' | 'grande'>('grande');
  readonly ouverte = input(false);
}
