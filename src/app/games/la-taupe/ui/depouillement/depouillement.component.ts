import { Component, computed, input, output } from '@angular/core';
import { texteDepouillement, titreDepouillement } from '../libelles';

/** Tout est joué, rien n'est encore dit : le téléphone revient au milieu de la table. */
@Component({
  selector: 'app-depouillement',
  template: `
    <header class="ecran__entete">
      <h1>{{ titre() }}</h1>
      <p class="chapeau">{{ texte() }}</p>
    </header>

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal" (click)="reveler.emit()">
        Révéler la taupe
      </button>
      @if (nulle()) {
        <button type="button" class="bouton bouton--discret" (click)="annuler.emit()">
          Erreur&nbsp;? Reprendre la partie
        </button>
      }
    </div>
  `,
  host: { class: 'ecran' },
})
export class DepouillementComponent {
  readonly nulle = input.required<boolean>();

  readonly reveler = output<void>();
  readonly annuler = output<void>();

  protected readonly titre = computed(() => titreDepouillement(this.nulle()));
  protected readonly texte = computed(() => texteDepouillement(this.nulle()));
}
