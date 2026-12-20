import { Component, computed, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { papilloteDe, PAPILLOTES, type Couleur } from '../../domaine/couleurs';
import { consigneJeu, libelleManche, tourDe } from '../libelles';
import { SymboleComponent } from '../symbole/symbole.component';

/** Une papillote touchée, numérotée : chaque nouveau toucher rallume l'éclat. */
export interface Eclat {
  readonly couleur: Couleur;
  readonly numero: number;
}

/**
 * Le tour d'un joueur : six papillotes en grille, et au-dessus l'éclat de la dernière touchée. La
 * guirlande à rejouer n'apparaît nulle part : seulement la progression du joueur.
 */
@Component({
  selector: 'app-jeu-guirlande',
  imports: [PapilloteComponent, SymboleComponent],
  templateUrl: './jeu.component.html',
  styleUrl: './jeu.component.scss',
  host: { class: 'ecran' },
})
export class JeuGuirlandeComponent {
  readonly prenom = input.required<string>();
  readonly longueur = input.required<number>();
  readonly rejouees = input.required<number>();
  /** Papillotes déjà accrochées pendant ce tour. */
  readonly ajoutees = input(0);
  /** Papillotes à accrocher, deux avec « Deux papillotes à la fois ». */
  readonly parTour = input<1 | 2>(1);
  /** « À rebours » : la guirlande se rejoue de la dernière papillote à la première. */
  readonly aRebours = input(false);
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();
  readonly eclat = input<Eclat | null>(null);
  /** Vrai le temps de montrer la papillote accrochée : plus rien ne se touche. */
  readonly bloque = input(false);

  readonly touche = output<Couleur>();

  protected readonly papillotes = PAPILLOTES;
  protected readonly titre = computed(() => tourDe(this.prenom()));
  protected readonly consigne = computed(() =>
    consigneJeu(this.rejouees(), this.longueur(), this.ajoutees(), this.parTour(), this.aRebours()),
  );
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
  /** Une liste d'un seul éclat, suivi par son numéro : l'animation repart à chaque toucher. */
  protected readonly eclats = computed(() => {
    const eclat = this.eclat();
    return eclat === null ? [] : [{ ...eclat, papillote: papilloteDe(eclat.couleur) }];
  });

  protected toucher(couleur: Couleur): void {
    if (!this.bloque()) {
      this.touche.emit(couleur);
    }
  }
}
