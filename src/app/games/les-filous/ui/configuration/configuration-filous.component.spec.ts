import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { creerStockageEnMemoire } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { prenoms } from '../../domaine/aides-test';
import { CLE_REGLAGES_FILOUS, CLE_SESSION_FILOUS } from '../../session/cles';
import { demarrer, partieFinie } from '../../session/aides-test';
import { lireReglages } from '../../session/reglages';
import type { SessionFilous } from '../../session/types';
import { exempleDeManche, reglesDuJeu } from '../libelles';
import { SessionFilousStore } from '../session-filous.store';
import { ConfigurationFilousComponent } from './configuration-filous.component';

interface Appareil {
  readonly inscrits?: readonly string[];
  readonly enPause?: readonly string[];
  readonly session?: SessionFilous;
  readonly reglages?: unknown;
}

async function monter({ inscrits = prenoms(4), enPause = [], session, reglages }: Appareil = {}) {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, inscrits);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_FILOUS, session);
  }
  if (reglages !== undefined) {
    stockage.ecrire(CLE_REGLAGES_FILOUS, reglages);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'les-filous/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      SessionFilousStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationFilousComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return { fixture, stockage, racine: fixture.nativeElement as HTMLElement };
}

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/[ \t\r\n]+/g, ' ').trim() ?? '';

const present = (racine: HTMLElement, testId: string): boolean =>
  racine.querySelector(`[data-testid="${testId}"]`) !== null;

const lancer = (racine: HTMLElement): HTMLButtonElement | undefined =>
  Array.from(racine.querySelectorAll('button')).find(
    (bouton) => propre(bouton.textContent) === 'Lancer la partie',
  );

const objectif = (racine: HTMLElement, points: number): HTMLInputElement =>
  racine.querySelector(`input[name="objectif"][value="${points}"]`) as HTMLInputElement;

describe('ConfigurationFilousComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('affiche toutes les règles et la manche racontée, dans un volet replié', async () => {
    const { racine } = await monter();
    const volet = racine.querySelector<HTMLDetailsElement>('[data-testid="regles"]');

    expect(volet?.open).toBe(false);
    expect(
      Array.from(racine.querySelectorAll('[data-testid="regle"]')).map((r) =>
        propre(r.textContent),
      ),
    ).toEqual(reglesDuJeu().etapes.map(propre));
    expect(propre(volet?.querySelector('[data-testid="regles-but"]')?.textContent)).toBe(
      propre(reglesDuJeu().but),
    );
    expect(racine.querySelectorAll('[data-testid="exemple"] li')).toHaveLength(
      exempleDeManche().etapes.length,
    );
  });

  it('montre les six contrats, chacun avec son nom et son pictogramme', async () => {
    const { racine } = await monter();
    const contrats = Array.from(racine.querySelectorAll('[data-testid="contrat"]'));
    expect(contrats).toHaveLength(6);
    for (const contrat of contrats) {
      expect(contrat.querySelector('svg')).not.toBeNull();
    }
    expect(propre(contrats[0].textContent)).toBe('Le discret Ramasse 0 ou 1 pli.');
  });

  it('lance la partie avec les joueurs présents et l’objectif choisi, et le retient', async () => {
    const { racine, fixture, stockage } = await monter({
      inscrits: prenoms(5),
      enPause: ['Bruno'],
    });
    objectif(racine, 10).click();
    await fixture.whenStable();
    lancer(racine)?.click();
    await fixture.whenStable();

    const session = TestBed.inject(SessionFilousStore).session();
    expect(session?.configuration).toEqual({
      prenoms: prenoms(5).filter((prenom) => prenom !== 'Bruno'),
      objectif: 10,
    });
    expect(TestBed.inject(Router).url).toBe('/les-filous/partie');
    expect(lireReglages(stockage)).toEqual({ objectif: 10 });
    expect(lireDernierJeu(stockage)).toBe('les-filous');
  });

  it('reprend l’objectif retenu', async () => {
    const { racine } = await monter({ reglages: { objectif: 10 } });
    expect(objectif(racine, 10).checked).toBe(true);
  });

  it('demande d’autres joueurs quand il en manque', async () => {
    const { racine } = await monter({ inscrits: prenoms(2) });
    expect(present(racine, 'joueurs-manquants')).toBe(true);
    expect(racine.textContent).toContain('Il faut au moins 3 joueurs');
    expect(lancer(racine)).toBeUndefined();
  });

  it('bloque le lancement au-delà de cinq joueurs, et dit pourquoi', async () => {
    const { racine } = await monter({ inscrits: prenoms(6) });
    expect(lancer(racine)?.disabled).toBe(true);
    expect(propre(racine.querySelector('[role="alert"]')?.textContent)).toBe(
      'Les filous se jouent à 5 joueurs au plus. Mets quelqu’un en pause, ou passez aux Faussaires.',
    );
  });

  it('laisse de côté une partie enregistrée avec les anciennes règles', async () => {
    const ancienne = { ...demarrer(), version: 1 } as unknown as SessionFilous;
    const { racine } = await monter({ session: ancienne, reglages: { objectif: 3 } });
    expect(present(racine, 'partie-en-cours')).toBe(false);
    expect(objectif(racine, 7).checked).toBe(true);
    expect(lancer(racine)?.disabled).toBe(false);
  });

  it('propose de reprendre une partie en cours, pas une partie finie', async () => {
    const enCours = await monter({ session: demarrer() });
    expect(present(enCours.racine, 'partie-en-cours')).toBe(true);
    TestBed.resetTestingModule();
    const finie = await monter({ session: partieFinie() });
    expect(present(finie.racine, 'partie-en-cours')).toBe(false);
  });
});
