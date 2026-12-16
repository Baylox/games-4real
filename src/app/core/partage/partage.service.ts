import { DOCUMENT, inject, Injectable } from '@angular/core';
import { partagerTexte, type IssueDuPartage } from './partage';

/** Partage un texte avec la feuille de partage de l'appareil ou, à défaut, son presse-papiers. */
@Injectable({ providedIn: 'root' })
export class PartageService {
  private readonly document = inject(DOCUMENT);

  partager(texte: string): Promise<IssueDuPartage> {
    return partagerTexte(this.document.defaultView?.navigator, texte);
  }
}
