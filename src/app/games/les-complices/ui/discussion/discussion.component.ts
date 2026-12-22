import { Component, input, output } from '@angular/core';
import { PrenomComponent } from '../prenom/prenom.component';
import type { JoueurAffiche } from '../vue-partie';

/** Toute la table parle, le téléphone posé au milieu : une consigne, ou le débat avant le vote. */
@Component({
  selector: 'app-discussion',
  imports: [PrenomComponent],
  template: `
    <header class="ecran__entete">
      @if (moment(); as texte) {
        <p class="moment" data-testid="moment">{{ texte }}</p>
      }
      <h1 class="discussion__titre">{{ titre() }}</h1>
      @if (premier(); as joueur) {
        <p data-testid="premier"><app-prenom [joueur]="joueur" /> répond en premier.</p>
      }
      <p class="chapeau">{{ consigne() }}</p>
    </header>

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal" (click)="suite.emit()">
        {{ libelleSuite() }}
      </button>
      <button type="button" class="bouton bouton--discret" (click)="relire.emit()">
        Relire une carte
      </button>
    </div>
  `,
  styleUrl: './discussion.component.scss',
  host: { class: 'ecran' },
})
export class DiscussionComponent {
  readonly moment = input<string | null>(null);
  readonly titre = input.required<string>();
  /** Qui ouvre le tour de table. */
  readonly premier = input<JoueurAffiche | null>(null);
  readonly consigne = input.required<string>();
  readonly libelleSuite = input.required<string>();

  readonly suite = output<void>();
  readonly relire = output<void>();
}
