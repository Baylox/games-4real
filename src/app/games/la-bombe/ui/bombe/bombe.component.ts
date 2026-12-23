import { Component, input } from '@angular/core';

/**
 * La bombe de La Veillée : ronde, laquée bleu nuit, cerclée d'or. L'image est toujours la même ;
 * allumée, sa braise rougeoie en boucle, au même rythme : rien ne dit le temps qui reste.
 */
@Component({
  selector: 'app-bombe',
  templateUrl: './bombe.component.html',
  styleUrl: './bombe.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class BombeComponent {
  readonly allumee = input(false);
}
