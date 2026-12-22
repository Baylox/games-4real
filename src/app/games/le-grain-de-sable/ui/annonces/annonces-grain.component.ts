import { Component, computed, input, output } from '@angular/core';
import { listerPrenoms } from '../../../../shared/ui/format';
import {
  chapeauAnnonces,
  formaterEcart,
  libelleManche,
  libelleSurLaListe,
  titreAnnonces,
} from '../libelles';
import type { JoueurAffiche, LigneAffichee } from '../vue-partie';

/**
 * Le téléphone est posé au milieu de la table : la liste des écarts, sans dire à qui ils sont.
 * Chacun touche celui qu'il dit être le sien, et son prénom s'y ajoute.
 */
@Component({
  selector: 'app-annonces-grain',
  template: `
    <header class="ecran__entete">
      <p class="manche" data-testid="manche">{{ libelleManche() }}</p>
      <h1 class="annonces__titre" aria-live="polite">{{ titre() }}</h1>
      <p class="chapeau">{{ chapeau() }}</p>
    </header>

    <ul class="annonces__liste" role="list" aria-label="Les écarts de la manche">
      @for (ligne of lignes(); track ligne.ecart) {
        <li>
          <button
            type="button"
            class="annonces__ecart"
            data-testid="ecart-de-la-liste"
            [disabled]="joueur() === null"
            (click)="annonce.emit(ligne.ecart)"
          >
            <span class="annonces__valeur">{{ formaterEcart(ligne.ecart) }}</span>
            <span class="annonces__details">
              <span class="annonces__nombre">{{ libelleSurLaListe(ligne.nombre) }}</span>
              @if (ligne.joueurs.length > 0) {
                <span class="annonces__prenoms">{{ prenoms(ligne) }}</span>
              }
            </span>
          </button>
        </li>
      }
    </ul>

    <div class="zone-pouce">
      <button
        type="button"
        class="bouton bouton--principal"
        [disabled]="joueur() !== null"
        (click)="comparaison.emit()"
      >
        Comparer
      </button>
      <button
        type="button"
        class="bouton bouton--discret"
        [disabled]="!corrigeable()"
        (click)="correction.emit()"
      >
        Corriger la dernière annonce
      </button>
    </div>
  `,
  styleUrl: './annonces-grain.component.scss',
  host: { class: 'ecran' },
})
export class AnnoncesGrainComponent {
  readonly manche = input.required<number>();
  readonly lignes = input.required<readonly LigneAffichee[]>();
  /** Celui dont c'est le tour ; `null` quand tout le monde a parlé. */
  readonly joueur = input.required<JoueurAffiche | null>();
  readonly corrigeable = input.required<boolean>();

  readonly annonce = output<number>();
  readonly correction = output<void>();
  readonly comparaison = output<void>();

  protected readonly titre = computed(() => titreAnnonces(this.joueur()?.prenom ?? null));
  protected readonly chapeau = computed(() => chapeauAnnonces(this.joueur() === null));
  protected readonly libelleManche = computed(() => libelleManche(this.manche()));

  protected readonly formaterEcart = formaterEcart;
  protected readonly libelleSurLaListe = libelleSurLaListe;

  protected prenoms(ligne: LigneAffichee): string {
    return listerPrenoms(ligne.joueurs.map((joueur) => joueur.prenom));
  }
}
