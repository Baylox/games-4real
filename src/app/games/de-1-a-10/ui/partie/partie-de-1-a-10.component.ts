import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { ScoresService } from '../../../../core/scores/scores.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { cleDeLEcran } from '../ecran';
import { FinDe1A10Component } from '../fin/fin-de-1-a-10.component';
import { LectureNumeroComponent } from '../lecture/lecture-numero.component';
import { MancheComponent } from '../manche/manche.component';
import { RangementComponent } from '../rangement/rangement.component';
import { ReponsesComponent } from '../reponses/reponses.component';
import { RevelationNumerosComponent } from '../revelation/revelation-numeros.component';
import { SessionDe1A10Store } from '../session-de-1-a-10.store';
import { vueDeLaPartie } from '../vue-partie';

@Component({
  selector: 'app-partie-de-1-a-10',
  imports: [
    ConfirmationComponent,
    FinDe1A10Component,
    LectureNumeroComponent,
    MancheComponent,
    RangementComponent,
    ReponsesComponent,
    RevelationNumerosComponent,
  ],
  templateUrl: './partie-de-1-a-10.component.html',
  styleUrl: './partie-de-1-a-10.component.scss',
  host: { class: 'ecran' },
})
export class PartieDe1A10Component {
  protected readonly store = inject(SessionDe1A10Store);
  private readonly scores = inject(ScoresService);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);

  /** Les écrans ne reçoivent que cette vue : avant la révélation, jamais le numéro d'un autre. */
  protected readonly vueCourante = computed(() => {
    const session = this.store.session();
    return session === null ? null : vueDeLaPartie(session);
  });

  protected readonly modeLecture = inject(PreferencesService).modeAffichageMot;

  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.prenoms(), ligne.prenom),
    })),
  );

  protected readonly abandonDemande = signal(false);

  private readonly ecran = computed(() => {
    const vue = this.vueCourante();
    return vue === null ? null : cleDeLEcran(vue);
  });

  constructor() {
    // Chaque nouvel écran s'affiche depuis le haut, même si le précédent était défilé.
    let precedent: string | null = null;
    effect(() => {
      const ecran = this.ecran();
      if (precedent !== null && ecran !== precedent) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      precedent = ecran;
    });
    const veille = inject(VeilleService);
    veille.activer();
    inject(DestroyRef).onDestroy(() => veille.desactiver());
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
