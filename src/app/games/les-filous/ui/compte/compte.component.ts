import { Component, computed, input, output, signal } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { FenetreComponent } from '../fenetre/fenetre.component';
import { JoueursFilousComponent } from '../joueurs/joueurs.component';
import { formaterPlis } from '../libelles';
import type { JoueurAffiche, JoueurAvecPlis } from '../vue-partie';

/** Les six plis notés : la table compare aux plis posés devant chacun, et corrige s'il le faut. */
@Component({
  selector: 'app-compte',
  imports: [CarteComponent, FenetreComponent, JoueursFilousComponent],
  templateUrl: './compte.component.html',
  styleUrl: './compte.component.scss',
  host: { class: 'ecran' },
})
export class CompteComponent {
  readonly joueurs = input.required<readonly JoueurAvecPlis[]>();
  readonly plis = input.required<readonly JoueurAffiche[]>();

  readonly corriger = output<{ readonly rang: number; readonly gagnant: number }>();
  readonly confirmer = output<void>();
  readonly relire = output<void>();

  /** Le pli en cours de correction, à partir de 0. */
  protected readonly rang = signal<number | null>(null);
  protected readonly comptes = computed(() =>
    this.joueurs().map((joueur) => formaterPlis(joueur.plis)),
  );

  protected attribuer(gagnant: number): void {
    const rang = this.rang();
    if (rang !== null) {
      this.corriger.emit({ rang, gagnant });
    }
    this.rang.set(null);
  }
}
