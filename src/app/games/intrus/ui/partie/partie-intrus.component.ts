import { Component, computed, DestroyRef, inject, signal, untracked } from '@angular/core';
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
import { DevinetteComponent } from '../devinette/devinette.component';
import { DistributionComponent } from '../distribution/distribution.component';
import { cleDeLEcran } from '../ecran';
import { FinComponent } from '../fin/fin.component';
import { IndicesComponent } from '../indices/indices.component';
import { RevelationComponent } from '../revelation/revelation.component';
import { SessionIntrusStore } from '../session-intrus.store';
import { VoteSecretComponent } from '../vote-secret/vote-secret.component';
import { VoteComponent } from '../vote/vote.component';
import { vueDeLaPartie } from '../vue-partie';

@Component({
  selector: 'app-partie-intrus',
  imports: [
    ConfirmationComponent,
    DevinetteComponent,
    DistributionComponent,
    FinComponent,
    IndicesComponent,
    RevelationComponent,
    VoteComponent,
    VoteSecretComponent,
  ],
  templateUrl: './partie-intrus.component.html',
  styleUrl: './partie-intrus.component.scss',
  host: { class: 'ecran' },
})
export class PartieIntrusComponent {
  protected readonly store = inject(SessionIntrusStore);
  private readonly scores = inject(ScoresService);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  protected readonly vueCourante = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom));
  });
  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.couleurs(), ligne.prenom),
    })),
  );
  protected readonly modeAffichageMot = this.preferences.modeAffichageMot;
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
  }

  /** « Continuer » après une révélation : la dernière mène à l'écran de fin. */
  protected continuer(): void {
    this.versLaFin(() => this.store.continuer());
  }

  /** La devinette du dernier intrus tranche la partie, quel que soit son résultat. */
  protected validerDevinette(): void {
    this.versLaFin(() => this.store.validerDevinette());
  }

  /**
   * Un signal discret marque le passage à l'écran de fin, le même quel que soit le camp qui gagne, et
   * une seule fois : réafficher une partie déjà finie (rechargement, retour sur l'écran) ne la
   * rejoue pas.
   */
  private versLaFin(transition: () => void): void {
    const avant = untracked(this.vueCourante)?.phase;
    transition();
    if (avant !== 'fin' && untracked(this.vueCourante)?.phase === 'fin') {
      this.jouer('fin');
    }
  }

  /** Un rôle est révélé : le son et la vibration partent ensemble, chacun selon son réglage. */
  protected reveler(): void {
    this.jouer('elimination');
    this.vibrer('revelation');
  }

  /** Indices chronométrés : le temps de celui qui parle est écoulé, un bip selon le réglage « Sons ». */
  protected signalerFinDuTemps(): void {
    this.jouer('bip');
  }

  private jouer(moment: MomentDeSon): void {
    const son = sonDuMoment(moment, this.preferences.sons());
    if (son !== null) {
      this.son.jouer(son);
    }
  }

  protected vibrer(moment: MomentDeVibration): void {
    const motif = motifDeVibration(moment, this.preferences.vibrations());
    if (motif !== null) {
      this.vibration.vibrer(motif);
    }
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
