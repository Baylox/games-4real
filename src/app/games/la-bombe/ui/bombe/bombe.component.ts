import { Component, input } from '@angular/core';

/**
 * La bombe de La Veillée : ronde, au trait, cerclée d'or. Allumée, sa braise rougeoie en boucle,
 * toujours au même rythme : le dessin ne dit rien du temps qui reste.
 */
@Component({
  selector: 'app-bombe',
  templateUrl: './bombe.component.html',
  styleUrl: './bombe.component.scss',
  host: {
    'aria-hidden': 'true',
    '[class.bombe--allumee]': 'allumee()',
  },
})
export class BombeComponent {
  readonly allumee = input(false);
}
