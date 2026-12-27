import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  type TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { HORLOGE } from '../../../../core/horloge.token';
import { toucherTropRapproche } from '../../../../core/toucher/toucher';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Joueur } from '../../domaine/types';
import {
  annonceAlerte,
  annonceAuTrait,
  annonceTraitPasse,
  consignePret,
  libelleCamp,
  messagePause,
} from '../libelles';
import type { MoitieAffichee } from '../vue-partie';

/** Ce qu'un jeu ajoute à la moitié d'un joueur, sous sa pendule : le joueur dont c'est la moitié. */
export interface ContexteMoitie {
  readonly $implicit: Joueur;
}

/**
 * La pendule : deux grandes moitiés tactiles, les noirs en haut, tournés vers le joueur d'en face,
 * les blancs en bas. Au centre, « Commencer », puis « Pause » ou « Reprendre », et « Fin de partie ».
 * Chaque moitié se touche à tout moment : la session ignore celle dont ce n'est pas le tour.
 * Le bouton d'action ignore un toucher arrivé trop tôt après un changement d'état : le second
 * toucher d'un double toucher sur « Pause » ne tombe pas sur « Reprendre », qui le remplace.
 *
 * Partagée par les jeux d'échecs : un jeu peut cacher les temps (partie sans limite de temps), ne
 * pas proposer la pause, et ajouter sous chaque moitié son propre contenu (`complement`), tourné
 * avec elle vers son joueur.
 */
@Component({
  selector: 'app-pendule',
  imports: [NgTemplateOutlet, CarteComponent],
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
                <button
                  #action
                  type="button"
                  class="bouton bouton--principal"
                  (click)="agir(commencer)"
                >
                  Commencer
                </button>
              }
              @case ('tour') {
                @if (pauseProposee()) {
                  <button
                    #action
                    type="button"
                    class="bouton bouton--secondaire"
                    (click)="agir(mettreEnPause)"
                  >
                    Pause
                  </button>
                }
              }
              @case ('pause') {
                <button
                  #action
                  type="button"
                  class="bouton bouton--principal"
                  (click)="agir(reprendre)"
                >
                  Reprendre
                </button>
              }
            }
            <button
              #boutonFin
              type="button"
              class="bouton bouton--discret"
              (click)="finDePartie.emit()"
            >
              Fin de partie
            </button>
            <!-- Une action propre au jeu, à la suite. -->
            <ng-content />
          </div>
        </div>
      }
      <div class="pendule__cote">
        @if (moitie.camp === 'noirs' && complement(); as gabarit) {
          <div
            class="moitie__complement moitie--retournee"
            data-testid="complement-noirs"
            data-retournee="true"
          >
            <ng-container *ngTemplateOutlet="gabarit; context: { $implicit: moitie.id }" />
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
            <app-carte taille="mini" [teinte]="moitie.teinte" />
            <span class="moitie__prenom">{{ moitie.prenom }}</span>
            <span class="moitie__camp">{{ libelleCamp(moitie.camp) }}</span>
            @if (moitie.auTrait && etat() === 'tour') {
              <span class="visuellement-cache" data-testid="annonce-au-trait">{{
                annonceAuTrait()
              }}</span>
            }
          </span>
          @if (afficherTemps()) {
            <span class="moitie__temps" [attr.data-testid]="'temps-' + moitie.camp">{{
              moitie.affichage
            }}</span>
          }
        </button>
        @if (moitie.camp === 'blancs' && complement(); as gabarit) {
          <div class="moitie__complement" data-testid="complement-blancs" data-retournee="false">
            <ng-container *ngTemplateOutlet="gabarit; context: { $implicit: moitie.id }" />
          </div>
        }
      </div>
    }
    <!--
      Lue par les lecteurs d'écran : à qui passe le trait, et le temps qui passe en alerte. Toujours
      dans la page, vide au départ, pour que chaque nouveau texte y soit lu.
    -->
    <p class="visuellement-cache" role="status" data-testid="annonce-pendule">{{ annonce() }}</p>
  `,
  styleUrl: './pendule.component.scss',
  host: { '[class.pendule--compacte]': 'complement() !== null' },
})
export class PenduleComponent {
  /** Les blancs, puis les noirs. */
  readonly moities = input.required<readonly MoitieAffichee[]>();
  readonly etat = input.required<'pret' | 'tour' | 'pause'>();
  readonly apresRechargement = input.required<boolean>();
  /** Faux pour une partie sans limite de temps : les moitiés ne montrent pas de temps. */
  readonly afficherTemps = input(true);
  /** Faux quand aucun temps ne s'écoule : la pause n'aurait rien à arrêter. */
  readonly pauseProposee = input(true);
  /**
   * Le contenu qu'un jeu ajoute à chaque moitié, tourné avec elle vers son joueur. Les moitiés se
   * resserrent alors pour lui laisser la place, sur un petit téléphone.
   */
  readonly complement = input<TemplateRef<ContexteMoitie> | null>(null);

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

  /** Le dernier message pour les lecteurs d'écran ; vide avant « Commencer » et en pause. */
  protected readonly annonce = signal('');

  protected readonly libelleCamp = libelleCamp;
  protected readonly annonceAuTrait = annonceAuTrait;

  /** L'état, le joueur au trait et son alerte, à la dernière mise à jour des annonces. */
  private precedent: {
    etat: 'pret' | 'tour' | 'pause';
    trait: Joueur | null;
    alerte: boolean;
  } | null = null;

  private readonly injector = inject(Injector);
  private readonly horloge = inject(HORLOGE);
  /**
   * L'instant du dernier changement d'état sur la pendule affichée. L'état d'arrivée ne compte
   * pas : l'écran d'avant filtre déjà son propre double toucher.
   */
  private changementDEtat = Number.NEGATIVE_INFINITY;
  /** « Commencer », « Pause » ou « Reprendre », selon l'état : un seul à la fois, ou aucun. */
  private readonly boutonAction = viewChild<ElementRef<HTMLButtonElement>>('action');
  private readonly boutonFinDePartie =
    viewChild.required<ElementRef<HTMLButtonElement>>('boutonFin');

  /**
   * En arrivant sur la pendule depuis un autre écran (revanche, fin de la découverte d'Échec et
   * paire), le bouton touché a disparu avec l'ancien écran et le focus retombe sur la page : il va
   * au bouton d'action affiché, comme après « Commencer ». La pendule n'a pas de titre `h1` où le
   * poser. Un focus déjà posé sur un élément actif de la page reste.
   */
  constructor() {
    afterNextRender({ write: () => this.rattraperLeFocus() });
    let premier = true;
    effect(() => {
      this.etat();
      if (premier) {
        premier = false;
        return;
      }
      this.changementDEtat = untracked(() => this.horloge());
    });
    effect(() => {
      const etat = this.etat();
      const trait = this.moities().find((moitie) => moitie.auTrait) ?? null;
      untracked(() => this.mettreAJourLAnnonce(etat, trait));
    });
  }

  /** Rend le focus à « Fin de partie », par exemple au retour de l'écran de déclaration. */
  rendreLeFocusAFinDePartie(): void {
    this.boutonFinDePartie().nativeElement.focus();
  }

  /**
   * Le bouton touché disparaît, remplacé par celui du nouvel état : le focus passe à ce dernier,
   * ou à « Fin de partie » s'il n'y en a pas, au lieu de retomber sur la page. Un toucher arrivé
   * trop tôt après le changement d'état précédent est une maladresse : il ne fait rien.
   */
  protected agir(action: { emit(): void }): void {
    if (toucherTropRapproche(this.changementDEtat, this.horloge())) {
      return;
    }
    action.emit();
    afterNextRender(
      {
        write: () => this.focaliserLeBoutonAffiche(),
      },
      { injector: this.injector },
    );
  }

  /**
   * Annonce le trait qui passe pendant un tour, puis, une seule fois, le temps du joueur au trait
   * qui passe en alerte. Rien avant « Commencer », en pause, ni à la reprise : le trait n'a pas
   * changé.
   */
  private mettreAJourLAnnonce(etat: 'pret' | 'tour' | 'pause', trait: MoitieAffichee | null): void {
    const precedent = this.precedent;
    this.precedent = { etat, trait: trait?.id ?? null, alerte: trait?.alerte ?? false };
    if (etat !== 'tour') {
      this.annonce.set('');
      return;
    }
    if (precedent?.etat !== 'tour' || trait === null) {
      return;
    }
    if (trait.id !== precedent.trait) {
      this.annonce.set(annonceTraitPasse(trait.prenom));
    } else if (trait.alerte && !precedent.alerte) {
      this.annonce.set(annonceAlerte(trait.prenom));
    }
  }

  private rattraperLeFocus(): void {
    const actif = document.activeElement;
    if (actif && actif !== document.body && actif.isConnected && !actif.matches(':disabled')) {
      return;
    }
    this.focaliserLeBoutonAffiche();
  }

  private focaliserLeBoutonAffiche(): void {
    (this.boutonAction() ?? this.boutonFinDePartie()).nativeElement.focus();
  }
}
