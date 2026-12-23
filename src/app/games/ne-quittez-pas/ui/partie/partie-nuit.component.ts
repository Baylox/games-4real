import {
  Component,
  computed,
  DestroyRef,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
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
import type { Tuyau } from '../../domaine/types';
import { AppelComponent } from '../appel/appel.component';
import { CarteRoleComponent } from '../carte-role/carte-role.component';
import { ChoixJoueursComponent } from '../choix/choix.component';
import { cleDeLEcran } from '../ecran';
import { FinNuitComponent } from '../fin/fin-nuit.component';
import {
  annonceDeLaNuit,
  chapeauDuCompte,
  consigneDesAccuses,
  libelleApresLAppel,
  libelleApresLecture,
  libelleNumeroDAppel,
  texteDeLAccusation,
  texteDuCompte,
} from '../libelles';
import { NuitComponent } from '../nuit/nuit.component';
import { PrenomComponent } from '../prenom/prenom.component';
import { RecitComponent } from '../recit/recit.component';
import { RecitsComponent } from '../recits/recits.component';
import { SessionNuitStore } from '../session-nuit.store';
import { TelephoneComponent } from '../telephone/telephone.component';
import { TuyauComponent } from '../tuyau/tuyau.component';
import { vueDeLaPartie } from '../vue-partie';

@Component({
  selector: 'app-partie-nuit',
  imports: [
    AppelComponent,
    CarteRoleComponent,
    ChoixJoueursComponent,
    ConfirmationComponent,
    FinNuitComponent,
    NuitComponent,
    PrenomComponent,
    RecitComponent,
    RecitsComponent,
    TelephoneComponent,
    TuyauComponent,
  ],
  templateUrl: './partie-nuit.component.html',
  styleUrl: './partie-nuit.component.scss',
  host: { class: 'ecran' },
})
export class PartieNuitComponent {
  protected readonly store = inject(SessionNuitStore);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  /** Les écrans ne reçoivent que cette vue : avant la fin de la nuit, aucun camp. */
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

  /** La table hésite entre plusieurs personnes : le téléphone tirera au sort. */
  protected readonly exAequo = linkedSignal({ source: this.cle, computation: () => false });

  /**
   * Le contenu affiché : l'écran, plus ce qui le remplace sans en changer (l'appel couvert puis
   * repris, l'égalité déclarée ou retirée). Le bouton touché disparaît avec lui : le focus doit
   * suivre jusqu'au nouveau titre.
   */
  private readonly contenuAffiche = computed(
    () => `${this.cle()}|${this.store.appelCouvert()}|${this.exAequo()}`,
  );

  protected readonly libelles = {
    annonceDeLaNuit,
    chapeauDuCompte,
    consigneDesAccuses,
    libelleApresLAppel,
    libelleApresLecture,
    libelleNumeroDAppel,
    texteDeLAccusation,
    texteDuCompte,
  };

  constructor() {
    revenirEnHautAChaqueEcran(this.contenuAffiche);
    const veille = inject(VeilleService);
    veille.activer();
    inject(DestroyRef).onDestroy(() => {
      veille.desactiver();
      // Le store survit à l'écran : au retour par la navigation, le tuyau attend la bonne personne.
      this.store.couvrirLAppel();
    });
  }

  /** Le premier appel, tiré au sort. */
  protected commencer(): void {
    this.store.commencerLaNuit();
    this.sonner();
  }

  protected designer([joueur]: readonly number[]): void {
    if (joueur !== undefined) {
      this.store.designer(joueur);
      this.sonner();
    }
  }

  protected departager(exAequo: readonly number[]): void {
    this.store.departager(exAequo);
    this.sonner();
  }

  protected raconter(recit: Tuyau): void {
    this.store.raconter(recit);
  }

  /** Le son marque l'arrivée de la fin, une seule fois, le même pour les deux camps. */
  protected poursuivreLeRecit(): void {
    this.store.poursuivreLeRecit();
    if (untracked(this.vueCourante)?.phase === 'fin') {
      this.jouer('fin');
    }
  }

  /** La même sonnerie pour tous : elle annonce un appel, jamais un camp. */
  private sonner(): void {
    if (untracked(this.vueCourante)?.phase === 'sonnerie') {
      this.jouer('sonnerie');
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

  /** Un double toucher sur « Qui a gagné ? » ne doit pas quitter l'écran de fin aussitôt. */
  protected retourALAccueil(): void {
    if (this.store.quitterDuPouce()) {
      void this.router.navigate(['/']);
    }
  }
}
