import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HistoriqueService } from '../core/historique/historique.service';
import { JoueursService } from '../core/joueurs/joueurs.service';
import { PartageService } from '../core/partage/partage.service';
import { resumeDuConfort } from '../core/preferences/confort-lecture';
import { ConfortLectureService } from '../core/preferences/confort-lecture.service';
import { ScoresService } from '../core/scores/scores.service';
import { StockageService } from '../core/stockage/stockage.service';
import { JEUX, JEUX_DISPONIBLES, type JeuAVenir } from '../games/registre';
import { ClassementComponent } from '../shared/ui/classement/classement.component';
import { texteDuClassement } from '../shared/ui/classement/texte-classement';
import { ConfirmationComponent } from '../shared/ui/confirmation/confirmation.component';
import { PapilloteComponent } from '../shared/ui/papillote/papillote.component';
import { listerPrenoms } from '../shared/ui/format';
import { TableeComponent } from '../shared/ui/tablee/tablee.component';
import { teinteDuPrenom } from '../shared/ui/teintes';
import { nomDuTitre, precisionDuTitre } from './libelles-titres';

const estPresent = (valeur: unknown): valeur is object =>
  typeof valeur === 'object' && valeur !== null;

@Component({
  selector: 'app-accueil',
  imports: [
    ClassementComponent,
    ConfirmationComponent,
    PapilloteComponent,
    RouterLink,
    TableeComponent,
  ],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss',
  host: { class: 'ecran' },
})
export class AccueilComponent {
  private readonly historique = inject(HistoriqueService);
  private readonly partage = inject(PartageService);
  private readonly scores = inject(ScoresService);
  private readonly stockage = inject(StockageService);

  protected readonly jeuxDisponibles = JEUX_DISPONIBLES;
  protected readonly jeuxAVenir = JEUX.filter((jeu): jeu is JeuAVenir => !jeu.disponible);
  private readonly joueurs = inject(JoueursService);
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  protected readonly partieEnCours = JEUX_DISPONIBLES.find((jeu) =>
    jeu.partieAReprendre(this.stockage.lire<object | null>(jeu.cleSession, null, estPresent)),
  );
  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.prenoms(), ligne.prenom),
    })),
  );
  protected readonly titres = computed(() =>
    this.historique.titres().map((titre) => ({
      id: titre.id,
      nom: nomDuTitre(titre.id),
      laureats: listerPrenoms(titre.laureats),
      precision: precisionDuTitre(titre.id, titre.compte),
    })),
  );
  protected readonly remiseAZeroDemandee = signal(false);
  protected readonly classementCopie = signal(false);
  protected readonly confort = inject(ConfortLectureService);
  protected readonly resumeConfort = computed(() => resumeDuConfort(this.confort.confort()));

  protected async partagerLeClassement(): Promise<void> {
    this.classementCopie.set(false);
    const issue = await this.partage.partager(texteDuClassement(this.scores.classement()));
    this.classementCopie.set(issue === 'copie');
  }

  protected remettreAZero(): void {
    this.scores.remettreAZero();
    this.historique.effacer();
    this.remiseAZeroDemandee.set(false);
  }
}
