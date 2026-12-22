import { Component, computed, input, output } from '@angular/core';
import { libelleManche, libelleSuiteBilan, texteBilan, titreBilan } from '../libelles';
import { LignesGrainComponent } from '../lignes/lignes-grain.component';
import type { MancheAffichee, SuiteDuBilan } from '../vue-partie';

/** La manche est jouée : propre, ou la liste face aux annonces. */
@Component({
  selector: 'app-bilan-grain',
  imports: [LignesGrainComponent],
  template: `
    <header class="ecran__entete">
      <p class="manche" data-testid="manche">{{ libelleManche() }}</p>
      <h1 data-testid="titre-bilan">{{ titre() }}</h1>
      <p class="chapeau" role="status" data-testid="texte-bilan">{{ texte() }}</p>
    </header>

    <app-lignes-grain [lignes]="manche().lignes" [avecAnnonces]="!manche().propre" />

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal" (click)="continuer.emit()">
        {{ libelleSuite() }}
      </button>
    </div>
  `,
  styleUrl: './bilan-grain.component.scss',
  host: { class: 'ecran' },
})
export class BilanGrainComponent {
  readonly manche = input.required<MancheAffichee>();
  readonly suite = input.required<SuiteDuBilan>();

  readonly continuer = output<void>();

  protected readonly titre = computed(() => titreBilan(this.manche()));
  protected readonly texte = computed(() => texteBilan(this.manche(), this.suite()));
  protected readonly libelleSuite = computed(() => libelleSuiteBilan(this.suite()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche().numero));
}
