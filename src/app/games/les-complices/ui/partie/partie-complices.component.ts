import { Component, computed, DestroyRef, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { motifDeVibration, type MomentDeVibration } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type MomentDeSon } from '../../../../core/son/sons';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CartesCacheesComponent } from '../../../../shared/ui/cartes-cachees/cartes-cachees.component';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { CarteSecreteComponent } from '../carte-secrete/carte-secrete.component';
import { DiscussionComponent } from '../discussion/discussion.component';
import { cleDeLEcran } from '../ecran';
import { FinComplicesComponent } from '../fin/fin-complices.component';
import {
  consigneDuDebat,
  consigneDuMot,
  libelleApresDebat,
  libelleApresLecture,
  libelleApresQuestion,
  libelleDebat,
  libelleQuestion,
} from '../libelles';
import { ChoixRelectureComponent } from '../relecture/choix-relecture.component';
import { SessionComplicesStore } from '../session-complices.store';
import { VoteComplicesComponent } from '../vote/vote-complices.component';
import { vueDeLaPartie } from '../vue-partie';

@Component({
  selector: 'app-partie-complices',
  imports: [
    CartesCacheesComponent,
    CarteSecreteComponent,
    ChoixRelectureComponent,
    ConfirmationComponent,
    DiscussionComponent,
    FinComplicesComponent,
    VoteComplicesComponent,
  ],
  templateUrl: './partie-complices.component.html',
  styleUrl: './partie-complices.component.scss',
  host: { class: 'ecran' },
})
export class PartieComplicesComponent {
  protected readonly store = inject(SessionComplicesStore);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  /** Les écrans ne reçoivent que cette vue : avant la fin, jamais la carte d'un autre. */
  protected readonly vueCourante = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom));
  });
  protected readonly modeLecture = this.preferences.modeAffichageMot;
  protected readonly abandonDemande = signal(false);
  protected readonly cle = computed(() => {
    const vue = this.vueCourante();
    return vue === null ? '' : cleDeLEcran(vue);
  });

  protected readonly libelles = {
    consigneDuDebat,
    consigneDuMot,
    libelleApresDebat,
    libelleApresLecture,
    libelleApresQuestion,
    libelleDebat,
    libelleQuestion,
  };

  constructor() {
    revenirEnHautAChaqueEcran(this.cle);
    const veille = inject(VeilleService);
    veille.activer();
    inject(DestroyRef).onDestroy(() => veille.desactiver());
  }

  /** Le son marque l'arrivée de la fin, une seule fois, le même pour les deux camps. */
  protected reveler(): void {
    this.store.reveler();
    if (untracked(this.vueCourante)?.phase === 'fin') {
      this.jouer('fin');
    }
  }

  protected jouer(moment: MomentDeSon): void {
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
    this.store.quitter();
    void this.router.navigate(['/']);
  }

  /** Un double toucher sur « Voir la vérité » ne doit pas quitter l'écran de fin aussitôt. */
  protected retourALAccueil(): void {
    if (this.store.quitterDuPouce()) {
      void this.router.navigate(['/']);
    }
  }
}
