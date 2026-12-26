import { Component, computed, inject, input, output, signal } from '@angular/core';
import { HORLOGE } from '../../../../core/horloge.token';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { toucherTropRapproche } from '../../domaine/toucher';
import { FenetreComponent } from '../fenetre/fenetre.component';
import { JoueursFilousComponent } from '../joueurs/joueurs.component';
import { formaterPlis } from '../libelles';
import { SessionFilousStore } from '../session-filous.store';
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

  private readonly store = inject(SessionFilousStore);
  private readonly horloge = inject(HORLOGE);
  /** Instant où la correction s'est ouverte : un toucher trop proche est un double toucher. */
  private ouverture = 0;

  /** Le pli en cours de correction, à partir de 0. */
  protected readonly rang = signal<number | null>(null);
  protected readonly comptes = computed(() =>
    this.joueurs().map((joueur) => formaterPlis(joueur.plis)),
  );

  protected ouvrirLaCorrection(rang: number): void {
    if (this.store.toucherAccepte()) {
      this.ouverture = this.horloge();
      this.rang.set(rang);
    }
  }

  protected attribuer(gagnant: number): void {
    if (toucherTropRapproche(this.ouverture, this.horloge())) {
      return;
    }
    const rang = this.rang();
    if (rang !== null) {
      this.corriger.emit({ rang, gagnant });
    }
    this.rang.set(null);
  }
}
