import { Component, input } from '@angular/core';
import type { Symbole } from '../../domaine/couleurs';

/**
 * Le dessin porté par une papillote de la guirlande : cœur, sapin, étoile, flocon, lune ou cloche.
 * Il dit quelle papillote c'est à qui ne distingue pas les couleurs. Décoratif pour les lecteurs
 * d'écran, qui lisent le nom de la papillote.
 */
@Component({
  selector: 'app-symbole',
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" [attr.data-symbole]="symbole()">
      @switch (symbole()) {
        @case ('coeur') {
          <path
            d="M12 21s-7.4-4.5-9.4-9.1C1.1 8.3 3.3 4.5 6.9 4.5c2.1 0 3.6 1.1 5.1 3 1.5-1.9 3-3 5.1-3 3.6 0 5.8 3.8 4.3 7.4-2 4.6-9.4 9.1-9.4 9.1z"
          />
        }
        @case ('sapin') {
          <path d="M12 1.5l5.2 6.3h-2.9l4.2 5.3h-2.9l4.4 5.4H4l4.4-5.4H5.5l4.2-5.3H6.8z" />
          <path d="M10.4 18.5h3.2V23h-3.2z" />
        }
        @case ('etoile') {
          <path d="M12 1.8l3 6.6 7.2.7-5.4 4.8 1.6 7.1L12 17.3 5.6 21l1.6-7.1-5.4-4.8 7.2-.7z" />
        }
        @case ('flocon') {
          <g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
            <path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5" />
            <path d="M3.4 10.4l3.4-.9-.9-3.4M20.6 13.6l-3.4.9.9 3.4" />
            <path d="M5.9 17.9l.9-3.4-3.4-.9M18.1 6.1l-.9 3.4 3.4.9" />
          </g>
        }
        @case ('lune') {
          <path d="M20.5 15.2A9 9 0 1 1 8.8 3.5a7.3 7.3 0 0 0 11.7 11.7z" />
        }
        @case ('cloche') {
          <path
            d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.7A6.4 6.4 0 0 1 18.4 11v4.2l2.1 3.3h-17l2.1-3.3V11a6.4 6.4 0 0 1 4.8-6.2v-.7A1.6 1.6 0 0 1 12 2.5z"
          />
          <path d="M9.6 19.7h4.8a2.4 2.4 0 0 1-4.8 0z" />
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
