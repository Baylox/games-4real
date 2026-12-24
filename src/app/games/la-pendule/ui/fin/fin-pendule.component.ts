import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Issue } from '../../session/types';
import { bilanFin, libelleCamp, titreFin } from '../libelles';
import type { ResultatJoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-fin-pendule',
  imports: [CarteComponent],
  template: `
    <header class="ecran__entete">
      <h1 class="fin__titre" data-testid="titre-fin">{{ titre() }}</h1>
      <p class="chapeau" data-testid="bilan-fin">{{ bilan() }}</p>
    </header>

    <section class="section" aria-labelledby="titre-temps">
      <h2 id="titre-temps">Les temps restants</h2>
      <ul class="liste" role="list">
        @for (joueur of joueurs(); track joueur.id) {
          <li class="rangee" data-testid="resultat-joueur">
            <app-carte taille="mini" [teinte]="joueur.teinte" />
            <span class="fin__joueur">
              <span class="fin__prenom">{{ joueur.prenom }}</span>
              <span class="fin__details">
                <span>{{ libelleCamp(joueur.camp) }}</span>
                <span class="fin__temps">{{ joueur.affichage }}</span>
              </span>
            </span>
          </li>
        }
      </ul>
    </section>

    <ng-content />

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal" (click)="revanche.emit()">
        Revanche
      </button>
      <button type="button" class="bouton bouton--discret" (click)="accueil.emit()">
        Retour à l’accueil
      </button>
    </div>
  `,
  styles: `
    .fin__titre,
    .fin__prenom {
      overflow-wrap: normal;
      word-break: normal;
      hyphens: manual;
    }

    .fin__joueur {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
    }

    .fin__prenom {
      font-weight: 600;
    }

    .fin__details {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 var(--espace-3);
      color: var(--texte-doux);
      font-size: var(--taille-detail);
    }

    .fin__temps {
      font-variant-numeric: tabular-nums;
    }
  `,
  host: { class: 'ecran' },
})
export class FinPenduleComponent {
  readonly comment = input.required<Issue['comment']>();
  readonly gagnant = input.required<string | null>();
  readonly perdant = input.required<string | null>();
  readonly joueurs = input.required<readonly ResultatJoueurAffiche[]>();

  readonly revanche = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.comment(), this.gagnant()));
  protected readonly bilan = computed(() => bilanFin(this.comment(), this.perdant()));

  protected readonly libelleCamp = libelleCamp;
}
