import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CLE_MODE_AFFICHAGE_MOT,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { creerStockageEnMemoire } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { SessionIntrusStore } from '../session-intrus.store';
import { ConfigurationComponent } from './configuration.component';

const HUIT_JOUEURS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gaëlle', 'Hugo'];
const TROIS_JOUEURS = HUIT_JOUEURS.slice(0, 3);

type Volet = 'roles' | 'mots' | 'affichage';

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationComponent>;
  readonly racine: HTMLElement;
}

async function monter(
  prenoms: readonly string[] = HUIT_JOUEURS,
  mode: ModeAffichageMot = 'maintenir',
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire('joueurs', prenoms);
  stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, mode);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      SessionIntrusStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return { fixture, racine: fixture.nativeElement as HTMLElement };
}

function element<T extends HTMLElement>(racine: HTMLElement, testId: string): T {
  const trouve = racine.querySelector<T>(`[data-testid="${testId}"]`);
  if (trouve === null) {
    throw new Error(`Élément ${testId} introuvable`);
  }
  return trouve;
}

const volet = (racine: HTMLElement, nom: Volet): HTMLDetailsElement =>
  element<HTMLDetailsElement>(racine, `volet-${nom}`);

const resume = (racine: HTMLElement, nom: Volet): HTMLElement => element(racine, `resume-${nom}`);

const texte = (noeud: Element): string => noeud.textContent?.replace(/\s+/g, ' ').trim() ?? '';

/** Case à cocher ou bouton radio dont le libellé commence par le texte donné. */
function champ(racine: HTMLElement, libelle: string): HTMLInputElement {
  const etiquette = Array.from(racine.querySelectorAll('label')).find((candidate) =>
    texte(candidate).startsWith(libelle),
  );
  const trouve = etiquette?.querySelector('input');
  if (!trouve) {
    throw new Error(`Champ « ${libelle} » introuvable`);
  }
  return trouve;
}

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) => texte(candidat) === libelle,
  );
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

async function basculer(montage: Montage, libelle: string): Promise<void> {
  const cible = champ(montage.racine, libelle);
  cible.checked = cible.type === 'radio' ? true : !cible.checked;
  cible.dispatchEvent(new Event('change', { bubbles: true }));
  await montage.fixture.whenStable();
}

async function cliquer(montage: Montage, libelle: string): Promise<void> {
  bouton(montage.racine, libelle).click();
  await montage.fixture.whenStable();
}

describe('ConfigurationComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('à l’arrivée sur l’écran', () => {
    it('range les réglages dans trois volets : les rôles, les mots, l’affichage du mot', async () => {
      const { racine } = await monter();

      const titres = Array.from(racine.querySelectorAll('[data-testid^="volet-"] summary h2'));
      expect(titres.map(texte)).toEqual(['Les rôles', 'Les mots', 'Affichage du mot']);
    });

    it('présente les trois volets repliés', async () => {
      const { racine } = await monter();

      expect(volet(racine, 'roles').open).toBe(false);
      expect(volet(racine, 'mots').open).toBe(false);
      expect(volet(racine, 'affichage').open).toBe(false);
    });

    it('affiche le réglage actuel de chaque volet replié', async () => {
      const { racine } = await monter();

      expect(texte(resume(racine, 'roles'))).toBe('1 intrus');
      expect(texte(resume(racine, 'mots'))).toBe('Toutes les catégories');
      expect(texte(resume(racine, 'affichage'))).toBe('Maintenir appuyé');
    });

    it('place chaque résumé dans l’en-tête cliquable de son volet', async () => {
      const { racine } = await monter();

      for (const nom of ['roles', 'mots', 'affichage'] as const) {
        expect(resume(racine, nom).closest('summary')).toBe(
          volet(racine, nom).querySelector('summary'),
        );
      }
    });

    it('permet de lancer la partie sans ouvrir de volet', async () => {
      const { racine } = await monter();

      expect(bouton(racine, 'Lancer la partie').disabled).toBe(false);
      expect(racine.querySelector('[role="alert"]')).toBeNull();
    });
  });

  describe('volet des rôles', () => {
    it('contient le nombre d’intrus, le joueur sans mot et le dindon', async () => {
      const { racine } = await monter();
      const roles = volet(racine, 'roles');

      expect(roles.contains(champ(racine, '1 intrus'))).toBe(true);
      expect(roles.contains(champ(racine, 'Ajouter un joueur sans mot'))).toBe(true);
      expect(roles.contains(champ(racine, 'Ajouter un dindon'))).toBe(true);
    });

    it('résume les rôles ajoutés à mesure qu’on les choisit', async () => {
      const montage = await monter();

      await basculer(montage, '2 intrus');
      expect(texte(resume(montage.racine, 'roles'))).toBe('2 intrus');

      await basculer(montage, 'Ajouter un joueur sans mot');
      await basculer(montage, 'Ajouter un dindon');
      expect(texte(resume(montage.racine, 'roles'))).toBe('2 intrus · joueur sans mot · dindon');
    });

    it('retire du résumé un rôle qu’on décoche', async () => {
      const montage = await monter();
      await basculer(montage, 'Ajouter un dindon');

      await basculer(montage, 'Ajouter un dindon');

      expect(texte(resume(montage.racine, 'roles'))).toBe('1 intrus');
    });

    it('explique dans le volet pourquoi une option est indisponible', async () => {
      const { racine } = await monter(TROIS_JOUEURS);

      expect(champ(racine, '2 intrus').disabled).toBe(true);
      expect(texte(volet(racine, 'roles'))).toMatch(
        /Possible à partir de \d+ joueurs avec 2 intrus\./,
      );
    });
  });

  describe('volet des mots', () => {
    it('range les catégories en deux familles, celles pour tout le monde d’abord', async () => {
      const { racine } = await monter();

      const familles = Array.from(volet(racine, 'mots').querySelectorAll('fieldset')).map(
        (famille) => [
          texte(famille.querySelector('legend') ?? famille),
          famille.querySelectorAll('input[type="checkbox"]').length,
        ],
      );
      expect(familles).toEqual([
        ['Pour tout le monde', 8],
        ['Pour les fans', 3],
      ]);
    });

    it('range Star Wars avec les univers pour les fans', async () => {
      const { racine } = await monter();

      const famille = champ(racine, 'Star Wars').closest('fieldset');
      expect(texte(famille?.querySelector('legend') ?? racine)).toBe('Pour les fans');
    });

    it('compte les catégories restantes quand on en décoche une', async () => {
      const montage = await monter();

      await basculer(montage, 'Star Wars');

      expect(texte(resume(montage.racine, 'mots'))).toBe('10 catégories sur 11');
    });

    it('nomme la catégorie quand il n’en reste qu’une', async () => {
      const montage = await monter();
      await cliquer(montage, 'Tout décocher');

      await basculer(montage, 'À table');

      expect(texte(resume(montage.racine, 'mots'))).toBe('À table');
    });

    it('signale en erreur, sur le volet replié, qu’aucune catégorie n’est cochée', async () => {
      const montage = await monter();

      await cliquer(montage, 'Tout décocher');

      const resumeMots = resume(montage.racine, 'mots');
      expect(texte(resumeMots)).toBe('Aucune catégorie');
      expect(resumeMots.dataset['etat']).toBe('erreur');
    });

    it('garde le message d’erreur près du bouton, hors des volets, et bloque le lancement', async () => {
      const montage = await monter();

      await cliquer(montage, 'Tout décocher');

      const alerte = montage.racine.querySelector('[role="alert"]');
      expect(alerte && texte(alerte)).toBe('Coche au moins une catégorie.');
      expect(alerte?.closest('details')).toBeNull();
      expect(bouton(montage.racine, 'Lancer la partie').disabled).toBe(true);
    });

    it('revient à un résumé sans erreur quand on recoche tout', async () => {
      const montage = await monter();
      await cliquer(montage, 'Tout décocher');

      await cliquer(montage, 'Tout cocher');

      const resumeMots = resume(montage.racine, 'mots');
      expect(texte(resumeMots)).toBe('Toutes les catégories');
      expect(resumeMots.dataset['etat']).toBeUndefined();
    });
  });

  describe('volet de l’affichage du mot', () => {
    it('reprend le mode mémorisé dans son résumé', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'toucher');

      expect(texte(resume(racine, 'affichage'))).toBe('Toucher pour afficher');
    });

    it('met son résumé à jour quand on change de mode', async () => {
      const montage = await monter();

      await basculer(montage, 'Toucher pour afficher, toucher pour cacher');

      expect(texte(resume(montage.racine, 'affichage'))).toBe('Toucher pour afficher');
    });
  });

  describe('ouverture des volets', () => {
    it('laisse plusieurs volets ouverts à la fois', async () => {
      const { racine } = await monter();

      // Des <details> qui partagent un attribut name se referment les uns les autres.
      for (const nom of ['roles', 'mots', 'affichage'] as const) {
        expect(volet(racine, nom).hasAttribute('name')).toBe(false);
      }
    });
  });
});
