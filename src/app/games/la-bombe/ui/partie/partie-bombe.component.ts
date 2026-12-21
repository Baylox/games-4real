import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { motifDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import {
  momentDuTicTac,
  PERIODE_DU_TIC_TAC_EN_MS,
  sonDuMoment,
  type MomentDeSon,
} from '../../../../core/son/sons';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { cleDeLEcran } from '../ecran';
import { ExplosionComponent } from '../explosion/explosion.component';
import { FinBombeComponent } from '../fin/fin-bombe.component';
import { MecheComponent } from '../meche/meche.component';
import { PassageComponent } from '../passage/passage.component';
import { SessionBombeStore } from '../session-bombe.store';
import { vueDeLaPartie } from '../vue-partie';

/**
 * Rythme auquel l'heure de l'explosion est comparée à l'horloge. Il est fixe : rien, dans ce
 * battement, ne dépend du temps qui reste.
 */
const BATTEMENT_EN_MS = 200;

@Component({
  selector: 'app-partie-bombe',
  imports: [
    ConfirmationComponent,
    ExplosionComponent,
    FinBombeComponent,
    MecheComponent,
    PassageComponent,
  ],
  templateUrl: './partie-bombe.component.html',
  styleUrl: './partie-bombe.component.scss',
  host: { class: 'ecran' },
})
export class PartieBombeComponent {
  protected readonly store = inject(SessionBombeStore);
  private readonly scores = inject(ScoresService);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  /** Les écrans ne reçoivent que cette vue, qui ne contient jamais l'heure de l'explosion. */
  protected readonly vueCourante = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom));
  });
  /** La mèche brûle : allumée, et pas en pause. */
  private readonly mecheAllumee = computed(() => {
    const etape = this.store.session()?.etape;
    return etape?.phase === 'meche' && etape.tempsRestant === undefined;
  });
  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.couleurs(), ligne.prenom),
    })),
  );
  protected readonly abandonDemande = signal(false);

  private readonly ecran = computed(() => {
    const vue = this.vueCourante();
    return vue === null ? null : cleDeLEcran(vue);
  });

  constructor() {
    revenirEnHautAChaqueEcran(this.ecran);
    const veille = inject(VeilleService);
    veille.activer();
    inject(DestroyRef).onDestroy(() => veille.desactiver());
    this.mettreEnPauseHorsDeLEcran();

    effect((nettoyer) => {
      if (!this.mecheAllumee()) {
        return;
      }
      const battement = setInterval(() => this.store.actualiser(), BATTEMENT_EN_MS);
      nettoyer(() => clearInterval(battement));
    });

    // Le tic-tac ne connaît ni l'heure de l'explosion ni le joueur en cours : il part à l'allumage
    // de la mèche et bat à période fixe jusqu'à l'explosion, sans jamais accélérer.
    effect((nettoyer) => {
      if (!this.mecheAllumee()) {
        return;
      }
      let numero = 0;
      const battre = (): void => this.jouer(momentDuTicTac(numero++));
      battre();
      const ticTac = setInterval(battre, PERIODE_DU_TIC_TAC_EN_MS);
      nettoyer(() => clearInterval(ticTac));
    });

    // La bombe explose : le son d’explosion et la vibration partent ensemble, chacun selon son réglage,
    // une seule fois par explosion.
    effect(() => {
      if (!this.store.explosionAAnnoncer()) {
        return;
      }
      untracked(() => {
        this.store.explosionAnnoncee();
        this.jouer('explosion');
        this.vibrer();
      });
    });
  }

  /**
   * Quitter l'écran pendant la mèche (page cachée, téléphone verrouillé, retour arrière) la met en
   * pause ; y revenir la reprend avec le temps qui restait. Personne ne perd la manche sur une
   * fausse manœuvre, et la table voit toujours l'explosion.
   */
  private mettreEnPauseHorsDeLEcran(): void {
    const document = inject(DOCUMENT);
    const fenetre = document.defaultView;
    const surVisibilite = (): void => {
      if (document.visibilityState === 'hidden') {
        this.store.mettreLaMecheEnPause();
      } else {
        surRetour();
      }
    };
    const surDepart = (): void => this.store.mettreLaMecheEnPause();
    // Derrière la confirmation d'abandon, la mèche reste en pause jusqu'à « Continuer la partie ».
    const surRetour = (): void => {
      if (!this.abandonDemande()) {
        this.store.reprendreLaMeche();
      }
    };
    document.addEventListener('visibilitychange', surVisibilite);
    fenetre?.addEventListener('pagehide', surDepart);
    fenetre?.addEventListener('pageshow', surRetour);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', surVisibilite);
      fenetre?.removeEventListener('pagehide', surDepart);
      fenetre?.removeEventListener('pageshow', surRetour);
      this.store.mettreLaMecheEnPause();
    });
    if (document.visibilityState !== 'hidden') {
      this.store.reprendreLaMeche();
    }
  }

  private jouer(moment: MomentDeSon): void {
    const son = sonDuMoment(moment, untracked(this.preferences.sons));
    if (son !== null) {
      this.son.jouer(son);
    }
  }

  private vibrer(): void {
    const motif = motifDeVibration('explosion', this.preferences.vibrations());
    if (motif !== null) {
      this.vibration.vibrer(motif);
    }
  }

  protected prenoms(joueurs: readonly { readonly prenom: string }[]): string[] {
    return joueurs.map((joueur) => joueur.prenom);
  }

  /**
   * La confirmation d'abandon couvre « Passé ! » : la mèche se met en pause derrière elle, pour
   * que personne ne perde la manche en hésitant. Si son heure est déjà passée, la bombe explose.
   */
  protected demanderLAbandon(): void {
    this.abandonDemande.set(true);
    this.store.mettreLaMecheEnPause();
  }

  /** « Continuer la partie » ou Échap : la mèche repart avec le temps qui lui restait. */
  protected continuer(): void {
    this.abandonDemande.set(false);
    this.store.reprendreLaMeche();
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
