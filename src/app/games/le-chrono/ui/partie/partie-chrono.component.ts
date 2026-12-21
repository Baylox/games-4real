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
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type MomentDeSon } from '../../../../core/son/sons';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { dureeVisibleEnMs, mesurer } from '../../domaine/temps';
import { ChronoChronoComponent } from '../chrono/chrono.component';
import { cleDeLEcran } from '../ecran';
import { EssaiChronoComponent } from '../essai/essai.component';
import { FinChronoComponent } from '../fin/fin-chrono.component';
import { PassageChronoComponent } from '../passage/passage.component';
import { RevelationChronoComponent } from '../revelation/revelation.component';
import { SessionChronoStore } from '../session-chrono.store';
import { vueDeLaPartie } from '../vue-partie';

/** Rythme auquel le chrono visible se met à jour. Il s'arrête dès que le chrono se cache. */
export const RAFRAICHISSEMENT_EN_MS = 50;

@Component({
  selector: 'app-partie-chrono',
  imports: [
    ChronoChronoComponent,
    ConfirmationComponent,
    EssaiChronoComponent,
    FinChronoComponent,
    PassageChronoComponent,
    RevelationChronoComponent,
  ],
  templateUrl: './partie-chrono.component.html',
  styleUrl: './partie-chrono.component.scss',
  host: { class: 'ecran' },
})
export class PartieChronoComponent {
  protected readonly store = inject(SessionChronoStore);
  private readonly scores = inject(ScoresService);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  /** Les écrans ne reçoivent que cette vue : aucun temps avant la révélation. */
  protected readonly vue = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom));
  });

  /** Temps écoulé, en centièmes, pendant les secondes où le chrono s'affiche ; `null` ensuite. */
  protected readonly ecoule = signal<number | null>(null);

  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.couleurs(), ligne.prenom),
    })),
  );
  protected readonly abandonDemande = signal(false);

  private readonly ecran = computed(() => {
    const vue = this.vue();
    return vue === null ? null : cleDeLEcran(vue);
  });

  constructor() {
    revenirEnHautAChaqueEcran(this.ecran);
    const veille = inject(VeilleService);
    veille.activer();
    // Téléphone verrouillé, appel reçu, autre appli ouverte : le joueur a pu voir une autre
    // horloge et le temps de son absence compterait. L'essai en cours est annulé, comme un
    // rechargement ; avant « Partir » ou après « Stop », rien ne change.
    const document = inject(DOCUMENT);
    const enArrierePlan = (): void => {
      if (document.visibilityState === 'hidden') {
        this.store.interrompreLEssai();
      }
    };
    document.addEventListener('visibilitychange', enArrierePlan);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', enArrierePlan);
      veille.desactiver();
      // Quitter l'écran pendant un essai l'annule, comme un rechargement : le store, lui, reste.
      this.store.interrompreLEssai();
    });

    // Le chrono s'affiche quelques secondes après « Partir », puis se cache : la minuterie
    // s'arrête alors, et plus rien à l'écran ne dépend du temps qui passe.
    effect((nettoyer) => {
      const depart = this.store.depart();
      const configuration = untracked(this.store.session)?.configuration;
      if (depart === null || configuration === undefined) {
        untracked(() => this.ecoule.set(null));
        return;
      }
      // Avec « Sans repère », la durée est nulle : le chrono est caché dès « Partir ».
      const dureeVisible = dureeVisibleEnMs(configuration);
      const rafraichir = (): boolean => {
        const ecart = this.store.maintenant() - depart;
        const visible = ecart < dureeVisible;
        this.ecoule.set(visible ? mesurer(depart, depart + ecart) : null);
        return visible;
      };
      if (!untracked(rafraichir)) {
        return;
      }
      const minuterie = setInterval(() => {
        if (!rafraichir()) {
          clearInterval(minuterie);
        }
      }, RAFRAICHISSEMENT_EN_MS);
      nettoyer(() => clearInterval(minuterie));
    });
  }

  /** « Stop » : claquement et secousse ; après le dernier essai, la révélation a son signal. */
  protected arreter(): void {
    if (!this.store.arreter()) {
      return;
    }
    this.jouer('stop');
    this.vibrer('stop');
    if (this.vue()?.phase === 'revelation') {
      this.jouer('fin');
      this.vibrer('revelation');
    }
  }

  /**
   * Un signal discret marque le passage de la dernière révélation à l'écran de fin, une seule fois :
   * réafficher une partie déjà finie (rechargement, retour sur l'écran) ne le rejoue pas.
   */
  protected suiteDeLaRevelation(): void {
    const avant = untracked(this.vue)?.phase;
    this.store.mancheSuivante();
    if (avant !== 'fin' && untracked(this.vue)?.phase === 'fin') {
      this.jouer('fin');
    }
  }

  private jouer(moment: MomentDeSon): void {
    const son = sonDuMoment(moment, untracked(this.preferences.sons));
    if (son !== null) {
      this.son.jouer(son);
    }
  }

  private vibrer(moment: MomentDeVibration): void {
    const motif = motifDeVibration(moment, untracked(this.preferences.vibrations));
    if (motif !== null) {
      this.vibration.vibrer(motif);
    }
  }

  /**
   * Pendant la confirmation d'abandon, le joueur ne peut plus toucher « Stop » : l'essai est
   * annulé, comme quand on quitte l'écran, et recommence si l'on continue la partie.
   */
  protected demanderLAbandon(): void {
    this.abandonDemande.set(true);
    this.store.interrompreLEssai();
  }

  protected abandonner(): void {
    this.abandonDemande.set(false);
    this.quitter();
  }

  protected quitter(): void {
    this.store.quitter();
    void this.router.navigate(['/']);
  }

  /** Un double toucher sur « Voir les résultats » ne doit pas quitter l'écran de fin aussitôt. */
  protected retourALAccueil(): void {
    if (this.store.quitterDuPouce()) {
      void this.router.navigate(['/']);
    }
  }
}
