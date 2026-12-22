import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { bilanFin, libelleRole, titreFin } from '../libelles';
import type { VueFin } from '../vue-partie';

/** La taupe est révélée, avec les gagnants et les votes. Pas de points : pas de classement. */
@Component({
  selector: 'app-fin-taupe',
  imports: [CarteComponent],
  template: `
    <header class="ecran__entete">
      <h1 class="fin__titre" data-testid="titre-fin">{{ titre() }}</h1>
      <p class="chapeau" data-testid="bilan-fin">{{ bilan() }}</p>
    </header>

    <ul class="liste" role="list" aria-label="Les joueurs">
      @for (joueur of vue().joueurs; track joueur.id) {
        <li
          class="rangee"
          data-testid="resultat-joueur"
          [class.fin__rangee--taupe]="joueur.role === 'taupe'"
          [attr.data-gagne]="joueur.gagne"
        >
          <app-carte taille="mini" [teinte]="joueur.teinte" />
          <span class="fin__joueur">
            <span class="fin__ligne">
              <span class="fin__prenom">{{ joueur.prenom }}</span>
              <span class="fin__sort" [class.fin__sort--gagne]="joueur.gagne">{{
                joueur.gagne ? 'Gagne' : 'Perd'
              }}</span>
            </span>
            <span class="fin__details">
              <span>{{ libelleRole(joueur.role) }}</span>
              @if (joueur.vote; as vote) {
                <span>A voté contre {{ vote }}</span>
              }
            </span>
          </span>
        </li>
      }
    </ul>

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal" (click)="rejouer.emit()">
        Rejouer
      </button>
      <button type="button" class="bouton bouton--secondaire" (click)="places.emit()">
        Changer les places
      </button>
      <button type="button" class="bouton bouton--discret" (click)="accueil.emit()">
        Retour à l’accueil
      </button>
    </div>
  `,
  styleUrl: './fin-taupe.component.scss',
  host: { class: 'ecran' },
})
export class FinTaupeComponent {
  readonly vue = input.required<VueFin>();

  readonly rejouer = output<void>();
  readonly places = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.vue().taupe));
  protected readonly bilan = computed(() => bilanFin(this.vue()));
  protected readonly libelleRole = libelleRole;
}
