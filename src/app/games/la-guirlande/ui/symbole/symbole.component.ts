import { Component, input } from '@angular/core';
import type { Symbole } from '../../domaine/couleurs';

/**
 * La forme portée par une ampoule de la guirlande : rond, triangle, étoile, losange, croix ou carré.
 * Elle dit quelle ampoule c'est à qui ne distingue pas les couleurs. Décorative pour les lecteurs
 * d'écran, qui lisent le nom de l'ampoule.
 */
@Component({
  selector: 'app-symbole',
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" [attr.data-symbole]="symbole()">
      @switch (symbole()) {
        @case ('rond') {
          <circle cx="12" cy="12" r="9" />
        }
        @case ('triangle') {
          <path d="M12 2.5L22 20.5H2z" />
        }
        @case ('etoile') {
          <path d="M12 1.8l3 6.6 7.2.7-5.4 4.8 1.6 7.1L12 17.3 5.6 21l1.6-7.1-5.4-4.8 7.2-.7z" />
        }
        @case ('losange') {
          <path d="M12 1.5L20 12l-8 10.5L4 12z" />
        }
        @case ('croix') {
          <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
        }
        @case ('carre') {
          <path d="M4 4h16v16H4z" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      width: var(--taille-symbole, 2rem);
      height: var(--taille-symbole, 2rem);
    }

    svg {
      width: 100%;
      height: 100%;
      fill: currentColor;
    }
  `,
})
export class SymboleComponent {
  readonly symbole = input.required<Symbole>();
}
