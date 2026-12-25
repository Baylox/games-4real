import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { DELAI_MASQUAGE_MS, MODES_AFFICHAGE_MOT } from '../../../../core/preferences/affichage-mot';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ReglesComponent } from '../../../../shared/ui/regles/regles.component';
import { TableeComponent } from '../../../../shared/ui/tablee/tablee.component';
import { validerConfiguration } from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import { DUREES_MINUTEUR, type DureeMinuteur } from '../../domaine/minuteur';
import type { CodeErreur, Configuration } from '../../domaine/types';
import { DONNEES_INTRUS } from '../../session/donnees';
import { optionsDeConfiguration } from '../../session/options';
import { donneesAvecFamille } from '../../session/mots-famille';
import { categoriesRetenues, lireReglages } from '../../session/reglages';
import { rangerParFamilles } from '../familles';
import {
  conditionEnqueteur,
  descriptionContrainteDuTour,
  descriptionIndicesChronometres,
  descriptionIntrusLeSait,
  descriptionMinuteurDeDiscussion,
  descriptionRoleEnOption,
  descriptionSons,
  descriptionVoteSecret,
  explicationIndisponible,
  libelleDureeMinuteur,
  libelleModeAffichage,
  libelleNombreIntrus,
  messageConfiguration,
  resumeCategories,
  resumeModeAffichage,
  resumeRoles,
  resumeVariantes,
  exempleDePartie,
  reglesDuJeu,
} from '../libelles';
import { MotsFamilleService } from '../mots-famille.service';
import { SessionIntrusStore } from '../session-intrus.store';

/** Choix du minuteur de discussion : `null` pour jouer sans, puis les durées en minutes. */
const CHOIX_MINUTEUR: readonly (DureeMinuteur | null)[] = [null, ...DUREES_MINUTEUR];

@Component({
  selector: 'app-configuration',
  imports: [RouterLink, TableeComponent, ReglesComponent],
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
  protected readonly couleurs = this.joueurs.couleurs;
  private readonly presents = this.joueurs.presents;
  /** Les mots du jeu, précédés de la catégorie de la famille dès qu'elle a une paire. */
  private readonly pairesFamille = inject(MotsFamilleService).paires;
  /** Les mots du jeu et, dès qu'il y a une paire, la catégorie « Mots de la famille ». */
  private readonly donnees = computed(() =>
    donneesAvecFamille(DONNEES_INTRUS, this.pairesFamille()),
  );
  private readonly toutesLesCategories = computed(() =>
    this.donnees().categories.map((categorie) => categorie.id),
  );
  protected readonly familles = computed(() => rangerParFamilles(this.donnees().categories));
  /**
   * Les réglages de la partie précédente. Un rôle devenu impossible avec les joueurs présents
   * retombe sur sa valeur par défaut plus bas, comme quand on change de joueurs.
   */
  private readonly retenus = lireReglages(inject(StockageService));
  protected readonly nombreIntrusChoisi = signal(this.retenus.nombreIntrus);
  protected readonly sansMotChoisi = signal(this.retenus.joueurSansMot);
  protected readonly dindonChoisi = signal(this.retenus.dindon);
  protected readonly inseparablesChoisis = signal(this.retenus.inseparables);
  protected readonly enqueteurChoisi = signal(this.retenus.enqueteur);
  protected readonly intrusLeSait = signal(this.retenus.intrusLeSait);
  protected readonly contrainteDuTour = signal(this.retenus.contrainteDuTour);
  protected readonly voteSecret = signal(this.retenus.voteSecret);
  protected readonly indicesChronometres = signal(this.retenus.indicesChronometres);
  protected readonly choixMinuteur = CHOIX_MINUTEUR;
  protected readonly minuteurDiscussion = signal<DureeMinuteur | null>(
    this.retenus.minuteurDiscussion,
  );
  /** Sur un appareil neuf, les catégories du jeu sont cochées, celle de la famille ne l'est pas. */
  protected readonly categoriesChoisies = signal<readonly string[]>(
    categoriesRetenues(this.retenus.categories, this.donnees()),
  );
  protected readonly modesAffichage = MODES_AFFICHAGE_MOT;
  protected readonly modeAffichageMot = this.preferences.modeAffichageMot;
  protected readonly sonsProposes = inject(SonService).disponible;
  protected readonly sons = this.preferences.sons;
  protected readonly descriptionSons = descriptionSons();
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
        this.presents(),
        this.nombreIntrus(),
        DONNEES_INTRUS,
        this.joueurSansMot(),
        this.dindon(),
      ).inseparables,
  );
  protected readonly inseparables = computed(
    () => this.inseparablesChoisis() && this.optionInseparables().possible,
  );
  protected readonly optionEnqueteur = computed(
    () =>
      optionsDeConfiguration(
        this.presents(),
        this.nombreIntrus(),
        DONNEES_INTRUS,
        this.joueurSansMot(),
        this.dindon(),
        this.inseparables(),
      ).enqueteur,
  );
  /** L'enquêteur se joue avec le vote secret, seul moment où chacun tient le téléphone seul. */
  protected readonly enqueteurDisponible = computed(
    () => this.voteSecret() && this.optionEnqueteur().possible,
  );
  protected readonly enqueteur = computed(
    () => this.enqueteurChoisi() && this.enqueteurDisponible(),
  );
  protected readonly toutesCochees = computed(
    () => this.categoriesChoisies().length === this.toutesLesCategories().length,
  );

  protected readonly aucuneCategorie = computed(() => this.categoriesChoisies().length === 0);
  protected readonly resumeRoles = computed(() =>
    resumeRoles(
      this.nombreIntrus(),
      this.joueurSansMot(),
      this.dindon(),
      this.inseparables(),
      this.enqueteur(),
    ),
  );
  protected readonly resumeVariantes = computed(() =>
    resumeVariantes(
      this.contrainteDuTour(),
      this.minuteurDiscussion(),
      this.intrusLeSait(),
      this.voteSecret(),
      this.indicesChronometres(),
    ),
  );
  protected readonly resumeCategories = computed(() => {
    const choisies = this.categoriesChoisies();
    return resumeCategories(
      this.donnees()
        .categories.filter((c) => choisies.includes(c.id))
        .map((c) => c.nom),
      this.toutesLesCategories().length,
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
      enqueteur: this.enqueteur(),
      intrusLeSait: this.intrusLeSait(),
      contrainteDuTour: this.contrainteDuTour(),
      // Sans minuteur, le champ reste absent : c'est aussi la forme des anciennes sessions.
      ...(minuteurDiscussion === null ? {} : { minuteurDiscussion }),
      voteSecret: this.voteSecret(),
      indicesChronometres: this.indicesChronometres(),
      categories: this.categoriesChoisies(),
    };
  });
  private readonly erreur = computed<CodeErreur | null>(() => {
    try {
      validerConfiguration(this.configuration(), this.donnees());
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
  protected readonly regles = reglesDuJeu();
  protected readonly exemple = exempleDePartie();
  protected readonly delaiMasquage = DELAI_MASQUAGE_MS / 1000;
  protected readonly descriptionContrainteDuTour = descriptionContrainteDuTour;
  protected readonly descriptionIntrusLeSait = descriptionIntrusLeSait;
  protected readonly descriptionMinuteurDeDiscussion = descriptionMinuteurDeDiscussion;
  protected readonly descriptionVoteSecret = descriptionVoteSecret;
  protected readonly conditionEnqueteur = conditionEnqueteur;
  protected readonly descriptionIndicesChronometres = descriptionIndicesChronometres;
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
        : this.toutesLesCategories().filter((id) => id === idCategorie || choisies.includes(id)),
    );
  }

  protected basculerToutes(): void {
    this.categoriesChoisies.set(this.toutesCochees() ? [] : this.toutesLesCategories());
  }

  protected lancer(): void {
    if (this.erreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/intrus/partie']);
  }
}
