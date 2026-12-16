import { Component, computed, input, output } from '@angular/core';
import {
  ClassementComponent,
  type LigneClassementAffichee,
} from '../../../../shared/ui/classement/classement.component';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { bilanFin, libelleBonnesPlaces, titreFin } from '../libelles';
import type { ResultatJoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-fin-de-1-a-10',
  imports: [ClassementComponent, PapilloteComponent],
  templateUrl: './fin-de-1-a-10.component.html',
  styleUrl: './fin-de-1-a-10.component.scss',
  host: { class: 'ecran' },
})
export class FinDe1A10Component {
  readonly joueurs = input.required<readonly ResultatJoueurAffiche[]>();
  readonly gagnants = input.required<readonly string[]>();
  readonly manches = input.required<number>();
  readonly classement = input.required<readonly LigneClassementAffichee[]>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.gagnants(), this.joueurs().length));
  protected readonly bilan = computed(() => bilanFin(this.manches()));
  protected readonly libelleBonnesPlaces = libelleBonnesPlaces;
  protected readonly formaterPoints = formaterPoints;
}
