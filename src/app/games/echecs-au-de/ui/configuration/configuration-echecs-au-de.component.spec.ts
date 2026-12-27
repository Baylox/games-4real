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

function champ(racine: HTMLElement, libelle: string): HTMLInputElement | undefined {
  const etiquette = Array.from(racine.querySelectorAll('label')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
  return etiquette?.querySelector('input') ?? undefined;
}

async function cocher(montage: Montage, libelle: string): Promise<void> {
  const trouve = champ(montage.racine, libelle);
  if (trouve === undefined) {
    throw new Error(`Champ « ${libelle} » introuvable`);
  }
  trouve.click();
  await montage.fixture.whenStable();
}

async function commencer(montage: Montage): Promise<void> {
  bouton(montage.racine, 'Commencer')?.click();
  await montage.fixture.whenStable();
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
      ).toEqual(reglesDuJeu().etapes.map(propre));
    });

    it('raconte la partie de l’exemple, sous les règles', async () => {
      const { racine } = await monter();
      const exemple = element(racine, 'exemple');
      const attendu = exempleDePartie();

      expect(element(racine, 'regles').contains(exemple)).toBe(true);
      expect(propre(exemple.querySelector('p')?.textContent)).toBe(propre(attendu.intro));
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

  describe('le temps', () => {
    it('propose de jouer sans limite de temps, sans minutes ni ajout à régler', async () => {
      const { racine } = await monter();

      expect(champ(racine, 'Sans limite de temps')?.checked).toBe(true);
      expect(champ(racine, 'Avec la pendule')?.checked).toBe(false);
      expect(champ(racine, '5 minutes pour les blancs')).toBeUndefined();
      expect(champ(racine, '5 minutes pour les noirs')).toBeUndefined();
      expect(champ(racine, 'Aucun')).toBeUndefined();
    });

    it('« Avec la pendule » : le temps de chaque camp et l’ajout apparaissent', async () => {
      const montage = await monter();
      await cocher(montage, 'Avec la pendule');

      expect(champ(montage.racine, '5 minutes pour les blancs')?.checked).toBe(true);
      expect(champ(montage.racine, '5 minutes pour les noirs')?.checked).toBe(true);
      expect(champ(montage.racine, '1 minute pour les blancs')).toBeDefined();
      expect(champ(montage.racine, '30 minutes pour les noirs')).toBeDefined();
      expect(champ(montage.racine, 'Aucun')?.checked).toBe(true);
      expect(champ(montage.racine, '2 s')).toBeDefined();
      expect(champ(montage.racine, '5 s')).toBeDefined();
    });

    it('lance la partie avec la pendule et les temps choisis, prête à commencer', async () => {
      const montage = await monter();
      await cocher(montage, 'Avec la pendule');
      await cocher(montage, '15 minutes pour les blancs');
      await cocher(montage, '3 minutes pour les noirs');
      await cocher(montage, '2 s');
      await commencer(montage);

      const session = sessionEnregistree(montage.stockage);
      expect(session?.configuration).toEqual({
        prenoms: ['Bruno', 'Léa'],
        avecPendule: true,
        minutes: [15, 3],
        ajout: 2,
      });
      expect(session?.etape.phase).toBe('pret');
    });

    it('retient le temps choisi et le réaffiche à la partie suivante', async () => {
      const montage = await monter();
      await cocher(montage, 'Avec la pendule');
      await cocher(montage, '10 minutes pour les noirs');
      await cocher(montage, '5 s');
      await commencer(montage);
      const reglages = lireReglages(montage.stockage);

      expect(reglages).toEqual({
        prenoms: ['Bruno', 'Léa'],
        avecPendule: true,
        minutes: [5, 10],
        ajout: 5,
      });

      TestBed.resetTestingModule();
      const { racine } = await monter(FAMILLE, { reglages });

      expect(champ(racine, 'Avec la pendule')?.checked).toBe(true);
      expect(champ(racine, '5 minutes pour les blancs')?.checked).toBe(true);
      expect(champ(racine, '10 minutes pour les noirs')?.checked).toBe(true);
      expect(champ(racine, '5 s')?.checked).toBe(true);
    });

    it('relit sans la pendule les réglages d’avant l’option', async () => {
      const { racine } = await monter(FAMILLE, { reglages: { prenoms: ['Tom', 'Bruno'] } });

      expect(champ(racine, 'Sans limite de temps')?.checked).toBe(true);
      expect(champ(racine, '5 minutes pour les blancs')).toBeUndefined();
    });

    it('inverser les couleurs échange aussi les temps : chacun garde le sien', async () => {
      const montage = await monter();
      await cocher(montage, 'Avec la pendule');
      await cocher(montage, '15 minutes pour les blancs');
      bouton(montage.racine, 'Inverser les couleurs')?.click();
      await montage.fixture.whenStable();

      expect(choix(montage.racine, 'blancs').value).toBe('Léa');
      expect(champ(montage.racine, '5 minutes pour les blancs')?.checked).toBe(true);
      expect(champ(montage.racine, '15 minutes pour les noirs')?.checked).toBe(true);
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
        avecPendule: false,
        minutes: [5, 5],
        ajout: 0,
      });
      expect(lireReglages(montage.stockage)).toEqual({
        prenoms: ['Bruno', 'Tom'],
        avecPendule: false,
        minutes: [5, 5],
        ajout: 0,
      });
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
