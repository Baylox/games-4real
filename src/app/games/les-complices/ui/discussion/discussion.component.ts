import { Component, input, output } from '@angular/core';
import { CartesCacheesComponent } from '../../../../shared/ui/cartes-cachees/cartes-cachees.component';
import { PrenomComponent } from '../prenom/prenom.component';
import type { JoueurAffiche } from '../vue-partie';

/** Toute la table parle, le téléphone posé au milieu : un mot à dire, ou une discussion. */
@Component({
  selector: 'app-discussion',
  imports: [CartesCacheesComponent, PrenomComponent],
  template: `
    <header class="ecran__entete">
      <p class="moment" data-testid="moment">{{ moment() }}</p>
      <!-- Un mot à dire se pose sur la table, comme une carte ; une discussion n'en a pas. -->
      <h1 class="discussion__titre" [class.discussion__titre--papier]="premier() !== null">
        {{ titre() }}
      </h1>
      @if (premier(); as joueur) {
        <p data-testid="premier"><app-prenom [joueur]="joueur" /> répond en premier.</p>
      }
      <p class="chapeau">{{ consigne() }}</p>
    </header>

    @if (premier() === null) {
      <app-cartes-cachees [cartes]="['inconnue', 'inconnue']" />
    }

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
  readonly moment = input.required<string>();
  readonly titre = input.required<string>();
  /** Qui ouvre le tour de table. */
  readonly premier = input<JoueurAffiche | null>(null);
  readonly consigne = input.required<string>();
  readonly libelleSuite = input.required<string>();

  readonly suite = output<void>();
  readonly relire = output<void>();
}
