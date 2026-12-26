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
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { SuiviDesBips } from '../../../la-pendule/ui/bips';
import { DeclarationComponent } from '../../../la-pendule/ui/declaration/declaration.component';
import { PenduleComponent } from '../../../la-pendule/ui/pendule/pendule.component';
import type { Camp } from '../../domaine/types';
import { campDe } from '../../domaine/jugement';
import { joueurAuCoup, restantsA } from '../../session/session';
import { DepouillementComponent } from '../depouillement/depouillement.component';
import { cleDeLEcran } from '../ecran';
import { FinTaupeComponent } from '../fin/fin-taupe.component';
import { JugementComponent } from '../jugement/jugement.component';
import { libelleEnsuite } from '../libelles';
import { QuestionJureComponent } from '../question/question-jure.component';
import { RoleTaupeComponent } from '../role/role-taupe.component';
import { SessionTaupeStore } from '../session-taupe.store';
import { VoteTaupeComponent } from '../vote/vote-taupe.component';
import { vueDeLaPartie } from '../vue-partie';

/** Rythme auquel la pendule se met à jour pendant qu'un temps s'écoule : au dixième. */
const RAFRAICHISSEMENT_EN_MS = 100;

/**
 * L'écran de la partie : les rôles, la pendule de La pendule d’échecs partagée par deux camps, le
 * jugement, le vote, puis la révélation. Avant elle, rien à l'écran ne dépend de la taupe, sauf
 * pour celui qui lit son rôle.
 */
@Component({
  selector: 'app-partie-taupe',
  imports: [
    DeclarationComponent,
    DepouillementComponent,
    FinTaupeComponent,
    JugementComponent,
    PenduleComponent,
    QuestionJureComponent,
    RoleTaupeComponent,
    VoteTaupeComponent,
  ],
  templateUrl: './partie-taupe.component.html',
  styles: `
    .partie__ensuite {
      margin: 0;
      color: var(--texte-doux);
      font-size: var(--taille-detail);
      text-align: center;
    }
  `,
  host: { class: 'ecran' },
})
export class PartieTaupeComponent {
  protected readonly store = inject(SessionTaupeStore);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);
  private readonly injector = inject(Injector);
  private readonly pendule = viewChild(PenduleComponent);

  /** L'instant de la dernière mise à jour de la pendule ou du débat. */
  private readonly instant = signal(this.store.instant());

  protected readonly vue = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, this.instant(), (prenom) =>
          teinteDuPrenom(this.joueurs.couleurs(), prenom),
        );
  });

  /** L'instant où le rôle à lire est arrivé : un appui sur la carte trop tôt après est ignoré. */
  protected readonly arriveeDuRole = computed(() => {
    const etape = this.store.session()?.etape;
    return etape?.phase === 'roles' ? etape.arrivee : undefined;
  });

  protected readonly modeLecture = this.preferences.modeAffichageMot;
  /** « Fin de partie » : on dit comment elle s'est finie. */
  protected readonly declaration = signal(false);
  protected readonly libelleEnsuite = libelleEnsuite;

  private readonly ecran = computed(() => {
    const vue = this.vue();
    return vue === null ? null : cleDeLEcran(vue, this.declaration());
  });

  private readonly bips = new SuiviDesBips();

  constructor() {
    revenirEnHautAChaqueEcran(this.ecran);
    const destruction = inject(DestroyRef);
    const veille = inject(VeilleService);
    veille.activer();
    destruction.onDestroy(() => {
      veille.desactiver();
      // Écran quitté en plein tour (retour, accueil) : la partie se met en pause.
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
    destruction.onDestroy(() => document.removeEventListener('visibilitychange', auRetour));

    // La minuterie ne tourne que pendant un tour ou un débat.
    effect((nettoyer) => {
      const phase = this.store.phase();
      untracked(() => this.rafraichir());
      if (phase !== 'tour' && phase !== 'jugement') {
        return;
      }
      const minuterie = setInterval(() => this.rafraichir(), RAFRAICHISSEMENT_EN_MS);
      nettoyer(() => clearInterval(minuterie));
    });
  }

  protected toucher(camp: Camp): void {
    this.avecChute(() => this.store.toucher(camp));
  }

  protected mettreEnPause(): void {
    this.avecChute(() => this.store.mettreEnPause());
  }

  protected interroger(): void {
    this.avecChute(() => this.store.interroger());
  }

  /** La pendule s'arrête pendant qu'on dit comment la partie s'est finie. */
  protected finDePartie(): void {
    this.mettreEnPause();
    // Si le temps vient de tomber, il n'y a plus rien à déclarer.
    this.declaration.set(this.store.phase() !== 'jugement');
  }

  /** Retour à la pendule : le focus revient sur « Fin de partie », qui avait ouvert l'écran. */
  protected annulerLaDeclaration(): void {
    this.declaration.set(false);
    afterNextRender(
      { write: () => this.pendule()?.rendreLeFocusAFinDePartie() },
      { injector: this.injector },
    );
  }

  protected declarerMat(gagnant: Camp): void {
    this.declaration.set(false);
    this.store.declarer({ comment: 'mat', gagnant });
  }

  protected declarerNulle(): void {
    this.declaration.set(false);
    this.store.declarer({ comment: 'nulle' });
  }

  /** Le son et la vibration marquent la révélation, une seule fois : un rechargement ne les rejoue pas. */
  protected reveler(): void {
    this.store.reveler();
    if (this.store.phase() === 'fin') {
      this.jouer('fin');
      this.vibrer('revelation');
    }
  }

  protected rejouer(): void {
    this.bips.rearmer();
    this.store.rejouer();
  }

  protected changerLesPlaces(): void {
    void this.router.navigate(['/la-taupe']);
  }

  protected quitter(): void {
    this.store.quitter();
    void this.router.navigate(['/']);
  }

  protected vibrer(moment: MomentDeVibration): void {
    const motif = motifDeVibration(moment, untracked(this.preferences.vibrations));
    if (motif !== null) {
      this.vibration.vibrer(motif);
    }
  }

  private jouer(moment: MomentDeSon): void {
    const son = sonDuMoment(moment, untracked(this.preferences.sons));
    if (son !== null) {
      this.son.jouer(son);
    }
  }

  /** Fait `geste`, relit l'heure, et vibre si le temps du camp au trait vient de tomber. */
  private avecChute(geste: () => void): void {
    const enTour = this.store.phase() === 'tour';
    geste();
    if (enTour && this.store.phase() === 'jugement') {
      this.vibrer('chute');
    }
    this.instant.set(this.store.instant());
  }

  /** Relit l'heure, constate la chute du temps, et bipe dans les 10 dernières secondes. */
  private rafraichir(): void {
    this.avecChute(() => this.store.verifierLeTemps());
    const session = this.store.session();
    if (session?.etape.phase !== 'tour') {
      return;
    }
    const camp = campDe(joueurAuCoup(session.etape.coup));
    if (this.bips.aBiper(camp, restantsA(session, this.instant())[camp])) {
      this.jouer('bip');
    }
  }
}
