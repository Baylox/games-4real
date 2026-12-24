import { Component, computed, inject, PendingTasks, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JoueursService } from '../core/joueurs/joueurs.service';
import { PalmaresService } from '../core/palmares/palmares.service';
import { resumeDuConfort } from '../core/preferences/confort-lecture';
import { ConfortLectureService } from '../core/preferences/confort-lecture.service';
import { ScoresService } from '../core/scores/scores.service';
import { StockageService } from '../core/stockage/stockage.service';
import { grouperLesJeux, type FamilleDeJeu } from '../games/groupes';
import { JEUX, JEUX_DISPONIBLES, type JeuAVenir } from '../games/registre';
import { effectif } from './effectif';
import { IconeJeuComponent } from './icone-jeu/icone-jeu.component';
import { InstallationComponent } from './installation/installation.component';
import { aJeu, deJeu } from '../shared/ui/format';
import { CarteComponent } from '../shared/ui/carte/carte.component';
import { TableeComponent } from '../shared/ui/tablee/tablee.component';
import type { Teinte } from '../shared/ui/teintes';
import { dernierJeuARejouer, jeuARejouer, type ConfigurationRetenue } from './rejouer';
import { partieEnCours } from './reprise';

/** La couleur des cartes de chaque groupe, pour le repérer d'un coup d'œil. */
const TEINTE_DU_GROUPE: Readonly<Record<FamilleDeJeu, Teinte>> = {
  menteurs: 'griotte',
  cartes: 'sapin',
  vite: 'cuivre',
  echiquier: 'prune',
};

@Component({
  selector: 'app-accueil',
  imports: [InstallationComponent, IconeJeuComponent, CarteComponent, RouterLink, TableeComponent],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss',
  host: { class: 'ecran' },
})
export class AccueilComponent {
  private readonly palmares = inject(PalmaresService);
  private readonly scores = inject(ScoresService);
  private readonly stockage = inject(StockageService);

  protected readonly deJeu = deJeu;
  protected readonly aJeu = aJeu;
  protected readonly jeuxAVenir = JEUX.filter((jeu): jeu is JeuAVenir => !jeu.disponible);
  private readonly joueurs = inject(JoueursService);
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  protected readonly couleurs = this.joueurs.couleurs;
  protected readonly groupesDeJeux = computed(() => {
    const presents = this.joueurs.presents().length;
    return grouperLesJeux(JEUX_DISPONIBLES).map((groupe) => ({
      ...groupe,
      teinte: TEINTE_DU_GROUPE[groupe.famille],
      jeux: groupe.jeux.map((jeu) => ({ ...jeu, effectif: effectif(jeu, presents) })),
    }));
  });
  protected readonly partieEnCours = partieEnCours(JEUX_DISPONIBLES, this.stockage);
  private readonly dernierJeu = dernierJeuARejouer(
    JEUX_DISPONIBLES,
    this.stockage,
    this.partieEnCours !== undefined,
  );
  /** Les réglages du seul dernier jeu lancé, chargés à la demande avec les données de ce jeu. */
  private readonly configurationDuDernierJeu = signal<ConfigurationRetenue | null>(null);
  /** Le dernier jeu lancé, à relancer d'un geste avec ses réglages retenus et les joueurs présents. */
  protected readonly jeuARejouer = computed(() =>
    jeuARejouer(
      this.dernierJeu,
      this.configurationDuDernierJeu(),
      this.stockage,
      this.joueurs.presents(),
    ),
  );
  /** Des points comptés ce soir ou des soirées archivées : de quoi ouvrir la page de la soirée. */
  protected readonly classementAMontrer = computed(
    () => this.scores.classement().length > 0 || this.palmares.soirees().length > 0,
  );
  protected readonly confort = inject(ConfortLectureService);
  protected readonly resumeConfort = computed(() => resumeDuConfort(this.confort.confort()));

  constructor() {
    const jeu = this.dernierJeu;
    if (jeu !== null) {
      // Tâche en attente : l'application n'est « stable » qu'une fois « Rejouer » tranché.
      void inject(PendingTasks).run(async () => {
        const configurationRetenue = await jeu.chargerConfigurationRetenue();
        this.configurationDuDernierJeu.set(configurationRetenue);
      });
    }
  }
}
