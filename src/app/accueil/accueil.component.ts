import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JoueursService } from '../core/joueurs/joueurs.service';
import { ScoresService } from '../core/scores/scores.service';
import { StockageService } from '../core/stockage/stockage.service';
import { JEUX, JEUX_DISPONIBLES } from '../games/registre';
import { ClassementComponent } from '../shared/ui/classement/classement.component';
import { ConfirmationComponent } from '../shared/ui/confirmation/confirmation.component';
import { PapilloteComponent } from '../shared/ui/papillote/papillote.component';
import { teinteDuJoueur, teinteDuPrenom } from '../shared/ui/teintes';

const estPresent = (valeur: unknown): valeur is object =>
  typeof valeur === 'object' && valeur !== null;

@Component({
  selector: 'app-accueil',
  imports: [ClassementComponent, ConfirmationComponent, PapilloteComponent, RouterLink],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss',
  host: { class: 'ecran' },
})
export class AccueilComponent {
  private readonly scores = inject(ScoresService);
  private readonly stockage = inject(StockageService);

  protected readonly jeux = JEUX;
  protected readonly prenoms = inject(JoueursService).prenoms;
  protected readonly partieEnCours = JEUX_DISPONIBLES.find(
    (jeu) => this.stockage.lire<object | null>(jeu.cleSession, null, estPresent) !== null,
  );
  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.prenoms(), ligne.prenom),
    })),
  );
  protected readonly remiseAZeroDemandee = signal(false);
  protected readonly teinteDuJoueur = teinteDuJoueur;

  protected remettreAZero(): void {
    this.scores.remettreAZero();
    this.remiseAZeroDemandee.set(false);
  }
}
