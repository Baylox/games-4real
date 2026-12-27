import {
  afterNextRender,
  Component,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  viewChild,
} from '@angular/core';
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
      <h1
        #titreEcran
        tabindex="-1"
        class="discussion__titre"
        [class.discussion__titre--papier]="premier() !== null"
      >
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

  private readonly titreEcran = viewChild<ElementRef<HTMLElement>>('titreEcran');
  private readonly injector = inject(Injector);

  constructor() {
    // D'un mot au suivant, l'écran reste le même et le bouton touché garde le focus : à chaque
    // nouveau mot, le focus va au titre, que le lecteur d'écran annonce et d'où la tabulation repart.
    let precedent: string | null = null;
    effect(() => {
      const titre = this.titre();
      if (precedent !== null && titre !== precedent) {
        afterNextRender(
          { read: () => this.titreEcran()?.nativeElement.focus() },
          { injector: this.injector },
        );
      }
      precedent = titre;
    });
  }
}
