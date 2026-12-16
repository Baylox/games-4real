import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../core/joueurs/joueurs';
import { creerStockageEnMemoire } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';
import { AccueilComponent } from './accueil.component';

const TEXTE_ATTENDU = [
  'Le classement de la soirée',
  '1. Alice\u00a0: 6 points',
  '2. Bruno\u00a0: 2 points',
  '2. Chloé\u00a0: 2 points',
].join('\n');

type Capacite = 'share' | 'clipboard';

describe('AccueilComponent, partage du classement', () => {
  let fixture: ComponentFixture<AccueilComponent>;
  let racine: HTMLElement;

  function equiperLeNavigateur(capacite: Capacite, valeur: unknown): void {
    Object.defineProperty(navigator, capacite, { configurable: true, value: valeur });
  }

  afterEach(() => {
    for (const capacite of ['share', 'clipboard'] as const) {
      Reflect.deleteProperty(navigator, capacite);
    }
  });

  async function afficherAccueil(scores: readonly { prenom: string; points: number }[]) {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire('scores', scores);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    fixture = TestBed.createComponent(AccueilComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const afficherAccueilAvecScores = (): Promise<void> =>
    afficherAccueil([
      { prenom: 'Bruno', points: 2 },
      { prenom: 'Alice', points: 6 },
      { prenom: 'Chloé', points: 2 },
    ]);

  const boutonPartager = (): HTMLButtonElement | undefined =>
    Array.from(racine.querySelectorAll('button')).find(
      (bouton) => bouton.textContent?.trim() === 'Partager le classement',
    );

  const messagePartage = (): HTMLElement | null =>
    racine.querySelector<HTMLElement>('[data-testid="message-partage"]');

  async function partager(): Promise<void> {
    const bouton = boutonPartager();
    if (!bouton) {
      throw new Error('Bouton « Partager le classement » introuvable');
    }
    bouton.click();
    // Laisse le partage, asynchrone, aller à son terme avant de relire l'écran.
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  it('ne propose pas de partager tant qu’il n’y a pas de classement', async () => {
    await afficherAccueil([]);

    expect(boutonPartager()).toBeUndefined();
  });

  it('ouvre la feuille de partage avec le texte du classement, sans message de copie', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn().mockResolvedValue(undefined);
    equiperLeNavigateur('share', share);
    equiperLeNavigateur('clipboard', { writeText });
    await afficherAccueilAvecScores();

    await partager();

    expect(share).toHaveBeenCalledExactlyOnceWith({ text: TEXTE_ATTENDU });
    expect(writeText).not.toHaveBeenCalled();
    expect(messagePartage()?.textContent?.trim()).toBe('');
  });

  it('copie le classement et le confirme aux lecteurs d’écran quand l’appareil ne sait pas partager', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    equiperLeNavigateur('clipboard', { writeText });
    await afficherAccueilAvecScores();
    expect(messagePartage()?.getAttribute('role')).toBe('status');
    expect(messagePartage()?.textContent?.trim()).toBe('');

    await partager();

    expect(writeText).toHaveBeenCalledExactlyOnceWith(TEXTE_ATTENDU);
    expect(messagePartage()?.textContent?.trim()).toBe('Classement copié');
  });

  it('n’affiche rien quand le joueur annule le partage', async () => {
    const annulation = Object.assign(new Error('Partage annulé'), { name: 'AbortError' });
    equiperLeNavigateur('share', vi.fn().mockRejectedValue(annulation));
    const writeText = vi.fn().mockResolvedValue(undefined);
    equiperLeNavigateur('clipboard', { writeText });
    await afficherAccueilAvecScores();

    await partager();

    expect(writeText).not.toHaveBeenCalled();
    expect(messagePartage()?.textContent?.trim()).toBe('');
    expect(racine.textContent).not.toContain('Erreur');
  });

  it('efface « Classement copié » quand un nouveau partage passe par la feuille de partage', async () => {
    equiperLeNavigateur('clipboard', { writeText: vi.fn().mockResolvedValue(undefined) });
    await afficherAccueilAvecScores();
    await partager();
    expect(messagePartage()?.textContent?.trim()).toBe('Classement copié');

    equiperLeNavigateur('share', vi.fn().mockResolvedValue(undefined));
    await partager();

    expect(messagePartage()?.textContent?.trim()).toBe('');
  });

  it('ne casse rien quand ni le partage ni le presse-papiers ne sont disponibles', async () => {
    await afficherAccueilAvecScores();

    await partager();

    expect(messagePartage()?.textContent?.trim()).toBe('');
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(3);
  });
});

async function monterTablee(
  prenoms: readonly string[],
  enPause: readonly string[],
): Promise<string> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
  });
  const fixture = TestBed.createComponent(AccueilComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const tablee = (fixture.nativeElement as HTMLElement).querySelector('app-tablee');
  return tablee?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

describe('AccueilComponent, joueurs en pause', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('montre toute la tablée, joueurs en pause compris et signalés', async () => {
    const tablee = await monterTablee(['Alice', 'Bruno', 'Chloé', 'David'], ['Chloé']);

    expect(tablee).toBe('3 joueurs : Alice, Bruno, Chloé (en pause) et David');
  });

  it('garde la tablée affichée quand tout le monde est en pause', async () => {
    const tablee = await monterTablee(['Alice'], ['Alice']);

    expect(tablee).toBe('0 joueur : Alice (en pause)');
  });
});
