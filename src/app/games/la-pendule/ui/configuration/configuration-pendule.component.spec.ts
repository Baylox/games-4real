import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_REGLAGES_PENDULE, CLE_SESSION_PENDULE } from '../../session/cles';
import { lireReglages } from '../../session/reglages';
import type { SessionPendule } from '../../session/types';
import { estSessionPendule } from '../../session/validation';
import {
  descriptionArmageddon,
  descriptionSons,
  descriptionVibrations,
  exempleDePartie,
  reglesDuJeu,
} from '../libelles';
import { SessionPenduleStore } from '../session-pendule.store';
import { ConfigurationPenduleComponent } from './configuration-pendule.component';

const FAMILLE = ['Bruno', 'Léa', 'Tom'];

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationPenduleComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

interface Appareil {
  readonly enPause?: readonly string[];
  readonly session?: unknown;
  /** Réglages retenus de la partie précédente ; rien d'enregistré si absent. */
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
    stockage.ecrire(CLE_REGLAGES_PENDULE, reglages);
  }
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_PENDULE, session);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'la-pendule/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: SonService, useValue: { disponible: true, jouer: () => undefined } },
      { provide: VibrationService, useValue: { disponible: true, vibrer: () => undefined } },
      SessionPenduleStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationPenduleComponent);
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

const caseArmageddon = (racine: HTMLElement): HTMLInputElement => {
  const trouve = element(racine, 'option-armageddon').querySelector('input');
  if (trouve === null) {
    throw new Error('Case « Armageddon » introuvable');
  }
  return trouve;
};

async function cocher(montage: Montage, libelle: string): Promise<void> {
  champ(montage.racine, libelle).click();
  await montage.fixture.whenStable();
}

function sessionEnregistree(stockage: Stockage): SessionPendule | null {
  return stockage.lire<SessionPendule | null>(
    CLE_SESSION_PENDULE,
    null,
    (valeur): valeur is SessionPendule | null => valeur === null || estSessionPendule(valeur),
  );
}

describe('ConfigurationPenduleComponent', () => {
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

    it('propose « Voir une démo » juste sous les règles, repliée, même sans assez de joueurs', async () => {
      for (const prenoms of [FAMILLE, ['Léa']]) {
        const { racine } = await monter(prenoms);
        const demo = element<HTMLDetailsElement>(racine, 'demo');

        expect(demo.open).toBe(false);
        expect(propre(demo.querySelector('summary')?.textContent)).toBe('Voir une démo');
        expect(
          element(racine, 'regles').compareDocumentPosition(demo) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        TestBed.resetTestingModule();
      }
    });
  });

  describe('choix des joueurs et des temps', () => {
    it('propose les deux premiers présents, 5 minutes chacun et aucun ajout', async () => {
      const { racine } = await monter(['Bruno', 'Léa', 'Tom'], { enPause: ['Bruno'] });

      expect(choix(racine, 'blancs').value).toBe('Léa');
      expect(choix(racine, 'noirs').value).toBe('Tom');
      expect(Array.from(choix(racine, 'blancs').options).map((option) => option.value)).toEqual([
        'Léa',
        'Tom',
      ]);
      expect(champ(racine, '5 minutes pour les blancs').checked).toBe(true);
      expect(champ(racine, '5 minutes pour les noirs').checked).toBe(true);
      expect(champ(racine, 'Aucun').checked).toBe(true);
    });

    it('accorde « minute » au singulier', async () => {
      const { racine } = await monter();

      expect(champ(racine, '1 minute pour les blancs').checked).toBe(false);
      expect(champ(racine, '30 minutes pour les noirs').checked).toBe(false);
    });

    it('règle le temps de chacun séparément, et l’ajout', async () => {
      const montage = await monter();
      await cocher(montage, '5 minutes pour les blancs');
      await cocher(montage, '15 minutes pour les noirs');
      await cocher(montage, '2 s');

      bouton(montage.racine, 'Lancer la partie')?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration).toEqual({
        prenoms: ['Bruno', 'Léa'],
        minutes: [5, 15],
        ajout: 2,
        armageddon: false,
      });
    });

    it('inverse les couleurs : chacun garde son temps', async () => {
      const montage = await monter();
      await cocher(montage, '15 minutes pour les noirs');
      bouton(montage.racine, 'Inverser les couleurs')?.click();
      await montage.fixture.whenStable();

      expect(choix(montage.racine, 'blancs').value).toBe('Léa');
      expect(choix(montage.racine, 'noirs').value).toBe('Bruno');
      expect(champ(montage.racine, '15 minutes pour les blancs').checked).toBe(true);
      expect(champ(montage.racine, '5 minutes pour les noirs').checked).toBe(true);
    });

    it('refuse le même joueur des deux côtés', async () => {
      const montage = await monter();
      await choisir(montage, 'noirs', 'Bruno');

      expect(propre(montage.racine.querySelector('[role="alert"]')?.textContent)).toBe(
        'Choisis deux joueurs différents.',
      );
      expect(bouton(montage.racine, 'Lancer la partie')?.disabled).toBe(true);
    });
  });

  describe('option « Armageddon »', () => {
    it('est proposée décochée, avec sa description', async () => {
      const { racine } = await monter();
      const option = element(racine, 'option-armageddon');

      expect(propre(option.textContent)).toContain('Armageddon');
      expect(caseArmageddon(racine).checked).toBe(false);
      expect(propre(element(racine, 'aide-armageddon').textContent)).toBe(
        propre(descriptionArmageddon()),
      );
      expect(option.contains(element(racine, 'aide-armageddon'))).toBe(true);
    });

    it('se lance avec la partie et se retient pour la suivante', async () => {
      const montage = await monter();
      caseArmageddon(montage.racine).click();
      await montage.fixture.whenStable();

      bouton(montage.racine, 'Lancer la partie')?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.armageddon).toBe(true);
      expect(lireReglages(montage.stockage).armageddon).toBe(true);
    });

    it('inverse les couleurs : les joueurs changent de couleur, les temps restent aux couleurs', async () => {
      const montage = await monter(FAMILLE, {
        reglages: { prenoms: ['Léa', 'Bruno'], minutes: [10, 5], ajout: 0, armageddon: true },
      });
      bouton(montage.racine, 'Inverser les couleurs')?.click();
      await montage.fixture.whenStable();

      expect(choix(montage.racine, 'blancs').value).toBe('Bruno');
      expect(choix(montage.racine, 'noirs').value).toBe('Léa');
      expect(champ(montage.racine, '10 minutes pour les blancs').checked).toBe(true);
      expect(champ(montage.racine, '5 minutes pour les noirs').checked).toBe(true);
    });
  });

  describe('lancement', () => {
    it('lance la partie, ouvre la pendule et retient les réglages et le jeu', async () => {
      const montage = await monter();
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate');
      await choisir(montage, 'blancs', 'Léa');
      await choisir(montage, 'noirs', 'Bruno');
      await cocher(montage, '15 minutes pour les blancs');
      await cocher(montage, '5 minutes pour les noirs');

      bouton(montage.racine, 'Lancer la partie')?.click();
      await montage.fixture.whenStable();

      const session = sessionEnregistree(montage.stockage);
      expect(session?.configuration).toEqual({
        prenoms: ['Léa', 'Bruno'],
        minutes: [15, 5],
        ajout: 0,
        armageddon: false,
      });
      expect(session?.etape).toEqual({ phase: 'pret' });
      expect(naviguer).toHaveBeenCalledWith(['/la-pendule/partie']);
      expect(lireReglages(montage.stockage)).toEqual({
        prenoms: ['Léa', 'Bruno'],
        minutes: [15, 5],
        ajout: 0,
        armageddon: false,
      });
      expect(lireDernierJeu(montage.stockage)).toBe('la-pendule');
    });

    it('reprend les joueurs, leurs couleurs, leurs temps et l’ajout de la partie précédente', async () => {
      const { racine } = await monter(FAMILLE, {
        reglages: { prenoms: ['Léa', 'Bruno'], minutes: [15, 5], ajout: 5 },
      });

      expect(choix(racine, 'blancs').value).toBe('Léa');
      expect(choix(racine, 'noirs').value).toBe('Bruno');
      expect(champ(racine, '15 minutes pour les blancs').checked).toBe(true);
      expect(champ(racine, '5 minutes pour les noirs').checked).toBe(true);
      expect(champ(racine, '5 s').checked).toBe(true);
    });

    it('reprend l’option « Armageddon » de la partie précédente', async () => {
      const { racine } = await monter(FAMILLE, {
        reglages: { prenoms: ['Léa', 'Bruno'], minutes: [5, 3], ajout: 0, armageddon: true },
      });

      expect(caseArmageddon(racine).checked).toBe(true);
    });

    it('demande d’ajouter des joueurs quand il n’y en a qu’un de présent', async () => {
      const { racine } = await monter(['Bruno', 'Léa'], { enPause: ['Léa'] });

      expect(propre(element(racine, 'joueurs-manquants').textContent)).toContain(
        'Il faut au moins 2 joueurs pour jouer à La pendule d’échecs.',
      );
      expect(bouton(racine, 'Lancer la partie')).toBeUndefined();
    });

    it('propose de reprendre une partie arrêtée en chemin', async () => {
      const { racine } = await monter(FAMILLE, {
        session: {
          version: 1,
          configuration: { prenoms: ['Léa', 'Bruno'], minutes: [15, 5], ajout: 0 },
          restants: [900_000, 300_000],
          etape: { phase: 'pause', joueur: 1, apresRechargement: false },
        },
      });

      expect(absent(racine, 'partie-en-cours')).toBe(false);
    });

    it('décrit les sons et les vibrations de la pendule', async () => {
      const { racine } = await monter();

      expect(propre(element(racine, 'reglage-sons').textContent)).toContain(descriptionSons());
      expect(propre(element(racine, 'reglage-vibrations').textContent)).toContain(
        descriptionVibrations(),
      );
    });
  });
});
