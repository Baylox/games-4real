import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DemoEchecsComponent } from '../../../../shared/ui/demo-echecs/demo-echecs.component';
import { ReglesComponent } from '../../../../shared/ui/regles/regles.component';
import { ALEA } from '../../../../core/alea.token';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { listerPrenoms } from '../../../../shared/ui/format';
import {
  echangerLesPlaces,
  JOUEURS_MINIMUM,
  MINUTES_POSSIBLES,
  tirerLesPlaces,
  validerConfiguration,
} from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import { JOUEURS_A_L_ECHIQUIER } from '../../domaine/jugement';
import type { Configuration, Minutes } from '../../domaine/types';
import { lireReglages, placerLesPresents } from '../../session/reglages';
import { demoDuJeu } from '../demo';
import {
  descriptionSons,
  descriptionVibrations,
  exempleDePartie,
  messageConfiguration,
  reglesDuJeu,
} from '../libelles';
import { SessionTaupeStore } from '../session-taupe.store';

/** Les quatre places, rangées par camp ; `rang` : la place dans l'ordre de jeu. */
const CAMPS_A_TABLE = [
  {
    titre: 'Les blancs',
    places: [
      { rang: 0, libelle: 'Blancs, joue en premier' },
      { rang: 2, libelle: 'Blancs, joue en alternance' },
    ],
  },
  {
    titre: 'Les noirs',
    places: [
      { rang: 1, libelle: 'Noirs, joue en premier' },
      { rang: 3, libelle: 'Noirs, joue en alternance' },
    ],
  },
] as const;

@Component({
  selector: 'app-configuration-taupe',
  imports: [DemoEchecsComponent, RouterLink, ReglesComponent],
  templateUrl: './configuration-taupe.component.html',
  styleUrl: './configuration-taupe.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationTaupeComponent {
  protected readonly store = inject(SessionTaupeStore);
  protected readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);
  private readonly alea = inject(ALEA);
  private readonly joueurs = inject(JoueursService);
  protected readonly presents = this.joueurs.presents;
  protected readonly enPause = this.joueurs.enPause;

  protected readonly regles = reglesDuJeu();
  protected readonly exemple = exempleDePartie();
  protected readonly demo = demoDuJeu();
  protected readonly camps = CAMPS_A_TABLE;
  protected readonly choixMinutes = MINUTES_POSSIBLES;

  private readonly reglages = lireReglages(inject(StockageService));
  /** Toute la table : les quatre joueurs dans l'ordre de jeu, puis les jurés. */
  protected readonly places = linkedSignal<readonly string[]>(() =>
    placerLesPresents(this.reglages.places, this.presents()),
  );
  protected readonly minutes = signal<Minutes>(this.reglages.minutes);
  /** Les jurés, `null` à quatre. */
  protected readonly jures = computed(
    () => listerPrenoms(this.places().slice(JOUEURS_A_L_ECHIQUIER)) || null,
  );

  protected readonly sonsProposes = inject(SonService).disponible;
  protected readonly sons = this.preferences.sons;
  protected readonly descriptionSons = descriptionSons();
  protected readonly vibrationsProposees = inject(VibrationService).disponible;
  protected readonly vibrations = this.preferences.vibrations;
  protected readonly descriptionVibrations = descriptionVibrations();
  protected readonly messageJoueursManquants = `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;

  protected readonly assezDeJoueurs = computed(() => this.presents().length >= JOUEURS_MINIMUM);

  private readonly configuration = computed<Configuration>(() => ({
    prenoms: this.places(),
    minutes: this.minutes(),
  }));
  protected readonly messageErreur = computed(() => {
    try {
      validerConfiguration(this.configuration());
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurJeu) {
        return messageConfiguration(erreur.code);
      }
      throw erreur;
    }
  });

  protected estCochee(evenement: Event): boolean {
    return (evenement.target as HTMLInputElement).checked;
  }

  protected valeurChoisie(evenement: Event): string {
    return (evenement.target as HTMLSelectElement).value;
  }

  protected asseoir(place: number, prenom: string): void {
    this.places.update((places) => echangerLesPlaces(places, place, prenom));
  }

  protected tirerAuSort(): void {
    this.places.update((places) => tirerLesPlaces(places, this.alea));
  }

  protected lancer(): void {
    if (this.messageErreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/la-taupe/partie']);
  }
}
