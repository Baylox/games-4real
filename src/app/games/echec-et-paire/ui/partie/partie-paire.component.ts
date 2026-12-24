import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  Injector,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { motifDeVibration, type MomentDeVibration } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type MomentDeSon } from '../../../../core/son/sons';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { BilanDesParisComponent } from '../../../../shared/paris/bilan-des-paris.component';
import { PriseDeParisComponent } from '../../../../shared/paris/prise-de-paris.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { SuiviDesBips } from '../../../la-pendule/ui/bips';
import { DeclarationComponent } from '../../../la-pendule/ui/declaration/declaration.component';
import { PenduleComponent } from '../../../la-pendule/ui/pendule/pendule.component';
import type { Joueur, Piece } from '../../domaine/types';
import { restantsA } from '../../session/session';
import { CotePaireComponent } from '../cote/cote-paire.component';
import { DecouvertePaireComponent } from '../decouverte/decouverte-paire.component';
import { cleDeLEcran } from '../ecran';
import type { Evenement } from '../evenements';
import { FinPaireComponent } from '../fin/fin-paire.component';
import { SessionPaireStore } from '../session-paire.store';
import { vueDeLaPartie } from '../vue-partie';

/** Rythme auquel la pendule se met à jour pendant qu'un temps s'écoule : au dixième. */
export const RAFRAICHISSEMENT_EN_MS = 100;

/** Ce que le téléphone fait entendre et sentir à chaque moment fort. */
const SONS: Readonly<Record<Evenement, MomentDeSon | null>> = {
  touche: 'elimination',
  'bien-vu': 'elimination',
  'fausse-accusation': 'erreur',
  victoire: 'fin',
  chute: null,
};

const VIBRATIONS: Readonly<Record<Evenement, MomentDeVibration>> = {
  touche: 'revelation',
  'bien-vu': 'revelation',
  'fausse-accusation': 'erreur',
  victoire: 'revelation',
  chute: 'chute',
};

/**
 * L'écran de la partie : la découverte des paires, puis la pendule de La pendule d’échecs, avec,
 * sous la moitié de chacun, l'état de sa paire, les annonces et, à son tour, « J’ai pris… » et
 * « J’accuse ». Avec la pendule, le temps se compte, se redessine et bipe comme à La pendule
 * d’échecs ; l'écran reste allumé.
 */
@Component({
  selector: 'app-partie-paire',
  imports: [
    BilanDesParisComponent,
    PriseDeParisComponent,
    CotePaireComponent,
    DeclarationComponent,
    DecouvertePaireComponent,
    FinPaireComponent,
    PenduleComponent,
  ],
  template: `
    @if (store.paris.enCours()) {
      <app-prise-de-paris [paris]="store.paris" />
    } @else if (vue(); as vue) {
      @switch (vue.phase) {
        @case ('decouverte') {
          <app-decouverte-paire
            [prenom]="vue.prenom"
            [teinte]="vue.teinte"
            [enMain]="vue.enMain"
            [paire]="vue.paire"
            [mode]="modeAffichageMot()"
            (cEstMoi)="store.prendreEnMain()"
            (vu)="store.paireVue()"
          />
        }
        @case ('fin') {
          <app-fin-paire
            [comment]="vue.comment"
            [gagnant]="vue.gagnant"
            [perdant]="vue.perdant"
            [avecPendule]="vue.avecPendule"
            [joueurs]="vue.joueurs"
            (revanche)="revanche()"
            (accueil)="quitter()"
          >
            <app-bilan-des-paris
              [paris]="store.paris"
              [gagnant]="vue.gagnant"
              [fin]="vue.comment"
            />
          </app-fin-paire>
        }
        @case ('pendule') {
          @if (declaration()) {
            <app-declaration-pendule
              [joueurs]="vue.moities"
              [avecTemps]="vue.avecPendule"
              (gagnant)="declarerMat($event)"
              (nulle)="declarerNulle()"
              (annuler)="annulerLaDeclaration()"
            />
          } @else {
            <app-pendule
              [moities]="vue.moities"
              [etat]="vue.etat"
              [apresRechargement]="vue.apresRechargement"
              [afficherTemps]="vue.avecPendule"
              [pauseProposee]="vue.avecPendule"
              [complement]="cote"
              (toucher)="toucher($event)"
              (commencer)="store.commencer()"
              (mettreEnPause)="mettreEnPause()"
              (reprendre)="store.reprendre()"
              (finDePartie)="finDePartie()"
            />
            <ng-template #cote let-joueur>
              <app-cote-paire
                [camp]="vue.moities[joueur].camp"
                [cote]="vue.cotes[joueur]"
                [annonce]="vue.annonce"
                (prise)="prendre(joueur, $event)"
                (accusation)="accuser(joueur, $event)"
              />
            </ng-template>
          }
        }
      }
    }
  `,
  host: { class: 'ecran' },
})
export class PartiePaireComponent {
  protected readonly store = inject(SessionPaireStore);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  protected readonly modeAffichageMot = this.preferences.modeAffichageMot;
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  /** L'instant de la dernière mise à jour de la pendule. */
  private readonly instant = signal(this.store.instant());

  protected readonly vue = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, this.instant(), (prenom) =>
          teinteDuPrenom(this.joueurs.couleurs(), prenom),
        );
  });

  private readonly injector = inject(Injector);
  private readonly pendule = viewChild(PenduleComponent);

  /** « Fin de partie » : on dit comment elle s'est finie. */
  protected readonly declaration = signal(false);

  private readonly ecran = computed(() => {
    const vue = this.vue();
    if (this.store.paris.enCours()) {
      return 'paris';
    }
    return vue === null ? null : cleDeLEcran(vue, this.declaration());
  });

  /** Un bip par seconde, même après « Pause » puis « Reprendre ». */
  private readonly bips = new SuiviDesBips();

  constructor() {
    revenirEnHautAChaqueEcran(this.ecran);
    const veille = inject(VeilleService);
    veille.activer();
    inject(DestroyRef).onDestroy(() => {
      veille.desactiver();
      // Écran quitté en plein tour (retour, accueil) : avec la pendule, la partie se met en
      // pause, et le temps tombé entre-temps est constaté.
      this.store.mettreEnPause();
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
  }

  protected toucher(joueur: Joueur): void {
    this.signaler(this.store.toucher(joueur));
    this.rafraichir();
  }

  protected prendre(joueur: Joueur, piece: Piece): void {
    this.signaler(this.store.declarerPrise(joueur, piece));
    this.rafraichir();
  }

  protected accuser(joueur: Joueur, piece: Piece): void {
    this.signaler(this.store.accuser(joueur, piece));
    this.rafraichir();
  }

  protected mettreEnPause(): void {
    this.signaler(this.store.mettreEnPause());
    this.rafraichir();
  }

  /** Avec la pendule, les temps s'arrêtent pendant qu'on dit comment la partie s'est finie. */
  protected finDePartie(): void {
    this.mettreEnPause();
    // Si le temps vient de tomber, la partie est finie : l'écran de fin, sans rien à déclarer.
    this.declaration.set(this.store.session()?.etape.phase !== 'fin');
  }

  /** Retour à la pendule : le focus revient sur « Fin de partie », qui avait ouvert l'écran. */
  protected annulerLaDeclaration(): void {
    this.declaration.set(false);
    afterNextRender(
      { write: () => this.pendule()?.rendreLeFocusAFinDePartie() },
      { injector: this.injector },
    );
  }

  protected declarerMat(gagnant: Joueur): void {
    this.declaration.set(false);
    this.signaler(this.store.declarer({ comment: 'mat', gagnant }));
  }

  protected declarerNulle(): void {
    this.declaration.set(false);
    this.signaler(this.store.declarer({ comment: 'nulle' }));
  }

  protected revanche(): void {
    this.declaration.set(false);
    this.bips.rearmer();
    this.store.revanche();
    this.rafraichir();
  }

  protected quitter(): void {
    this.store.quitter();
    void this.router.navigate(['/']);
  }

  /** Relit l'heure, constate la chute du temps, et bipe dans les 10 dernières secondes. */
  private rafraichir(): void {
    this.signaler(this.store.verifierLeTemps());
    const instant = this.store.instant();
    this.instant.set(instant);
    const session = this.store.session();
    if (!session?.configuration.avecPendule || session.etape.phase !== 'tour') {
      return;
    }
    const { joueur } = session.etape;
    if (this.bips.aBiper(joueur, restantsA(session, instant)[joueur])) {
      this.jouer('bip');
    }
  }

  /** Le son et la vibration d'un moment fort, selon les réglages. */
  private signaler(evenement: Evenement | null): void {
    if (evenement === null) {
      return;
    }
    const son = SONS[evenement];
    if (son !== null) {
      this.jouer(son);
    }
    const motif = motifDeVibration(VIBRATIONS[evenement], this.preferences.vibrations());
    if (motif !== null) {
      this.vibration.vibrer(motif);
    }
  }

  private jouer(moment: MomentDeSon): void {
    const son = sonDuMoment(moment, this.preferences.sons());
    if (son !== null) {
      this.son.jouer(son);
    }
  }
}
