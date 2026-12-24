import { Component, input } from '@angular/core';

/** Le dessin d'un jeu, au trait, sur une petite carte à la couleur de son groupe. Décoratif. */
@Component({
  selector: 'app-icone-jeu',
  templateUrl: './icone-jeu.component.html',
  styleUrl: './icone-jeu.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class IconeJeuComponent {
  /** Identifiant du jeu dans le registre. */
  readonly jeu = input.required<string>();
}
