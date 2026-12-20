import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { motifDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type MomentDeSon } from '../../../../core/son/sons';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { COULEURS, type Couleur } from '../../domaine/couleurs';
import { BilanGuirlandeComponent } from '../bilan/bilan.component';
import { cleDeLEcran } from '../ecran';
import { ErreurGuirlandeComponent } from '../erreur/erreur.component';
import { FinGuirlandeComponent } from '../fin/fin-guirlande.component';
import { JeuGuirlandeComponent, type Eclat } from '../jeu/jeu.component';
import { PassageGuirlandeComponent } from '../passage/passage.component';
import { SessionGuirlandeStore } from '../session-guirlande.store';
import { vueDeLaPartie, type VuePartie } from '../vue-partie';

/**
 * Temps pendant lequel la papillote tout juste accrochée reste allumée, avant que l'écran ne
 * demande de passer le téléphone : c'est elle que toute la table doit retenir.
 */
export const DUREE_ACCROCHAGE_EN_MS = 1_200;

type VueDeJeu = Extract<VuePartie, { readonly phase: 'jeu' }>;

@Component({
  selector: 'app-partie-guirlande',
  imports: [
    BilanGuirlandeComponent,
    ConfirmationComponent,
    ErreurGuirlandeComponent,
    FinGuirlandeComponent,
    JeuGuirlandeComponent,
    PassageGuirlandeComponent,
  ],
  templateUrl: './partie-guirlande.component.html',
  styleUrl: './partie-guirlande.component.scss',
  host: { class: 'ecran' },
})
export class PartieGuirlandeComponent {
  protected readonly store = inject(SessionGuirlandeStore);
  private readonly scores = inject(ScoresService);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);
  private readonly son = inject(SonService);

  /** Les écrans ne reçoivent que cette vue : pendant un tour, jamais la guirlande à rejouer. */
  private readonly vueCourante = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom));
  });
  /** L'écran du tour, retenu le temps de montrer la papillote accrochée. */
  private readonly retenue = signal<VueDeJeu | null>(null);
  protected readonly vue = computed(() => this.retenue() ?? this.vueCourante());
  protected readonly bloque = computed(() => this.retenue() !== null);
  protected readonly eclat = signal<Eclat | null>(null);
  private numeroDEclat = 0;
  private minuterie: ReturnType<typeof setTimeout> | undefined;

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
    inject(DestroyRef).onDestroy(() => {
      veille.desactiver();
      clearTimeout(this.minuterie);
    });

    // Un nouvel écran repart sans éclat : celui du joueur précédent ne doit rien souffler.
    effect(() => {
      this.ecran();
      untracked(() => this.eclat.set(null));
    });
  }

  protected toucher(couleur: Couleur): void {
    const avant = this.vueCourante();
    if (this.bloque() || !this.store.toucher(couleur)) {
      return;
    }
    const apres = this.vueCourante();
    if (apres?.phase === 'erreur') {
      this.jouer('erreur');
      this.vibrer();
      return;
    }
    this.jouer(`note-${COULEURS.indexOf(couleur) + 1}` as MomentDeSon);
    if (apres?.phase === 'passage' && avant?.phase === 'jeu') {
      this.retenir(avant);
    }
    this.eclat.set({ couleur, numero: ++this.numeroDEclat });
  }

  /**
   * La fanfare salue le passage du bilan à l'écran de fin, une seule fois : réafficher une partie
   * déjà finie (rechargement, retour sur l'écran) ne la rejoue pas.
   */
  protected suiteDuBilan(): void {
    const avant = this.vueCourante()?.phase;
    this.store.mancheSuivante();
    if (avant !== 'fin' && this.vueCourante()?.phase === 'fin') {
      this.jouer('fanfare');
    }
  }

  /** Garde l'écran du tour, papillote accrochée allumée, puis montre le passage du téléphone. */
  private retenir(vue: VueDeJeu): void {
    this.retenue.set(vue);
    clearTimeout(this.minuterie);
    this.minuterie = setTimeout(() => {
      this.retenue.set(null);
      this.store.ecranArrive();
    }, DUREE_ACCROCHAGE_EN_MS);
  }

  private jouer(moment: MomentDeSon): void {
    const son = sonDuMoment(moment, untracked(this.preferences.sons));
    if (son !== null) {
      this.son.jouer(son);
    }
  }

  private vibrer(): void {
    const motif = motifDeVibration('erreur', untracked(this.preferences.vibrations));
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
