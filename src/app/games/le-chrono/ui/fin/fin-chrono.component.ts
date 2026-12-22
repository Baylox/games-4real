import { Component, computed, input, output } from '@angular/core';
import { formaterPoints } from '../../../../shared/ui/format';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { bilanFin, libellePiles, titreFin } from '../libelles';
import type { ResultatJoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-fin-chrono',
  imports: [CarteComponent],
  templateUrl: './fin-chrono.component.html',
  styleUrl: './fin-chrono.component.scss',
  host: { class: 'ecran' },
})
export class FinChronoComponent {
  readonly joueurs = input.required<readonly ResultatJoueurAffiche[]>();
  readonly gagnants = input.required<readonly string[]>();
  readonly manches = input.required<number>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.gagnants(), this.joueurs().length));
  protected readonly bilan = computed(() => bilanFin(this.manches()));

  protected readonly libellePiles = libellePiles;
  protected readonly formaterPoints = formaterPoints;
}
