import { Component, computed, input, output } from '@angular/core';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import {
  consigneRevelation,
  detailDuTemps,
  libelleDepasse,
  libelleManche,
  libelleRang,
  libelleSuiteRevelation,
  texteRevelation,
  titreRevelation,
} from '../libelles';
import type { LigneDeMancheAffichee } from '../vue-partie';

/** Tout le monde a joué : le temps, l'écart, le rang et les points de chacun. */
@Component({
  selector: 'app-revelation-chrono',
  imports: [PapilloteComponent],
  templateUrl: './revelation.component.html',
  styleUrl: './revelation.component.scss',
  host: { class: 'ecran' },
})
export class RevelationChronoComponent {
  readonly cible = input.required<number>();
  /** Du plus proche au plus loin, puis ceux qui ont dépassé la cible. */
  readonly joueurs = input.required<readonly LigneDeMancheAffichee[]>();
  readonly premiers = input.required<readonly string[]>();
  readonly derniere = input.required<boolean>();
  readonly cibleSuivante = input.required<number | null>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();
  /** L'option « Sans dépasser » de la partie. */
  readonly sansDepasser = input.required<boolean>();

  readonly suite = output<void>();

  protected readonly titre = computed(() => titreRevelation(this.premiers()));
  protected readonly texte = computed(() => texteRevelation(this.cible(), this.sansDepasser()));
  protected readonly consigne = computed(() => consigneRevelation(this.cibleSuivante()));
  protected readonly libelleSuite = computed(() => libelleSuiteRevelation(this.derniere()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));

  protected readonly detailDuTemps = detailDuTemps;
  protected readonly libelleRang = libelleRang;
  protected readonly libelleDepasse = libelleDepasse();
  protected readonly formaterPoints = formaterPoints;
}
