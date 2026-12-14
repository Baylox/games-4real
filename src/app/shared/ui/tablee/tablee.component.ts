import { Component, computed, input } from '@angular/core';
import { formaterJoueurs, listerPrenoms } from '../format';
import { PapilloteComponent } from '../papillote/papillote.component';
import { teinteDuJoueur } from '../teintes';

/** Les joueurs autour de la table, dans l'ordre : leurs papillotes sur une ligne, puis leurs prénoms. */
@Component({
  selector: 'app-tablee',
  imports: [PapilloteComponent],
  templateUrl: './tablee.component.html',
  styleUrl: './tablee.component.scss',
})
export class TableeComponent {
  readonly prenoms = input.required<readonly string[]>();

  protected readonly nombre = computed(() => formaterJoueurs(this.prenoms().length));
  protected readonly liste = computed(() => listerPrenoms(this.prenoms()));
  protected readonly teinteDuJoueur = teinteDuJoueur;
}
