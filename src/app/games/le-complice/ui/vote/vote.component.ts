import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import {
  chapeauVote,
  libelleConfirmationVote,
  libelleManche,
  libelleScore,
  titreConfirmationVote,
  titrePassage,
} from '../libelles';
import type { JoueurAffiche, ScoreAffiche } from '../vue-partie';

/** Le téléphone fait le tour : chacun désigne en secret son suspect, puis confirme. */
@Component({
  selector: 'app-vote',
  imports: [ConfirmationComponent, PapilloteComponent],
  templateUrl: './vote.component.html',
  styleUrl: './vote.component.scss',
  host: { class: 'ecran' },
})
export class VoteComponent {
  readonly votant = input.required<JoueurAffiche>();
  readonly suspects = input.required<readonly ScoreAffiche[]>();
  readonly total = input.required<number>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  /** La position du suspect désigné. */
  readonly vote = output<number>();

  /** Le suspect touché, en attente de confirmation. Oublié quand le téléphone change de mains. */
  protected readonly selection = linkedSignal<number, ScoreAffiche | null>({
    source: () => this.votant().id,
    computation: () => null,
  });

  protected readonly titre = computed(() => titrePassage(this.votant().prenom));
  protected readonly chapeau = computed(() => chapeauVote(this.votant().prenom));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
  protected readonly titreConfirmation = computed(() =>
    titreConfirmationVote(this.selection()?.prenom ?? ''),
  );
  protected readonly libelleConfirmation = computed(() =>
    libelleConfirmationVote(this.selection()?.prenom ?? ''),
  );
  protected readonly libelleScore = libelleScore;

  protected confirmer(): void {
    const suspect = this.selection();
    this.selection.set(null);
    if (suspect !== null) {
      this.vote.emit(suspect.id);
    }
  }
}
