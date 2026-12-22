import { Component, input, output } from '@angular/core';
import { PrenomComponent } from '../prenom/prenom.component';
import type { JoueurAffiche } from '../vue-partie';

/** Quelqu'un a oublié sa carte : il touche son prénom, et elle seule se rouvrira. */
@Component({
  selector: 'app-choix-relecture',
  imports: [PrenomComponent],
  template: `
    <header class="ecran__entete">
      <h1>Qui veut relire sa carte&nbsp;?</h1>
      <p class="chapeau">Touche ton prénom.</p>
    </header>

    <ul class="choix" role="list" aria-label="Les joueurs">
      @for (joueur of joueurs(); track joueur.id) {
        <li>
          <button
            type="button"
            class="choix__joueur"
            data-testid="choix"
            (click)="choisi.emit(joueur.id)"
          >
            <app-prenom [joueur]="joueur" />
          </button>
        </li>
      }
    </ul>

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--discret" (click)="retour.emit()">
        Reprendre la discussion
      </button>
    </div>
  `,
  styleUrl: './choix-relecture.component.scss',
  host: { class: 'ecran' },
})
export class ChoixRelectureComponent {
  readonly joueurs = input.required<readonly JoueurAffiche[]>();

  readonly choisi = output<number>();
  readonly retour = output<void>();
}
