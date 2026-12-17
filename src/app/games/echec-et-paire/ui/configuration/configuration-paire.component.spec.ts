import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_REGLAGES_PAIRE, CLE_SESSION_PAIRE } from '../../session/cles';
import { lireReglages } from '../../session/reglages';
import type { SessionPaire } from '../../session/types';
import { estSessionPaire } from '../../session/validation';
import { descriptionSons, descriptionVibrations, exempleDePartie, reglesDuJeu } from '../libelles';
import { SessionPaireStore } from '../session-paire.store';
import { ConfigurationPaireComponent } from './configuration-paire.component';

const FAMILLE = ['Papi', 'Léa', 'Tom'];

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationPaireComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

interface Appareil {
  readonly enPause?: readonly string[];
  readonly session?: unknown;
  readonly reglages?: unknown;
}

async function monter(
  prenoms: readonly string[] = FAMILLE,
  { enPause = [], session, reglages }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (reglages !== undefined) {
    stockage.ecrire(CLE_REGLAGES_PAIRE, reglages);
  }
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_PAIRE, session);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'echec-et-paire/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: () => 0.5 },
      { provide: SonService, useValue: { disponible: true, jouer: () => undefined } },
      { provide: VibrationService, useValue: { disponible: true, vibrer: () => undefined } },
      SessionPaireStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationPaireComponent);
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

function champ(racine: HTMLElement, libelle: string): HTMLInputElement | undefined {
  const etiquette = Array.from(racine.querySelectorAll('label')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
  return etiquette?.querySelector('input') ?? undefined;
}

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement | undefined {
  return Array.from(racine.querySelectorAll('button')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
}

async function choisir(montage: Montage, testId: string, valeur: string): Promise<void> {
  const liste = element<HTMLSelectElement>(montage.racine, testId);
  liste.value = valeur;
  liste.dispatchEvent(new Event('change', { bubbles: true }));
  await montage.fixture.whenStable();
}

async function cocher(montage: Montage, libelle: string): Promise<void> {
  const trouve = champ(montage.racine, libelle);
  if (trouve === undefined) {
    throw new Error(`Champ « ${libelle} » introuvable`);
  }
  trouve.click();
  await montage.fixture.whenStable();
}

async function lancer(montage: Montage): Promise<void> {
  bouton(montage.racine, 'Lancer la partie')?.click();
  await montage.fixture.whenStable();
}

function sessionEnregistree(stockage: Stockage): SessionPaire | null {
  return stockage.lire<SessionPaire | null>(
    CLE_SESSION_PAIRE,
    null,
    (valeur): valeur is SessionPaire | null => valeur === null || estSessionPaire(valeur),
  );
}

describe('ConfigurationPaireComponent', () => {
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

  describe('réglages', () => {
    it('propose les deux premiers présents, sans limite de temps, une accusation chacun', async () => {
      const { racine } = await monter(['Papi', 'Léa', 'Tom'], { enPause: ['Papi'] });

      expect(element<HTMLSelectElement>(racine, 'choix-blancs').value).toBe('Léa');
      expect(element<HTMLSelectElement>(racine, 'choix-noirs').value).toBe('Tom');
      expect(champ(racine, 'Sans limite de temps')?.checked).toBe(true);
      expect(champ(racine, 'Avec la pendule')?.checked).toBe(false);
      expect(champ(racine, '5 minutes pour les blancs')).toBeUndefined();
      expect(champ(racine, 'Aucun')).toBeUndefined();
      expect(element<HTMLSelectElement>(racine, 'choix-deux-accusations').value).toBe('personne');
      expect(
        Array.from(element<HTMLSelectElement>(racine, 'choix-deux-accusations').options).map(
          (option) => propre(option.textContent),
        ),
      ).toEqual(['Personne', 'Léa', 'Tom']);
    });

    it('« Avec la pendule » : le temps de chacun et l’ajout, comme à La pendule d’échecs', async () => {
      const montage = await monter();
      await cocher(montage, 'Avec la pendule');
      await cocher(montage, '15 minutes pour les blancs');
      await cocher(montage, '2 s');
      await lancer(montage);

      expect(sessionEnregistree(montage.stockage)?.configuration).toEqual({
        prenoms: ['Papi', 'Léa'],
        avecPendule: true,
        minutes: [15, 5],
        ajout: 2,
        accusations: [1, 1],
      });
    });

    it('donne deux accusations au joueur choisi, et les lui garde quand on inverse les couleurs', async () => {
      const montage = await monter();
      await choisir(montage, 'choix-deux-accusations', 'noirs');
      bouton(montage.racine, 'Inverser les couleurs')?.click();
      await montage.fixture.whenStable();

      expect(element<HTMLSelectElement>(montage.racine, 'choix-blancs').value).toBe('Léa');
      expect(element<HTMLSelectElement>(montage.racine, 'choix-deux-accusations').value).toBe(
        'blancs',
      );
      await lancer(montage);
      expect(sessionEnregistree(montage.stockage)?.configuration.accusations).toEqual([2, 1]);
    });

    it('refuse le même joueur des deux côtés', async () => {
      const montage = await monter();
      await choisir(montage, 'choix-noirs', 'Papi');

      expect(propre(montage.racine.querySelector('[role="alert"]')?.textContent)).toBe(
        'Choisis deux joueurs différents.',
      );
      expect(bouton(montage.racine, 'Lancer la partie')?.disabled).toBe(true);
    });
  });

  describe('lancement', () => {
    it('lance la partie à la découverte des paires, et retient les réglages et le jeu', async () => {
      const montage = await monter();
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate');
      await choisir(montage, 'choix-blancs', 'Léa');
      await choisir(montage, 'choix-noirs', 'Papi');
      await lancer(montage);

      const session = sessionEnregistree(montage.stockage);
      expect(session?.etape).toEqual({ phase: 'decouverte', joueur: 0, enMain: false });
      expect(session?.duel.paires).toEqual(['fou', 'fou']);
      expect(naviguer).toHaveBeenCalledWith(['/echec-et-paire/partie']);
      expect(lireReglages(montage.stockage)).toEqual({
        prenoms: ['Léa', 'Papi'],
        avecPendule: false,
        minutes: [5, 5],
        ajout: 0,
        accusations: [1, 1],
      });
      expect(lireDernierJeu(montage.stockage)).toBe('echec-et-paire');
    });

    it('reprend les réglages de la partie précédente', async () => {
      const { racine } = await monter(FAMILLE, {
        reglages: {
          prenoms: ['Léa', 'Papi'],
          avecPendule: true,
          minutes: [15, 5],
          ajout: 5,
          accusations: [2, 1],
        },
      });

      expect(element<HTMLSelectElement>(racine, 'choix-blancs').value).toBe('Léa');
      expect(champ(racine, 'Avec la pendule')?.checked).toBe(true);
      expect(champ(racine, '15 minutes pour les blancs')?.checked).toBe(true);
      expect(champ(racine, '5 s')?.checked).toBe(true);
      expect(element<HTMLSelectElement>(racine, 'choix-deux-accusations').value).toBe('blancs');
    });

    it('demande d’ajouter des joueurs quand il n’y en a qu’un de présent', async () => {
      const { racine } = await monter(['Papi', 'Léa'], { enPause: ['Léa'] });

      expect(propre(element(racine, 'joueurs-manquants').textContent)).toContain(
        'Il faut au moins 2 joueurs pour jouer à Échec et paire.',
      );
      expect(bouton(racine, 'Lancer la partie')).toBeUndefined();
    });

    it('propose de reprendre une partie arrêtée en chemin', async () => {
      const montage = await monter();
      await lancer(montage);
      TestBed.resetTestingModule();
      const { racine } = await monter(FAMILLE, {
        session: sessionEnregistree(montage.stockage),
      });

      expect(absent(racine, 'partie-en-cours')).toBe(false);
    });

    it('décrit les sons et les vibrations', async () => {
      const { racine } = await monter();

      expect(propre(element(racine, 'reglage-sons').textContent)).toContain(
        propre(descriptionSons()),
      );
      expect(propre(element(racine, 'reglage-vibrations').textContent)).toContain(
        propre(descriptionVibrations()),
      );
    });
  });
});
