import { Component, computed, input } from '@angular/core';
import type { Titre } from '../../../core/historique/titres';
import { listerPrenoms } from '../format';
import { nomDuTitre, precisionDuTitre } from './libelles-titres';

/** La section « Les titres de la soirée » : à n'afficher que s'il y a des titres. */
@Component({
  selector: 'app-titres-soiree',
  templateUrl: './titres-soiree.component.html',
  styleUrl: './titres-soiree.component.scss',
})
export class TitresSoireeComponent {
  readonly titres = input.required<readonly Titre[]>();

  protected readonly titresAffiches = computed(() =>
    this.titres().map((titre) => ({
      id: titre.id,
      nom: nomDuTitre(titre.id),
      laureats: listerPrenoms(titre.laureats),
      precision: precisionDuTitre(titre.id, titre.compte),
    })),
  );
}
