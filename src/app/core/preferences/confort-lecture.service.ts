import { computed, DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import { StockageService } from '../stockage/stockage.service';
import {
  attributsDeConfort,
  enregistrerChoixFortContraste,
  enregistrerGrandTexte,
  enregistrerLectureFacile,
  fortContrasteEffectif,
  lireChoixFortContraste,
  lireGrandTexte,
  lireLectureFacile,
  REQUETE_CONTRASTE_ELEVE,
  type ConfortDeLecture,
} from './confort-lecture';

/** Grand texte, fort contraste et lecture facile : mémorisés, et reportés en attributs sur `<html>`. */
@Injectable({ providedIn: 'root' })
export class ConfortLectureService {
  private readonly stockage = inject(StockageService);
  private readonly document = inject(DOCUMENT);
  private readonly texteAgrandi = signal(lireGrandTexte(this.stockage));
  private readonly choixFortContraste = signal(lireChoixFortContraste(this.stockage));
  private readonly contrasteDuSysteme = signal(false);
  private readonly texteFacile = signal(lireLectureFacile(this.stockage));

  readonly grandTexte = this.texteAgrandi.asReadonly();
  readonly lectureFacile = this.texteFacile.asReadonly();
  readonly fortContraste = computed(() =>
    fortContrasteEffectif(this.choixFortContraste(), this.contrasteDuSysteme()),
  );
  readonly confort = computed<ConfortDeLecture>(() => ({
    grandTexte: this.grandTexte(),
    fortContraste: this.fortContraste(),
    lectureFacile: this.lectureFacile(),
  }));

  constructor() {
    this.suivreLeSysteme();
    effect(() => {
      const page = this.document.documentElement;
      for (const [nom, valeur] of Object.entries(attributsDeConfort(this.confort()))) {
        if (valeur === null) {
          page.removeAttribute(nom);
        } else {
          page.setAttribute(nom, valeur);
        }
      }
    });
  }

  reglerGrandTexte(actif: boolean): void {
    this.texteAgrandi.set(actif);
    enregistrerGrandTexte(this.stockage, actif);
  }

  reglerFortContraste(actif: boolean): void {
    this.choixFortContraste.set(actif);
    enregistrerChoixFortContraste(this.stockage, actif);
  }

  reglerLectureFacile(actif: boolean): void {
    this.texteFacile.set(actif);
    enregistrerLectureFacile(this.stockage, actif);
  }

  private suivreLeSysteme(): void {
    const fenetre = this.document.defaultView;
    if (fenetre === null || typeof fenetre.matchMedia !== 'function') {
      return;
    }
    const requete = fenetre.matchMedia(REQUETE_CONTRASTE_ELEVE);
    this.contrasteDuSysteme.set(requete.matches);
    requete.addEventListener('change', (evenement) =>
      this.contrasteDuSysteme.set(evenement.matches),
    );
  }
}
