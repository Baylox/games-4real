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
import { motifDeVibration } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment } from '../../../../core/son/sons';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { BilanDesParisComponent } from '../../../../shared/paris/bilan-des-paris.component';
import { PriseDeParisComponent } from '../../../../shared/paris/prise-de-paris.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import type { Joueur } from '../../domaine/types';
import { restantsA } from '../../session/session';
import { SuiviDesBips } from '../bips';
import { DeclarationComponent } from '../declaration/declaration.component';
import { cleDeLEcran } from '../ecran';
import { FinPenduleComponent } from '../fin/fin-pendule.component';
import { PenduleComponent } from '../pendule/pendule.component';
import { SessionPenduleStore } from '../session-pendule.store';
import { vueDeLaPartie } from '../vue-partie';

/** Rythme auquel la pendule se met à jour pendant qu'un temps s'écoule : au dixième. */
export const RAFRAICHISSEMENT_EN_MS = 100;

@Component({
  selector: 'app-partie-pendule',
  imports: [
    BilanDesParisComponent,
    PriseDeParisComponent,
    DeclarationComponent,
    FinPenduleComponent,
    PenduleComponent,
  ],
  template: `
    @if (store.paris.enCours()) {
      <app-prise-de-paris [paris]="store.paris" />
    } @else if (vue(); as vue) {
      @if (vue.phase === 'fin') {
        <app-fin-pendule
          [comment]="vue.comment"
          [gagnant]="vue.gagnant"
          [perdant]="vue.perdant"
          [joueurs]="vue.joueurs"
          (revanche)="revanche()"
          (accueil)="quitter()"
        >
          <app-bilan-des-paris [paris]="store.paris" [gagnant]="vue.gagnant" [fin]="vue.comment" />
        </app-fin-pendule>
      } @else if (declaration()) {
        <app-declaration-pendule
          [joueurs]="vue.moities"
          (gagnant)="declarerMat($event)"
          (nulle)="declarerNulle()"
          (annuler)="annulerLaDeclaration()"
        />
      } @else {
        <app-pendule
          [moities]="vue.moities"
          [etat]="vue.etat"
          [apresRechargement]="vue.apresRechargement"
          (toucher)="toucher($event)"
          (commencer)="store.commencer()"
          (mettreEnPause)="mettreEnPause()"
          (reprendre)="store.reprendre()"
          (finDePartie)="finDePartie()"
        />
      }
    }
  `,
  host: { class: 'ecran' },
})
export class PartiePenduleComponent {
  protected readonly store = inject(SessionPenduleStore);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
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
      // Écran quitté en plein tour (retour, accueil) : la partie se met en pause, et le temps
      // tombé entre-temps est constaté.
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
    // que les deux temps sont arrêtés.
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
    if (this.store.toucher(joueur)) {
      this.vibrerALaChute();
    }
    this.rafraichir();
  }

  protected mettreEnPause(): void {
    if (this.store.mettreEnPause()) {
      this.vibrerALaChute();
    }
    this.rafraichir();
  }

  /** Les temps s'arrêtent pendant qu'on dit comment la partie s'est finie. */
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
    this.store.declarer({ comment: 'mat', gagnant });
  }

  protected declarerNulle(): void {
    this.declaration.set(false);
    this.store.declarer({ comment: 'nulle' });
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
    if (this.store.verifierLeTemps()) {
      this.vibrerALaChute();
    }
    const instant = this.store.instant();
    this.instant.set(instant);
    const session = this.store.session();
    if (session?.etape.phase !== 'tour') {
      return;
    }
    const { joueur } = session.etape;
    if (this.bips.aBiper(joueur, restantsA(session, instant)[joueur])) {
      const son = sonDuMoment('bip', this.preferences.sons());
      if (son !== null) {
        this.son.jouer(son);
      }
    }
  }

  private vibrerALaChute(): void {
    const motif = motifDeVibration('chute', this.preferences.vibrations());
    if (motif !== null) {
      this.vibration.vibrer(motif);
    }
  }
}
