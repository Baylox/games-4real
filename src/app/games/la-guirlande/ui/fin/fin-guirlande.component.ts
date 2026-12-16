import { Component, computed, input, output } from '@angular/core';
import {
  ClassementComponent,
  type LigneClassementAffichee,
} from '../../../../shared/ui/classement/classement.component';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { bilanFin, libelleDerniersEnLice, titreFin } from '../libelles';
import type { ResultatJoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-fin-guirlande',
  imports: [ClassementComponent, PapilloteComponent],
  templateUrl: './fin-guirlande.component.html',
  styleUrl: './fin-guirlande.component.scss',
  host: { class: 'ecran' },
})
export class FinGuirlandeComponent {
  readonly joueurs = input.required<readonly ResultatJoueurAffiche[]>();
  readonly gagnants = input.required<readonly string[]>();
  readonly manches = input.required<number>();
  readonly classement = input.required<readonly LigneClassementAffichee[]>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.gagnants(), this.joueurs().length));
  protected readonly bilan = computed(() => bilanFin(this.manches()));

  protected readonly libelleDerniersEnLice = libelleDerniersEnLice;
  protected readonly formaterPoints = formaterPoints;
}
