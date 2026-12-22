import { Component, computed, input, output, signal } from '@angular/core';
import { memePaire } from '../../domaine/tirage';
import type { Paire, Tuyau } from '../../domaine/types';
import { messageConfiguration } from '../libelles';
import { PrenomComponent } from '../prenom/prenom.component';
import type { JoueurAffiche } from '../vue-partie';

/** Il a raccroché : il raconte à voix haute, et touche ce qu'il vient de dire, devant tous. */
@Component({
  selector: 'app-recit',
  imports: [PrenomComponent],
  templateUrl: './recit.component.html',
  styleUrl: './recit.component.scss',
  host: { class: 'ecran' },
})
export class RecitComponent {
  readonly joueur = input.required<JoueurAffiche>();
  readonly autres = input.required<readonly JoueurAffiche[]>();
  readonly racontees = input.required<readonly Paire[]>();

  readonly raconte = output<Tuyau>();
  readonly relire = output<void>();

  protected readonly touches = signal<readonly number[]>([]);
  protected readonly memeCamp = signal<boolean | null>(null);

  private readonly paire = computed<Paire | null>(() => {
    const [un, deux] = this.touches();
    return un === undefined || deux === undefined ? null : [un, deux];
  });
  /** Un vrai tuyau ne parle jamais d'une paire déjà racontée : ce refus ne trahit personne. */
  protected readonly message = computed(() => {
    const paire = this.paire();
    return paire !== null && this.racontees().some((racontee) => memePaire(racontee, paire))
      ? messageConfiguration('PAIRE_DEJA_SORTIE')
      : null;
  });
  protected readonly recit = computed<Tuyau | null>(() => {
    const paire = this.paire();
    const memeCamp = this.memeCamp();
    return paire === null || memeCamp === null || this.message() !== null
      ? null
      : { paire, memeCamp };
  });

  /** Retoucher un prénom l'enlève ; un troisième prend la place du plus ancien. */
  protected toucher(joueur: number): void {
    this.touches.update((touches) =>
      touches.includes(joueur)
        ? touches.filter((touche) => touche !== joueur)
        : [...touches, joueur].slice(-2),
    );
  }

  protected valider(): void {
    const recit = this.recit();
    if (recit !== null) {
      this.raconte.emit(recit);
    }
  }
}
