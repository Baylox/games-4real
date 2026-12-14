import { inject, Injectable, signal } from '@angular/core';
import { StockageService } from '../stockage/stockage.service';
import {
  enregistrerModeAffichageMot,
  lireModeAffichageMot,
  type ModeAffichageMot,
} from './affichage-mot';

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly stockage = inject(StockageService);
  private readonly mode = signal<ModeAffichageMot>(lireModeAffichageMot(this.stockage));

  readonly modeAffichageMot = this.mode.asReadonly();

  choisirModeAffichageMot(mode: ModeAffichageMot): void {
    this.mode.set(mode);
    enregistrerModeAffichageMot(this.stockage, mode);
  }
}
