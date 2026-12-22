import { Component, input } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { JoueurAffiche } from '../vue-partie';

/** Un prénom et la couleur de son joueur, dans un titre, une phrase ou une liste. */
@Component({
  selector: 'app-prenom',
  imports: [CarteComponent],
  template: `<app-carte taille="mini" [teinte]="joueur().teinte" />&nbsp;<span
      class="prenom__texte"
      >{{ joueur().prenom }}</span
    >`,
  styleUrl: './prenom.component.scss',
})
export class PrenomComponent {
  readonly joueur = input.required<JoueurAffiche>();
}
