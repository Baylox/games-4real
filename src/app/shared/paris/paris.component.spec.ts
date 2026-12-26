import { Component, inject, Injectable } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { HORLOGE } from '../../core/horloge.token';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../core/joueurs/joueurs';
import { creerStockageEnMemoire, type Stockage } from '../../core/stockage/stockage';
import { StockageService } from '../../core/stockage/stockage.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../core/toucher/toucher';
import { BilanDesParisComponent } from './bilan-des-paris.component';
import { OptionParisComponent } from './option-paris.component';
import { creerParisDuJeu } from './paris-du-jeu';
import { PriseDeParisComponent } from './prise-de-paris.component';

const DUEL = ['Léa', 'Bruno'];

/** Un jeu d'échecs réduit à ses paris. */
@Injectable()
class JeuDEssai {
  readonly paris = creerParisDuJeu('essai', DUEL);
}

@Component({
  selector: 'app-essai-paris',
  imports: [BilanDesParisComponent, OptionParisComponent, PriseDeParisComponent],
  template: `
    <app-option-paris />
    @if (jeu.paris.enCours()) {
      <app-prise-de-paris [paris]="jeu.paris" />
    } @else {
      <app-bilan-des-paris [paris]="jeu.paris" gagnant="Léa" fin="mat" />
    }
  `,
})
class EssaiParisComponent {
  readonly jeu = inject(JeuDEssai);
}

interface Montage {
  readonly fixture: ComponentFixture<EssaiParisComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  /** Fait avancer l'horloge du téléphone. */
  readonly attendre: (millisecondes: number) => void;
}

async function monter(
  presents: readonly string[],
  stockage = creerStockageEnMemoire(),
): Promise<Montage> {
  stockage.ecrire(CLE_JOUEURS, presents);
  let maintenant = 1_000_000;
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      JeuDEssai,
      { provide: StockageService, useValue: stockage },
      { provide: HORLOGE, useValue: () => maintenant },
    ],
  });
  const fixture = TestBed.createComponent(EssaiParisComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    stockage,
    attendre: (millisecondes) => (maintenant += millisecondes),
  };
}

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/[\s\u00a0]+/g, ' ').trim() ?? '';

const lire = (racine: HTMLElement, testId: string): string =>
  propre(racine.querySelector(`[data-testid="${testId}"]`)?.textContent);

/**
 * Touche un bouton ou un choix, en prenant son temps : un toucher trop rapproché de l'arrivée
 * de l'écran serait pris pour une maladresse. `aussitot` touche sans laisser passer le temps.
 */
async function toucher(
  { fixture, racine, attendre }: Montage,
  libelle: string,
  { aussitot = false } = {},
): Promise<void> {
  if (!aussitot) {
    attendre(DELAI_ENTRE_DEUX_TOUCHERS);
  }
  const cible = Array.from(racine.querySelectorAll<HTMLElement>('button, label')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
  if (cible === undefined) {
    throw new Error(`« ${libelle} » introuvable`);
  }
  cible.click();
  await fixture.whenStable();
}

async function parier(montage: Montage, choix: readonly string[]): Promise<void> {
  await toucher(montage, 'C’est moi');
  for (const libelle of choix) {
    await toucher(montage, libelle);
  }
  await toucher(montage, 'C’est parié');
}

async function ouvrir(montage: Montage): Promise<void> {
  montage.fixture.componentInstance.jeu.paris.ouvrir(DUEL, ['mat', 'nulle']);
  await montage.fixture.whenStable();
}

const TABLE = ['Bruno', 'Léa', 'Tom', 'Emma'];

describe('le pari de la table', () => {
  it('se propose à trois présents, coché, et le téléphone retient le choix', async () => {
    const montage = await monter(['Bruno', 'Léa', 'Tom']);
    const case_ = montage.racine.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(case_?.checked).toBe(true);
    case_?.click();
    await ouvrir(montage);
    expect(montage.racine.querySelector('app-prise-de-paris')).toBeNull();

    const ensuite = await monter(['Bruno', 'Léa', 'Tom'], montage.stockage);
    expect(ensuite.racine.querySelector<HTMLInputElement>('input')?.checked).toBe(false);
  });

  it('à deux présents, un troisième en pause compris, rien ne change', async () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS_EN_PAUSE, ['Tom']);
    const montage = await monter(['Bruno', 'Léa', 'Tom'], stockage);
    await ouvrir(montage);
    expect(montage.racine.querySelector('input')).toBeNull();
    expect(propre(montage.racine.textContent)).toBe('');
  });

  it('chacun parie en secret, puis la table répond et les paris se dévoilent', async () => {
    const montage = await monter(TABLE);
    const { racine } = montage;
    await ouvrir(montage);
    expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Tom');
    await toucher(montage, 'C’est moi');
    const valider = Array.from(racine.querySelectorAll('button')).at(-1);
    expect(valider?.disabled).toBe(true);
    await toucher(montage, 'Léa');
    await toucher(montage, 'Léa (blancs)');
    expect(valider?.disabled).toBe(true);
    await toucher(montage, 'Mat ou abandon');
    await toucher(montage, 'C’est parié');

    // Emma ne voit rien des paris de Tom, et repart de zéro.
    expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Emma');
    expect(propre(racine.textContent)).not.toContain('blancs');
    await toucher(montage, 'C’est moi');
    expect(racine.querySelectorAll('input[type="radio"]:checked')).toHaveLength(0);
    for (const libelle of ['Bruno', 'Bruno (noirs)', 'Nulle', 'C’est parié']) {
      await toucher(montage, libelle);
    }

    // Rien ne se dévoile avant la réponse de la table.
    expect(racine.querySelector('[data-testid="parieur"]')).toBeNull();
    await toucher(montage, 'Léa (blancs)');
    expect(lire(racine, 'meilleur-flair')).toBe('Meilleur flair : Tom');
    expect(lire(racine, 'defi')).toBe('Tom peut défier Léa.');
    expect(racine.querySelectorAll('[data-testid="parieur"]')).toHaveLength(2);
    expect(lire(racine, 'parieur')).toContain('3 paris justes');

    // Une réponse touchée par erreur se corrige.
    await toucher(montage, 'Corriger la réponse');
    await toucher(montage, 'Bruno (noirs)');
    expect(lire(racine, 'parieur')).toContain('2 paris justes');
  });

  describe('la réponse de la table', () => {
    async function apresLesParis(): Promise<Montage> {
      const montage = await monter(TABLE);
      await ouvrir(montage);
      await parier(montage, ['Léa', 'Léa (blancs)', 'Mat ou abandon']);
      await parier(montage, ['Bruno', 'Bruno (noirs)', 'Nulle']);
      return montage;
    }

    const titre = (racine: HTMLElement, testId: string) =>
      racine.querySelector(`[data-testid="${testId}"]`);

    it('met le focus sur le titre du bilan, puis sur la question après « Corriger »', async () => {
      const montage = await apresLesParis();
      const { racine } = montage;
      await toucher(montage, 'Léa (blancs)');
      expect(titre(racine, 'meilleur-flair')).not.toBeNull();
      expect(document.activeElement).toBe(titre(racine, 'meilleur-flair'));

      await toucher(montage, 'Corriger la réponse');
      expect(titre(racine, 'question-dame')).not.toBeNull();
      expect(document.activeElement).toBe(titre(racine, 'question-dame'));
    });

    it('« On ne sait plus » : le pari sur la dame ne compte pour personne', async () => {
      const montage = await apresLesParis();
      const { racine } = montage;
      await toucher(montage, 'On ne sait plus');

      const parieurs = Array.from(racine.querySelectorAll('[data-testid="parieur"]'));
      expect(parieurs).toHaveLength(2);
      const paris = (parieur: Element) =>
        Array.from(parieur.querySelectorAll('li')).map((pari) => propre(pari.textContent));
      expect(paris(parieurs[0])).toContain('Qui perd sa dame en premier ? Léa. Ne compte pas');
      expect(paris(parieurs[1])).toContain('Qui perd sa dame en premier ? Bruno. Ne compte pas');

      // Tom : le vainqueur et la fin justes, la dame hors du compte.
      const entete = (parieur: Element) =>
        Array.from(parieur.querySelectorAll(':scope p'))
          .slice(0, 2)
          .map((ligne) => propre(ligne.textContent));
      expect(entete(parieurs[0])).toEqual(['Tom', '2 paris justes']);
      expect(entete(parieurs[1])).toEqual(['Emma', '0 pari juste']);
      expect(lire(racine, 'meilleur-flair')).toBe('Meilleur flair : Tom');
    });
  });

  it('se reprend après un rechargement au même parieur, téléphone caché', async () => {
    const montage = await monter(TABLE);
    await ouvrir(montage);
    await parier(montage, ['Léa', 'Léa (blancs)', 'Nulle']);
    await toucher(montage, 'C’est moi');
    const { racine } = await monter(TABLE, montage.stockage);
    expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Emma');
    expect(racine.querySelector('input[type="radio"]')).toBeNull();
  });

  it('décoché avant la partie suivante, efface les paris de la partie laissée en plan', async () => {
    const montage = await monter(TABLE);
    await ouvrir(montage);
    await parier(montage, ['Léa', 'Léa (blancs)', 'Nulle']);

    // On quitte l'écran sans « Quitter » : les paris de Tom restent à reprendre.
    const ensuite = await monter(TABLE, montage.stockage);
    expect(ensuite.fixture.componentInstance.jeu.paris.enCours()).toBe(true);
    ensuite.racine.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click();
    await ensuite.fixture.whenStable();
    await ouvrir(ensuite);

    const paris = ensuite.fixture.componentInstance.jeu.paris;
    expect(paris.enCours()).toBe(false);
    expect(paris.table()).toBeNull();
    expect(ensuite.racine.querySelector('app-prise-de-paris')).toBeNull();
    expect(propre(ensuite.racine.querySelector('app-bilan-des-paris')?.textContent)).toBe('');
    const estObjet = (valeur: unknown): valeur is object | 'absent' => typeof valeur === 'object';
    expect(montage.stockage.lire('essai:paris', 'absent', estObjet)).toBe('absent');

    // Un rechargement, sur le même duel, ne fait pas revenir l'ancien tour de paris.
    const recharge = await monter(TABLE, montage.stockage);
    expect(recharge.fixture.componentInstance.jeu.paris.enCours()).toBe(false);
    expect(recharge.fixture.componentInstance.jeu.paris.table()).toBeNull();
    expect(recharge.racine.querySelector('app-prise-de-paris')).toBeNull();
    expect(propre(recharge.racine.querySelector('app-bilan-des-paris')?.textContent)).toBe('');
  });

  it('se clôt sans attendre tout le monde ; sans aucun pari, la fin n’en parle pas', async () => {
    const montage = await monter(TABLE);
    await ouvrir(montage);
    await toucher(montage, 'Clore les paris et jouer');
    expect(montage.racine.querySelector('app-prise-de-paris')).toBeNull();
    expect(propre(montage.racine.querySelector('app-bilan-des-paris')?.textContent)).toBe('');
  });

  describe('un double toucher sur « C’est parié »', () => {
    const titre = (racine: HTMLElement) => propre(racine.querySelector('h1')?.textContent);

    async function apresLePariDeTom(): Promise<Montage> {
      const montage = await monter(TABLE);
      await ouvrir(montage);
      await parier(montage, ['Léa', 'Léa (blancs)', 'Nulle']);
      expect(titre(montage.racine)).toBe('Passe le téléphone à Emma');
      return montage;
    }

    it('ne clôt pas les paris : Emma reste attendue', async () => {
      const montage = await apresLePariDeTom();
      await toucher(montage, 'Clore les paris et jouer', { aussitot: true });
      expect(montage.racine.querySelector('app-prise-de-paris')).not.toBeNull();
      expect(titre(montage.racine)).toBe('Passe le téléphone à Emma');
    });

    it('n’ouvre pas les paris d’Emma sous les yeux de Tom', async () => {
      const montage = await apresLePariDeTom();
      montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS - 1);
      await toucher(montage, 'C’est moi', { aussitot: true });
      expect(titre(montage.racine)).toBe('Passe le téléphone à Emma');
      expect(montage.racine.querySelector('input[type="radio"]')).toBeNull();
    });

    it('passé le délai, « C’est moi » ouvre les paris d’Emma', async () => {
      const montage = await apresLePariDeTom();
      montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucher(montage, 'C’est moi', { aussitot: true });
      expect(titre(montage.racine)).toBe('Emma, fais tes paris');
    });

    it('passé le délai, « Clore les paris et jouer » clôt les paris', async () => {
      const montage = await apresLePariDeTom();
      montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucher(montage, 'Clore les paris et jouer', { aussitot: true });
      expect(montage.racine.querySelector('app-prise-de-paris')).toBeNull();
    });
  });

  describe('un double toucher sur « Lancer la partie »', () => {
    const titre = (racine: HTMLElement) => propre(racine.querySelector('h1')?.textContent);

    it('ne clôt pas les paris avant que quiconque ait parié', async () => {
      const montage = await monter(TABLE);
      await ouvrir(montage);
      montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS - 1);
      await toucher(montage, 'Clore les paris et jouer', { aussitot: true });
      expect(montage.racine.querySelector('app-prise-de-paris')).not.toBeNull();
      expect(titre(montage.racine)).toBe('Passe le téléphone à Tom');
    });

    it('n’ouvre pas les paris du premier parieur', async () => {
      const montage = await monter(TABLE);
      await ouvrir(montage);
      montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS - 1);
      await toucher(montage, 'C’est moi', { aussitot: true });
      expect(titre(montage.racine)).toBe('Passe le téléphone à Tom');
      expect(montage.racine.querySelector('input[type="radio"]')).toBeNull();
    });

    it('passé le délai, « C’est moi » ouvre les paris du premier parieur', async () => {
      const montage = await monter(TABLE);
      await ouvrir(montage);
      montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucher(montage, 'C’est moi', { aussitot: true });
      expect(titre(montage.racine)).toBe('Tom, fais tes paris');
    });

    it('passé le délai, « Clore les paris et jouer » clôt les paris', async () => {
      const montage = await monter(TABLE);
      await ouvrir(montage);
      montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucher(montage, 'Clore les paris et jouer', { aussitot: true });
      expect(montage.racine.querySelector('app-prise-de-paris')).toBeNull();
    });
  });

  it('oublie des paris abîmés, ou ceux d’un autre duel', async () => {
    const montage = await monter(TABLE);
    await ouvrir(montage);
    const { stockage } = montage;
    const relire = (duellistes: readonly string[]) => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [{ provide: StockageService, useValue: stockage }],
      });
      return TestBed.runInInjectionContext(() => creerParisDuJeu('essai', duellistes).enCours());
    };
    expect(relire(DUEL)).toBe(true);
    expect(relire(['Tom', 'Bruno'])).toBe(false);
    stockage.ecrire('essai:paris', { version: 1, paris: 'rien' });
    expect(relire(DUEL)).toBe(false);
  });
});
