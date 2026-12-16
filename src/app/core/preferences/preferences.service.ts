import { inject, Injectable, signal } from '@angular/core';
import { StockageService } from '../stockage/stockage.service';
import {
  enregistrerModeAffichageMot,
  lireModeAffichageMot,
  type ModeAffichageMot,
} from './affichage-mot';
import { enregistrerSons, lireSons } from './sons';
import { enregistrerVibrations, lireVibrations } from './vibrations';

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly stockage = inject(StockageService);
  private readonly mode = signal<ModeAffichageMot>(lireModeAffichageMot(this.stockage));

  private readonly vibrationsActives = signal(lireVibrations(this.stockage));
  private readonly sonsActifs = signal(lireSons(this.stockage));

  readonly modeAffichageMot = this.mode.asReadonly();
  readonly vibrations = this.vibrationsActives.asReadonly();
  readonly sons = this.sonsActifs.asReadonly();

  choisirModeAffichageMot(mode: ModeAffichageMot): void {
    this.mode.set(mode);
    enregistrerModeAffichageMot(this.stockage, mode);
  }

  choisirSons(actifs: boolean): void {
    this.sonsActifs.set(actifs);
    enregistrerSons(this.stockage, actifs);
  }

  choisirVibrations(actives: boolean): void {
    this.vibrationsActives.set(actives);
    enregistrerVibrations(this.stockage, actives);
  }
}
