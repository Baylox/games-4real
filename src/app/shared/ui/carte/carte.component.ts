import { Component, input } from '@angular/core';
import type { Teinte } from '../teintes';

/**
 * La carte d'un joueur, à sa couleur. En mini ou en moyenne, c'est un simple repère de couleur à
 * côté d'un prénom. En grande taille, c'est la carte qu'on retourne pour lire en secret son mot ou
 * son rôle : le contenu confié s'affiche sur sa face.
 */
@Component({
  selector: 'app-carte',
  templateUrl: './carte.component.html',
  styleUrl: './carte.component.scss',
  host: {
    '[attr.data-teinte]': 'teinte()',
    '[class.carte--mini]': 'taille() === "mini"',
    '[class.carte--moyenne]': 'taille() === "moyenne"',
    '[class.carte--grande]': 'taille() === "grande"',
    '[class.carte--ouverte]': 'ouverte()',
    '[attr.aria-hidden]': 'taille() === "grande" ? null : "true"',
  },
})
export class CarteComponent {
  readonly teinte = input<Teinte>('or');
  readonly taille = input<'mini' | 'moyenne' | 'grande'>('grande');
  readonly ouverte = input(false);
}
