import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  PendingTasks,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HistoriqueService } from '../core/historique/historique.service';
import { JoueursService } from '../core/joueurs/joueurs.service';
import { PalmaresService } from '../core/palmares/palmares.service';
import { resumeDuConfort } from '../core/preferences/confort-lecture';
import { ConfortLectureService } from '../core/preferences/confort-lecture.service';
import { desPointsSontMarques } from '../core/scores/scores';
import { ScoresService } from '../core/scores/scores.service';
import { StockageService } from '../core/stockage/stockage.service';
import { JEUX, JEUX_DISPONIBLES, type JeuAVenir } from '../games/registre';
import { InstallationComponent } from './installation/installation.component';
import { ClassementComponent } from '../shared/ui/classement/classement.component';
import { ConfirmationComponent } from '../shared/ui/confirmation/confirmation.component';
import { aJeu, deJeu } from '../shared/ui/format';
import { PapilloteComponent } from '../shared/ui/papillote/papillote.component';
import { PartageClassementComponent } from '../shared/ui/partage-classement/partage-classement.component';
import { TableeComponent } from '../shared/ui/tablee/tablee.component';
import { teinteDuPrenom } from '../shared/ui/teintes';
import { TitresSoireeComponent } from '../shared/ui/titres-soiree/titres-soiree.component';
import { dernierJeuARejouer, jeuARejouer, type ConfigurationRetenue } from './rejouer';

const estPresent = (valeur: unknown): valeur is object =>
  typeof valeur === 'object' && valeur !== null;

@Component({
  selector: 'app-accueil',
  imports: [
    ClassementComponent,
    ConfirmationComponent,
    InstallationComponent,
    PapilloteComponent,
    PartageClassementComponent,
    RouterLink,
    TableeComponent,
    TitresSoireeComponent,
  ],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss',
  host: { class: 'ecran' },
})
export class AccueilComponent {
  private readonly historique = inject(HistoriqueService);
  private readonly scores = inject(ScoresService);
  private readonly stockage = inject(StockageService);
  private readonly injector = inject(Injector);
  private readonly titreJeux = viewChild.required<ElementRef<HTMLElement>>('titreJeux');

  protected readonly jeuxDisponibles = JEUX_DISPONIBLES;
  protected readonly deJeu = deJeu;
  protected readonly aJeu = aJeu;
  protected readonly jeuxAVenir = JEUX.filter((jeu): jeu is JeuAVenir => !jeu.disponible);
  private readonly joueurs = inject(JoueursService);
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  protected readonly couleurs = this.joueurs.couleurs;
  protected readonly partieEnCours = JEUX_DISPONIBLES.find((jeu) =>
    jeu.partieAReprendre(this.stockage.lire<object | null>(jeu.cleSession, null, estPresent)),
  );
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
  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.couleurs(), ligne.prenom),
    })),
  );
  protected readonly soireeTerminable = computed(() => desPointsSontMarques(this.scores.scores()));
  protected readonly titres = this.historique.titres;
  private readonly palmares = inject(PalmaresService);
  protected readonly palmaresOuvert = computed(() => this.palmares.soirees().length > 0);
  protected readonly remiseAZeroDemandee = signal(false);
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

  protected remettreAZero(): void {
    this.scores.remettreAZero();
    this.historique.effacer();
    this.remiseAZeroDemandee.set(false);
    // La section du classement, et son bouton, disparaissent : le focus va au titre « Les jeux ».
    // Phase de lecture : la modale se ferme pendant la phase mixte, et tant qu'elle est ouverte,
    // le reste de la page ne peut pas prendre le focus.
    afterNextRender(
      { read: () => this.titreJeux().nativeElement.focus() },
      { injector: this.injector },
    );
  }
}
