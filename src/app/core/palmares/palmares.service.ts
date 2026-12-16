import { computed, inject, Injectable, signal } from '@angular/core';
import type { Historique } from '../historique/historique';
import { HORLOGE } from '../horloge.token';
import type { Scores } from '../scores/scores';
import { StockageService } from '../stockage/stockage.service';
import {
  archiverLaSoiree,
  CLE_PALMARES,
  lirePalmares,
  PALMARES_VIDE,
  tableauDesVictoires,
  type Palmares,
} from './palmares';

/** La validation se fait soirée par soirée, dans `lirePalmares`. */
const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

@Injectable({ providedIn: 'root' })
export class PalmaresService {
  private readonly horloge = inject(HORLOGE);
  private readonly stockage = inject(StockageService);
  private readonly etat = signal<Palmares>(
    lirePalmares(this.stockage.lire<unknown>(CLE_PALMARES, PALMARES_VIDE, estQuelconque)),
  );

  readonly soirees = this.etat.asReadonly();
  readonly victoires = computed(() => tableauDesVictoires(this.etat()));

  /** Garde la soirée qui se termine ; une soirée sans aucun point n'est pas archivée. */
  archiver(scores: Scores, historique: Historique): void {
    this.enregistrer(archiverLaSoiree(this.etat(), scores, historique, this.horloge()));
  }

  effacer(): void {
    this.enregistrer(PALMARES_VIDE);
  }

  private enregistrer(palmares: Palmares): void {
    this.etat.set(palmares);
    this.stockage.ecrire(CLE_PALMARES, palmares);
  }
}
