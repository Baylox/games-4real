import { Component, input } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { JoueurAffiche } from '../vue-partie';

/** Une ligne par joueur : sa couleur, son prénom, et ce qu'on en sait. Rien ne se touche ici. */
@Component({
  selector: 'app-joueurs-filous',
  imports: [CarteComponent],
  template: `
    <ul class="liste" role="list" [attr.aria-label]="titre()">
      @for (joueur of joueurs(); track joueur.id; let rang = $index) {
        <li class="rangee" [attr.data-testid]="testId()">
          <app-carte taille="mini" [teinte]="joueur.teinte" />
          <span class="joueurs__texte">
            <span class="joueurs__prenom">{{ joueur.prenom }}</span
            >&ngsp;<span class="joueurs__detail">{{ details()[rang] }}</span>
          </span>
        </li>
      }
    </ul>
  `,
  styleUrl: './joueurs.component.scss',
})
export class JoueursFilousComponent {
  readonly titre = input.required<string>();
  readonly testId = input.required<string>();
  readonly joueurs = input.required<readonly JoueurAffiche[]>();
  /** Le détail de chaque joueur, dans le même ordre. */
  readonly details = input.required<readonly string[]>();
}
