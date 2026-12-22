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
import { CLE_REGLAGES_FAUSSAIRES, CLE_SESSION_FAUSSAIRES } from '../../session/cles';
import { demarrer, jouer } from '../../session/aides-test';
import { lireReglages } from '../../session/reglages';
import type { SessionFaussaires } from '../../session/types';
import { exempleDePartie, reglesDuJeu } from '../libelles';
import { SessionFaussairesStore } from '../session-faussaires.store';
import { ConfigurationFaussairesComponent } from './configuration-faussaires.component';

interface Appareil {
  readonly inscrits?: readonly string[];
  readonly enPause?: readonly string[];
  readonly session?: SessionFaussaires;
  readonly reglages?: unknown;
}

async function monter({ inscrits = prenoms(6), enPause = [], session, reglages }: Appareil = {}) {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, inscrits);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_FAUSSAIRES, session);
  }
  if (reglages !== undefined) {
    stockage.ecrire(CLE_REGLAGES_FAUSSAIRES, reglages);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'les-faussaires/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: SonService, useValue: { disponible: true, jouer: () => undefined } },
      { provide: VibrationService, useValue: { disponible: true, vibrer: () => undefined } },
      SessionFaussairesStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationFaussairesComponent);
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

const duree = (racine: HTMLElement, minutes: number): HTMLInputElement =>
  racine.querySelector(`input[name="duree-du-debat"][value="${minutes}"]`) as HTMLInputElement;

describe('ConfigurationFaussairesComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('affiche toutes les règles et la partie racontée, dans un volet replié', async () => {
    const { racine } = await monter();
    const volet = racine.querySelector<HTMLDetailsElement>('[data-testid="regles"]');

    expect(volet?.open).toBe(false);
    expect(
      Array.from(racine.querySelectorAll('[data-testid="regle"]')).map((r) =>
        propre(r.textContent),
      ),
    ).toEqual(reglesDuJeu(6).etapes.map(propre));
    expect(racine.querySelectorAll('[data-testid="exemple"] li')).toHaveLength(
      exempleDePartie(6).etapes.length,
    );
  });

  it('n’affiche que les règles de la table présente, joueurs en pause non comptés', async () => {
    const regles = (racine: HTMLElement) =>
      Array.from(racine.querySelectorAll('[data-testid="regle"]')).map((r) =>
        propre(r.textContent),
      );
    const a5 = await monter({ inscrits: prenoms(6), enPause: ['Bruno'] });
    expect(regles(a5.racine)).toEqual(reglesDuJeu(5).etapes.map(propre));
    expect(a5.racine.textContent).toContain('Mais deux faussaires en truquent.');
    expect(a5.racine.textContent).toContain('Compte un quart d’heure');
    expect(duree(a5.racine, 3).checked).toBe(true);
    TestBed.resetTestingModule();

    const a4 = await monter({ inscrits: prenoms(4) });
    expect(regles(a4.racine)).toEqual(reglesDuJeu(4).etapes.map(propre));
    expect(a4.racine.textContent).toContain('Mais un faussaire en truque.');
    expect(a4.racine.textContent).not.toContain('eux faussaires');
    expect(lancer(a4.racine)?.disabled).toBe(false);
  });

  it('lance la partie avec les joueurs présents et la durée choisie, et les retient', async () => {
    const { racine, fixture, stockage } = await monter({
      inscrits: prenoms(7),
      enPause: ['Bruno'],
    });
    duree(racine, 5).click();
    await fixture.whenStable();
    lancer(racine)?.click();
    await fixture.whenStable();

    const session = TestBed.inject(SessionFaussairesStore).session();
    expect(session?.configuration).toEqual({
      prenoms: prenoms(7).filter((prenom) => prenom !== 'Bruno'),
      discussion: 5,
    });
    expect(TestBed.inject(Router).url).toBe('/les-faussaires/partie');
    expect(lireReglages(stockage, 6)).toEqual({ discussion: 5 });
    expect(lireDernierJeu(stockage)).toBe('les-faussaires');
  });

  it('reprend la durée retenue', async () => {
    const { racine } = await monter({ reglages: { discussion: 3 } });
    expect(duree(racine, 3).checked).toBe(true);
  });

  it('demande d’autres joueurs quand il en manque', async () => {
    const { racine } = await monter({ inscrits: prenoms(3) });
    expect(present(racine, 'joueurs-manquants')).toBe(true);
    expect(racine.textContent).toContain('Il faut au moins 4 joueurs');
    expect(lancer(racine)).toBeUndefined();
  });

  it('bloque le lancement au-delà de dix joueurs, et dit pourquoi', async () => {
    const { racine } = await monter({ inscrits: prenoms(11) });
    expect(lancer(racine)?.disabled).toBe(true);
    expect(propre(racine.querySelector('[role="alert"]')?.textContent)).toBe(
      'Les faussaires se jouent à 10 joueurs au plus.',
    );
  });

  it('propose de reprendre une partie en cours, pas une partie finie', async () => {
    const enCours = await monter({ session: demarrer() });
    expect(present(enCours.racine, 'partie-en-cours')).toBe(true);
    TestBed.resetTestingModule();
    const finie = await monter({ session: jouer([0, 2]) });
    expect(present(finie.racine, 'partie-en-cours')).toBe(false);
  });
});
