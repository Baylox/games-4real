import { Component, computed, input } from '@angular/core';
import { CarteComponent } from '../carte/carte.component';
import type { Teinte } from '../teintes';

/** Ouverture de l'éventail, au plus : au-delà, les cartes du bord se couchent. */
const ANGLE_MAXIMAL = 8;
const OUVERTURE_MAXIMALE = 36;

/**
 * L'annonce de la fin d'une partie : les cartes des joueurs à l'honneur en éventail dans une lumière
 * dorée, au-dessus du titre confié. Le décor s'anime une fois et ne retarde aucun bouton.
 */
@Component({
  selector: 'app-sacre',
  imports: [CarteComponent],
  templateUrl: './sacre.component.html',
  styleUrl: './sacre.component.scss',
})
export class SacreComponent {
  readonly teintes = input.required<readonly Teinte[]>();

  protected readonly eventail = computed(() => {
    const teintes = this.teintes();
    const milieu = (teintes.length - 1) / 2;
    const pas = Math.min(ANGLE_MAXIMAL, OUVERTURE_MAXIMALE / Math.max(teintes.length, 1));
    return teintes.map((teinte, rang) => ({ teinte, angle: `${(rang - milieu) * pas}deg` }));
  });
}
