import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  type ElementRef,
  inject,
  Injector,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { HORLOGE } from '../../../../core/horloge.token';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { motifDeVibration } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment } from '../../../../core/son/sons';
import { toucherTropRapproche } from '../../../../core/toucher/toucher';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { BilanDesParisComponent } from '../../../../shared/paris/bilan-des-paris.component';
import { PriseDeParisComponent } from '../../../../shared/paris/prise-de-paris.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { SuiviDesBips } from '../../../la-pendule/ui/bips';
import { DeclarationComponent } from '../../../la-pendule/ui/declaration/declaration.component';
import type { Joueur } from '../../domaine/types';
import { restantsA } from '../../session/session';
import { cleDeLEcran } from '../ecran';
import { FinEchecsAuDeComponent } from '../fin/fin-echecs-au-de.component';
import { dureeDuRoulement, motifDuLancer, mouvementReduit, sonDuLancer } from '../lancer-du-de';
import {
  annonceDuTrait,
  consignePret,
  consigneSansRelance,
  libelleCamp,
  libelleTours,
  messagePause,
} from '../libelles';
import { SessionEchecsAuDeStore } from '../session-echecs-au-de.store';
import { TempsEchecsAuDeComponent } from '../temps/temps-echecs-au-de.component';
import { vueDeLaPartie } from '../vue-partie';

/** Rythme auquel la pendule se met à jour pendant qu'un temps s'écoule : au dixième. */
export const RAFRAICHISSEMENT_EN_MS = 100;

/**
 * L'écran de la partie, à l'endroit : le téléphone est posé à côté de l'échiquier. Il montre qui a
 * le trait, tire la pièce à jouer, puis attend « Coup joué », ou « Relancer » si elle ne peut pas
 * bouger. Avec la pendule, il montre aussi les deux temps, attend « Commencer », propose « Pause »
 * et « Reprendre », et compte, redessine et bipe comme La pendule d’échecs ; l'écran reste allumé.
 */
@Component({
  selector: 'app-partie-echecs-au-de',
  imports: [
    BilanDesParisComponent,
    PriseDeParisComponent,
    DeclarationComponent,
    FinEchecsAuDeComponent,
    CarteComponent,
    TempsEchecsAuDeComponent,
  ],
  template: `
    @if (store.paris.enCours()) {
      <app-prise-de-paris [paris]="store.paris" />
    } @else if (vue(); as vue) {
      @if (vue.phase === 'fin') {
        <app-fin-echecs-au-de
          [comment]="vue.comment"
          [gagnant]="vue.gagnant"
          [perdant]="vue.perdant"
          [avecPendule]="vue.avecPendule"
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
          [avecTemps]="vue.avecPendule"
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

        @if (vue.avecPendule) {
          <app-temps-echecs-au-de [joueurs]="vue.joueurs" [etat]="vue.etat" />
        }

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
          } @else if (vue.etat === 'tour') {
            <p class="de__consigne">Lance le dé pour savoir quelle pièce jouer.</p>
          }
          @if (vue.etat === 'pret') {
            <p class="de__consigne" data-testid="consigne-pendule">
              {{ consignePret(vue.auTrait.prenom) }}
            </p>
          } @else if (vue.etat === 'pause') {
            <p class="de__consigne" data-testid="consigne-pendule">
              {{ messagePause(vue.apresRechargement) }}
            </p>
          }
        </section>

        <div class="zone-pouce">
          @if (vue.etat === 'pret') {
            <button type="button" class="bouton bouton--principal" (click)="commencer()">
              Commencer
            </button>
          } @else if (vue.etat === 'pause') {
            <button
              #boutonReprendre
              type="button"
              class="bouton bouton--principal"
              (click)="reprendre()"
            >
              Reprendre
            </button>
          } @else if (vue.piece === null) {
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
          @if (vue.avecPendule && vue.etat === 'tour') {
            <button type="button" class="bouton bouton--discret" (click)="mettreEnPause()">
              Pause
            </button>
          }
          <button #boutonFin type="button" class="bouton bouton--discret" (click)="finDePartie()">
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
      flex-direction: column;
      gap: var(--espace-3);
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
      max-width: 60ch;
      margin: 0;
      color: var(--texte-doux);
      line-height: 1.5;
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
  private readonly horloge = inject(HORLOGE);

  /** Zéro si le joueur demande moins d'animations : la pièce s'affiche aussitôt. */
  protected readonly dureeDuRoulement = dureeDuRoulement(
    mouvementReduit(inject(DOCUMENT).defaultView),
  );
  /** Vrai le temps que le dé roule, juste après un lancer ou une relance. */
  protected readonly roule = signal(false);
  /** Une face de dé, en texte et non en émoji. */
  protected readonly faceDuDe = '\u2684\uFE0E';
  private finDuRoulement: ReturnType<typeof setTimeout> | null = null;

  /** L'instant de la dernière mise à jour de la pendule. */
  private readonly instant = signal(this.store.instant());

  protected readonly vue = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(
          session,
          (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom),
          this.instant(),
        );
  });

  /** Un bip par seconde, même après « Pause » puis « Reprendre ». */
  private readonly bips = new SuiviDesBips();

  /**
   * L'heure du dernier changement d'état de la pendule (« Commencer », « Pause », « Reprendre ») :
   * le second toucher d'un double toucher ne tombe pas sur le bouton qui remplace le premier.
   */
  private changementDEtat = Number.NEGATIVE_INFINITY;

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
  private readonly boutonReprendre = viewChild<ElementRef<HTMLButtonElement>>('boutonReprendre');
  private readonly boutonCoupJoue = viewChild<ElementRef<HTMLButtonElement>>('coupJoue');
  private readonly boutonFin = viewChild<ElementRef<HTMLButtonElement>>('boutonFin');

  protected readonly libelleCamp = libelleCamp;
  protected readonly libelleTours = libelleTours;
  protected readonly consigneSansRelance = consigneSansRelance();
  protected readonly consignePret = consignePret;
  protected readonly messagePause = messagePause;

  constructor() {
    revenirEnHautAChaqueEcran(this.ecran);
    const veille = inject(VeilleService);
    inject(DestroyRef).onDestroy(() => {
      this.arreterLeRoulement();
      veille.desactiver();
      // Écran quitté en plein tour (retour, accueil) : avec la pendule, la partie se met en
      // pause, et le temps tombé entre-temps est constaté.
      this.store.mettreEnPause();
    });

    // Avec la pendule, l'écran reste allumé.
    effect(() => {
      if (this.store.avecPendule()) {
        veille.activer();
      }
    });

    // Au retour au premier plan (téléphone sorti de veille), la pendule se relit aussitôt.
    const document = inject(DOCUMENT);
    const auRetour = (): void => {
      if (document.visibilityState === 'visible') {
        this.rafraichir();
      }
    };
    document.addEventListener('visibilitychange', auRetour);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', auRetour));

    // Tant qu'un temps s'écoule, la pendule se met à jour au dixième ; la minuterie s'arrête dès
    // que les deux temps sont arrêtés, et ne part jamais sans la pendule.
    effect((nettoyer) => {
      if (!this.store.enTour()) {
        untracked(() => this.rafraichir());
        return;
      }
      const minuterie = setInterval(() => this.rafraichir(), RAFRAICHISSEMENT_EN_MS);
      nettoyer(() => clearInterval(minuterie));
    });

    // Chaque changement d'état de la pendule est daté, pour écarter les doubles touchers.
    let etatPrecedent: string | null = null;
    effect(() => {
      const vue = this.vue();
      const etat = vue?.phase === 'tour' ? vue.etat : null;
      if (etatPrecedent !== null && etat !== etatPrecedent) {
        this.changementDEtat = untracked(() => this.horloge());
      }
      etatPrecedent = etat;
    });

    // Le temps tombé se sent au doigt, une fois, au moment où il tombe.
    let finVue = this.store.session()?.etape.phase === 'fin';
    effect(() => {
      const etape = this.store.session()?.etape;
      const fin = etape?.phase === 'fin';
      if (fin && !finVue && etape.issue.comment === 'temps') {
        untracked(() => this.vibrer());
      }
      finVue = fin;
    });
  }

  /**
   * Le bouton touché disparaît : le focus passe à « Coup joué ». Un toucher ignoré (double toucher
   * sur « Coup joué ») garde l'annonce du trait et le focus.
   */
  protected lancerLeDe(): void {
    if (this.tropTot()) {
      return;
    }
    if (this.store.lancerLeDe()) {
      this.traitPasse.set(false);
      this.faireRoulerLeDe();
      this.placerLeFocus(() => this.boutonCoupJoue());
    }
  }

  /** Le trait passe : le focus revient sur « Lancer le dé », pour l'adversaire. */
  protected jouerLeCoup(): void {
    if (this.tropTot()) {
      return;
    }
    if (this.store.coupJoue()) {
      this.rafraichir();
      this.traitPasse.set(true);
      this.placerLeFocus(() => this.boutonLancer());
    }
  }

  /**
   * Une autre pièce est tirée ; « Relancer » garde le focus, si elle non plus ne bouge pas. Pour la
   * sixième pièce, « Relancer » disparaît : le focus passe à « Coup joué ».
   */
  protected relancer(): void {
    if (this.tropTot()) {
      return;
    }
    if (this.store.relancer()) {
      this.faireRoulerLeDe();
      const vue = this.vue();
      if (vue?.phase === 'tour' && !vue.relancePossible) {
        this.placerLeFocus(() => this.boutonCoupJoue());
      }
    }
  }

  /** « Commencer » : le temps des blancs coule, le focus passe à « Lancer le dé ». */
  protected commencer(): void {
    if (this.tropTot()) {
      return;
    }
    this.store.commencer();
    this.rafraichir();
    this.placerLeFocus(() => this.boutonLancer());
  }

  /** « Pause » : les deux temps s'arrêtent, le focus passe à « Reprendre ». */
  protected mettreEnPause(): void {
    if (this.tropTot()) {
      return;
    }
    this.store.mettreEnPause();
    this.rafraichir();
    this.placerLeFocus(() => this.boutonReprendre());
  }

  /** « Reprendre » : le focus revient sur le bouton du tour, « Lancer le dé » ou « Coup joué ». */
  protected reprendre(): void {
    if (this.tropTot()) {
      return;
    }
    this.store.reprendre();
    this.rafraichir();
    this.placerLeFocus(() => this.boutonLancer() ?? this.boutonCoupJoue());
  }

  /** Avec la pendule, les temps s'arrêtent pendant qu'on dit comment la partie s'est finie. */
  protected finDePartie(): void {
    this.store.mettreEnPause();
    this.rafraichir();
    // Si le temps vient de tomber, la partie est finie : l'écran de fin, sans rien à déclarer.
    this.declaration.set(this.store.session()?.etape.phase !== 'fin');
  }

  private tropTot(): boolean {
    return toucherTropRapproche(this.changementDEtat, this.horloge());
  }

  /** Relit l'heure, constate la chute du temps, et bipe dans les 10 dernières secondes. */
  private rafraichir(): void {
    this.store.verifierLeTemps();
    const instant = this.store.instant();
    this.instant.set(instant);
    const session = this.store.session();
    if (session === null || session.etape.phase !== 'tour') {
      return;
    }
    const restants = restantsA(session, instant);
    const { joueur } = session.etape;
    if (restants !== null && this.bips.aBiper(joueur, restants[joueur])) {
      const son = sonDuMoment('bip', this.preferences.sons());
      if (son !== null) {
        this.son.jouer(son);
      }
    }
  }

  private vibrer(): void {
    const motif = motifDeVibration('chute', this.preferences.vibrations());
    if (motif !== null) {
      this.vibration.vibrer(motif);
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
    this.bips.rearmer();
    this.store.revanche();
    this.rafraichir();
  }

  protected quitter(): void {
    this.store.quitter();
    void this.router.navigate(['/']);
  }

  private placerLeFocus(cible: () => ElementRef<HTMLButtonElement> | undefined): void {
    afterNextRender({ write: () => cible()?.nativeElement.focus() }, { injector: this.injector });
  }
}
