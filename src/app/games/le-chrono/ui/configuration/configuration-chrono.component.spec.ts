import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_REGLAGES_CHRONO, CLE_SESSION_CHRONO } from '../../session/cles';
import { cibleEnCours } from '../../session/lecture';
import { lireReglages } from '../../session/reglages';
import type { SessionChrono } from '../../session/types';
import { estSessionChrono } from '../../session/validation';
import {
  descriptionSansDepasser,
  descriptionSansRepere,
  descriptionSons,
  descriptionVibrations,
  exempleDeManche,
  reglesDuJeu,
} from '../libelles';
import { SessionChronoStore } from '../session-chrono.store';
import { ConfigurationChronoComponent } from './configuration-chrono.component';

const TROIS_JOUEURS = ['Alice', 'Bruno', 'Chloé'];

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationChronoComponent>;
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
    stockage.ecrire(CLE_REGLAGES_CHRONO, reglages);
  }
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_CHRONO, session);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'le-chrono/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: SonService, useValue: { disponible: saitSonner, jouer: () => undefined } },
      { provide: VibrationService, useValue: { disponible: saitVibrer, vibrer: () => undefined } },
      SessionChronoStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationChronoComponent);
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

function sessionEnregistree(stockage: Stockage): SessionChrono | null {
  return stockage.lire<SessionChrono | null>(
    CLE_SESSION_CHRONO,
    null,
    (valeur): valeur is SessionChrono | null => valeur === null || estSessionChrono(valeur),
  );
}

describe('ConfigurationChronoComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('règles du jeu', () => {
    it('replie les règles à l’arrivée, pour laisser la place au lancement', async () => {
      const { racine } = await monter();
      const regles = element<HTMLDetailsElement>(racine, 'regles');

      expect(regles.open).toBe(false);
      expect(regles.hasAttribute('open')).toBe(false);
    });

    it('donne toutes les règles, dans l’ordre, une fois dépliées', async () => {
      const { racine } = await monter();
      const regles = element<HTMLDetailsElement>(racine, 'regles');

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
    });
  });

  describe('lancement', () => {
    it('propose 3 ou 5 manches, 3 par défaut', async () => {
      const { racine } = await monter();

      expect(champ(racine, '3 manches').checked).toBe(true);
      expect(champ(racine, '5 manches').checked).toBe(false);
    });

    it('lance une partie avec les joueurs présents, dans l’ordre de la tablée', async () => {
      const { fixture, racine, stockage } = await monter(['Alice', 'Bruno', 'Chloé', 'David'], {
        enPause: ['Bruno'],
      });
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate');
      champ(racine, '5 manches').click();
      await fixture.whenStable();
      boutonLancer(racine)?.click();
      await fixture.whenStable();

      const session = sessionEnregistree(stockage);
      expect(session?.configuration).toEqual({
        prenoms: ['Alice', 'Chloé', 'David'],
        manches: 5,
        sansDepasser: false,
        sansRepere: false,
      });
      expect(session?.etape).toEqual({ phase: 'passage' });
      expect(naviguer).toHaveBeenCalledWith(['/le-chrono/partie']);
    });

    it('ne propose aucun choix de cibles : 10, 15, 20 secondes pour tout le monde', async () => {
      const { fixture, racine, stockage } = await monter();

      expect(racine.querySelector('input[name="serie-de-cibles"]')).toBeNull();
      expect(absent(racine, 'aide-cibles')).toBe(true);
      expect(propre(racine.textContent)).not.toContain('Pour les petits');
      const titres = Array.from(racine.querySelectorAll('h2'), (titre) =>
        propre(titre.textContent),
      );
      expect(titres).not.toContain('Les cibles');
      expect(titres).toContain('Pour pimenter');

      boutonLancer(racine)?.click();
      await fixture.whenStable();

      const session = sessionEnregistree(stockage);
      expect(session !== null && cibleEnCours(session)).toBe(10);
    });

    it('propose l’option « Sans dépasser », décochée, avec son aide sous la case', async () => {
      const { racine } = await monter();
      const option = element(racine, 'option-sans-depasser');
      const caseACocher = option.querySelector('input');

      expect(caseACocher?.type).toBe('checkbox');
      expect(caseACocher?.checked).toBe(false);
      expect(propre(option.textContent)).toContain('Sans dépasser');
      expect(propre(element(racine, 'aide-sans-depasser')?.textContent)).toBe(
        propre(descriptionSansDepasser()),
      );
    });

    it('lance une partie « Sans dépasser » une fois la case cochée, et la retient', async () => {
      const { fixture, racine, stockage } = await monter();
      element(racine, 'option-sans-depasser').querySelector('input')?.click();
      await fixture.whenStable();
      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(sessionEnregistree(stockage)?.configuration.sansDepasser).toBe(true);
      expect(lireReglages(stockage).sansDepasser).toBe(true);
    });

    it('propose l’option « Sans repère », décochée, avec son aide sous la case', async () => {
      const { racine } = await monter();
      const option = element(racine, 'option-sans-repere');
      const caseACocher = option.querySelector('input');

      expect(caseACocher?.type).toBe('checkbox');
      expect(caseACocher?.checked).toBe(false);
      expect(propre(option.textContent)).toContain('Sans repère');
      expect(propre(element(racine, 'aide-sans-repere')?.textContent)).toBe(
        propre(descriptionSansRepere()),
      );
    });

    it('lance une partie « Sans repère » une fois la case cochée, et la retient', async () => {
      const { fixture, racine, stockage } = await monter();
      element(racine, 'option-sans-repere').querySelector('input')?.click();
      await fixture.whenStable();
      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(sessionEnregistree(stockage)?.configuration.sansRepere).toBe(true);
      expect(lireReglages(stockage).sansRepere).toBe(true);
    });

    it('se joue à deux', async () => {
      const { racine } = await monter(['Alice', 'Bruno']);

      expect(absent(racine, 'joueurs-manquants')).toBe(true);
      expect(boutonLancer(racine)?.disabled).toBe(false);
    });

    it('demande d’ajouter des joueurs quand il n’y en a qu’un de présent', async () => {
      const { racine } = await monter(['Alice', 'Bruno'], { enPause: ['Bruno'] });

      expect(propre(element(racine, 'joueurs-manquants').textContent)).toContain(
        'Il faut au moins 2 joueurs pour jouer au Chrono à l’aveugle.',
      );
      expect(boutonLancer(racine)).toBeUndefined();
    });

    it('propose de reprendre une partie arrêtée en chemin', async () => {
      const { racine } = await monter(TROIS_JOUEURS, { session: { etape: { phase: 'chrono' } } });
      expect(absent(racine, 'partie-en-cours')).toBe(true);

      TestBed.resetTestingModule();
      const enCours = await monter(TROIS_JOUEURS, {
        session: {
          version: 1,
          configuration: { prenoms: TROIS_JOUEURS, manches: 3 },
          manche: 1,
          joueur: 1,
          temps: [962, null, null],
          manchesJouees: [],
          etape: { phase: 'chrono', depart: 1_234 },
        },
      });
      expect(absent(enCours.racine, 'partie-en-cours')).toBe(false);
    });
  });

  describe('réglages du téléphone', () => {
    it('décrit les sons et les vibrations du Chrono à l’aveugle', async () => {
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
    it('reprend le nombre de manches de la partie précédente', async () => {
      const { racine } = await monter(TROIS_JOUEURS, { reglages: { manches: 5 } });

      expect(champ(racine, '5 manches').checked).toBe(true);
      expect(champ(racine, '3 manches').checked).toBe(false);
    });

    it('lance aux cibles habituelles quand la partie précédente avait les cibles « petits »', async () => {
      const { fixture, racine, stockage } = await monter(TROIS_JOUEURS, {
        reglages: { manches: 5, cibles: 'petits' },
      });

      expect(champ(racine, '5 manches').checked).toBe(true);
      boutonLancer(racine)?.click();
      await fixture.whenStable();

      const session = sessionEnregistree(stockage);
      expect(session?.configuration.cibles).toBeUndefined();
      expect(session !== null && cibleEnCours(session)).toBe(10);
      const retenus = stockage.lire<unknown>(
        CLE_REGLAGES_CHRONO,
        null,
        (valeur): valeur is unknown => valeur !== undefined,
      );
      expect(retenus).toEqual({
        manches: 5,
        sansDepasser: false,
        sansRepere: false,
      });
    });

    it('reprend l’option « Sans dépasser » de la partie précédente', async () => {
      const { racine } = await monter(TROIS_JOUEURS, {
        reglages: { manches: 3, sansDepasser: true },
      });

      expect(element(racine, 'option-sans-depasser').querySelector('input')?.checked).toBe(true);
    });

    it('reprend l’option « Sans repère » de la partie précédente', async () => {
      const { racine } = await monter(TROIS_JOUEURS, {
        reglages: { manches: 3, sansDepasser: false, sansRepere: true },
      });

      expect(element(racine, 'option-sans-repere').querySelector('input')?.checked).toBe(true);
    });

    it('retombe sur 3 manches devant un réglage retenu illisible', async () => {
      const { racine } = await monter(TROIS_JOUEURS, { reglages: { manches: 10 } });

      expect(champ(racine, '3 manches').checked).toBe(true);
    });

    it('retient les manches choisies et le jeu, au lancement', async () => {
      const { fixture, racine, stockage } = await monter();
      const cinq = champ(racine, '5 manches');
      cinq.checked = true;
      cinq.dispatchEvent(new Event('change', { bubbles: true }));
      await fixture.whenStable();

      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(lireReglages(stockage)).toEqual({
        manches: 5,
        sansDepasser: false,
        sansRepere: false,
      });
      expect(lireDernierJeu(stockage)).toBe('le-chrono');
    });
  });
});
