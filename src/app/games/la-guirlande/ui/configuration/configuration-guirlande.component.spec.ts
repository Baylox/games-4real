import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_REGLAGES_GUIRLANDE, CLE_SESSION_GUIRLANDE } from '../../session/cles';
import { lireReglages } from '../../session/reglages';
import type { SessionGuirlande } from '../../session/types';
import { estSessionGuirlande } from '../../session/validation';
import {
  descriptionARebours,
  descriptionDeuxAmpoules,
  descriptionSons,
  descriptionVibrations,
  exempleDeManche,
  reglesDuJeu,
} from '../libelles';
import { SessionGuirlandeStore } from '../session-guirlande.store';
import { ConfigurationGuirlandeComponent } from './configuration-guirlande.component';

const TROIS_JOUEURS = ['Alice', 'Bruno', 'Chloé'];

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationGuirlandeComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

interface Appareil {
  readonly enPause?: readonly string[];
  readonly session?: unknown;
  readonly saitSonner?: boolean;
  readonly saitVibrer?: boolean;
  /** Réglages retenus de la partie précédente ; rien d'enregistré si absent. */
  readonly reglages?: unknown;
}

async function monter(
  prenoms: readonly string[] = TROIS_JOUEURS,
  { enPause = [], session, saitSonner = true, saitVibrer = true, reglages }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (reglages !== undefined) {
    stockage.ecrire(CLE_REGLAGES_GUIRLANDE, reglages);
  }
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_GUIRLANDE, session);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'la-guirlande/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: SonService, useValue: { disponible: saitSonner, jouer: () => undefined } },
      { provide: VibrationService, useValue: { disponible: saitVibrer, vibrer: () => undefined } },
      SessionGuirlandeStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationGuirlandeComponent);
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
  texte?.replace(/[ \t\r\n]+/g, ' ').trim() ?? '';

function champ(racine: HTMLElement, libelle: string): HTMLInputElement {
  const etiquette = Array.from(racine.querySelectorAll('label')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
  const trouve = etiquette?.querySelector('input');
  if (trouve === null || trouve === undefined) {
    throw new Error(`Champ « ${libelle} » introuvable`);
  }
  return trouve;
}

function boutonLancer(racine: HTMLElement): HTMLButtonElement | undefined {
  return Array.from(racine.querySelectorAll('button')).find(
    (candidat) => propre(candidat.textContent) === 'Lancer la partie',
  );
}

function sessionEnregistree(stockage: Stockage): SessionGuirlande | null {
  return stockage.lire<SessionGuirlande | null>(
    CLE_SESSION_GUIRLANDE,
    null,
    (valeur): valeur is SessionGuirlande | null => valeur === null || estSessionGuirlande(valeur),
  );
}

describe('ConfigurationGuirlandeComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('règles du jeu', () => {
    it('résume le jeu en une phrase sous le titre', async () => {
      const { racine } = await monter();

      expect(propre(element(racine, 'chapeau').textContent)).toBe(
        'Rejoue de mémoire la guirlande d’ampoules, puis accroches-en une. Une erreur, et tu quittes la manche.',
      );
    });

    it('range toutes les règles, dans l’ordre, dans un volet replié à l’arrivée', async () => {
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

    it('raconte la manche de l’exemple, sous les règles', async () => {
      const { racine } = await monter();
      const exemple = element(racine, 'exemple');
      const attendu = exempleDeManche();

      expect(element(racine, 'regles').contains(exemple)).toBe(true);
      expect(propre(exemple.querySelector('p')?.textContent)).toBe(
        `Une manche, en exemple : ${attendu.intro}`,
      );
      expect(
        Array.from(exemple.querySelectorAll('li')).map((li) => propre(li.textContent)),
      ).toEqual(attendu.etapes.map(propre));
      expect(propre(element(exemple, 'exemple-deux-ampoules').textContent)).toBe(
        propre(attendu.deuxAmpoules),
      );
      expect(propre(element(exemple, 'exemple-a-rebours').textContent)).toBe(
        propre(attendu.aRebours),
      );
    });

    it('montre les six ampoules, chacune avec son symbole et son nom', async () => {
      const { racine } = await monter();
      const ampoules = Array.from(
        racine.querySelectorAll<HTMLElement>('[data-testid="ampoule-des-regles"]'),
      );

      expect(ampoules.map((ampoule) => propre(ampoule.textContent))).toEqual([
        'rouge',
        'verte',
        'or',
        'bleue',
        'violette',
        'orange',
      ]);
      expect(new Set(ampoules.map((ampoule) => ampoule.dataset['symbole'])).size).toBe(6);
    });
  });

  describe('lancement', () => {
    it('propose 1 ou 2 tours de table, 1 par défaut, et dit combien de manches cela fait', async () => {
      const { fixture, racine } = await monter(['Alice', 'Bruno', 'Chloé', 'David']);

      expect(propre(racine.querySelector('legend')?.textContent)).toBe('Le nombre de manches');
      expect(champ(racine, '1 tour de table').checked).toBe(true);
      expect(champ(racine, '2 tours de table').checked).toBe(false);
      expect(propre(element(racine, 'description-tours').textContent)).toBe(
        '4 manches\u00a0: chacun ouvre une manche.',
      );

      champ(racine, '2 tours de table').click();
      await fixture.whenStable();
      expect(propre(element(racine, 'description-tours').textContent)).toBe(
        '8 manches\u00a0: chacun ouvre deux manches.',
      );
    });

    it('compte les manches avec les seuls joueurs présents', async () => {
      const { racine } = await monter(['Alice', 'Bruno', 'Chloé', 'David'], {
        enPause: ['Bruno'],
      });

      expect(propre(element(racine, 'description-tours').textContent)).toBe(
        '3 manches\u00a0: chacun ouvre une manche.',
      );
    });

    it('lance une partie avec les joueurs présents, dans l’ordre de la tablée', async () => {
      const { fixture, racine, stockage } = await monter(['Alice', 'Bruno', 'Chloé', 'David'], {
        enPause: ['Bruno'],
      });
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate');
      champ(racine, '2 tours de table').click();
      await fixture.whenStable();
      boutonLancer(racine)?.click();
      await fixture.whenStable();

      const session = sessionEnregistree(stockage);
      expect(session?.configuration).toEqual({
        prenoms: ['Alice', 'Chloé', 'David'],
        tours: 2,
        deuxPapillotes: false,
        aRebours: false,
      });
      expect(session?.etape).toEqual({ phase: 'passage' });
      expect(naviguer).toHaveBeenCalledWith(['/la-guirlande/partie']);
    });

    it('propose « Deux ampoules à la fois », décochée par défaut, avec sa description', async () => {
      const { racine } = await monter();
      const option = element(racine, 'option-deux-ampoules');

      expect(propre(option.textContent)).toContain('Deux ampoules à la fois');
      expect(propre(option.textContent)).toContain(descriptionDeuxAmpoules());
      expect(option.querySelector('input')?.checked).toBe(false);
    });

    it('lance une partie avec « Deux ampoules à la fois » quand elle est cochée', async () => {
      const { fixture, racine, stockage } = await monter();
      element(racine, 'option-deux-ampoules').querySelector('input')?.click();
      await fixture.whenStable();
      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(sessionEnregistree(stockage)?.configuration.deuxPapillotes).toBe(true);
    });

    it('propose « À rebours », décochée par défaut, avec sa description', async () => {
      const { racine } = await monter();
      const option = element(racine, 'option-a-rebours');

      expect(propre(option.textContent)).toContain('À rebours');
      expect(propre(option.textContent)).toContain(descriptionARebours());
      expect(option.querySelector('input')?.checked).toBe(false);
    });

    it('lance une partie « À rebours » quand elle est cochée, et la retient', async () => {
      const { fixture, racine, stockage } = await monter();
      element(racine, 'option-a-rebours').querySelector('input')?.click();
      await fixture.whenStable();
      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(sessionEnregistree(stockage)?.configuration.aRebours).toBe(true);
      expect(lireReglages(stockage).aRebours).toBe(true);
    });

    it('se joue à deux', async () => {
      const { racine } = await monter(['Alice', 'Bruno']);

      expect(absent(racine, 'joueurs-manquants')).toBe(true);
      expect(boutonLancer(racine)?.disabled).toBe(false);
    });

    it('demande d’ajouter des joueurs quand il n’y en a qu’un de présent', async () => {
      const { racine } = await monter(['Alice', 'Bruno'], { enPause: ['Bruno'] });

      expect(propre(element(racine, 'joueurs-manquants').textContent)).toContain(
        'Il faut au moins 2 joueurs pour jouer à La guirlande.',
      );
      expect(boutonLancer(racine)).toBeUndefined();
    });

    it('propose de reprendre une partie arrêtée en chemin', async () => {
      const { racine } = await monter(TROIS_JOUEURS, { session: { etape: { phase: 'jeu' } } });
      expect(absent(racine, 'partie-en-cours')).toBe(true);

      TestBed.resetTestingModule();
      const enCours = await monter(TROIS_JOUEURS, {
        session: {
          version: 1,
          configuration: { prenoms: TROIS_JOUEURS, tours: 1 },
          manche: 1,
          guirlande: ['rouge'],
          enLice: [true, true, true],
          joueur: 1,
          rejouees: 0,
          justes: [0, 0, 0],
          manchesJouees: [],
          etape: { phase: 'passage' },
        },
      });
      expect(absent(enCours.racine, 'partie-en-cours')).toBe(false);
    });

    it('propose aussi de reprendre une partie enregistrée avant les tours de table', async () => {
      const { racine } = await monter(TROIS_JOUEURS, {
        session: {
          version: 1,
          configuration: { prenoms: TROIS_JOUEURS, manches: 5 },
          manche: 4,
          guirlande: ['rouge'],
          enLice: [true, true, true],
          joueur: 1,
          rejouees: 0,
          justes: [0, 0, 0],
          manchesJouees: [
            { justes: [0, 0, 0], dernier: 0 },
            { justes: [0, 0, 0], dernier: 1 },
            { justes: [0, 0, 0], dernier: 2 },
          ],
          etape: { phase: 'passage' },
        },
      });
      expect(absent(racine, 'partie-en-cours')).toBe(false);
    });
  });

  describe('réglages du téléphone', () => {
    it('décrit les sons et les vibrations de La guirlande', async () => {
      const { racine } = await monter();

      expect(propre(element(racine, 'reglage-sons').textContent)).toContain(descriptionSons());
      expect(propre(element(racine, 'reglage-vibrations').textContent)).toContain(
        descriptionVibrations(),
      );
    });

    it('ne propose pas un réglage que le téléphone ne sait pas suivre', async () => {
      const { racine } = await monter(TROIS_JOUEURS, { saitSonner: false, saitVibrer: false });

      expect(absent(racine, 'reglage-sons')).toBe(true);
      expect(absent(racine, 'reglage-vibrations')).toBe(true);
    });
  });

  describe('réglages retenus', () => {
    it('reprend le nombre de tours de la partie précédente', async () => {
      const { racine } = await monter(TROIS_JOUEURS, { reglages: { tours: 2 } });

      expect(champ(racine, '2 tours de table').checked).toBe(true);
      expect(champ(racine, '1 tour de table').checked).toBe(false);
    });

    it('retombe sur 1 tour devant un réglage illisible ou retenu avant les tours de table', async () => {
      for (const reglages of [{ tours: 10 }, { manches: 5 }]) {
        TestBed.resetTestingModule();
        const { racine } = await monter(TROIS_JOUEURS, { reglages });

        expect(champ(racine, '1 tour de table').checked).toBe(true);
      }
    });

    it('reprend « Deux ampoules à la fois » de la partie précédente, et la retient', async () => {
      const { fixture, racine, stockage } = await monter(TROIS_JOUEURS, {
        reglages: { tours: 1, deuxPapillotes: true },
      });
      const case_ = element(racine, 'option-deux-ampoules').querySelector('input');
      expect(case_?.checked).toBe(true);

      case_?.click();
      await fixture.whenStable();
      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(lireReglages(stockage)).toEqual({
        tours: 1,
        deuxPapillotes: false,
        aRebours: false,
      });
    });

    it('retient les tours choisis et le jeu, au lancement', async () => {
      const { fixture, racine, stockage } = await monter();
      const deux = champ(racine, '2 tours de table');
      deux.checked = true;
      deux.dispatchEvent(new Event('change', { bubbles: true }));
      await fixture.whenStable();

      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(lireReglages(stockage)).toEqual({
        tours: 2,
        deuxPapillotes: false,
        aRebours: false,
      });
      expect(lireDernierJeu(stockage)).toBe('la-guirlande');
    });
  });
});
