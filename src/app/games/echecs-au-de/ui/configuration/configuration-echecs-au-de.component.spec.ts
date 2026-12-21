import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { lireSons } from '../../../../core/preferences/sons';
import { lireVibrations } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_REGLAGES_ECHECS_AU_DE, CLE_SESSION_ECHECS_AU_DE } from '../../session/cles';
import { lireReglages } from '../../session/reglages';
import { demarrerSession } from '../../session/session';
import type { SessionEchecsAuDe } from '../../session/types';
import { estSessionEchecsAuDe } from '../../session/validation';
import { descriptionSons, descriptionVibrations, exempleDePartie, reglesDuJeu } from '../libelles';
import { SessionEchecsAuDeStore } from '../session-echecs-au-de.store';
import { ConfigurationEchecsAuDeComponent } from './configuration-echecs-au-de.component';

const FAMILLE = ['Bruno', 'Léa', 'Tom'];

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationEchecsAuDeComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

interface Appareil {
  readonly enPause?: readonly string[];
  readonly session?: unknown;
  readonly reglages?: unknown;
  /** Faux : le navigateur ne sait ni jouer de son, ni vibrer. */
  readonly sonEtVibration?: boolean;
}

async function monter(
  prenoms: readonly string[] = FAMILLE,
  { enPause = [], session, reglages, sonEtVibration = true }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (reglages !== undefined) {
    stockage.ecrire(CLE_REGLAGES_ECHECS_AU_DE, reglages);
  }
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_ECHECS_AU_DE, session);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'echecs-au-de/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: SonService, useValue: { disponible: sonEtVibration, jouer: () => undefined } },
      {
        provide: VibrationService,
        useValue: { disponible: sonEtVibration, vibrer: () => undefined },
      },
      SessionEchecsAuDeStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationEchecsAuDeComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return { fixture, racine: fixture.nativeElement as HTMLElement, stockage };
}

function element<T extends HTMLElement>(racine: HTMLElement, testId: string): T {
  const trouve = racine.querySelector<T>(`[data-testid="${testId}"]`);
  if (trouve === null) {
    throw new Error(`Élément ${testId} introuvable`);
  }
  return trouve;
}

const absent = (racine: HTMLElement, testId: string): boolean =>
  racine.querySelector(`[data-testid="${testId}"]`) === null;

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/[ \t\r\n\u00a0]+/g, ' ').trim() ?? '';

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement | undefined {
  return Array.from(racine.querySelectorAll('button')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
}

const choix = (racine: HTMLElement, camp: 'blancs' | 'noirs'): HTMLSelectElement =>
  element<HTMLSelectElement>(racine, `choix-${camp}`);

async function choisir(montage: Montage, camp: 'blancs' | 'noirs', prenom: string): Promise<void> {
  const liste = choix(montage.racine, camp);
  liste.value = prenom;
  liste.dispatchEvent(new Event('change', { bubbles: true }));
  await montage.fixture.whenStable();
}

function sessionEnregistree(stockage: Stockage): SessionEchecsAuDe | null {
  return stockage.lire<SessionEchecsAuDe | null>(
    CLE_SESSION_ECHECS_AU_DE,
    null,
    (valeur): valeur is SessionEchecsAuDe | null => valeur === null || estSessionEchecsAuDe(valeur),
  );
}

describe('ConfigurationEchecsAuDeComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('règles du jeu', () => {
    it('replie les règles à l’arrivée, et les donne toutes, dans l’ordre, une fois dépliées', async () => {
      const { racine } = await monter();
      const regles = element<HTMLDetailsElement>(racine, 'regles');

      expect(regles.open).toBe(false);
      expect(propre(regles.querySelector('summary')?.textContent)).toBe('Les règles du jeu');
      expect(
        Array.from(regles.querySelectorAll('[data-testid="regle"]')).map((li) =>
          propre(li.textContent),
        ),
      ).toEqual(reglesDuJeu().map(propre));
    });

    it('raconte la partie de l’exemple, sous les règles', async () => {
      const { racine } = await monter();
      const exemple = element(racine, 'exemple');
      const attendu = exempleDePartie();

      expect(element(racine, 'regles').contains(exemple)).toBe(true);
      expect(propre(exemple.querySelector('p')?.textContent)).toBe(
        `Une partie, en exemple : ${attendu.intro}`,
      );
      expect(
        Array.from(exemple.querySelectorAll('li')).map((li) => propre(li.textContent)),
      ).toEqual(attendu.etapes.map(propre));
    });
  });

  describe('choix des joueurs', () => {
    it('propose les deux premiers présents, parmi les seuls présents', async () => {
      const { racine } = await monter(['Bruno', 'Léa', 'Tom'], { enPause: ['Bruno'] });

      expect(choix(racine, 'blancs').value).toBe('Léa');
      expect(choix(racine, 'noirs').value).toBe('Tom');
      expect(Array.from(choix(racine, 'blancs').options).map((option) => option.value)).toEqual([
        'Léa',
        'Tom',
      ]);
    });

    it('reprend les joueurs retenus de la dernière partie, à leurs couleurs', async () => {
      const { racine } = await monter(FAMILLE, { reglages: { prenoms: ['Tom', 'Bruno'] } });

      expect(choix(racine, 'blancs').value).toBe('Tom');
      expect(choix(racine, 'noirs').value).toBe('Bruno');
    });

    it('inverse les couleurs', async () => {
      const montage = await monter();
      bouton(montage.racine, 'Inverser les couleurs')?.click();
      await montage.fixture.whenStable();

      expect(choix(montage.racine, 'blancs').value).toBe('Léa');
      expect(choix(montage.racine, 'noirs').value).toBe('Bruno');
    });

    it('refuse le même joueur des deux côtés', async () => {
      const montage = await monter();
      await choisir(montage, 'noirs', 'Bruno');

      expect(propre(montage.racine.querySelector('[role="alert"]')?.textContent)).toBe(
        'Choisis deux joueurs différents.',
      );
      expect(bouton(montage.racine, 'Commencer')?.disabled).toBe(true);
    });

    it('demande d’ajouter des joueurs quand il en manque', async () => {
      const { racine } = await monter(['Bruno']);

      expect(propre(element(racine, 'joueurs-manquants').textContent)).toContain(
        'Il faut au moins 2 joueurs pour jouer à Échecs au dé.',
      );
      expect(bouton(racine, 'Commencer')).toBeUndefined();
    });
  });

  describe('« Commencer »', () => {
    it('lance la partie, retient les joueurs et le jeu, puis ouvre l’écran de partie', async () => {
      const montage = await monter();
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate');
      await choisir(montage, 'noirs', 'Tom');

      bouton(montage.racine, 'Commencer')?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration).toEqual({
        prenoms: ['Bruno', 'Tom'],
      });
      expect(lireReglages(montage.stockage)).toEqual({ prenoms: ['Bruno', 'Tom'] });
      expect(lireDernierJeu(montage.stockage)).toBe('echecs-au-de');
      expect(naviguer).toHaveBeenCalledWith(['/echecs-au-de/partie']);
    });

    it('propose de reprendre une partie en cours', async () => {
      const { racine } = await monter(FAMILLE, {
        session: demarrerSession({ prenoms: ['Bruno', 'Léa'] }),
      });

      expect(propre(element(racine, 'partie-en-cours').textContent)).toContain(
        'Une partie est déjà en cours.',
      );
    });

    it('ne propose pas de reprendre sans partie en cours', async () => {
      const { racine } = await monter();

      expect(absent(racine, 'partie-en-cours')).toBe(true);
    });
  });

  describe('le téléphone', () => {
    it('propose les sons et les vibrations, et dit quand ils se font entendre et sentir', async () => {
      const { racine } = await monter();

      expect(propre(element(racine, 'reglage-sons').textContent)).toContain(
        propre(descriptionSons()),
      );
      expect(propre(element(racine, 'reglage-vibrations').textContent)).toContain(
        propre(descriptionVibrations()),
      );
    });

    it('retient les sons et les vibrations coupés', async () => {
      const montage = await monter();
      element<HTMLInputElement>(montage.racine, 'reglage-sons').querySelector('input')?.click();
      element<HTMLInputElement>(montage.racine, 'reglage-vibrations')
        .querySelector('input')
        ?.click();
      await montage.fixture.whenStable();

      expect(lireSons(montage.stockage)).toBe(false);
      expect(lireVibrations(montage.stockage)).toBe(false);
    });

    it('ne propose ni sons ni vibrations à un appareil qui n’en a pas', async () => {
      const { racine } = await monter(FAMILLE, { sonEtVibration: false });

      expect(absent(racine, 'reglage-sons')).toBe(true);
      expect(absent(racine, 'reglage-vibrations')).toBe(true);
    });
  });
});
