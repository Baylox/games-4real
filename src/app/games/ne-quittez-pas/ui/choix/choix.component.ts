import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { PrenomComponent } from '../prenom/prenom.component';
import type { JoueurAffiche } from '../vue-partie';

/**
 * Des prénoms à toucher, devant toute la table, puis un bouton pour valider : un doigt qui glisse se
 * corrige. Avec une seule place, un prénom touché remplace le précédent.
 */
@Component({
  selector: 'app-choix-joueurs',
  imports: [PrenomComponent],
  templateUrl: './choix.component.html',
  styleUrl: './choix.component.scss',
})
export class ChoixJoueursComponent {
  readonly joueurs = input.required<readonly JoueurAffiche[]>();
  readonly minimum = input(1);
  readonly maximum = input(1);
  readonly libelle = input.required<string>();

  readonly valide = output<readonly number[]>();

  /** Les prénoms touchés, du plus ancien au plus récent. Oubliés quand la liste ou le compte change. */
  protected readonly touches = linkedSignal<string, readonly number[]>({
    source: computed(() => `${this.maximum()}:${this.joueurs().map(({ id }) => id)}`),
    computation: () => [],
  });
  protected readonly pret = computed(() => this.touches().length >= this.minimum());

  protected toucher(joueur: number): void {
    this.touches.update((touches) =>
      touches.includes(joueur)
        ? touches.filter((touche) => touche !== joueur)
        : [...touches, joueur].slice(-this.maximum()),
    );
  }
}
