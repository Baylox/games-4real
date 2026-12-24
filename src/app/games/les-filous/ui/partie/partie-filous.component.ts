import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { teinteDuPrenom, type Teinte } from '../../../../shared/ui/teintes';
import { PLIS_PAR_MANCHE } from '../../domaine/contrats';
import { AccusationComponent } from '../accusation/accusation.component';
import { AnnoncesComponent } from '../annonces/annonces.component';
import { ChoixContratComponent } from '../choix-contrat/choix-contrat.component';
import { CompteComponent } from '../compte/compte.component';
import { cleDeLEcran } from '../ecran';
import { FenetreComponent } from '../fenetre/fenetre.component';
import { FinFilousComponent } from '../fin/fin-filous.component';
import { JoueursFilousComponent } from '../joueurs/joueurs.component';
import { libelleBilan, plisEtAnnonce, texteDuBilan } from '../libelles';
import { ListeDesContratsComponent } from '../liste-des-contrats/liste-des-contrats.component';
import { PlisComponent } from '../plis/plis.component';
import { RelectureComponent } from '../relecture/relecture.component';
import { RevelationFilousComponent } from '../revelation/revelation.component';
import { SessionFilousStore } from '../session-filous.store';
import { SoupconsComponent } from '../soupcons/soupcons.component';
import {
  vueDeLaPartie,
  type AvecAnnonce,
  type JoueurAffiche,
  type JoueurAuBilan,
  type JoueurAvecPlis,
  type VuePartie,
} from '../vue-partie';

@Component({
  selector: 'app-partie-filous',
  imports: [
    AccusationComponent,
    AnnoncesComponent,
    ChoixContratComponent,
    CompteComponent,
    ConfirmationComponent,
    FenetreComponent,
    FinFilousComponent,
    JoueursFilousComponent,
    ListeDesContratsComponent,
    PlisComponent,
    RelectureComponent,
    RevelationFilousComponent,
    SoupconsComponent,
  ],
  templateUrl: './partie-filous.component.html',
  styleUrl: './partie-filous.component.scss',
  host: { class: 'ecran' },
})
export class PartieFilousComponent {
  protected readonly store = inject(SessionFilousStore);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);

  private readonly teinteDe = (prenom: string): Teinte =>
    teinteDuPrenom(this.joueurs.couleurs(), prenom);

  /** Les écrans ne reçoivent que cette vue : avant la révélation, jamais le contrat d'un autre. */
  protected readonly vueCourante = computed(() => {
    const session = this.store.session();
    return session === null ? null : vueDeLaPartie(session, this.teinteDe);
  });
  protected readonly tablee = computed<readonly JoueurAffiche[]>(() =>
    (this.store.session()?.configuration.prenoms ?? []).map((prenom, id) => ({
      id,
      prenom,
      teinte: this.teinteDe(prenom),
    })),
  );
  protected readonly cle = computed(() => {
    const vue = this.vueCourante();
    return vue === null ? '' : cleDeLEcran(vue);
  });

  protected readonly abandonDemande = signal(false);
  protected readonly listeOuverte = signal(false);
  protected readonly relectureOuverte = signal(false);
  protected readonly cartesParJoueur = PLIS_PAR_MANCHE;

  constructor() {
    revenirEnHautAChaqueEcran(this.cle);
    const veille = inject(VeilleService);
    veille.activer();
    inject(DestroyRef).onDestroy(() => veille.desactiver());
  }

  protected rangs(joueurs: readonly JoueurAffiche[]): string[] {
    return joueurs.map((_, rang) =>
      rang === 0 ? 'Joue la première carte' : `Joue après ${joueurs[rang - 1].prenom}`,
    );
  }

  protected plisEtAnnonces(joueurs: readonly (JoueurAvecPlis & AvecAnnonce)[]): string[] {
    return joueurs.map(({ plis, annonce }) => plisEtAnnonce(plis, annonce));
  }

  protected points(joueurs: readonly JoueurAuBilan[]): string[] {
    return joueurs.map(({ points, gagnes }) => libelleBilan(points, gagnes));
  }

  protected bilan(vue: Extract<VuePartie, { phase: 'bilan' }>): string {
    return texteDuBilan(
      vue.joueurs.map((joueur) => joueur.points),
      vue.objectif,
    );
  }

  protected abandonner(): void {
    this.abandonDemande.set(false);
    this.store.quitter();
    void this.router.navigate(['/']);
  }

  /** Un double toucher sur « Voir la fin » ne doit pas quitter l'écran de fin aussitôt. */
  protected retourALAccueil(): void {
    if (this.store.quitterDuPouce()) {
      void this.router.navigate(['/']);
    }
  }
}
