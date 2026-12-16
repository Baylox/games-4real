import { Component, computed, input, output } from '@angular/core';
import {
  ClassementComponent,
  type LigneClassementAffichee,
} from '../../../../shared/ui/classement/classement.component';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { ResultatJoueur } from '../../session/lecture';
import { bilanFin, libelleFoisComplice, titreFin } from '../libelles';
import type { AvecTeinte } from '../vue-partie';

@Component({
  selector: 'app-fin-complice',
  imports: [ClassementComponent, PapilloteComponent],
  templateUrl: './fin-complice.component.html',
  styleUrl: './fin-complice.component.scss',
  host: { class: 'ecran' },
})
export class FinCompliceComponent {
  readonly joueurs = input.required<readonly AvecTeinte<ResultatJoueur>[]>();
  readonly gagnants = input.required<readonly string[]>();
  readonly manches = input.required<number>();
  readonly classement = input.required<readonly LigneClassementAffichee[]>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.gagnants(), this.joueurs().length));
  protected readonly bilan = computed(() => bilanFin(this.manches()));

  protected readonly libelleFoisComplice = libelleFoisComplice;
  protected readonly formaterPoints = formaterPoints;
}
