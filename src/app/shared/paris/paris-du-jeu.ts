import { computed, inject, signal, type Signal } from '@angular/core';
import { JoueursService } from '../../core/joueurs/joueurs.service';
import type { Stockage } from '../../core/stockage/stockage';
import { StockageService } from '../../core/stockage/stockage.service';
import {
  clore,
  estParisDeLaTable,
  ouvrirLesParis,
  parieurSuivant,
  placerUnPari,
  repondreALaPremierePrise,
  type FinAParier,
  type Pari,
  type ParisDeLaTable,
  type PremierePrise,
} from './paris';

/** L'option « Le pari de la table », la même pour tous les jeux : cochée sur un appareil neuf. */
const CLE_OPTION_PARIS = 'paris-de-la-table';

const estBooleen = (valeur: unknown): valeur is boolean => typeof valeur === 'boolean';
const estParisOuRien = (valeur: unknown): valeur is ParisDeLaTable | null =>
  valeur === null || estParisDeLaTable(valeur);

export const lireOptionParis = (stockage: Stockage): boolean =>
  stockage.lire(CLE_OPTION_PARIS, true, estBooleen);

export function enregistrerOptionParis(stockage: Stockage, active: boolean): void {
  stockage.ecrire(CLE_OPTION_PARIS, active);
}

/**
 * Les paris d'un jeu, enregistrés à chaque geste à côté de sa partie, jamais dedans : une partie
 * enregistrée avant les paris se reprend telle quelle, sans eux. À appeler dans un contexte
 * d'injection. `duellistes` : ceux de la partie reprise ; des paris sur un autre duel sont oubliés.
 */
export function creerParisDuJeu(
  jeu: string,
  duellistes: readonly string[] | undefined,
): ParisDuJeu {
  return new ParisDuJeu(
    `${jeu}:paris`,
    inject(StockageService),
    inject(JoueursService).presents,
    duellistes,
  );
}

export class ParisDuJeu {
  private readonly etat = signal<ParisDeLaTable | null>(null);

  readonly table = this.etat.asReadonly();
  /** Celui qui doit parier ; `null` quand la partie peut se jouer. */
  readonly parieur = computed(() => {
    const table = this.etat();
    return table === null ? null : parieurSuivant(table);
  });
  readonly enCours = computed(() => this.parieur() !== null);

  constructor(
    private readonly cle: string,
    private readonly stockage: Stockage,
    private readonly presents: Signal<readonly string[]>,
    duellistes: readonly string[] | undefined,
  ) {
    const relus = stockage.lire<ParisDeLaTable | null>(cle, null, estParisOuRien);
    if (relus !== null && relus.duellistes.join('\n') === duellistes?.join('\n')) {
      this.etat.set(relus);
    }
  }

  /** Une partie commence : les présents qui ne jouent pas vont parier, si l'option est cochée. */
  ouvrir(duellistes: readonly string[], fins: readonly FinAParier[]): void {
    const table = lireOptionParis(this.stockage)
      ? ouvrirLesParis(this.presents(), duellistes, fins)
      : null;
    if (table === null) {
      this.oublier();
    } else {
      this.enregistrer(table);
    }
  }

  placer(pari: Pari): void {
    this.appliquer((table) => placerUnPari(table, pari));
  }

  clore(): void {
    this.appliquer(clore);
  }

  repondre(premierePrise: PremierePrise | null): void {
    this.appliquer((table) => repondreALaPremierePrise(table, premierePrise));
  }

  oublier(): void {
    this.etat.set(null);
    this.stockage.supprimer(this.cle);
  }

  private appliquer(transition: (table: ParisDeLaTable) => ParisDeLaTable): void {
    const table = this.etat();
    if (table !== null) {
      this.enregistrer(transition(table));
    }
  }

  private enregistrer(table: ParisDeLaTable): void {
    this.etat.set(table);
    this.stockage.ecrire(this.cle, table);
  }
}
