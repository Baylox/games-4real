import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { TableeComponent } from '../../../../shared/ui/tablee/tablee.component';
import {
  JOUEURS_MINIMUM,
  MANCHES_POSSIBLES,
  validerConfiguration,
} from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type { CodeErreur, Configuration, NombreDeManches } from '../../domaine/types';
import { FAMILLES_COMPLICE } from '../../session/donnees';
import { enregistrerFamillesCochees, lireFamillesCochees } from '../../session/familles-choisies';
import { lireReglages } from '../../session/reglages';
import {
  aideCompliceDemasqueRuine,
  descriptionSons,
  descriptionVibrations,
  exempleDeManche,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
  resumeFamilles,
} from '../libelles';
import { SessionCompliceStore } from '../session-complice.store';

@Component({
  selector: 'app-configuration-complice',
  imports: [RouterLink, TableeComponent],
  templateUrl: './configuration-complice.component.html',
  styleUrl: './configuration-complice.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationCompliceComponent {
  protected readonly store = inject(SessionCompliceStore);
  protected readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);

  private readonly joueurs = inject(JoueursService);
  /** Toute la tablée, pour l'affichage. Seuls les joueurs présents jouent. */
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  protected readonly couleurs = this.joueurs.couleurs;
  private readonly presents = this.joueurs.presents;

  protected readonly regles = reglesDuJeu();
  protected readonly exemple = exempleDeManche();
  protected readonly choixManches = MANCHES_POSSIBLES;
  private readonly reglagesRetenus = lireReglages(inject(StockageService));
  protected readonly manches = signal<NombreDeManches>(this.reglagesRetenus.manches);
  protected readonly compliceDemasqueRuine = signal(this.reglagesRetenus.compliceDemasqueRuine);
  protected readonly aideCompliceDemasqueRuine = aideCompliceDemasqueRuine();
  protected readonly sonsProposes = inject(SonService).disponible;
  protected readonly sons = this.preferences.sons;
  protected readonly descriptionSons = descriptionSons();
  protected readonly vibrationsProposees = inject(VibrationService).disponible;
  protected readonly vibrations = this.preferences.vibrations;
  protected readonly descriptionVibrations = descriptionVibrations();
  protected readonly messageJoueursManquants = messageJoueursManquants();

  protected readonly assezDeJoueurs = computed(() => this.presents().length >= JOUEURS_MINIMUM);

  private readonly stockage = inject(StockageService);
  protected readonly familles = FAMILLES_COMPLICE;
  /** Cochées dans l'ordre des familles, et mémorisées sur l'appareil à chaque changement. */
  protected readonly famillesCochees = signal<readonly string[]>(
    lireFamillesCochees(this.stockage),
  );
  protected readonly toutesCochees = computed(
    () => this.famillesCochees().length === FAMILLES_COMPLICE.length,
  );
  protected readonly aucuneFamille = computed(() => this.famillesCochees().length === 0);
  protected readonly resumeFamilles = computed(() => {
    const cochees = this.famillesCochees();
    return resumeFamilles(
      FAMILLES_COMPLICE.filter((famille) => cochees.includes(famille.id)).map((f) => f.nom),
      FAMILLES_COMPLICE.length,
    );
  });

  private readonly configuration = computed<Configuration>(() => ({
    prenoms: this.presents(),
    manches: this.manches(),
    compliceDemasqueRuine: this.compliceDemasqueRuine(),
    familles: this.famillesCochees(),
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

  protected estFamilleCochee(idFamille: string): boolean {
    return this.famillesCochees().includes(idFamille);
  }

  protected basculerFamille(idFamille: string): void {
    const cochees = this.famillesCochees();
    this.choisirFamilles(
      FAMILLES_COMPLICE.map((famille) => famille.id).filter((id) =>
        id === idFamille ? !cochees.includes(id) : cochees.includes(id),
      ),
    );
  }

  protected basculerToutes(): void {
    this.choisirFamilles(
      this.toutesCochees() ? [] : FAMILLES_COMPLICE.map((famille) => famille.id),
    );
  }

  private choisirFamilles(cochees: readonly string[]): void {
    this.famillesCochees.set(cochees);
    enregistrerFamillesCochees(this.stockage, cochees);
  }

  protected lancer(): void {
    if (this.erreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/le-complice/partie']);
  }
}
