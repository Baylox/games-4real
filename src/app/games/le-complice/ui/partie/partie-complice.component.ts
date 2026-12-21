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
import { cleDeLEcran } from '../ecran';
import { FinCompliceComponent } from '../fin/fin-complice.component';
import { PassageQuizComponent } from '../passage-quiz/passage-quiz.component';
import { QuestionComponent } from '../question/question.component';
import { RevelationComponent } from '../revelation/revelation.component';
import { RoleComponent } from '../role/role.component';
import { ScoresComponent } from '../scores/scores.component';
import { SessionCompliceStore } from '../session-complice.store';
import { VoteComponent } from '../vote/vote.component';
import { vueDeLaPartie, type VuePartie } from '../vue-partie';

@Component({
  selector: 'app-partie-complice',
  imports: [
    ConfirmationComponent,
    FinCompliceComponent,
    PassageQuizComponent,
    QuestionComponent,
    RevelationComponent,
    RoleComponent,
    ScoresComponent,
    VoteComponent,
  ],
  templateUrl: './partie-complice.component.html',
  styleUrl: './partie-complice.component.scss',
  host: { class: 'ecran' },
})
export class PartieCompliceComponent {
  protected readonly store = inject(SessionCompliceStore);
  private readonly scores = inject(ScoresService);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  /** Les écrans ne reçoivent que cette vue : avant la révélation, jamais le secret d'un autre. */
  protected readonly vueCourante = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom));
  });
  protected readonly modeLecture = this.preferences.modeAffichageMot;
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
  }

  /**
   * Le dernier vote dévoile le complice : le son et la vibration partent ensemble, chacun selon son
   * réglage, une seule fois. Réafficher une révélation déjà vue (rechargement, reprise) ne les
   * rejoue pas.
   */
  protected voter(suspect: number): void {
    if (this.arriveA('revelation', () => this.store.voter(suspect))) {
      this.jouer('elimination');
      this.vibrer('revelation');
    }
  }

  /**
   * Un signal discret marque le passage de la dernière révélation à l'écran de fin, une seule fois :
   * réafficher une partie déjà finie ne le rejoue pas.
   */
  protected suiteDeLaRevelation(): void {
    if (this.arriveA('fin', () => this.store.mancheSuivante())) {
      this.jouer('fin');
    }
  }

  /** Vrai si le geste fait arriver la partie à cette phase depuis une autre. */
  private arriveA(phase: VuePartie['phase'], geste: () => void): boolean {
    const avant = untracked(this.vueCourante)?.phase;
    geste();
    return avant !== phase && untracked(this.vueCourante)?.phase === phase;
  }

  private jouer(moment: MomentDeSon): void {
    const son = sonDuMoment(moment, untracked(this.preferences.sons));
    if (son !== null) {
      this.son.jouer(son);
    }
  }

  protected vibrer(moment: MomentDeVibration): void {
    const motif = motifDeVibration(moment, untracked(this.preferences.vibrations));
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
