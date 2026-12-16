import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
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
import { vueDeLaPartie } from '../vue-partie';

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
  private readonly partieFinie = computed(() => this.vueCourante()?.phase === 'fin');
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

    // La fanfare salue l'arrivée de l'écran de fin.
    effect(() => {
      if (this.partieFinie()) {
        untracked(() => this.jouer('fanfare'));
      }
    });
  }

  /** Le complice est dévoilé : le son et la vibration partent ensemble, chacun selon son réglage. */
  protected reveler(): void {
    this.jouer('elimination');
    this.vibrer('revelation');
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
}
