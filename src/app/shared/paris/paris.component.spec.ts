import { Component, inject, Injectable } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../core/joueurs/joueurs';
import { creerStockageEnMemoire, type Stockage } from '../../core/stockage/stockage';
import { StockageService } from '../../core/stockage/stockage.service';
import { BilanDesParisComponent } from './bilan-des-paris.component';
import { OptionParisComponent } from './option-paris.component';
import { creerParisDuJeu } from './paris-du-jeu';
import { PriseDeParisComponent } from './prise-de-paris.component';

const DUEL = ['Léa', 'Bruno'];

/** Un jeu d'échecs réduit à ses paris. */
@Injectable()
class JeuDEssai {
  readonly paris = creerParisDuJeu('essai', DUEL);
}

@Component({
  selector: 'app-essai-paris',
  imports: [BilanDesParisComponent, OptionParisComponent, PriseDeParisComponent],
  template: `
    <app-option-paris />
    @if (jeu.paris.enCours()) {
      <app-prise-de-paris [paris]="jeu.paris" />
    } @else {
      <app-bilan-des-paris [paris]="jeu.paris" gagnant="Léa" fin="mat" />
    }
  `,
})
class EssaiParisComponent {
  readonly jeu = inject(JeuDEssai);
}

interface Montage {
  readonly fixture: ComponentFixture<EssaiParisComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

async function monter(
  presents: readonly string[],
  stockage = creerStockageEnMemoire(),
): Promise<Montage> {
  stockage.ecrire(CLE_JOUEURS, presents);
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [JeuDEssai, { provide: StockageService, useValue: stockage }],
  });
  const fixture = TestBed.createComponent(EssaiParisComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return { fixture, racine: fixture.nativeElement as HTMLElement, stockage };
}

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/[\s\u00a0]+/g, ' ').trim() ?? '';

const lire = (racine: HTMLElement, testId: string): string =>
  propre(racine.querySelector(`[data-testid="${testId}"]`)?.textContent);

async function toucher({ fixture, racine }: Montage, libelle: string): Promise<void> {
  const cible = Array.from(racine.querySelectorAll<HTMLElement>('button, label')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
  if (cible === undefined) {
    throw new Error(`« ${libelle} » introuvable`);
  }
  cible.click();
  await fixture.whenStable();
}

async function parier(montage: Montage, choix: readonly string[]): Promise<void> {
  await toucher(montage, 'C’est moi');
  for (const libelle of choix) {
    await toucher(montage, libelle);
  }
  await toucher(montage, 'C’est parié');
}

async function ouvrir(montage: Montage): Promise<void> {
  montage.fixture.componentInstance.jeu.paris.ouvrir(DUEL, ['mat', 'nulle']);
  await montage.fixture.whenStable();
}

const TABLE = ['Bruno', 'Léa', 'Tom', 'Emma'];

describe('le pari de la table', () => {
  it('se propose à trois présents, coché, et le téléphone retient le choix', async () => {
    const montage = await monter(['Bruno', 'Léa', 'Tom']);
    const case_ = montage.racine.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(case_?.checked).toBe(true);
    case_?.click();
    await ouvrir(montage);
    expect(montage.racine.querySelector('app-prise-de-paris')).toBeNull();

    const ensuite = await monter(['Bruno', 'Léa', 'Tom'], montage.stockage);
    expect(ensuite.racine.querySelector<HTMLInputElement>('input')?.checked).toBe(false);
  });

  it('à deux présents, un troisième en pause compris, rien ne change', async () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS_EN_PAUSE, ['Tom']);
    const montage = await monter(['Bruno', 'Léa', 'Tom'], stockage);
    await ouvrir(montage);
    expect(montage.racine.querySelector('input')).toBeNull();
    expect(propre(montage.racine.textContent)).toBe('');
  });

  it('chacun parie en secret, puis la table répond et les paris se dévoilent', async () => {
    const montage = await monter(TABLE);
    const { racine } = montage;
    await ouvrir(montage);
    expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Tom');
    await toucher(montage, 'C’est moi');
    const valider = Array.from(racine.querySelectorAll('button')).at(-1);
    expect(valider?.disabled).toBe(true);
    await toucher(montage, 'Léa');
    await toucher(montage, 'Léa (blancs)');
    expect(valider?.disabled).toBe(true);
    await toucher(montage, 'Mat ou abandon');
    await toucher(montage, 'C’est parié');

    // Emma ne voit rien des paris de Tom, et repart de zéro.
    expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Emma');
    expect(propre(racine.textContent)).not.toContain('blancs');
    await toucher(montage, 'C’est moi');
    expect(racine.querySelectorAll('input[type="radio"]:checked')).toHaveLength(0);
    for (const libelle of ['Bruno', 'Bruno (noirs)', 'Nulle', 'C’est parié']) {
      await toucher(montage, libelle);
    }

    // Rien ne se dévoile avant la réponse de la table.
    expect(racine.querySelector('[data-testid="parieur"]')).toBeNull();
    await toucher(montage, 'Léa (blancs)');
    expect(lire(racine, 'meilleur-flair')).toBe('Meilleur flair : Tom');
    expect(lire(racine, 'defi')).toBe('Tom peut défier Léa.');
    expect(racine.querySelectorAll('[data-testid="parieur"]')).toHaveLength(2);
    expect(lire(racine, 'parieur')).toContain('3 paris justes');

    // Une réponse touchée par erreur se corrige.
    await toucher(montage, 'Corriger la réponse');
    await toucher(montage, 'Bruno (noirs)');
    expect(lire(racine, 'parieur')).toContain('2 paris justes');
  });

  it('se reprend après un rechargement au même parieur, téléphone caché', async () => {
    const montage = await monter(TABLE);
    await ouvrir(montage);
    await parier(montage, ['Léa', 'Léa (blancs)', 'Nulle']);
    await toucher(montage, 'C’est moi');
    const { racine } = await monter(TABLE, montage.stockage);
    expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Emma');
    expect(racine.querySelector('input[type="radio"]')).toBeNull();
  });

  it('se clôt sans attendre tout le monde ; sans aucun pari, la fin n’en parle pas', async () => {
    const montage = await monter(TABLE);
    await ouvrir(montage);
    await toucher(montage, 'Clore les paris et jouer');
    expect(montage.racine.querySelector('app-prise-de-paris')).toBeNull();
    expect(propre(montage.racine.querySelector('app-bilan-des-paris')?.textContent)).toBe('');
  });

  it('oublie des paris abîmés, ou ceux d’un autre duel', async () => {
    const montage = await monter(TABLE);
    await ouvrir(montage);
    const { stockage } = montage;
    const relire = (duellistes: readonly string[]) => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [{ provide: StockageService, useValue: stockage }],
      });
      return TestBed.runInInjectionContext(() => creerParisDuJeu('essai', duellistes).enCours());
    };
    expect(relire(DUEL)).toBe(true);
    expect(relire(['Tom', 'Bruno'])).toBe(false);
    stockage.ecrire('essai:paris', { version: 1, paris: 'rien' });
    expect(relire(DUEL)).toBe(false);
  });
});
