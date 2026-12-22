import { Component, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { JoueurAffiche } from '../vue-partie';

/** Le téléphone change de mains : rien de secret ne s'affiche avant « C'est moi ». */
@Component({
  selector: 'app-passage',
  imports: [CarteComponent],
  templateUrl: './passage.component.html',
  styleUrl: './passage.component.scss',
  host: { class: 'ecran' },
})
export class PassageComponent {
  readonly numero = input.required<number>();
  readonly joueur = input.required<JoueurAffiche>();
  readonly consigne = input.required<string>();

  readonly pret = output<void>();
}
