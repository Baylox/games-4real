import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ALEA } from '../../core/alea.token';
import { lireDernierJeu } from '../../core/dernier-jeu/dernier-jeu';
import { JoueursService } from '../../core/joueurs/joueurs.service';
import { StockageService } from '../../core/stockage/stockage.service';
import { JEUX_DISPONIBLES } from '../../games/registre';
import { aJeu } from '../../shared/ui/format';
import { IconeJeuComponent } from '../icone-jeu/icone-jeu.component';
import { TEINTE_DU_GROUPE } from '../teintes-des-groupes';
import {
  enregistrerMateriel,
  jeuxPossibles,
  lireMateriel,
  MATERIELS,
  pourquoiAucunJeu,
  tirerUnJeu,
  type Materiel,
} from './choix';

/** « On joue à quoi ? » : un seul jeu proposé, selon les joueurs présents et le matériel. */
@Component({
  selector: 'app-choix',
  imports: [IconeJeuComponent, RouterLink],
  templateUrl: './choix.component.html',
  styleUrl: './choix.component.scss',
})
export class ChoixComponent {
  private readonly stockage = inject(StockageService);
  private readonly alea = inject(ALEA);
  private readonly joueurs = inject(JoueursService);

  protected readonly aJeu = aJeu;
  protected readonly materiels = MATERIELS;
  protected readonly teintes = TEINTE_DU_GROUPE;
  protected readonly ouvert = signal(false);
  protected readonly materiel = signal(lireMateriel(this.stockage));

  private readonly presents = computed(() => this.joueurs.presents().length);
  protected readonly possibles = computed(() =>
    jeuxPossibles(JEUX_DISPONIBLES, this.presents(), this.materiel()),
  );
  protected readonly pourquoiAucun = computed(() =>
    pourquoiAucunJeu(JEUX_DISPONIBLES, this.presents()),
  );

  private readonly idPropose = signal<string | null>(null);
  /** Le jeu proposé, tant qu'il convient encore. */
  protected readonly jeu = computed(
    () => this.possibles().find((jeu) => jeu.id === this.idPropose()) ?? null,
  );
  private ecartes: readonly string[] = [];

  protected basculer(): void {
    this.ouvert.update((ouvert) => !ouvert);
    this.completer();
  }

  protected cocher(materiel: Materiel, coche: boolean): void {
    this.materiel.update((avant) =>
      coche ? [...avant, materiel] : avant.filter((autre) => autre !== materiel),
    );
    enregistrerMateriel(this.stockage, this.materiel());
    this.completer();
  }

  protected unAutre(): void {
    const ecarte = this.jeu();
    if (ecarte !== null) {
      this.ecartes = [...this.ecartes.filter((id) => id !== ecarte.id), ecarte.id];
    }
    this.tirer();
  }

  /** Tire un jeu s'il n'y en a pas, ou plus : un jeu qui convient encore ne change pas tout seul. */
  private completer(): void {
    if (this.jeu() === null) {
      this.tirer();
    }
  }

  private tirer(): void {
    const dernierJoue = lireDernierJeu(this.stockage);
    const tire = tirerUnJeu(this.possibles(), dernierJoue, this.ecartes, this.alea);
    this.idPropose.set(tire?.id ?? null);
  }
}
