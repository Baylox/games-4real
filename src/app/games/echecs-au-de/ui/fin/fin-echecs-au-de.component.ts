import { Component, computed, input, output } from '@angular/core';
import {
  ClassementComponent,
  type LigneClassementAffichee,
} from '../../../../shared/ui/classement/classement.component';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { Issue } from '../../session/types';
import { bilanFin, libelleCamp, libelleTours, titreFin } from '../libelles';
import type { ResultatJoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-fin-echecs-au-de',
  imports: [ClassementComponent, PapilloteComponent],
  template: `
    <header class="ecran__entete">
      <h1 class="fin__titre" data-testid="titre-fin">{{ titre() }}</h1>
      <p class="chapeau" data-testid="bilan-fin">{{ bilan() }}</p>
      <p class="fin__tours" data-testid="tours-fin">{{ tours() }}</p>
    </header>

    <section class="section" aria-labelledby="titre-joueurs">
      <h2 id="titre-joueurs">Les joueurs</h2>
      <ul class="liste" role="list">
        @for (joueur of joueurs(); track joueur.id) {
          <li class="rangee" data-testid="resultat-joueur">
            <app-papillote taille="mini" [teinte]="joueur.teinte" />
            <span class="fin__joueur">
              <span class="fin__prenom">{{ joueur.prenom }}</span>
              <span class="fin__details">
                <span>{{ libelleCamp(joueur.camp) }}</span>
                @if (joueur.points > 0) {
                  <span class="fin__points">+{{ formaterPoints(joueur.points) }}</span>
                }
              </span>
            </span>
          </li>
        }
      </ul>
    </section>

    @if (classement().length > 0) {
      <section class="section" aria-labelledby="titre-classement">
        <h2 id="titre-classement">Le classement de la soirée</h2>
        <app-classement [lignes]="classement()" />
      </section>
    }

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
      overflow-wrap: anywhere;
    }

    .fin__tours {
      margin: 0;
      color: var(--texte-doux);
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

    .fin__points {
      margin-left: auto;
      color: var(--action);
      font-weight: 650;
      white-space: nowrap;
    }
  `,
  host: { class: 'ecran' },
})
export class FinEchecsAuDeComponent {
  readonly comment = input.required<Issue['comment']>();
  readonly gagnant = input.required<string | null>();
  readonly nombreDeTours = input.required<number>();
  readonly joueurs = input.required<readonly ResultatJoueurAffiche[]>();
  readonly classement = input.required<readonly LigneClassementAffichee[]>();

  readonly revanche = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.gagnant()));
  protected readonly bilan = computed(() => bilanFin(this.comment()));
  protected readonly tours = computed(() => libelleTours(this.nombreDeTours()));

  protected readonly libelleCamp = libelleCamp;
  protected readonly formaterPoints = formaterPoints;
}
