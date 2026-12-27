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
import {
  CLE_ALIBIS_FAMILLE_COMPLICES,
  CLE_REGLAGES_COMPLICES,
  CLE_SESSION_COMPLICES,
} from '../../session/cles';
import { lireReglages } from '../../session/configuration-retenue';
import { ALIBIS } from '../../session/donnees';
import { AlibisFamilleService } from '../alibis-famille.service';
import { demarrer, jouer, JUSTE } from '../../session/aides-test';
import type { SessionComplices } from '../../session/types';
import { exempleDePartie, reglesDuJeu } from '../libelles';
import { SessionComplicesStore } from '../session-complices.store';
import { ConfigurationComplicesComponent } from './configuration-complices.component';

interface Appareil {
  readonly inscrits?: readonly string[];
  readonly enPause?: readonly string[];
  readonly session?: SessionComplices;
  readonly alibisFamille?: readonly string[];
  readonly reglages?: unknown;
}

async function monter({
  inscrits = prenoms(5),
  enPause = [],
  session,
  alibisFamille,
  reglages,
}: Appareil = {}) {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, inscrits);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_COMPLICES, session);
  }
  if (alibisFamille !== undefined) {
    stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, alibisFamille);
  }
  if (reglages !== undefined) {
    stockage.ecrire(CLE_REGLAGES_COMPLICES, reglages);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'les-complices/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: SonService, useValue: { disponible: true, jouer: () => undefined } },
      { provide: VibrationService, useValue: { disponible: true, vibrer: () => undefined } },
      SessionComplicesStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationComplicesComponent);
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

describe('ConfigurationComplicesComponent', () => {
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
    ).toEqual(reglesDuJeu().etapes.map(propre));
    expect(racine.querySelectorAll('[data-testid="exemple"] li')).toHaveLength(
      exempleDePartie().etapes.length,
    );
  });

  it('lance la partie avec les joueurs présents', async () => {
    const { racine, fixture, stockage } = await monter({
      inscrits: prenoms(7),
      enPause: ['Bruno'],
    });
    lancer(racine)?.click();
    await fixture.whenStable();

    const session = TestBed.inject(SessionComplicesStore).session();
    expect(session?.configuration).toEqual({
      prenoms: prenoms(7).filter((prenom) => prenom !== 'Bruno'),
      avecAlibisFamille: false,
    });
    expect(TestBed.inject(Router).url).toBe('/les-complices/partie');
    expect(lireDernierJeu(stockage)).toBe('les-complices');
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
      'Les complices se jouent à 10 joueurs au plus.',
    );
  });

  it('propose de reprendre une partie en cours, pas une partie finie', async () => {
    const enCours = await monter({ session: demarrer() });
    expect(present(enCours.racine, 'partie-en-cours')).toBe(true);
    TestBed.resetTestingModule();
    const finie = await monter({ session: jouer([JUSTE, JUSTE, JUSTE, JUSTE, JUSTE]) });
    expect(present(finie.racine, 'partie-en-cours')).toBe(false);
  });

  describe('le volet « Les alibis »', () => {
    const MAMIE = 'chez mamie Jeanne';
    const KEVIN = 'au mariage de Kevin';

    const volet = (racine: HTMLElement): HTMLDetailsElement | null =>
      racine.querySelector<HTMLDetailsElement>('[data-testid="volet-alibis"]');

    async function ouvrir(racine: HTMLElement, fixture: { whenStable(): Promise<unknown> }) {
      const details = volet(racine);
      if (details === null) {
        throw new Error('Volet « Les alibis » introuvable');
      }
      details.open = true;
      await fixture.whenStable();
    }

    const option = (racine: HTMLElement): HTMLInputElement | null =>
      racine.querySelector<HTMLInputElement>('[data-testid="option-alibis-famille"] input');

    const resume = (racine: HTMLElement): string =>
      propre(racine.querySelector('[data-testid="resume-alibis"]')?.textContent);

    it('est replié, et mène à l’écran « Alibis de la famille »', async () => {
      const { racine, fixture } = await monter();
      expect(volet(racine)?.open).toBe(false);
      await ouvrir(racine, fixture);

      const lien = racine.querySelector<HTMLAnchorElement>('[data-testid="lien-alibis-famille"]');
      expect(propre(lien?.textContent)).toBe('Alibis de la famille');
      expect(lien?.getAttribute('href')).toBe('/les-complices/alibis-de-la-famille');
    });

    it('ne propose pas l’option tant que la famille n’a écrit aucun alibi', async () => {
      const { racine, fixture } = await monter({ reglages: { avecAlibisFamille: true } });
      await ouvrir(racine, fixture);

      expect(option(racine)).toBeNull();
      expect(resume(racine)).toBe('Les alibis du jeu');
    });

    it('propose l’option, décochée, dès le premier alibi ajouté', async () => {
      const { racine, fixture } = await monter();
      await ouvrir(racine, fixture);

      TestBed.inject(AlibisFamilleService).ajouter(MAMIE);
      await fixture.whenStable();

      expect(option(racine)).not.toBeNull();
      expect(option(racine)?.checked).toBe(false);
      expect(
        propre(racine.querySelector('[data-testid="option-alibis-famille"]')?.textContent),
      ).toContain('Avec les alibis de la famille');
      expect(resume(racine)).toBe('Les alibis du jeu');
    });

    it('lance la partie avec les alibis de la famille une fois l’option cochée, et la retient', async () => {
      const { racine, fixture, stockage } = await monter({ alibisFamille: [MAMIE, KEVIN] });
      await ouvrir(racine, fixture);

      option(racine)?.click();
      await fixture.whenStable();
      expect(resume(racine)).toBe('Avec les alibis de la famille');
      lancer(racine)?.click();
      await fixture.whenStable();

      const session = TestBed.inject(SessionComplicesStore).session();
      expect(session?.configuration.avecAlibisFamille).toBe(true);
      expect(session?.alibis.every((alibi) => [...ALIBIS, MAMIE, KEVIN].includes(alibi))).toBe(
        true,
      );
      expect(lireReglages(stockage)).toEqual({ avecAlibisFamille: true });
    });

    it('reprend le choix retenu à la partie précédente', async () => {
      const { racine, fixture } = await monter({
        alibisFamille: [MAMIE],
        reglages: { avecAlibisFamille: true },
      });
      await ouvrir(racine, fixture);

      expect(option(racine)?.checked).toBe(true);
      expect(resume(racine)).toBe('Avec les alibis de la famille');
    });

    it('lance sans les alibis de la famille quand l’option reste décochée', async () => {
      const { racine, fixture, stockage } = await monter({ alibisFamille: [MAMIE] });
      lancer(racine)?.click();
      await fixture.whenStable();

      const session = TestBed.inject(SessionComplicesStore).session();
      expect(session?.configuration.avecAlibisFamille).toBe(false);
      expect(session?.alibis.every((alibi) => ALIBIS.includes(alibi))).toBe(true);
      expect(lireReglages(stockage)).toEqual({ avecAlibisFamille: false });
    });
  });
});
