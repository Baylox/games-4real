import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  viewChild,
  viewChildren,
} from '@angular/core';
import type { Camp } from '../../session/lecture';
import type { Piece } from '../../domaine/types';
import { consigneDuTour, libelleAccuser, nomDeLaPiece, texteSecret } from '../libelles';
import type { CoteAffiche } from '../vue-partie';

type Choix = 'prise' | 'accusation';

/**
 * Ce qu'Échec et paire ajoute sous la moitié d'un joueur, tourné avec elle vers lui : l'état de
 * sa paire, la dernière annonce du téléphone, et, pendant son tour seulement, « J’ai pris… » (une
 * fois par tour) et « J’accuse ». Chacun ouvre un choix de pièce, qu'« Annuler » referme sans rien
 * déclarer.
 */
@Component({
  selector: 'app-cote-paire',
  template: `
    <div class="cote__entete">
      <!--
        Toujours là, pendant comme hors du tour : le focus s'y pose quand un choix se referme et
        qu'aucune action ne reste possible.
      -->
      <p #etat class="cote__etat" tabindex="-1" [attr.data-testid]="'etat-paire-' + camp()">
        {{ cote().etat }}
      </p>
      <!--
        Côté blancs, l'annonce est aussi la zone lue par les lecteurs d'écran : elle reste dans la
        page, vide et cachée sans annonce, pour que chaque nouveau texte y soit lu.
      -->
      @if (camp() === 'blancs') {
        <p
          class="cote__annonce"
          role="status"
          [class.visuellement-cache]="annonce() === null"
          [attr.data-testid]="'annonce-' + camp()"
        >
          {{ annonce() }}
        </p>
      } @else if (annonce(); as texte) {
        <p class="cote__annonce" [attr.data-testid]="'annonce-' + camp()">{{ texte }}</p>
      }
    </div>
    <!--
      Deux rangées de même hauteur, sur les deux moitiés et dans chaque état : passer le tour ou
      ouvrir un choix ne déplace rien sous le doigt. La rangée du bas, sous le pouce, ne déclare
      jamais rien : un double toucher sur « J’ai pris… » tombe sur « Annuler ».
    -->
    @if (cote().actions; as actions) {
      <div class="cote__actions" [attr.data-testid]="'actions-' + camp()">
        @switch (choix()) {
          @case ('prise') {
            <div
              class="cote__choix"
              role="group"
              [attr.aria-labelledby]="'question-prise-' + camp()"
            >
              <div class="cote__ligne">
                @for (prise of actions.prises; track prise.piece) {
                  <button
                    #piece
                    type="button"
                    class="bouton bouton--secondaire"
                    [disabled]="!prise.possible"
                    (click)="prendre(prise.piece)"
                  >
                    {{ nomDeLaPiece(prise.piece) }}
                  </button>
                }
              </div>
              <div class="cote__ligne cote__question">
                <span [id]="'question-prise-' + camp()">J’ai pris…</span>
                <button type="button" class="bouton bouton--discret" (click)="fermer()">
                  Annuler
                </button>
              </div>
            </div>
          }
          @case ('accusation') {
            <div
              class="cote__choix"
              role="group"
              [attr.aria-labelledby]="'question-accusation-' + camp()"
            >
              <div class="cote__ligne">
                @for (prise of actions.prises; track prise.piece) {
                  <button
                    #piece
                    type="button"
                    class="bouton bouton--secondaire"
                    (click)="accuser(prise.piece)"
                  >
                    {{ texteSecret(prise.piece) }}
                  </button>
                }
              </div>
              <div class="cote__ligne cote__question">
                <span [id]="'question-accusation-' + camp()">J’accuse…</span>
                <button type="button" class="bouton bouton--discret" (click)="fermer()">
                  Annuler
                </button>
              </div>
            </div>
          }
          @default {
            <p class="cote__ligne cote__consigne">{{ consigneDuTour(actions.paireDeduite) }}</p>
            <div class="cote__ligne">
              <button
                #ouvrirPrise
                type="button"
                class="bouton bouton--secondaire"
                [disabled]="!actions.prendrePossible"
                (click)="ouvrir('prise')"
              >
                J’ai pris…
              </button>
              <button
                #ouvrirAccusation
                type="button"
                class="bouton bouton--secondaire"
                [disabled]="!actions.accuserPossible"
                (click)="ouvrir('accusation')"
              >
                {{ libelleAccuser(actions.accusations) }}
              </button>
            </div>
          }
        }
      </div>
    } @else {
      <div class="cote__actions" aria-hidden="true">
        <div class="cote__ligne"></div>
        <div class="cote__ligne"></div>
      </div>
    }
  `,
  styleUrl: './cote-paire.component.scss',
  host: { '[attr.data-testid]': "'cote-' + camp()" },
})
export class CotePaireComponent {
  readonly camp = input.required<Camp>();
  readonly cote = input.required<CoteAffiche>();
  /** La dernière annonce, la même sur les deux moitiés. */
  readonly annonce = input.required<string | null>();

  readonly prise = output<Piece>();
  readonly accusation = output<Piece>();

  /**
   * Vrai pendant le tour de ce joueur. Un signal calculé : la vue, redessinée au dixième avec la
   * pendule, ne le change pas tant que le tour ne passe pas.
   */
  private readonly aSonTour = computed(() => this.cote().actions !== null);

  /** Le choix ouvert se referme quand le tour passe, et seulement alors. */
  protected readonly choix = linkedSignal<boolean, Choix | null>({
    source: this.aSonTour,
    computation: () => null,
  });

  private readonly injector = inject(Injector);
  private readonly etat = viewChild.required<ElementRef<HTMLElement>>('etat');
  private readonly pieces = viewChildren<ElementRef<HTMLButtonElement>>('piece');
  private readonly ouvrirPrise = viewChild<ElementRef<HTMLButtonElement>>('ouvrirPrise');
  private readonly ouvrirAccusation = viewChild<ElementRef<HTMLButtonElement>>('ouvrirAccusation');

  protected readonly consigneDuTour = consigneDuTour;
  protected readonly nomDeLaPiece = nomDeLaPiece;
  protected readonly texteSecret = texteSecret;
  protected readonly libelleAccuser = libelleAccuser;

  /**
   * Le bouton touché disparaît sous le choix de pièce : sans cela, le focus retomberait sur la
   * page et un lecteur d'écran repartirait du haut, chez l'adversaire.
   */
  protected ouvrir(choix: Choix): void {
    this.choix.set(choix);
    this.apresAffichage(() => premierActif(this.pieces())?.focus());
  }

  protected fermer(): void {
    const ouvert = this.choix();
    this.choix.set(null);
    // Après le geste, la partie a pu griser le bouton qui avait ouvert le choix, ou passer le tour.
    this.apresAffichage(() => {
      const prise = this.ouvrirPrise();
      const accusation = this.ouvrirAccusation();
      const ordre = ouvert === 'accusation' ? [accusation, prise] : [prise, accusation];
      (premierActif(ordre) ?? this.etat().nativeElement).focus();
    });
  }

  protected prendre(piece: Piece): void {
    this.fermer();
    this.prise.emit(piece);
  }

  protected accuser(piece: Piece): void {
    this.fermer();
    this.accusation.emit(piece);
  }

  private apresAffichage(action: () => void): void {
    afterNextRender({ write: action }, { injector: this.injector });
  }
}

function premierActif(
  boutons: readonly (ElementRef<HTMLButtonElement> | undefined)[],
): HTMLButtonElement | undefined {
  return boutons
    .map((bouton) => bouton?.nativeElement)
    .find((bouton) => bouton?.disabled === false);
}
