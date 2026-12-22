import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_JOUEURS } from '../../../../core/joueurs/joueurs';
import { creerStockageEnMemoire } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { exempleDePartie, reglesDuJeu } from '../libelles';
import { SessionTaupeStore } from '../session-taupe.store';
import { ConfigurationTaupeComponent } from './configuration-taupe.component';

const SIX = ['Léa', 'Bruno', 'Tom', 'Chloé', 'Emma', 'Farid'];

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationTaupeComponent>;
  readonly racine: HTMLElement;
  readonly store: SessionTaupeStore;
}

async function monter(prenoms: readonly string[]): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: () => 0 },
      SessionTaupeStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationTaupeComponent);
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    store: TestBed.inject(SessionTaupeStore),
  };
}

const places = ({ racine }: Montage): string[] =>
  [...racine.querySelectorAll('select')].map((choix) => choix.value);

const bouton = ({ racine }: Montage, libelle: string): HTMLButtonElement =>
  [...racine.querySelectorAll('button')].find((b) => b.textContent.trim() === libelle)!;

describe('ConfigurationTaupeComponent', () => {
  it('affiche toutes les règles et l’exemple', async () => {
    const { racine } = await monter(SIX);
    const regles = racine.querySelector('[data-testid="regles"]')!.textContent;
    const { but, etapes } = reglesDuJeu();
    for (const texte of [but, ...etapes, ...exempleDePartie().etapes]) {
      expect(regles).toContain(texte);
    }
  });

  it('assoit les quatre premiers et nomme les jurés', async () => {
    const montage = await monter(SIX);
    expect(places(montage)).toEqual(['Léa', 'Tom', 'Bruno', 'Chloé']);
    expect(montage.racine.querySelector('[data-testid="jures"]')!.textContent).toContain(
      'Emma et Farid',
    );
  });

  it('échange les places quand on choisit quelqu’un déjà assis ou au jury', async () => {
    const montage = await monter(SIX);
    const choix = montage.racine.querySelector('select')!;
    choix.value = 'Emma';
    choix.dispatchEvent(new Event('change'));
    await montage.fixture.whenStable();
    expect(places(montage)).toEqual(['Emma', 'Tom', 'Bruno', 'Chloé']);
    expect(montage.racine.querySelector('[data-testid="jures"]')!.textContent).toContain(
      'Léa et Farid',
    );
  });

  it('tire les places au sort', async () => {
    const montage = await monter(SIX);
    bouton(montage, 'Tirer les places au sort').click();
    await montage.fixture.whenStable();
    expect(places(montage)).not.toEqual(['Léa', 'Tom', 'Bruno', 'Chloé']);
    expect(new Set(places(montage)).size).toBe(4);
  });

  it('lance la partie avec le temps choisi, dans l’ordre de jeu', async () => {
    const montage = await monter(SIX.slice(0, 4));
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    expect(montage.racine.querySelector('[data-testid="jures"]')).toBeNull();
    const temps = [...montage.racine.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(temps.map((choix) => choix.checked)).toEqual([false, true, false]);
    temps[2].click();
    await montage.fixture.whenStable();
    bouton(montage, 'Lancer la partie').click();
    expect(montage.store.session()?.configuration).toEqual({
      prenoms: SIX.slice(0, 4),
      minutes: 15,
    });
    expect(naviguer).toHaveBeenCalledWith(['/la-taupe/partie']);
  });

  it('demande des joueurs à trois, et d’en mettre en pause à neuf', async () => {
    const trois = await monter(SIX.slice(0, 3));
    expect(trois.racine.querySelector('[data-testid="joueurs-manquants"]')).not.toBeNull();
    TestBed.resetTestingModule();
    const neuf = await monter([...SIX, 'Gaston', 'Hugo', 'Inès']);
    expect(neuf.racine.querySelector('[role="alert"]')!.textContent).toContain('8 joueurs au plus');
    expect(bouton(neuf, 'Lancer la partie').disabled).toBe(true);
  });
});
