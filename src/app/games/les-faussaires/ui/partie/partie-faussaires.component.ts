import { Component, computed, DestroyRef, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { motifDeVibration, type MomentDeVibration } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type MomentDeSon } from '../../../../core/son/sons';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { ChoixComponent } from '../choix/choix.component';
import { ConfirmationDuChoixComponent } from '../confirmation/confirmation-du-choix.component';
import { DebatComponent } from '../debat/debat.component';
import { DepouillementComponent } from '../depouillement/depouillement.component';
import { cleDeLEcran } from '../ecran';
import { FinFaussairesComponent } from '../fin/fin-faussaires.component';
import {
  aideDesignation,
  chapeauConfiance,
  chapeauDesignation,
  chapeauEgalite,
  chapeauVote,
  libelleApresVote,
  libelleDesigner,
  libelleJour,
  libelleNuit,
  libelleValiderLaConfiance,
  titreConfiance,
  titreDesignation,
  titreEgalite,
  titrePassage,
} from '../libelles';
import { RevelationComponent } from '../revelation/revelation.component';
import { SessionFaussairesStore } from '../session-faussaires.store';
import { TelegrammeComponent } from '../telegramme/telegramme.component';
import { vueDeLaPartie, type JoueurAffiche, type VuePartie } from '../vue-partie';

@Component({
  selector: 'app-partie-faussaires',
  imports: [
    ChoixComponent,
    ConfirmationComponent,
    ConfirmationDuChoixComponent,
    DebatComponent,
    DepouillementComponent,
    FinFaussairesComponent,
    RevelationComponent,
    TelegrammeComponent,
  ],
  templateUrl: './partie-faussaires.component.html',
  styleUrl: './partie-faussaires.component.scss',
  host: { class: 'ecran' },
})
export class PartieFaussairesComponent {
  protected readonly store = inject(SessionFaussairesStore);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  /** Les écrans ne reçoivent que cette vue : avant la fin, jamais le secret d'un autre. */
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
    aideDesignation,
    chapeauConfiance,
    chapeauDesignation,
    chapeauEgalite,
    chapeauVote,
    libelleDesigner,
    libelleJour,
    libelleNuit,
    libelleValiderLaConfiance,
    titreConfiance,
    titreDesignation,
    titreEgalite,
    titrePassage,
  };

  constructor() {
    revenirEnHautAChaqueEcran(this.cle);
    const veille = inject(VeilleService);
    veille.activer();
    inject(DestroyRef).onDestroy(() => veille.desactiver());
  }

  /** Le texte du bouton ne dépend pas du prénom touché : il ne se lit pas par-dessus l'épaule. */
  protected libelleSuite(dernier: boolean): () => string {
    const libelle = libelleApresVote(dernier);
    return () => libelle;
  }

  /** Le téléphone vibre de la même façon pour un télégramme et pour la confirmation d'un choix. */
  protected ouvrirLaCarte(): void {
    this.vibrer('mot');
    this.store.voirTelegramme();
  }

  protected prenomsDe(joueurs: readonly JoueurAffiche[]): string[] {
    return joueurs.map((joueur) => joueur.prenom);
  }

  protected reveler(): void {
    this.annoncerLeCamp(() => this.store.reveler());
  }

  protected accuser(joueur: number): void {
    this.annoncerLeCamp(() => this.store.accuser(joueur));
  }

  protected departager(joueur: number): void {
    this.annoncerLeCamp(() => this.store.departager(joueur));
  }

  /**
   * Le son et la vibration marquent l'arrivée de la révélation, une seule fois et de la même façon
   * pour les deux camps : réafficher une révélation déjà vue ne les rejoue pas.
   */
  private annoncerLeCamp(geste: () => void): void {
    if (this.arriveA('revelation', geste)) {
      this.jouer('elimination');
      this.vibrer('revelation');
    }
  }

  protected suite(): void {
    if (this.arriveA('fin', () => this.store.suite())) {
      this.jouer('fin');
    }
  }

  /** Vrai si le geste fait arriver la partie à cette phase depuis une autre. */
  private arriveA(phase: VuePartie['phase'], geste: () => void): boolean {
    const avant = untracked(this.vueCourante)?.phase;
    geste();
    return avant !== phase && untracked(this.vueCourante)?.phase === phase;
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

  /** Un double toucher sur « Voir toute l’histoire » ne doit pas quitter l'écran de fin aussitôt. */
  protected retourALAccueil(): void {
    if (this.store.quitterDuPouce()) {
      void this.router.navigate(['/']);
    }
  }
}
