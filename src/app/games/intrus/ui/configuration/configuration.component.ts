import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { MODES_AFFICHAGE_MOT } from '../../../../core/preferences/affichage-mot';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { TableeComponent } from '../../../../shared/ui/tablee/tablee.component';
import { validerConfiguration } from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import { DUREES_MINUTEUR, type DureeMinuteur } from '../../domaine/minuteur';
import type { CodeErreur, Configuration } from '../../domaine/types';
import { DONNEES_INTRUS } from '../../session/donnees';
import { optionsDeConfiguration } from '../../session/options';
import { rangerParFamilles } from '../familles';
import {
  descriptionContrainteDuTour,
  descriptionMinuteurDeDiscussion,
  descriptionRoleEnOption,
  explicationIndisponible,
  libelleDureeMinuteur,
  libelleModeAffichage,
  libelleNombreIntrus,
  messageConfiguration,
  resumeCategories,
  resumeModeAffichage,
  resumeRoles,
  resumeVariantes,
} from '../libelles';
import { SessionIntrusStore } from '../session-intrus.store';

const TOUTES_LES_CATEGORIES = DONNEES_INTRUS.categories.map((categorie) => categorie.id);

/** Choix du minuteur de discussion : `null` pour jouer sans, puis les durées en minutes. */
const CHOIX_MINUTEUR: readonly (DureeMinuteur | null)[] = [null, ...DUREES_MINUTEUR];

@Component({
  selector: 'app-configuration',
  imports: [RouterLink, TableeComponent],
  templateUrl: './configuration.component.html',
  styleUrl: './configuration.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationComponent {
  protected readonly store = inject(SessionIntrusStore);
  protected readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);

  private readonly joueurs = inject(JoueursService);
  /** Toute la tablée, pour l'affichage. Seuls les joueurs présents reçoivent un mot. */
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  private readonly presents = this.joueurs.presents;
  protected readonly familles = rangerParFamilles(DONNEES_INTRUS.categories);
  protected readonly nombreIntrusChoisi = signal(1);
  protected readonly sansMotChoisi = signal(false);
  protected readonly dindonChoisi = signal(false);
  protected readonly inseparablesChoisis = signal(false);
  protected readonly contrainteDuTour = signal(false);
  protected readonly choixMinuteur = CHOIX_MINUTEUR;
  protected readonly minuteurDiscussion = signal<DureeMinuteur | null>(null);
  protected readonly categoriesChoisies = signal<readonly string[]>(TOUTES_LES_CATEGORIES);
  protected readonly modesAffichage = MODES_AFFICHAGE_MOT;
  protected readonly modeAffichageMot = this.preferences.modeAffichageMot;
  protected readonly vibrationsProposees = inject(VibrationService).disponible;
  protected readonly vibrations = this.preferences.vibrations;

  protected readonly optionsIntrus = computed(
    () => optionsDeConfiguration(this.presents(), 1, DONNEES_INTRUS).intrus,
  );
  protected readonly joueursRequis = computed(() => this.optionsIntrus()[0]?.joueursRequis ?? 3);
  protected readonly assezDeJoueurs = computed(() => this.optionsIntrus().some((o) => o.possible));
  protected readonly nombreIntrus = computed(() => {
    const choisi = this.optionsIntrus().find((o) => o.nombre === this.nombreIntrusChoisi());
    return choisi?.possible ? choisi.nombre : 1;
  });
  protected readonly optionSansMot = computed(
    () => optionsDeConfiguration(this.presents(), this.nombreIntrus(), DONNEES_INTRUS).sansMot,
  );
  protected readonly joueurSansMot = computed(
    () => this.sansMotChoisi() && this.optionSansMot().possible,
  );
  protected readonly optionDindon = computed(
    () =>
      optionsDeConfiguration(
        this.presents(),
        this.nombreIntrus(),
        DONNEES_INTRUS,
        this.joueurSansMot(),
      ).dindon,
  );
  protected readonly dindon = computed(() => this.dindonChoisi() && this.optionDindon().possible);
  protected readonly optionInseparables = computed(
    () =>
      optionsDeConfiguration(
        this.prenoms(),
        this.nombreIntrus(),
        DONNEES_INTRUS,
        this.joueurSansMot(),
        this.dindon(),
      ).inseparables,
  );
  protected readonly inseparables = computed(
    () => this.inseparablesChoisis() && this.optionInseparables().possible,
  );
  protected readonly toutesCochees = computed(
    () => this.categoriesChoisies().length === TOUTES_LES_CATEGORIES.length,
  );

  protected readonly aucuneCategorie = computed(() => this.categoriesChoisies().length === 0);
  protected readonly resumeRoles = computed(() =>
    resumeRoles(this.nombreIntrus(), this.joueurSansMot(), this.dindon(), this.inseparables()),
  );
  protected readonly resumeVariantes = computed(() =>
    resumeVariantes(this.contrainteDuTour(), this.minuteurDiscussion()),
  );
  protected readonly resumeCategories = computed(() => {
    const choisies = this.categoriesChoisies();
    return resumeCategories(
      DONNEES_INTRUS.categories.filter((c) => choisies.includes(c.id)).map((c) => c.nom),
      TOUTES_LES_CATEGORIES.length,
    );
  });
  protected readonly resumeAffichage = computed(() => resumeModeAffichage(this.modeAffichageMot()));

  private readonly configuration = computed<Configuration>(() => {
    const minuteurDiscussion = this.minuteurDiscussion();
    return {
      prenoms: this.presents(),
      nombreIntrus: this.nombreIntrus(),
      joueurSansMot: this.joueurSansMot(),
      dindon: this.dindon(),
      inseparables: this.inseparables(),
      contrainteDuTour: this.contrainteDuTour(),
      // Sans minuteur, le champ reste absent : c'est aussi la forme des anciennes sessions.
      ...(minuteurDiscussion === null ? {} : { minuteurDiscussion }),
      categories: this.categoriesChoisies(),
    };
  });
  private readonly erreur = computed<CodeErreur | null>(() => {
    try {
      validerConfiguration(this.configuration(), DONNEES_INTRUS);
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

  protected readonly libelleNombreIntrus = libelleNombreIntrus;
  protected readonly libelleModeAffichage = libelleModeAffichage;
  protected readonly explicationIndisponible = explicationIndisponible;
  protected readonly descriptionRoleEnOption = descriptionRoleEnOption;
  protected readonly descriptionContrainteDuTour = descriptionContrainteDuTour;
  protected readonly descriptionMinuteurDeDiscussion = descriptionMinuteurDeDiscussion;
  protected readonly libelleDureeMinuteur = libelleDureeMinuteur;

  protected estCochee(evenement: Event): boolean {
    return (evenement.target as HTMLInputElement).checked;
  }

  protected estChoisie(idCategorie: string): boolean {
    return this.categoriesChoisies().includes(idCategorie);
  }

  protected basculerCategorie(idCategorie: string): void {
    this.categoriesChoisies.update((choisies) =>
      choisies.includes(idCategorie)
        ? choisies.filter((id) => id !== idCategorie)
        : TOUTES_LES_CATEGORIES.filter((id) => id === idCategorie || choisies.includes(id)),
    );
  }

  protected basculerToutes(): void {
    this.categoriesChoisies.set(this.toutesCochees() ? [] : TOUTES_LES_CATEGORIES);
  }

  protected lancer(): void {
    if (this.erreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/intrus/partie']);
  }
}
