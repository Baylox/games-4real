import { Component, computed, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { Joueur } from '../../domaine/types';
import { consignePret, libelleCamp, messagePause } from '../libelles';
import type { MoitieAffichee } from '../vue-partie';

/**
 * La pendule : deux grandes moitiés tactiles, les noirs en haut, tournés vers le joueur d'en face,
 * les blancs en bas. Au centre, « Commencer », puis « Pause » ou « Reprendre », et « Fin de partie ».
 * Chaque moitié se touche à tout moment : la session ignore celle dont ce n'est pas le tour.
 */
@Component({
  selector: 'app-pendule',
  imports: [PapilloteComponent],
  template: `
    @for (moitie of ordre(); track moitie.id) {
      @if (moitie.camp === 'blancs') {
        <div class="pendule__centre">
          @if (consigne(); as texte) {
            <p class="pendule__consigne" data-testid="consigne-pendule">{{ texte }}</p>
          }
          <div class="pendule__actions">
            @switch (etat()) {
              @case ('pret') {
                <button type="button" class="bouton bouton--principal" (click)="commencer.emit()">
                  Commencer
                </button>
              }
              @case ('tour') {
                <button
                  type="button"
                  class="bouton bouton--secondaire"
                  (click)="mettreEnPause.emit()"
                >
                  Pause
                </button>
              }
              @case ('pause') {
                <button type="button" class="bouton bouton--principal" (click)="reprendre.emit()">
                  Reprendre
                </button>
              }
            }
            <button type="button" class="bouton bouton--discret" (click)="finDePartie.emit()">
              Fin de partie
            </button>
          </div>
        </div>
      }
      <button
        type="button"
        class="moitie"
        [class.moitie--retournee]="moitie.camp === 'noirs'"
        [class.moitie--active]="moitie.auTrait && etat() === 'tour'"
        [class.moitie--alerte]="moitie.alerte"
        [attr.data-testid]="'moitie-' + moitie.camp"
        [attr.data-retournee]="moitie.camp === 'noirs'"
        [attr.data-au-trait]="moitie.auTrait"
        [attr.data-alerte]="moitie.alerte"
        (click)="toucher.emit(moitie.id)"
      >
        <span class="moitie__joueur">
          <app-papillote taille="mini" [teinte]="moitie.teinte" />
          <span class="moitie__prenom">{{ moitie.prenom }}</span>
          <span class="moitie__camp">{{ libelleCamp(moitie.camp) }}</span>
        </span>
        <span class="moitie__temps" [attr.data-testid]="'temps-' + moitie.camp">{{
          moitie.affichage
        }}</span>
      </button>
    }
  `,
  styleUrl: './pendule.component.scss',
})
export class PenduleComponent {
  /** Les blancs, puis les noirs. */
  readonly moities = input.required<readonly MoitieAffichee[]>();
  readonly etat = input.required<'pret' | 'tour' | 'pause'>();
  readonly apresRechargement = input.required<boolean>();

  readonly toucher = output<Joueur>();
  readonly commencer = output<void>();
  readonly mettreEnPause = output<void>();
  readonly reprendre = output<void>();
  readonly finDePartie = output<void>();

  /** De haut en bas : les noirs, puis les blancs. */
  protected readonly ordre = computed(() => [...this.moities()].reverse());

  protected readonly consigne = computed(() => {
    switch (this.etat()) {
      case 'pret':
        return consignePret(this.moities()[0].prenom);
      case 'pause':
        return messagePause(this.apresRechargement());
      case 'tour':
        return null;
    }
  });

  protected readonly libelleCamp = libelleCamp;
}
