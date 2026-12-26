import { Component, inject, input, output } from '@angular/core';
import { HORLOGE } from '../../../../core/horloge.token';
import { toucherTropRapproche } from '../../../../core/toucher/toucher';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Joueur } from '../../domaine/types';
import type { MoitieAffichee } from '../vue-partie';

/**
 * « Fin de partie » : mat ou abandon, on désigne le vainqueur ; ou nulle. Les temps sont arrêtés,
 * s'il y en a. Partagé avec Échec et paire, qui se joue aussi sans limite de temps.
 */
@Component({
  selector: 'app-declaration-pendule',
  imports: [CarteComponent],
  template: `
    <header class="ecran__entete">
      <h1>Fin de partie</h1>
      <p class="chapeau">
        @if (avecTemps()) {
          Les deux temps sont arrêtés.
        }
        Comment la partie s’est-elle finie&nbsp;?
      </p>
    </header>

    <section class="section" aria-labelledby="question-vainqueur">
      <h2 id="question-vainqueur" data-testid="question-vainqueur">
        {{ victoire() }}&nbsp;: qui gagne&nbsp;?
      </h2>
      @for (joueur of joueurs(); track joueur.id) {
        <button
          type="button"
          class="bouton bouton--secondaire declaration__joueur"
          (click)="siPasTropTot(() => gagnant.emit(joueur.id))"
        >
          <app-carte taille="mini" [teinte]="joueur.teinte" />
          <span class="declaration__prenom">{{ joueur.prenom }}</span>
        </button>
      }
    </section>

    <section class="section" aria-labelledby="titre-nulle">
      <h2 id="titre-nulle">Ou bien</h2>
      <button
        type="button"
        class="bouton bouton--secondaire"
        (click)="siPasTropTot(() => nulle.emit())"
      >
        Nulle
      </button>
      @if (precisionNulle(); as precision) {
        <p class="chapeau">{{ precision }}</p>
      }
    </section>

    <div class="zone-pouce">
      <button
        type="button"
        class="bouton bouton--discret"
        (click)="siPasTropTot(() => annuler.emit())"
      >
        Annuler
      </button>
    </div>
  `,
  styles: `
    .declaration__joueur {
      gap: var(--espace-3);
    }

    .declaration__prenom {
      overflow-wrap: normal;
      word-break: normal;
      hyphens: manual;
    }
  `,
  host: { class: 'ecran' },
})
export class DeclarationComponent {
  /** Les blancs, puis les noirs. */
  readonly joueurs = input.required<readonly MoitieAffichee[]>();
  /** Faux pour une partie sans limite de temps : il n'y a pas de temps à arrêter. */
  readonly avecTemps = input(true);
  /** Comment on gagne sur l'échiquier : sans mat à Échecs au dé, on y prend le roi. */
  readonly victoire = input('Mat ou abandon');

  /** Ce qu'un jeu précise sur la nulle, sous son bouton. */
  readonly precisionNulle = input<string | null>(null);

  readonly gagnant = output<Joueur>();
  readonly nulle = output<void>();
  readonly annuler = output<void>();

  private readonly horloge = inject(HORLOGE);
  private readonly arriveeDeLEcran = this.horloge();

  /**
   * Un double toucher sur « Fin de partie » ne doit pas déclarer un résultat à la place des
   * joueurs : un toucher arrivé trop tôt après l'apparition de l'écran ne fait rien.
   */
  protected siPasTropTot(geste: () => void): void {
    if (!toucherTropRapproche(this.arriveeDeLEcran, this.horloge())) {
      geste();
    }
  }
}
