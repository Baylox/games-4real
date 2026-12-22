import { Component, input } from '@angular/core';
import type { Contrat } from '../../domaine/types';

/**
 * Le dessin d'un contrat, le même partout. Ce qui est plein, c'est toi ou tes plis ; ce qui est au
 * trait, ce sont les autres. Le nom du contrat est toujours écrit à côté.
 */
@Component({
  selector: 'app-pictogramme',
  templateUrl: './pictogramme.component.html',
  styleUrl: './pictogramme.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class PictogrammeComponent {
  readonly contrat = input.required<Contrat>();
}
