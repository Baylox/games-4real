import { Component, computed, input, output, signal } from '@angular/core';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { JoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-vote',
  imports: [ConfirmationComponent, PapilloteComponent],
  templateUrl: './vote.component.html',
  styleUrl: './vote.component.scss',
  host: { class: 'ecran' },
})
export class VoteComponent {
  readonly tour = input.required<number>();
  readonly joueurs = input.required<readonly JoueurAffiche[]>();

  readonly eliminer = output<number>();

  protected readonly selection = signal<JoueurAffiche | null>(null);
  protected readonly libelleElimination = computed(
    () => `Éliminer ${this.selection()?.prenom ?? ''}`,
  );
  protected readonly titreConfirmation = computed(() => `${this.libelleElimination()} ?`);

  protected confirmer(): void {
    const joueur = this.selection();
    this.selection.set(null);
    if (joueur !== null) {
      this.eliminer.emit(joueur.id);
    }
  }
}
