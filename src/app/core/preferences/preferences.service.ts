import { inject, Injectable, signal } from '@angular/core';
import { StockageService } from '../stockage/stockage.service';
import {
  enregistrerModeAffichageMot,
  lireModeAffichageMot,
  type ModeAffichageMot,
} from './affichage-mot';
import { enregistrerVibrations, lireVibrations } from './vibrations';

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly stockage = inject(StockageService);
  private readonly mode = signal<ModeAffichageMot>(lireModeAffichageMot(this.stockage));

  private readonly vibrationsActives = signal(lireVibrations(this.stockage));

  readonly modeAffichageMot = this.mode.asReadonly();
  readonly vibrations = this.vibrationsActives.asReadonly();

  choisirModeAffichageMot(mode: ModeAffichageMot): void {
    this.mode.set(mode);
    enregistrerModeAffichageMot(this.stockage, mode);
  }

  choisirVibrations(actives: boolean): void {
    this.vibrationsActives.set(actives);
    enregistrerVibrations(this.stockage, actives);
  }
}
