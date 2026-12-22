import { Component, computed, input, linkedSignal, output } from '@angular/core';
import type { Paire } from '../../domaine/types';
import { libelleApresVote } from '../libelles';
import { PrenomComponent } from '../prenom/prenom.component';
import type { JoueurAffiche } from '../vue-partie';

/**
 * Chacun touche deux prénoms, puis passe le téléphone. Un complice et un innocent voient le même
 * écran et font les mêmes gestes : rien ne se devine par-dessus l'épaule.
 */
@Component({
  selector: 'app-vote-complices',
  imports: [PrenomComponent],
  templateUrl: './vote-complices.component.html',
  styleUrl: './vote-complices.component.scss',
  host: { class: 'ecran' },
})
export class VoteComplicesComponent {
  readonly votant = input.required<JoueurAffiche>();
  /** Toute la tablée, votant compris. */
  readonly joueurs = input.required<readonly JoueurAffiche[]>();
  readonly dernier = input.required<boolean>();

  readonly vote = output<Paire>();

  private readonly idDuVotant = computed(() => this.votant().id);
  /** Les prénoms touchés, du plus ancien au plus récent. Oubliés quand le téléphone change de mains. */
  protected readonly touches = linkedSignal<number, readonly number[]>({
    source: this.idDuVotant,
    computation: () => [],
  });
  protected readonly libelleSuite = computed(() => libelleApresVote(this.dernier()));

  /** Retoucher un prénom l'enlève ; un troisième prend la place du plus ancien. */
  protected toucher(joueur: number): void {
    this.touches.update((touches) =>
      touches.includes(joueur)
        ? touches.filter((touche) => touche !== joueur)
        : [...touches, joueur].slice(-2),
    );
  }

  protected valider(): void {
    const [un, deux] = this.touches();
    if (un !== undefined && deux !== undefined) {
      this.vote.emit([un, deux]);
    }
  }
}
