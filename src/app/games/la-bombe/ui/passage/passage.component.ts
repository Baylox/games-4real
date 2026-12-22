import { Component, computed, input, output } from '@angular/core';
import { BombeComponent } from '../bombe/bombe.component';
import {
  annonceDepartage,
  annonceDerniereMancheExplosive,
  consignePassage,
  libelleManche,
  titrePassage,
} from '../libelles';

/** Avant chaque manche : le téléphone change de mains, la mèche attend. */
@Component({
  selector: 'app-passage',
  imports: [BombeComponent],
  templateUrl: './passage.component.html',
  styleUrl: './passage.component.scss',
  host: { class: 'ecran' },
})
export class PassageComponent {
  readonly prenom = input.required<string>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();
  /** Dernière manche d'une partie avec « Dernière manche explosive » : elle vaut double. */
  readonly explosive = input(false);
  /** Manche de départage : ceux qui la jouent. */
  readonly departage = input<readonly string[] | undefined>(undefined);

  readonly voirLeTheme = output<void>();

  protected readonly annonceExplosive = annonceDerniereMancheExplosive();
  protected readonly titre = computed(() => titrePassage(this.prenom()));
  protected readonly consigne = computed(() => consignePassage(this.prenom()));
  protected readonly libelleManche = computed(() =>
    libelleManche(this.manche(), this.manches(), this.departage() !== undefined),
  );
  protected readonly annonceDepartage = computed(() => {
    const departage = this.departage();
    return departage === undefined ? null : annonceDepartage(departage);
  });
}
