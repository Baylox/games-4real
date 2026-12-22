import { Component, input, output } from '@angular/core';
import { chapeauDebat, titreDebat, titreDeManche } from '../libelles';
import { LignesGrainComponent } from '../lignes/lignes-grain.component';
import type { MancheAffichee } from '../vue-partie';

/** Les trois manches côte à côte : à la table de recouper, avant le vote. */
@Component({
  selector: 'app-debat-grain',
  imports: [LignesGrainComponent],
  template: `
    <header class="ecran__entete">
      <h1 data-testid="titre-debat">{{ titre }}</h1>
      <p class="chapeau">{{ chapeau }}</p>
    </header>

    @for (manche of manches(); track manche.numero) {
      <section
        class="section"
        data-testid="manche-du-debat"
        [attr.aria-labelledby]="'manche-' + manche.numero"
      >
        <h2 [id]="'manche-' + manche.numero">{{ titreDeManche(manche) }}</h2>
        <app-lignes-grain [lignes]="manche.lignes" [avecAnnonces]="!manche.propre" />
      </section>
    }

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal" (click)="voter.emit()">
        Passer au vote
      </button>
    </div>
  `,
  host: { class: 'ecran' },
})
export class DebatGrainComponent {
  readonly manches = input.required<readonly MancheAffichee[]>();

  readonly voter = output<void>();

  protected readonly titre = titreDebat();
  protected readonly chapeau = chapeauDebat();
  protected readonly titreDeManche = titreDeManche;
}
