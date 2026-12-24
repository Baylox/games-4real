import { Component, computed, input, output } from '@angular/core';
import { formaterPoints } from '../../../../shared/ui/format';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { SacreComponent } from '../../../../shared/ui/sacre/sacre.component';
import { bilanFin, libelleExplosions, titreFin } from '../libelles';
import type { ResultatJoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-fin-bombe',
  imports: [CarteComponent, SacreComponent],
  templateUrl: './fin-bombe.component.html',
  styleUrl: './fin-bombe.component.scss',
  host: { class: 'ecran' },
})
export class FinBombeComponent {
  readonly joueurs = input.required<readonly ResultatJoueurAffiche[]>();
  readonly gagnants = input.required<readonly string[]>();
  readonly manches = input.required<number>();
  /** Manches de départage jouées après les manches prévues. */
  readonly departages = input(0);

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.gagnants(), this.joueurs().length));
  protected readonly bilan = computed(() => bilanFin(this.manches(), this.departages()));

  protected readonly teintes = computed(() =>
    this.joueurs()
      .filter((joueur) => this.gagnants().includes(joueur.prenom))
      .map((joueur) => joueur.teinte),
  );

  protected readonly libelleExplosions = libelleExplosions;
  protected readonly formaterPoints = formaterPoints;
}
