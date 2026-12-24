import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { prenoms } from '../../domaine/aides-test';
import { CLE_SESSION_NUIT } from '../../session/cles';
import { BRUNO, CHLOE, DAVID, demarrer, finir } from '../../session/aides-test';
import type { SessionNuit } from '../../session/types';
import { exempleDePartie, reglesDuJeu } from '../libelles';
import { SessionNuitStore } from '../session-nuit.store';
import { ConfigurationNuitComponent } from './configuration-nuit.component';

interface Appareil {
  readonly inscrits?: readonly string[];
  readonly enPause?: readonly string[];
  readonly session?: SessionNuit;
}

async function monter({ inscrits = prenoms(5), enPause = [], session }: Appareil = {}) {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, inscrits);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_NUIT, session);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'ne-quittez-pas/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: SonService, useValue: { disponible: true, jouer: () => undefined } },
      { provide: VibrationService, useValue: { disponible: true, vibrer: () => undefined } },
      SessionNuitStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationNuitComponent);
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

describe('ConfigurationNuitComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('affiche les règles dans un volet replié', async () => {
    const { racine } = await monter();
    const volet = racine.querySelector<HTMLDetailsElement>('[data-testid="regles"]');

    expect(volet?.open).toBe(false);
    expect(
      Array.from(racine.querySelectorAll('[data-testid="regle"]')).map((r) =>
        propre(r.textContent),
      ),
    ).toEqual(reglesDuJeu().etapes.map(propre));
  });

  it('montre la partie en exemple sans avoir à déplier les règles', async () => {
    const { racine } = await monter();
    const exemple = racine.querySelector<HTMLDetailsElement>('[data-testid="exemple"]');

    expect(exemple?.closest('[data-testid="regles"]')).toBeNull();
    expect(exemple?.open).toBe(false);
    expect(exemple?.querySelectorAll('li')).toHaveLength(exempleDePartie().etapes.length);
  });

  it('lance la partie avec les joueurs présents', async () => {
    const { racine, fixture, stockage } = await monter({
      inscrits: prenoms(7),
      enPause: ['Bruno'],
    });
    lancer(racine)?.click();
    await fixture.whenStable();

    const session = TestBed.inject(SessionNuitStore).session();
    expect(session?.configuration).toEqual({
      prenoms: prenoms(7).filter((prenom) => prenom !== 'Bruno'),
    });
    expect(TestBed.inject(Router).url).toBe('/ne-quittez-pas/partie');
    expect(lireDernierJeu(stockage)).toBe('ne-quittez-pas');
  });

  it('demande d’autres joueurs quand il en manque', async () => {
    const { racine } = await monter({ inscrits: prenoms(3) });
    expect(present(racine, 'joueurs-manquants')).toBe(true);
    expect(racine.textContent).toContain('Il faut au moins 4 joueurs');
    expect(lancer(racine)).toBeUndefined();
  });

  it('bloque le lancement au-delà de huit joueurs, et dit pourquoi', async () => {
    const { racine } = await monter({ inscrits: prenoms(9) });
    expect(lancer(racine)?.disabled).toBe(true);
    expect(propre(racine.querySelector('[role="alert"]')?.textContent)).toBe(
      'Ne quittez pas se joue à 8 joueurs au plus. Mets les autres en pause.',
    );
  });

  it('propose de reprendre une partie en cours, pas une partie finie', async () => {
    const enCours = await monter({ session: demarrer() });
    expect(present(enCours.racine, 'partie-en-cours')).toBe(true);
    TestBed.resetTestingModule();
    const finie = await monter({ session: finir([BRUNO, CHLOE, DAVID], [BRUNO]) });
    expect(present(finie.racine, 'partie-en-cours')).toBe(false);
  });
});
