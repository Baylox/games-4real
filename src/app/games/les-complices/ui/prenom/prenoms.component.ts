import { Component, input } from '@angular/core';
import type { JoueurAffiche } from '../vue-partie';
import { PrenomComponent } from './prenom.component';

/** Plusieurs prénoms dans une phrase, chacun avec sa couleur : « Alice, Bruno et Chloé ». */
@Component({
  selector: 'app-prenoms',
  imports: [PrenomComponent],
  // prettier-ignore
  template: `@for (joueur of joueurs(); track joueur.id) {<span class="prenoms__un"><app-prenom [joueur]="joueur" />@if ($index < $count - 2) {,}</span>@if ($index === $count - 2) {&ngsp;et&ngsp;} @else if (!$last) {&ngsp;}}`,
  // La virgule ne part jamais seule à la ligne ; un long prénom, lui, peut se couper à son trait d'union.
  styles: `
    .prenoms__un {
      white-space: nowrap;
    }

    app-prenom {
      white-space: normal;
    }
  `,
})
export class PrenomsComponent {
  readonly joueurs = input.required<readonly JoueurAffiche[]>();
}
