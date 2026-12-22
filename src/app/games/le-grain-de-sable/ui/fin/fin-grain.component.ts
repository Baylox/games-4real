import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Issue } from '../../domaine/verdict';
import { detailDesEssais, libelleVoix, texteFin, titreFin } from '../libelles';
import type { JoueurAffiche, JoueurDevoile } from '../vue-partie';

/** Le saboteur est dévoilé, avec les voix et les vrais écarts de chacun. */
@Component({
  selector: 'app-fin-grain',
  imports: [CarteComponent],
  template: `
    <header class="ecran__entete">
      <h1 class="fin__titre" data-testid="titre-fin">{{ titre() }}</h1>
      <p class="fin__texte" role="status" data-testid="texte-fin">{{ texte() }}</p>
    </header>

    <section class="section" aria-labelledby="titre-ecarts">
      <h2 id="titre-ecarts">Les vrais écarts</h2>
      <ul class="liste" role="list">
        @for (joueur of joueurs(); track joueur.id) {
          <li
            class="rangee"
            data-testid="joueur-devoile"
            [class.fin__rangee--saboteur]="joueur.id === saboteur().id"
          >
            <app-carte taille="mini" [teinte]="joueur.teinte" />
            <span class="fin__joueur">
              <span class="fin__entete">
                <span class="fin__prenom">{{ joueur.prenom }}</span>
                @if (aVote()) {
                  <span class="fin__voix">{{ libelleVoix(joueur.voix) }}</span>
                }
              </span>
              <span class="fin__essais">{{ detailDesEssais(joueur.essais) }}</span>
            </span>
          </li>
        }
      </ul>
    </section>

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal" (click)="rejouer.emit()">
        Rejouer
      </button>
      <button type="button" class="bouton bouton--discret" (click)="accueil.emit()">
        Retour à l’accueil
      </button>
    </div>
  `,
  styleUrl: './fin-grain.component.scss',
  host: { class: 'ecran' },
})
export class FinGrainComponent {
  readonly issue = input.required<Issue>();
  readonly saboteur = input.required<JoueurAffiche>();
  readonly grains = input.required<number>();
  readonly aVote = input.required<boolean>();
  readonly joueurs = input.required<readonly JoueurDevoile[]>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.issue(), this.saboteur().prenom));
  protected readonly texte = computed(() => {
    const { id, prenom } = this.saboteur();
    return texteFin(this.issue(), prenom, this.grains(), this.joueurs()[id].voix);
  });

  protected readonly libelleVoix = libelleVoix;
  protected readonly detailDesEssais = detailDesEssais;
}
