import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { ALEA } from '../../core/alea.token';
import { CLE_DERNIER_JEU } from '../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../core/joueurs/joueurs';
import { creerStockageEnMemoire, type Stockage } from '../../core/stockage/stockage';
import { StockageService } from '../../core/stockage/stockage.service';
import { AccueilComponent } from '../accueil.component';
import { CLE_MATERIEL, lireMateriel } from './choix';

const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

afterEach(() => {
  TestBed.resetTestingModule();
});

async function ouvrirLAccueil(donnees: Readonly<Record<string, unknown>>) {
  const stockage: Stockage = creerStockageEnMemoire();
  for (const [cle, valeur] of Object.entries(donnees)) {
    stockage.ecrire(cle, valeur);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: () => 0 },
    ],
  });
  const fixture = TestBed.createComponent(AccueilComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const racine = fixture.nativeElement as HTMLElement;
  const element = <E extends HTMLElement>(id: string): E | null =>
    racine.querySelector<E>(`[data-testid="${id}"]`);
  const toucher = async (id: string): Promise<void> => {
    element(id)?.click();
    await fixture.whenStable();
  };
  return {
    stockage,
    racine,
    element,
    toucher,
    titre: () => element('jeu-propose-titre')?.textContent?.trim(),
    lien: () => element('jeu-propose-lien')?.getAttribute('href'),
  };
}

describe('AccueilComponent, « On joue à quoi ? »', () => {
  it('reste replié tant qu’on ne le demande pas', async () => {
    const { element, toucher } = await ouvrirLAccueil({ [CLE_JOUEURS]: CINQ });

    expect(element('on-joue-a-quoi')?.textContent?.trim()).toBe('On joue à quoi\u00a0?');
    expect(element('on-joue-a-quoi')?.getAttribute('aria-expanded')).toBe('false');
    expect(element('choix')).toBeNull();

    await toucher('on-joue-a-quoi');
    expect(element('on-joue-a-quoi')?.getAttribute('aria-expanded')).toBe('true');
    expect(element('choix')).not.toBeNull();

    await toucher('on-joue-a-quoi');
    expect(element('choix')).toBeNull();
  });

  it('propose un seul jeu, avec son dessin, son accroche et un lien pour y aller', async () => {
    const { element, toucher, titre, lien } = await ouvrirLAccueil({ [CLE_JOUEURS]: CINQ });
    await toucher('on-joue-a-quoi');

    expect(titre()).toBe('L’intrus');
    expect(element('choix')?.querySelectorAll('app-icone-jeu svg > *').length).toBeGreaterThan(0);
    expect(element('choix')?.textContent).toContain('Tout le monde a le même mot, sauf l’intrus.');
    expect(element('jeu-propose-lien')?.textContent?.trim()).toBe('Jouer à L’intrus');
    expect(lien()).toBe('/intrus');
  });

  it('change de jeu avec « Un autre », sans revenir sur le dernier joué', async () => {
    const { toucher, titre } = await ouvrirLAccueil({
      [CLE_JOUEURS]: CINQ,
      [CLE_DERNIER_JEU]: 'intrus',
    });
    await toucher('on-joue-a-quoi');
    const premier = titre();
    await toucher('un-autre');

    expect(premier).toBe('La bombe');
    expect(titre()).toBe('Les faussaires');
  });

  it('propose les jeux du matériel coché, et le retient sur l’appareil', async () => {
    const { element, toucher, titre, stockage } = await ouvrirLAccueil({
      [CLE_JOUEURS]: ['Alice', 'Bruno'],
    });
    await toucher('on-joue-a-quoi');
    expect(titre()).toBeUndefined();
    expect(element('un-autre')).toBeNull();
    expect(element('aucun-jeu')?.textContent?.trim()).toBe('À 2 joueurs, il faut un échiquier.');

    await toucher('materiel-echiquier');
    expect(titre()).toBe('Échec et paire');
    expect(lireMateriel(stockage)).toEqual(['echiquier']);

    await toucher('materiel-echiquier');
    expect(titre()).toBeUndefined();
    expect(lireMateriel(stockage)).toEqual([]);
  });

  it('retrouve le matériel coché la fois d’avant', async () => {
    const { element, toucher } = await ouvrirLAccueil({
      [CLE_JOUEURS]: CINQ,
      [CLE_MATERIEL]: ['cartes'],
    });
    await toucher('on-joue-a-quoi');

    expect(element<HTMLInputElement>('materiel-cartes')?.checked).toBe(true);
    expect(element<HTMLInputElement>('materiel-echiquier')?.checked).toBe(false);
  });

  it('ne compte pas les joueurs en pause, et le dit s’il ne reste personne', async () => {
    const { element, toucher } = await ouvrirLAccueil({
      [CLE_JOUEURS]: ['Alice'],
      [CLE_JOUEURS_EN_PAUSE]: ['Alice'],
    });
    await toucher('on-joue-a-quoi');

    expect(element('aucun-jeu')?.textContent?.trim()).toBe('Tout le monde est en pause.');
  });

  it('laisse la place à « Ajouter des joueurs » tant que personne n’est inscrit', async () => {
    const { element, racine } = await ouvrirLAccueil({});

    expect(element('on-joue-a-quoi')).toBeNull();
    expect(racine.textContent).toContain('Personne pour l’instant.');
  });
});
