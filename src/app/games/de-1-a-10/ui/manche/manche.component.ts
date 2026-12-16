import { Component, computed, input } from '@angular/core';
import type { Theme } from '../../domaine/types';
import { annonceCapitaine, echelleDuTheme, libelleManche } from '../libelles';

/** Ce que toute la table peut lire à chaque écran de la manche : rien de secret. */
export interface MancheAffichee {
  readonly manche: number;
  readonly manches: number;
  readonly theme: Theme;
  readonly capitaine: { readonly prenom: string };
}

/** Le rappel de la manche : son numéro, son capitaine, le thème et son échelle. */
@Component({
  selector: 'app-manche',
  templateUrl: './manche.component.html',
  styleUrl: './manche.component.scss',
})
export class MancheComponent {
  readonly vue = input.required<MancheAffichee>();

  protected readonly libelleManche = computed(() =>
    libelleManche(this.vue().manche, this.vue().manches),
  );
  protected readonly capitaine = computed(() => annonceCapitaine(this.vue().capitaine.prenom));
  protected readonly echelle = computed(() => echelleDuTheme(this.vue().theme));
}
