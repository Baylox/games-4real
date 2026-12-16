import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { motifDeVibration, type MomentDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { DevinetteComponent } from '../devinette/devinette.component';
import { DistributionComponent } from '../distribution/distribution.component';
import { FinComponent } from '../fin/fin.component';
import { IndicesComponent } from '../indices/indices.component';
import { RevelationComponent } from '../revelation/revelation.component';
import { SessionIntrusStore } from '../session-intrus.store';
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

  protected readonly vueCourante = computed(() => {
    const session = this.store.session();
    return session === null ? null : vueDeLaPartie(session);
  });
  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.prenoms(), ligne.prenom),
    })),
  );
  protected readonly modeAffichageMot = this.preferences.modeAffichageMot;
  protected readonly abandonDemande = signal(false);

  constructor() {
    const veille = inject(VeilleService);
    veille.activer();
    inject(DestroyRef).onDestroy(() => veille.desactiver());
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
}
