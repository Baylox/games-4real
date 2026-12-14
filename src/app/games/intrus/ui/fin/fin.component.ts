import { Component, computed, input, output } from '@angular/core';
import {
  ClassementComponent,
  type LigneClassementAffichee,
} from '../../../../shared/ui/classement/classement.component';
import { formaterPoints } from '../../../../shared/ui/format';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/papillote/mesure';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { libelleMotIntrus, libelleRole, titreVictoire } from '../libelles';
import type { ResultatAffiche } from '../vue-partie';

@Component({
  selector: 'app-fin',
  imports: [ClassementComponent, PapilloteComponent],
  templateUrl: './fin.component.html',
  styleUrl: './fin.component.scss',
  host: { class: 'ecran' },
})
export class FinComponent {
  readonly resultat = input.required<ResultatAffiche>();
  readonly classement = input.required<readonly LigneClassementAffichee[]>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreVictoire(this.resultat()));
  protected readonly libelleMotIntrus = computed(() =>
    libelleMotIntrus(this.resultat().nombreIntrus),
  );
  protected readonly lettres = computed(() =>
    Math.max(
      longueurDuPlusLongSegment(this.resultat().motCivil),
      longueurDuPlusLongSegment(this.resultat().motIntrus),
    ),
  );

  protected readonly libelleRole = libelleRole;
  protected readonly formaterPoints = formaterPoints;
}
