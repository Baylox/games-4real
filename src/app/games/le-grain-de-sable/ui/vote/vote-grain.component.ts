import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import {
  chapeauVote,
  libelleConfirmationVote,
  titreConfirmationVote,
  titrePassage,
} from '../libelles';
import type { JoueurAffiche } from '../vue-partie';

/** Le téléphone fait le tour : chacun désigne en secret son suspect, puis confirme. */
@Component({
  selector: 'app-vote-grain',
  imports: [ConfirmationComponent, CarteComponent],
  templateUrl: './vote-grain.component.html',
  styleUrl: './vote-grain.component.scss',
  host: { class: 'ecran' },
})
export class VoteGrainComponent {
  readonly votant = input.required<JoueurAffiche>();
  readonly suspects = input.required<readonly JoueurAffiche[]>();

  /** La position du suspect désigné. */
  readonly vote = output<number>();

  /** Le suspect touché, en attente de confirmation. Oublié quand le téléphone change de mains. */
  protected readonly selection = linkedSignal<number, JoueurAffiche | null>({
    source: () => this.votant().id,
    computation: () => null,
  });

  protected readonly titre = computed(() => titrePassage(this.votant().prenom));
  protected readonly chapeau = computed(() => chapeauVote(this.votant().prenom));
  protected readonly titreConfirmation = computed(() =>
    titreConfirmationVote(this.selection()?.prenom ?? ''),
  );
  protected readonly libelleConfirmation = computed(() =>
    libelleConfirmationVote(this.selection()?.prenom ?? ''),
  );

  private readonly titreEcran = viewChild.required<ElementRef<HTMLElement>>('titreEcran');

  constructor() {
    // À la fermeture de la confirmation, le navigateur rend le focus au suspect touché, souvent
    // encore dans la liste du votant suivant : rien n'annoncerait le nouveau votant. Le focus va
    // donc sur le titre à chaque changement de votant, une fois la modale fermée (phase de lecture).
    let precedent: number | null = null;
    afterRenderEffect({
      read: () => {
        const votant = this.votant().id;
        if (precedent !== null && votant !== precedent) {
          this.titreEcran().nativeElement.focus();
        }
        precedent = votant;
      },
    });
  }

  protected confirmer(): void {
    const suspect = this.selection();
    this.selection.set(null);
    if (suspect !== null) {
      this.vote.emit(suspect.id);
    }
  }
}
