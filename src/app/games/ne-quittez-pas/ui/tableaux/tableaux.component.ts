import { Component, computed, input } from '@angular/core';
import { SceneLibreComponent } from '../../../../shared/ui/scene-libre/scene-libre.component';

type Tableau = 'voile' | 'vide' | 'entier';

/**
 * Le mur de l'hôtel, à l'aube : un tableau sous son drap avant le compte, puis un cadre vide par
 * tableau disparu. L'image ne dit que le nombre annoncé par le titre, jamais quel appel a servi.
 */
@Component({
  selector: 'app-tableaux',
  imports: [SceneLibreComponent],
  templateUrl: './tableaux.component.html',
  styleUrl: './tableaux.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class TableauxComponent {
  /** `null` tant que le téléphone n'a pas compté. */
  readonly vols = input.required<number | null>();

  protected readonly tableaux = computed<readonly Tableau[]>(() => {
    const vols = this.vols();
    if (vols === null) {
      return ['voile'];
    }
    return vols === 0 ? ['entier'] : Array.from({ length: vols }, () => 'vide' as const);
  });
}
