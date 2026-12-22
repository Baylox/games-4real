import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { AppComponent } from '../app.component';
import {
  CLE_FORT_CONTRASTE,
  CLE_GRAND_TEXTE,
  CLE_LECTURE_FACILE,
} from '../core/preferences/confort-lecture';
import { creerStockageEnMemoire, type Stockage } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';
import { AccueilComponent } from './accueil.component';

const estBooleen = (valeur: unknown): valeur is boolean => typeof valeur === 'boolean';

describe('AccueilComponent, confort de lecture', () => {
  let fixture: ComponentFixture<AccueilComponent>;
  let racine: HTMLElement;
  let stockage: Stockage;
  const page = document.documentElement;

  /** Fait répondre le système à « prefers-contrast: more », comme un téléphone réglé en contraste élevé. */
  function reglerLeSysteme(contrasteEleve: boolean): void {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (requete: string) => ({
        matches: contrasteEleve && requete === '(prefers-contrast: more)',
        media: requete,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
  }

  afterEach(() => {
    Reflect.deleteProperty(window, 'matchMedia');
    page.removeAttribute('data-grand-texte');
    page.removeAttribute('data-contraste');
    page.removeAttribute('data-lecture-facile');
  });

  async function afficherAccueil(reglages: Readonly<Record<string, unknown>> = {}): Promise<void> {
    stockage = creerStockageEnMemoire();
    for (const [cle, valeur] of Object.entries(reglages)) {
      stockage.ecrire(cle, valeur);
    }
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    fixture = TestBed.createComponent(AccueilComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const volet = (): HTMLDetailsElement => {
    const trouve = racine.querySelector<HTMLDetailsElement>('[data-testid="volet-confort"]');
    if (trouve === null) {
      throw new Error('Volet « Confort de lecture » introuvable');
    }
    return trouve;
  };

  const resume = (): string =>
    racine.querySelector('[data-testid="resume-confort"]')?.textContent?.trim() ?? '';

  function bascule(libelle: string): HTMLInputElement {
    const etiquette = Array.from(volet().querySelectorAll('label')).find((candidate) =>
      candidate.textContent?.trim().startsWith(libelle),
    );
    const champ = etiquette?.querySelector<HTMLInputElement>('input[role="switch"]');
    if (!champ) {
      throw new Error(`Bascule « ${libelle} » introuvable`);
    }
    return champ;
  }

  async function basculer(libelle: string): Promise<void> {
    volet().open = true;
    bascule(libelle).click();
    await fixture.whenStable();
  }

  const enregistre = (cle: string): boolean | null =>
    stockage.lire<boolean | null>(cle, null, estBooleen);

  it('range les trois bascules, éteintes, dans un volet replié', async () => {
    await afficherAccueil();

    expect(volet().open).toBe(false);
    expect(volet().querySelector('summary')?.textContent).toContain('Confort de lecture');
    expect(resume()).toBe('Affichage habituel');
    expect(bascule('Grand texte').checked).toBe(false);
    expect(bascule('Fort contraste').checked).toBe(false);
    expect(bascule('Lecture facile').checked).toBe(false);
    expect(page.hasAttribute('data-grand-texte')).toBe(false);
    expect(page.hasAttribute('data-lecture-facile')).toBe(false);
    expect(page.hasAttribute('data-contraste')).toBe(false);
  });

  it('applique le grand texte à toute la page dès l’activation et le mémorise', async () => {
    await afficherAccueil();

    await basculer('Grand texte');

    expect(page.getAttribute('data-grand-texte')).toBe('oui');
    expect(enregistre(CLE_GRAND_TEXTE)).toBe(true);
    expect(resume()).toBe('Grand texte');

    await basculer('Grand texte');

    expect(page.hasAttribute('data-grand-texte')).toBe(false);
    expect(enregistre(CLE_GRAND_TEXTE)).toBe(false);
  });

  it('applique le fort contraste à toute la page dès l’activation et le mémorise', async () => {
    await afficherAccueil();

    await basculer('Fort contraste');

    expect(page.getAttribute('data-contraste')).toBe('fort');
    expect(enregistre(CLE_FORT_CONTRASTE)).toBe(true);
    expect(resume()).toBe('Fort contraste');
  });

  it('applique « Lecture facile » à toute la page, seule ou avec le grand texte, et la mémorise', async () => {
    await afficherAccueil();

    await basculer('Lecture facile');
    expect(page.getAttribute('data-lecture-facile')).toBe('oui');
    expect(page.hasAttribute('data-grand-texte')).toBe(false);
    expect(enregistre(CLE_LECTURE_FACILE)).toBe(true);
    expect(resume()).toBe('Lecture facile');

    await basculer('Grand texte');
    expect(page.getAttribute('data-lecture-facile')).toBe('oui');
    expect(resume()).toBe('Grand texte et lecture facile');

    await basculer('Lecture facile');
    expect(page.hasAttribute('data-lecture-facile')).toBe(false);
    expect(enregistre(CLE_LECTURE_FACILE)).toBe(false);
  });

  it('retrouve les deux réglages après un rechargement', async () => {
    await afficherAccueil({ [CLE_GRAND_TEXTE]: true, [CLE_FORT_CONTRASTE]: true });

    expect(bascule('Grand texte').checked).toBe(true);
    expect(bascule('Fort contraste').checked).toBe(true);
    expect(page.getAttribute('data-grand-texte')).toBe('oui');
    expect(page.getAttribute('data-contraste')).toBe('fort');
    expect(resume()).toBe('Grand texte et fort contraste');
  });

  it('suit le contraste élevé du système tant que le joueur n’a rien choisi', async () => {
    reglerLeSysteme(true);
    await afficherAccueil();

    expect(bascule('Fort contraste').checked).toBe(true);
    expect(page.getAttribute('data-contraste')).toBe('fort');
    expect(enregistre(CLE_FORT_CONTRASTE)).toBeNull();
  });

  it('laisse le joueur éteindre le fort contraste malgré le système', async () => {
    reglerLeSysteme(true);
    await afficherAccueil();

    await basculer('Fort contraste');

    expect(bascule('Fort contraste').checked).toBe(false);
    expect(page.hasAttribute('data-contraste')).toBe(false);
    expect(enregistre(CLE_FORT_CONTRASTE)).toBe(false);
  });

  it('garde le refus du joueur après un rechargement, système en contraste élevé', async () => {
    reglerLeSysteme(true);
    await afficherAccueil({ [CLE_FORT_CONTRASTE]: false });

    expect(bascule('Fort contraste').checked).toBe(false);
    expect(page.hasAttribute('data-contraste')).toBe(false);
  });
});

describe('AppComponent, confort de lecture', () => {
  const page = document.documentElement;

  afterEach(() => {
    page.removeAttribute('data-grand-texte');
    page.removeAttribute('data-contraste');
    page.removeAttribute('data-lecture-facile');
  });

  it('applique les réglages mémorisés dès l’ouverture du site, quel que soit l’écran', async () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_GRAND_TEXTE, true);
    stockage.ecrire(CLE_FORT_CONTRASTE, true);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();

    expect(page.getAttribute('data-grand-texte')).toBe('oui');
    expect(page.getAttribute('data-contraste')).toBe('fort');
  });
});
