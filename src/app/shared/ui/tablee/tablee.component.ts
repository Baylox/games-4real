import { Component, computed, input } from '@angular/core';
import type { CouleurDuJoueur } from '../../../core/joueurs/couleurs';
import { joueursPresents } from '../../../core/joueurs/joueurs';
import { detaillerTablee, formaterJoueurs } from '../format';
import { CarteComponent } from '../carte/carte.component';
import { teinteDuPrenom } from '../teintes';

/**
 * Les joueurs autour de la table, dans l'ordre : leurs cartes sur une ligne, puis leurs prénoms.
 * Un joueur en pause garde sa place, estompé et suivi de « (en pause) », mais n'est pas compté.
 */
@Component({
  selector: 'app-tablee',
  imports: [CarteComponent],
  templateUrl: './tablee.component.html',
  styleUrl: './tablee.component.scss',
})
export class TableeComponent {
  readonly prenoms = input.required<readonly string[]>();
  readonly enPause = input<readonly string[]>([]);
  /** La couleur de chaque joueur, celle de sa carte sur tous les écrans. */
  readonly couleurs = input.required<readonly CouleurDuJoueur[]>();

  protected readonly nombre = computed(() =>
    formaterJoueurs(joueursPresents(this.prenoms(), this.enPause()).length),
  );
  protected readonly places = computed(() => detaillerTablee(this.prenoms(), this.enPause()));
  protected readonly teinteDuPrenom = teinteDuPrenom;
}
