import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { motifDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { ExplosionComponent } from '../explosion/explosion.component';
import { FinBombeComponent } from '../fin/fin-bombe.component';
import { MecheComponent } from '../meche/meche.component';
import { PassageComponent } from '../passage/passage.component';
import { SessionBombeStore } from '../session-bombe.store';
import { vueDeLaPartie } from '../vue-partie';

/**
 * Rythme auquel l'heure de l'explosion est comparée à l'horloge. Il est fixe : rien, dans ce
 * battement, ne dépend du temps qui reste.
 */
const BATTEMENT_EN_MS = 200;

@Component({
  selector: 'app-partie-bombe',
  imports: [
    ConfirmationComponent,
    ExplosionComponent,
    FinBombeComponent,
    MecheComponent,
    PassageComponent,
  ],
  templateUrl: './partie-bombe.component.html',
  styleUrl: './partie-bombe.component.scss',
  host: { class: 'ecran' },
})
export class PartieBombeComponent {
  protected readonly store = inject(SessionBombeStore);
  private readonly scores = inject(ScoresService);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly preferences = inject(PreferencesService);
  private readonly vibration = inject(VibrationService);

  /** Les écrans ne reçoivent que cette vue, qui ne contient jamais l'heure de l'explosion. */
  protected readonly vueCourante = computed(() => {
    const session = this.store.session();
    return session === null ? null : vueDeLaPartie(session);
  });
  private readonly mecheAllumee = computed(() => this.store.session()?.etape.phase === 'meche');
  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.prenoms(), ligne.prenom),
    })),
  );
  protected readonly abandonDemande = signal(false);

  constructor() {
    const veille = inject(VeilleService);
    veille.activer();
    inject(DestroyRef).onDestroy(() => veille.desactiver());

    effect((nettoyer) => {
      if (!this.mecheAllumee()) {
        return;
      }
      const battement = setInterval(() => this.store.actualiser(), BATTEMENT_EN_MS);
      nettoyer(() => clearInterval(battement));
    });
  }

  protected vibrer(): void {
    const motif = motifDeVibration('explosion', this.preferences.vibrations());
    if (motif !== null) {
      this.vibration.vibrer(motif);
    }
  }

  protected prenoms(joueurs: readonly { readonly prenom: string }[]): string[] {
    return joueurs.map((joueur) => joueur.prenom);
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
