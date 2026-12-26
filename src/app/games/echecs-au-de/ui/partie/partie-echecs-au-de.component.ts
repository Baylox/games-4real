import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { BilanDesParisComponent } from '../../../../shared/paris/bilan-des-paris.component';
import { PriseDeParisComponent } from '../../../../shared/paris/prise-de-paris.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { DeclarationComponent } from '../../../la-pendule/ui/declaration/declaration.component';
import type { Joueur } from '../../domaine/types';
import { cleDeLEcran } from '../ecran';
import { FinEchecsAuDeComponent } from '../fin/fin-echecs-au-de.component';
import { dureeDuRoulement, motifDuLancer, mouvementReduit, sonDuLancer } from '../lancer-du-de';
import { annonceDuTrait, consigneSansRelance, libelleCamp, libelleTours } from '../libelles';
import { SessionEchecsAuDeStore } from '../session-echecs-au-de.store';
import { vueDeLaPartie } from '../vue-partie';

/**
 * L'écran de la partie, à l'endroit : le téléphone est posé à côté de l'échiquier. Il montre qui a
 * le trait, tire la pièce à jouer, puis attend « Coup joué », ou « Relancer » si elle ne peut pas
 * bouger.
 */
@Component({
  selector: 'app-partie-echecs-au-de',
  imports: [
    BilanDesParisComponent,
    PriseDeParisComponent,
    DeclarationComponent,
    FinEchecsAuDeComponent,
    CarteComponent,
  ],
  template: `
    @if (store.paris.enCours()) {
      <app-prise-de-paris [paris]="store.paris" />
    } @else if (vue(); as vue) {
      @if (vue.phase === 'fin') {
        <app-fin-echecs-au-de
          [comment]="vue.comment"
          [gagnant]="vue.gagnant"
          [nombreDeTours]="vue.tours"
          [joueurs]="vue.joueurs"
          (revanche)="revanche()"
          (accueil)="quitter()"
        >
          <app-bilan-des-paris [paris]="store.paris" [gagnant]="vue.gagnant" [fin]="vue.comment" />
        </app-fin-echecs-au-de>
      } @else if (declaration()) {
        <app-declaration-pendule
          [joueurs]="vue.joueurs"
          [avecTemps]="false"
          victoire="Roi pris ou abandon"
          (gagnant)="declarerVictoire($event)"
          (nulle)="declarerNulle()"
          (annuler)="annulerLaDeclaration()"
        />
      } @else {
        <header class="ecran__entete trait">
          <p class="trait__camp">
            <app-carte taille="mini" [teinte]="vue.auTrait.teinte" />
            <span data-testid="camp-au-trait">{{ libelleCamp(vue.auTrait.camp) }}</span>
          </p>
          <h1 class="trait__titre" data-testid="trait">À {{ vue.auTrait.prenom }} de jouer</h1>
          <p class="trait__tours" data-testid="tours-joues">{{ libelleTours(vue.tours) }}</p>
        </header>

        <p class="visuellement-cache" aria-live="polite" data-testid="annonce-piece">
          {{ annonce() }}
        </p>

        <section class="de" aria-label="Le dé">
          @if (vue.piece !== null && roule()) {
            <span
              class="de__roulement"
              aria-hidden="true"
              data-testid="de-qui-roule"
              [style.animation-duration.ms]="dureeDuRoulement"
              >{{ faceDuDe }}</span
            >
          } @else if (vue.piece; as piece) {
            <div class="de__piece" data-testid="piece-tiree">
              <span class="de__symbole" aria-hidden="true" data-testid="symbole-piece">{{
                piece.symbole
              }}</span>
              <span class="de__nom" data-testid="nom-piece">{{ piece.nom }}</span>
            </div>
          } @else {
            <p class="de__consigne">Lance le dé pour savoir quelle pièce jouer.</p>
          }
        </section>

        <div class="zone-pouce">
          @if (vue.piece === null) {
            <button #lancer type="button" class="bouton bouton--principal" (click)="lancerLeDe()">
              Lancer le dé
            </button>
          } @else {
            <button
              #coupJoue
              type="button"
              class="bouton bouton--principal"
              (click)="jouerLeCoup()"
            >
              Coup joué
            </button>
            @if (vue.relancePossible) {
              <button type="button" class="bouton bouton--secondaire" (click)="relancer()">
                Relancer
              </button>
            } @else {
              <p class="consigne-sans-relance" data-testid="consigne-sans-relance">
                {{ consigneSansRelance }}
              </p>
            }
          }
          <button
            #boutonFin
            type="button"
            class="bouton bouton--discret"
            (click)="declaration.set(true)"
          >
            Fin de partie
          </button>
        </div>
      }
    }
  `,
  styles: `
    .trait {
      align-items: center;
      text-align: center;
    }

    .trait__camp {
      display: flex;
      align-items: center;
      gap: var(--espace-2);
      margin: 0;
      color: var(--texte-doux);
      font-weight: 650;
    }

    .trait__titre {
      overflow-wrap: anywhere;
    }

    .trait__tours {
      margin: 0;
      color: var(--texte-doux);
      font-size: var(--taille-detail);
    }

    .de {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 12rem;
      padding: var(--espace-4);
      border-radius: var(--rayon);
      background: var(--surface);
      text-align: center;
    }

    .de__piece {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--espace-2);
    }

    .de__symbole {
      font-size: 6rem;
      line-height: 1;
    }

    .de__nom {
      font-size: 2rem;
      font-weight: 700;
    }

    .de__roulement {
      font-size: 6rem;
      line-height: 1;
      animation-name: roulement;
      animation-timing-function: ease-out;
    }

    @keyframes roulement {
      from {
        opacity: 0.3;
        transform: rotate(-180deg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .de__roulement {
        animation: none;
      }
    }

    .consigne-sans-relance {
      margin: 0;
      max-width: 60ch;
      line-height: 1.5;
    }

    .de__consigne {
      margin: 0;
      color: var(--texte-doux);
    }
  `,
  host: { class: 'ecran' },
})
export class PartieEchecsAuDeComponent {
  protected readonly store = inject(SessionEchecsAuDeStore);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly preferences = inject(PreferencesService);
  private readonly son = inject(SonService);
  private readonly vibration = inject(VibrationService);

  /** Zéro si le joueur demande moins d'animations : la pièce s'affiche aussitôt. */
  protected readonly dureeDuRoulement = dureeDuRoulement(
    mouvementReduit(inject(DOCUMENT).defaultView),
  );
  /** Vrai le temps que le dé roule, juste après un lancer ou une relance. */
  protected readonly roule = signal(false);
  /** Une face de dé, en texte et non en émoji. */
  protected readonly faceDuDe = '\u2684\uFE0E';
  private finDuRoulement: ReturnType<typeof setTimeout> | null = null;

  protected readonly vue = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom));
  });

  /** Vrai juste après « Coup joué », jusqu'au lancer suivant : le changement de joueur s'annonce. */
  private readonly traitPasse = signal(false);

  /**
   * Le texte de la région polie : la pièce tirée une fois le dé arrêté, ou, juste après
   * « Coup joué », le joueur suivant et son camp.
   */
  protected readonly annonce = computed(() => {
    const vue = this.vue();
    if (vue === null || vue.phase === 'fin' || this.roule()) {
      return '';
    }
    if (vue.piece !== null) {
      return vue.piece.annonce;
    }
    return this.traitPasse() ? annonceDuTrait(vue.auTrait.prenom, vue.auTrait.camp) : '';
  });

  /** « Fin de partie » : on dit comment elle s'est finie. */
  protected readonly declaration = signal(false);

  private readonly ecran = computed(() => {
    const vue = this.vue();
    if (this.store.paris.enCours()) {
      return 'paris';
    }
    return vue === null ? null : cleDeLEcran(vue, this.declaration());
  });

  private readonly boutonLancer = viewChild<ElementRef<HTMLButtonElement>>('lancer');
  private readonly boutonCoupJoue = viewChild<ElementRef<HTMLButtonElement>>('coupJoue');
  private readonly boutonFin = viewChild<ElementRef<HTMLButtonElement>>('boutonFin');

  protected readonly libelleCamp = libelleCamp;
  protected readonly libelleTours = libelleTours;
  protected readonly consigneSansRelance = consigneSansRelance();

  constructor() {
    revenirEnHautAChaqueEcran(this.ecran);
    inject(DestroyRef).onDestroy(() => this.arreterLeRoulement());
  }

  /**
   * Le bouton touché disparaît : le focus passe à « Coup joué ». Un toucher ignoré (double toucher
   * sur « Coup joué ») garde l'annonce du trait et le focus.
   */
  protected lancerLeDe(): void {
    if (this.store.lancerLeDe()) {
      this.traitPasse.set(false);
      this.faireRoulerLeDe();
      this.placerLeFocus(() => this.boutonCoupJoue());
    }
  }

  /** Le trait passe : le focus revient sur « Lancer le dé », pour l'adversaire. */
  protected jouerLeCoup(): void {
    if (this.store.coupJoue()) {
      this.traitPasse.set(true);
      this.placerLeFocus(() => this.boutonLancer());
    }
  }

  /**
   * Une autre pièce est tirée ; « Relancer » garde le focus, si elle non plus ne bouge pas. Pour la
   * sixième pièce, « Relancer » disparaît : le focus passe à « Coup joué ».
   */
  protected relancer(): void {
    if (this.store.relancer()) {
      this.faireRoulerLeDe();
      const vue = this.vue();
      if (vue?.phase === 'tour' && !vue.relancePossible) {
        this.placerLeFocus(() => this.boutonCoupJoue());
      }
    }
  }

  /** Le dé roule, à l'écran, à l'oreille et au doigt, selon les réglages du téléphone. */
  private faireRoulerLeDe(): void {
    const son = sonDuLancer(this.preferences.sons());
    if (son !== null) {
      this.son.jouer(son);
    }
    const motif = motifDuLancer(this.preferences.vibrations());
    if (motif !== null) {
      this.vibration.vibrer(motif);
    }
    this.arreterLeRoulement();
    if (this.dureeDuRoulement > 0) {
      this.roule.set(true);
      this.finDuRoulement = setTimeout(() => this.arreterLeRoulement(), this.dureeDuRoulement);
    }
  }

  private arreterLeRoulement(): void {
    if (this.finDuRoulement !== null) {
      clearTimeout(this.finDuRoulement);
      this.finDuRoulement = null;
    }
    this.roule.set(false);
  }

  /** Retour au dé : le focus revient sur « Fin de partie », qui avait ouvert l'écran. */
  protected annulerLaDeclaration(): void {
    this.declaration.set(false);
    this.placerLeFocus(() => this.boutonFin());
  }

  protected declarerVictoire(gagnant: Joueur): void {
    this.declaration.set(false);
    this.store.declarer({ comment: 'victoire', gagnant });
  }

  protected declarerNulle(): void {
    this.declaration.set(false);
    this.store.declarer({ comment: 'nulle' });
  }

  protected revanche(): void {
    this.declaration.set(false);
    this.traitPasse.set(false);
    this.store.revanche();
  }

  protected quitter(): void {
    this.store.quitter();
    void this.router.navigate(['/']);
  }

  private placerLeFocus(cible: () => ElementRef<HTMLButtonElement> | undefined): void {
    afterNextRender({ write: () => cible()?.nativeElement.focus() }, { injector: this.injector });
  }
}
