import { Component, computed, input, output } from '@angular/core';
import {
  ClassementComponent,
  type LigneClassementAffichee,
} from '../../../../shared/ui/classement/classement.component';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { libelleCamp } from '../../../la-pendule/ui/libelles';
import type { Issue } from '../../session/types';
import { bilanFin, titreFin } from '../libelles';
import type { ResultatJoueurAffiche } from '../vue-partie';

/** L'écran de fin : comment la partie s'est finie, et les deux paires enfin révélées. */
@Component({
  selector: 'app-fin-paire',
  imports: [ClassementComponent, PapilloteComponent],
  template: `
    <header class="ecran__entete">
      <h1 class="fin__titre" data-testid="titre-fin">{{ titre() }}</h1>
      <p class="chapeau" data-testid="bilan-fin">{{ bilan() }}</p>
    </header>

    <section class="section" aria-labelledby="titre-paires">
      <h2 id="titre-paires">Les paires</h2>
      <ul class="liste" role="list">
        @for (joueur of joueurs(); track joueur.id) {
          <li class="rangee" data-testid="resultat-joueur">
            <app-papillote taille="mini" [teinte]="joueur.teinte" />
            <span class="fin__joueur">
              <span class="fin__prenom">{{ joueur.prenom }}</span>
              <span class="fin__details">
                <span>{{ libelleCamp(joueur.camp) }}</span>
                <span class="fin__paire" data-testid="paire-revelee">{{ joueur.paire }}</span>
                @if (avecPendule()) {
                  <span class="fin__temps">{{ joueur.affichage }}</span>
                }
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

    .fin__paire {
      color: var(--texte);
      font-weight: 650;
    }

    .fin__temps {
      font-variant-numeric: tabular-nums;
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
export class FinPaireComponent {
  readonly comment = input.required<Issue['comment']>();
  readonly gagnant = input.required<string | null>();
  readonly perdant = input.required<string | null>();
  readonly avecPendule = input.required<boolean>();
  readonly joueurs = input.required<readonly ResultatJoueurAffiche[]>();
  readonly classement = input.required<readonly LigneClassementAffichee[]>();

  readonly revanche = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.comment(), this.gagnant()));
  protected readonly bilan = computed(() =>
    bilanFin(this.comment(), this.gagnant(), this.perdant()),
  );

  protected readonly libelleCamp = libelleCamp;
  protected readonly formaterPoints = formaterPoints;
}
