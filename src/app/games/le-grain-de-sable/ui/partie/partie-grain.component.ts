import {
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { motifDeVibration, type MomentDeVibration } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment } from '../../../../core/son/sons';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { DUREE_VISIBLE_EN_MS, mesurer } from '../../../le-chrono/domaine/temps';
import { AnnoncesGrainComponent } from '../annonces/annonces-grain.component';
import { BilanGrainComponent } from '../bilan/bilan-grain.component';
import { ChronoGrainComponent } from '../chrono/chrono-grain.component';
import { DebatGrainComponent } from '../debat/debat-grain.component';
import { cleDeLEcran } from '../ecran';
import { EssaiGrainComponent } from '../essai/essai-grain.component';
import { FinGrainComponent } from '../fin/fin-grain.component';
import { LectureSecreteComponent } from '../lecture-secrete/lecture-secrete.component';
import {
  chapeauEcart,
  chapeauRole,
  formaterEcart,
  legendeEcart,
  legendeRole,
  libelleManche,
  libelleSuiteEcart,
  libelleSuiteRole,
  rappelDesMissions,
  texteRole,
  titrePassage,
  tourDe,
} from '../libelles';
import { PassageGrainComponent } from '../passage/passage-grain.component';
import { SessionGrainStore } from '../session-grain.store';
import { VoteGrainComponent } from '../vote/vote-grain.component';
import { vueDeLaPartie } from '../vue-partie';

/** Rythme auquel l'essai regarde l'heure : pour le chrono visible, puis pour sa fin. */
const RAFRAICHISSEMENT_EN_MS = 50;

@Component({
  selector: 'app-partie-grain',
  imports: [
    AnnoncesGrainComponent,
    BilanGrainComponent,
    ChronoGrainComponent,
    ConfirmationComponent,
    DebatGrainComponent,
    EssaiGrainComponent,
    FinGrainComponent,
    LectureSecreteComponent,
    PassageGrainComponent,
    VoteGrainComponent,
  ],
  templateUrl: './partie-grain.component.html',
  styleUrl: './partie-grain.component.scss',
  host: { class: 'ecran' },
})
export class PartieGrainComponent {
  protected readonly store = inject(SessionGrainStore);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  /** Les écrans ne reçoivent que cette vue : avant la fin, jamais le secret d'un autre. */
  protected readonly vue = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom));
  });
  protected readonly modeLecture = this.preferences.modeAffichageMot;
  protected readonly abandonDemande = signal(false);

  /** Temps écoulé, en centièmes, pendant les secondes où le chrono s'affiche ; `null` ensuite. */
  protected readonly ecoule = signal<number | null>(null);

  protected readonly legendeRole = legendeRole();
  protected readonly legendeEcart = legendeEcart();
  protected readonly rappelDesMissions = rappelDesMissions();
  protected readonly titrePassage = titrePassage;
  protected readonly tourDe = tourDe;
  protected readonly chapeauRole = chapeauRole;
  protected readonly chapeauEcart = chapeauEcart;
  protected readonly texteRole = texteRole;
  protected readonly formaterEcart = formaterEcart;
  protected readonly libelleManche = libelleManche;
  protected readonly libelleSuiteRole = libelleSuiteRole;
  protected readonly libelleSuiteEcart = libelleSuiteEcart;

  private readonly ecran = computed(() => {
    const vue = this.vue();
    return vue === null ? null : cleDeLEcran(vue);
  });

  constructor() {
    revenirEnHautAChaqueEcran(this.ecran);
    // Téléphone verrouillé, appel reçu, autre appli ouverte : l'essai en cours est coupé.
    const document = inject(DOCUMENT);
    const enArrierePlan = (): void => {
      if (document.visibilityState === 'hidden') {
        this.store.interrompreLEssai();
      }
    };
    document.addEventListener('visibilitychange', enArrierePlan);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', enArrierePlan);
      // Quitter l'écran pendant un essai le coupe, comme un rechargement : le store, lui, reste.
      this.store.interrompreLEssai();
    });

    // L'essai : le chrono s'affiche quelques secondes puis se cache, et l'écran passe à la lecture
    // de l'écart quand la durée est écoulée, la même pour tous. « Stop » n'y change rien.
    effect((nettoyer) => {
      const depart = this.store.depart();
      if (depart === null) {
        untracked(() => this.ecoule.set(null));
        return;
      }
      const rafraichir = (): void => {
        const ecoule = this.store.maintenant() - depart;
        this.ecoule.set(ecoule < DUREE_VISIBLE_EN_MS ? mesurer(0, ecoule) : null);
        this.store.finirLEssai();
      };
      untracked(rafraichir);
      const minuterie = setInterval(rafraichir, RAFRAICHISSEMENT_EN_MS);
      nettoyer(() => clearInterval(minuterie));
    });
  }

  /** Après deux manches propres, le bilan mène droit à la fin : le saboteur y est dévoilé. */
  protected continuer(): void {
    this.dernierGeste(() => this.store.continuer());
  }

  protected voter(suspect: number): void {
    this.dernierGeste(() => this.store.voter(suspect));
  }

  /**
   * Si ce geste finit la partie, le son et la vibration partent ensemble, une seule fois :
   * réafficher une partie déjà finie (rechargement, reprise) ne les rejoue pas.
   */
  private dernierGeste(geste: () => void): void {
    geste();
    if (untracked(this.vue)?.phase !== 'fin') {
      return;
    }
    const son = sonDuMoment('elimination', untracked(this.preferences.sons));
    if (son !== null) {
      this.son.jouer(son);
    }
    this.vibrer('revelation');
  }

  /** Jamais pendant un essai : la table entendrait le téléphone. */
  protected vibrer(moment: MomentDeVibration): void {
    const motif = motifDeVibration(moment, untracked(this.preferences.vibrations));
    if (motif !== null) {
      this.vibration.vibrer(motif);
    }
  }

  /** Derrière la confirmation, le joueur ne peut plus toucher « Stop » : l'essai est coupé. */
  protected demanderLAbandon(): void {
    this.abandonDemande.set(true);
    this.store.interrompreLEssai();
  }

  protected abandonner(): void {
    this.abandonDemande.set(false);
    this.store.quitter();
    void this.router.navigate(['/']);
  }

  /** Un double toucher sur le dernier vote ne doit pas quitter l'écran de fin aussitôt. */
  protected retourALAccueil(): void {
    if (this.store.quitterDuPouce()) {
      void this.router.navigate(['/']);
    }
  }
}
