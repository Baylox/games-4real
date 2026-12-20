import { Component, computed, input, output } from '@angular/core';
import {
  ClassementComponent,
  type LigneClassementAffichee,
} from '../../../../shared/ui/classement/classement.component';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { bilanFin, libelleExplosions, titreFin } from '../libelles';
import type { ResultatJoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-fin-bombe',
  imports: [ClassementComponent, PapilloteComponent],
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
  readonly classement = input.required<readonly LigneClassementAffichee[]>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.gagnants(), this.joueurs().length));
  protected readonly bilan = computed(() => bilanFin(this.manches(), this.departages()));

  protected readonly libelleExplosions = libelleExplosions;
  protected readonly formaterPoints = formaterPoints;
}
