import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ReglesComponent } from '../../../../shared/ui/regles/regles.component';
import { TableeComponent } from '../../../../shared/ui/tablee/tablee.component';
import {
  DISCUSSIONS_POSSIBLES,
  JOUEURS_MINIMUM,
  validerConfiguration,
} from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type { CodeErreur, Configuration, DureeDeDiscussion } from '../../domaine/types';
import { lireReglages } from '../../session/reglages';
import {
  aideDuree,
  chapeauConfiguration,
  descriptionSons,
  descriptionVibrations,
  exempleDePartie,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
} from '../libelles';
import { SessionFaussairesStore } from '../session-faussaires.store';

@Component({
  selector: 'app-configuration-faussaires',
  imports: [RouterLink, TableeComponent, ReglesComponent],
  templateUrl: './configuration-faussaires.component.html',
  styleUrl: './configuration-faussaires.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationFaussairesComponent {
  protected readonly store = inject(SessionFaussairesStore);
  protected readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);

  private readonly joueurs = inject(JoueursService);
  /** Toute la tablée, pour l'affichage. Seuls les joueurs présents jouent. */
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  protected readonly couleurs = this.joueurs.couleurs;
  private readonly presents = this.joueurs.presents;

  private readonly nombre = computed(() => this.presents().length);
  /** Seulement ce qui vaut pour les joueurs présents : jamais les cas des autres tables. */
  protected readonly regles = computed(() => reglesDuJeu(this.nombre()));
  protected readonly exemple = computed(() => exempleDePartie(this.nombre()));
  protected readonly chapeau = computed(() => chapeauConfiguration(this.nombre()));
  protected readonly aideDuree = computed(() => aideDuree(this.nombre()));
  protected readonly choixDiscussion = DISCUSSIONS_POSSIBLES;
  protected readonly discussion = signal<DureeDeDiscussion>(
    lireReglages(inject(StockageService), this.presents().length).discussion,
  );
  protected readonly sonsProposes = inject(SonService).disponible;
  protected readonly sons = this.preferences.sons;
  protected readonly descriptionSons = descriptionSons();
  protected readonly vibrationsProposees = inject(VibrationService).disponible;
  protected readonly vibrations = this.preferences.vibrations;
  protected readonly descriptionVibrations = descriptionVibrations();
  protected readonly messageJoueursManquants = messageJoueursManquants();

  protected readonly assezDeJoueurs = computed(() => this.nombre() >= JOUEURS_MINIMUM);

  private readonly configuration = computed<Configuration>(() => ({
    prenoms: this.presents(),
    discussion: this.discussion(),
  }));
  private readonly erreur = computed<CodeErreur | null>(() => {
    try {
      validerConfiguration(this.configuration());
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurJeu) {
        return erreur.code;
      }
      throw erreur;
    }
  });
  protected readonly messageErreur = computed(() => {
    const code = this.erreur();
    return code === null ? null : messageConfiguration(code);
  });

  protected estCochee(evenement: Event): boolean {
    return (evenement.target as HTMLInputElement).checked;
  }

  protected lancer(): void {
    if (this.erreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/les-faussaires/partie']);
  }
}
