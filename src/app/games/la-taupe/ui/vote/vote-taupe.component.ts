import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { chapeauVote, titrePassage } from '../libelles';
import type { JoueurAffiche } from '../vue-partie';

/** Le téléphone passe entre les vainqueurs et les jurés : chacun désigne un battu, puis confirme. */
@Component({
  selector: 'app-vote-taupe',
  imports: [CarteComponent, ConfirmationComponent],
  template: `
    <header class="ecran__entete">
      <h1 class="vote__titre">{{ titre() }}</h1>
      <p class="chapeau">{{ chapeau() }}</p>
    </header>

    <ul class="vote__suspects" role="list" aria-label="Les deux battus">
      @for (suspect of suspects(); track suspect.id) {
        <li>
          <button
            type="button"
            class="vote__suspect"
            data-testid="suspect"
            (click)="selection.set(suspect)"
          >
            <app-carte taille="mini" [teinte]="suspect.teinte" />
            <span class="vote__prenom">{{ suspect.prenom }}</span>
          </button>
        </li>
      }
    </ul>

    <app-confirmation
      [ouverte]="selection() !== null"
      titre="Ton vote est-il fait&nbsp;?"
      [libelleConfirmer]="libelleConfirmation()"
      libelleAnnuler="Changer d’avis"
      (confirme)="confirmer()"
      (annule)="selection.set(null)"
    >
      <p>Il reste secret jusqu’à la révélation.</p>
    </app-confirmation>
  `,
  styleUrl: './vote-taupe.component.scss',
  host: { class: 'ecran' },
})
export class VoteTaupeComponent {
  readonly votant = input.required<JoueurAffiche>();
  readonly suspects = input.required<readonly JoueurAffiche[]>();

  /** La place du battu désigné. */
  readonly vote = output<number>();

  /** Le battu touché, en attente de confirmation. Oublié quand le téléphone change de mains. */
  protected readonly selection = linkedSignal<number, JoueurAffiche | null>({
    source: () => this.votant().id,
    computation: () => null,
  });

  protected readonly titre = computed(() => titrePassage(this.votant().prenom));
  protected readonly chapeau = computed(() => chapeauVote(this.votant().prenom));
  protected readonly libelleConfirmation = computed(
    () => `Voter contre ${this.selection()?.prenom ?? ''}`,
  );

  protected confirmer(): void {
    const suspect = this.selection();
    this.selection.set(null);
    if (suspect !== null) {
      this.vote.emit(suspect.id);
    }
  }
}
