import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { CLE_QUESTIONS_POSEES_GRAIN, CLE_SESSION_GRAIN } from '../../session/cles';
import { demarrerSession } from '../../session/session';
import { exempleDePartie, reglesDuJeu } from '../libelles';
import { SessionGrainStore } from '../session-grain.store';
import { ConfigurationGrainComponent } from './configuration-grain.component';

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationGrainComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

async function monter(
  prenoms: readonly string[] = PRENOMS,
  { enPause = [], session = null }: { enPause?: readonly string[]; session?: unknown } = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  stockage.ecrire(CLE_SESSION_GRAIN, session);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      SessionGrainStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationGrainComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return { fixture, racine: fixture.nativeElement as HTMLElement, stockage };
}

const present = (racine: HTMLElement, testId: string): boolean =>
  racine.querySelector(`[data-testid="${testId}"]`) !== null;

const boutonLancer = (racine: HTMLElement): HTMLButtonElement | undefined =>
  Array.from(racine.querySelectorAll('button')).find((b) =>
    b.textContent?.includes('Lancer la partie'),
  );

describe('la configuration du Grain de sable', () => {
  it('affiche les règles et l’exemple', async () => {
    const { racine } = await monter();

    expect(
      Array.from(racine.querySelectorAll('[data-testid="regle"]'), (r) => r.textContent),
    ).toEqual(reglesDuJeu().etapes);
    expect(racine.querySelector('[data-testid="exemple"]')?.textContent).toContain(
      exempleDePartie().etapes[0],
    );
  });

  it('lance la partie avec les joueurs présents, et retient le jeu et ses questions', async () => {
    const { fixture, racine, stockage } = await monter(PRENOMS, { enPause: ['Bruno'] });
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    boutonLancer(racine)?.click();
    await fixture.whenStable();

    const session = TestBed.inject(SessionGrainStore).session();
    expect(session?.configuration.prenoms).toEqual(['Alice', 'Chloé', 'David', 'Emma']);
    expect(naviguer).toHaveBeenCalledWith(['/le-grain-de-sable/partie']);
    expect(lireDernierJeu(stockage)).toBe('le-grain-de-sable');
    expect(stockage.lire(CLE_QUESTIONS_POSEES_GRAIN, [], Array.isArray)).toEqual(
      session?.questions,
    );
  });

  it('demande des joueurs quand il en manque', async () => {
    const { racine } = await monter(PRENOMS.slice(0, 3));

    expect(present(racine, 'joueurs-manquants')).toBe(true);
    expect(boutonLancer(racine)).toBeUndefined();
  });

  it('refuse une tablée trop grande', async () => {
    const { racine } = await monter(Array.from({ length: 11 }, (_, id) => `Joueur ${id}`));

    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('10 joueurs au plus');
    expect(boutonLancer(racine)?.disabled).toBe(true);
  });

  it('propose de reprendre la partie en cours', async () => {
    const questions = Array.from({ length: 15 }, (_, id) => `Question ${id}`);
    const session = demarrerSession({ prenoms: PRENOMS }, questions, [], () => 0);
    const { racine } = await monter(PRENOMS, { session });

    expect(present(racine, 'partie-en-cours')).toBe(true);
  });
});
