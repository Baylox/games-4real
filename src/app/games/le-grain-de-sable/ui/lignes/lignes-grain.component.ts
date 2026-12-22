import { Component, input } from '@angular/core';
import { listerPrenoms } from '../../../../shared/ui/format';
import { detailDeLaLigne, formaterEcart, libelleSurLaListe, ligneDouteuse } from '../libelles';
import type { LigneAffichee } from '../vue-partie';

/** Une manche jouée : chaque écart de la liste, et qui le réclame. Au bilan et au débat. */
@Component({
  selector: 'app-lignes-grain',
  template: `
    <ul class="liste" role="list">
      @for (ligne of lignes(); track ligne.ecart) {
        <li
          class="rangee ligne"
          data-testid="ligne-bilan"
          [class.ligne--douteuse]="avecAnnonces() && ligneDouteuse(ligne)"
        >
          <span class="ligne__valeur">{{ formaterEcart(ligne.ecart) }}</span>
          <span class="ligne__details">
            <span class="ligne__nombre">{{
              avecAnnonces() ? detailDeLaLigne(ligne) : libelleSurLaListe(ligne.nombre)
            }}</span>
            @if (ligne.joueurs.length > 0) {
              <span class="ligne__prenoms">{{ prenoms(ligne) }}</span>
            }
          </span>
        </li>
      }
    </ul>
  `,
  styleUrl: './lignes-grain.component.scss',
})
export class LignesGrainComponent {
  readonly lignes = input.required<readonly LigneAffichee[]>();
  /** Faux pour une manche propre : personne n'a rien eu à annoncer. */
  readonly avecAnnonces = input.required<boolean>();

  protected readonly formaterEcart = formaterEcart;
  protected readonly detailDeLaLigne = detailDeLaLigne;
  protected readonly libelleSurLaListe = libelleSurLaListe;
  protected readonly ligneDouteuse = ligneDouteuse;

  protected prenoms(ligne: LigneAffichee): string {
    return listerPrenoms(ligne.joueurs.map((joueur) => joueur.prenom));
  }
}
