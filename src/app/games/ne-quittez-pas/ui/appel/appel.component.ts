import { Component, input, output } from '@angular/core';
import { PrenomComponent } from '../prenom/prenom.component';
import { TuyauComponent } from '../tuyau/tuyau.component';
import type { ContenuDeLAppel, JoueurAffiche } from '../vue-partie';

/**
 * L'appel, tenu devant soi et joué à voix haute. Les deux camps voient les mêmes écrans, dans le même
 * ordre, et rien ne presse : un silence ou une hésitation fait partie de la conversation.
 */
@Component({
  selector: 'app-appel',
  imports: [PrenomComponent, TuyauComponent],
  templateUrl: './appel.component.html',
  styleUrl: './appel.component.scss',
  host: { class: 'ecran', '(document:visibilitychange)': 'couvrir.emit()' },
})
export class AppelComponent {
  readonly joueur = input.required<JoueurAffiche>();
  readonly contenu = input.required<ContenuDeLAppel>();
  /** Vrai quand l'appel vient d'être interrompu : rien ne s'affiche avant « Reprendre l'appel ». */
  readonly couvert = input.required<boolean>();

  readonly suite = output<void>();
  readonly reprendre = output<void>();
  readonly couvrir = output<void>();
}
