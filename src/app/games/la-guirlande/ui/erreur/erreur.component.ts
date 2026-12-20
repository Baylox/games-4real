import { Component, computed, input, output } from '@angular/core';
import type { Papillote } from '../../domaine/couleurs';
import {
  consigneApresErreur,
  libelleManche,
  libelleSuiteErreur,
  texteErreur,
  titreErreur,
  titreGuirlandeErreur,
} from '../libelles';
import { SymboleComponent } from '../symbole/symbole.component';

/** Une papillote fausse : le joueur quitte la manche, et toute la table revoit la bonne guirlande. */
@Component({
  selector: 'app-erreur-guirlande',
  imports: [SymboleComponent],
  templateUrl: './erreur.component.html',
  styleUrl: './erreur.component.scss',
  host: { class: 'ecran' },
})
export class ErreurGuirlandeComponent {
  readonly prenom = input.required<string>();
  readonly guirlande = input.required<readonly Papillote[]>();
  /** Position, à partir de 0, de la papillote manquée, dans l'ordre où la guirlande se rejoue. */
  readonly rang = input.required<number>();
  readonly touchee = input.required<Papillote>();
  readonly attendue = input.required<Papillote>();
  /** Celui qui reprend la guirlande, `null` quand il ne reste qu'un joueur. */
  readonly suivant = input.required<string | null>();
  /** « À rebours » : la guirlande est montrée et comptée de la fin au début. */
  readonly aRebours = input(false);
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  readonly suite = output<void>();

  protected readonly titre = computed(() => titreErreur(this.prenom()));
  protected readonly texte = computed(() =>
    texteErreur(this.prenom(), this.touchee(), this.attendue(), this.rang(), this.aRebours()),
  );
  protected readonly titreGuirlande = computed(() => titreGuirlandeErreur(this.aRebours()));
  protected readonly consigne = computed(() => consigneApresErreur(this.suivant()));
  protected readonly libelleSuite = computed(() => libelleSuiteErreur(this.suivant() === null));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
}
