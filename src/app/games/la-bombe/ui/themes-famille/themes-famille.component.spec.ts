import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { HORLOGE } from '../../../../core/horloge.token';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../../../core/toucher/toucher';
import { TransfertService } from '../../../../core/transfert/transfert.service';
import { fournirMotsFamilleAuTransfert } from '../../../intrus/ui/mots-famille.service';
import { fournirAlibisFamilleAuTransfert } from '../../../les-complices/ui/alibis-famille.service';
import { CLE_THEMES_FAMILLE_BOMBE } from '../../session/cles';
import { fournirThemesFamilleAuTransfert } from '../themes-famille.service';
import { ThemesFamilleComponent } from './themes-famille.component';

const TONTON = 'Une manie de tonton Gérard';
const VACANCES = 'Nos vacances à La Baule';
const NOEL = 'Le Noël du sapin penché';

const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('ThemesFamilleComponent', () => {
  let fixture: ComponentFixture<ThemesFamilleComponent>;
  let racine: HTMLElement;
  let stockage: Stockage;
  let maintenant = 0;

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function monter(enregistre?: unknown): Promise<void> {
    stockage = creerStockageEnMemoire();
    maintenant = 1_000_000;
    if (enregistre !== undefined) {
      stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, enregistre);
    }
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StockageService, useValue: stockage },
        { provide: HORLOGE, useValue: () => maintenant },
        fournirMotsFamilleAuTransfert(),
        fournirThemesFamilleAuTransfert(),
        fournirAlibisFamilleAuTransfert(),
      ],
    });
    fixture = TestBed.createComponent(ThemesFamilleComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const texte = (noeud: Element | null | undefined): string =>
    noeud?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  const parTestId = (testId: string): HTMLElement | null =>
    racine.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

  function champ(): HTMLInputElement {
    const etiquette = Array.from(racine.querySelectorAll('label')).find(
      (candidate) => texte(candidate) === 'Nouveau thème',
    );
    const trouve = etiquette && racine.querySelector<HTMLInputElement>(`#${etiquette.htmlFor}`);
    if (!trouve) {
      throw new Error('Champ « Nouveau thème » introuvable');
    }
    return trouve;
  }

  async function saisir(valeur: string): Promise<void> {
    const cible = champ();
    cible.value = valeur;
    cible.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  }

  async function ajouter(valeur: string): Promise<void> {
    await saisir(valeur);
    champ()
      .closest('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }

  const lignes = (): HTMLElement[] =>
    Array.from(racine.querySelectorAll<HTMLElement>('[data-testid="theme-famille"]'));

  const themesAffiches = (): string[] =>
    lignes().map((ligne) => texte(ligne.querySelector('[data-testid="texte-theme"]')));

  const themesEnregistres = (): unknown =>
    stockage.lire<unknown>(CLE_THEMES_FAMILLE_BOMBE, null, estQuelconque);

  const erreur = (): string => texte(parTestId('erreur-theme'));

  function boutonRetirer(ligne: HTMLElement): HTMLButtonElement {
    const bouton = ligne.querySelector('button');
    if (bouton === null) {
      throw new Error('Bouton de retrait introuvable');
    }
    return bouton;
  }

  describe('à l’arrivée', () => {
    it('s’intitule « Thèmes de la famille » et ramène à La bombe, en haut et en bas', async () => {
      await monter();

      expect(texte(racine.querySelector('h1'))).toBe('Thèmes de la famille');
      const retour = racine.querySelector<HTMLAnchorElement>('a.retour');
      expect(texte(retour)).toBe('La bombe');
      expect(retour?.getAttribute('href')).toBe('/la-bombe');
      const bas = racine.querySelector<HTMLAnchorElement>('.zone-pouce a');
      expect(texte(bas)).toBe('Revenir à La bombe');
      expect(bas?.getAttribute('href')).toBe('/la-bombe');
    });

    it('invite à écrire le premier thème quand il n’y en a aucun', async () => {
      await monter();

      expect(lignes()).toEqual([]);
      expect(texte(parTestId('aucun-theme'))).toContain('Aucun thème pour l’instant');
      expect(erreur()).toBe('');
    });

    it('liste les thèmes déjà écrits, avec leur nombre', async () => {
      await monter([TONTON, VACANCES]);

      expect(themesAffiches()).toEqual([TONTON, VACANCES]);
      expect(texte(parTestId('compte-themes'))).toBe('2 thèmes');
      expect(parTestId('aucun-theme')).toBeNull();
    });

    it('ne trouve aucun thème dans une valeur illisible', async () => {
      await monter({ themes: 'cassé' });

      expect(lignes()).toEqual([]);
    });
  });

  describe('thèmes repris d’un autre téléphone', () => {
    it('les montre sans que l’écran soit recréé', async () => {
      await monter([TONTON]);

      TestBed.inject(TransfertService).reprendre({
        joueurs: [],
        enPause: [],
        motsFamille: [],
        themesFamille: [VACANCES, NOEL],
        preferences: {
          affichageMot: 'maintenir',
          sons: true,
          vibrations: true,
          grandTexte: false,
          fortContraste: null,
        },
      });
      await fixture.whenStable();

      expect(themesAffiches()).toEqual([TONTON, VACANCES, NOEL]);
      expect(texte(parTestId('compte-themes'))).toBe('3 thèmes');
    });
  });

  describe('ajout d’un thème', () => {
    it('l’ajoute à la liste, le garde sur l’appareil et vide le champ', async () => {
      await monter();

      await ajouter('  Une manie   de tonton Gérard ');

      expect(themesAffiches()).toEqual([TONTON]);
      expect(themesEnregistres()).toEqual([TONTON]);
      expect(champ().value).toBe('');
      expect(erreur()).toBe('');
      expect(texte(parTestId('compte-themes'))).toBe('1 thème');
    });

    it('rend la main au champ, pour enchaîner les thèmes', async () => {
      await monter();
      document.body.appendChild(racine);

      await ajouter(TONTON);

      expect(document.activeElement).toBe(champ());
      racine.remove();
    });

    it('annonce l’ajout dans la région de statut', async () => {
      await monter();

      await ajouter('  Une manie   de tonton Gérard ');

      expect(texte(parTestId('annonce'))).toBe(`Thème « ${TONTON} » ajouté.`);
      expect(parTestId('annonce')?.getAttribute('role')).toBe('status');
    });

    it('ne dit rien quand l’ajout est refusé', async () => {
      await monter();

      await ajouter('');

      expect(texte(parTestId('annonce'))).toBe('');
    });

    it('met le focus sur le message « complet » quand l’ajout remplit la liste', async () => {
      await monter(Array.from({ length: 49 }, (_, i) => `Thème numéro ${i}`));
      document.body.appendChild(racine);

      await ajouter(TONTON);

      const complet = parTestId('complet');
      expect(complet).not.toBeNull();
      expect(complet?.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(complet);
      expect(texte(parTestId('annonce'))).toBe(`Thème « ${TONTON} » ajouté.`);
      racine.remove();
    });

    it('ne reproche pas un champ vide avant qu’on ait tenté d’ajouter', async () => {
      await monter();

      await saisir('Une');
      await saisir('');

      expect(erreur()).toBe('');
    });

    it('demande un thème quand le champ est vide', async () => {
      await monter();

      await ajouter('');

      expect(erreur()).toBe('Écris un thème.');
      expect(champ().getAttribute('aria-invalid')).toBe('true');
      expect(lignes()).toEqual([]);
    });

    it('refuse un thème de plus de 60 caractères, dès la saisie', async () => {
      await monter();

      await saisir('a'.repeat(61));

      expect(erreur()).toBe('Un thème tient en 60 caractères au plus. Raccourcis-le.');
      await ajouter('a'.repeat(61));
      expect(lignes()).toEqual([]);
    });

    it('refuse un thème déjà écrit, même autrement orthographié, en le nommant', async () => {
      await monter([TONTON]);

      await ajouter('UNE MANIE DE TONTON GERARD');

      expect(erreur()).toBe('« Une manie de tonton Gérard » est déjà dans ta liste.');
      expect(themesAffiches()).toEqual([TONTON]);
      expect(themesEnregistres()).toEqual([TONTON]);
    });

    it('relie le message au champ', async () => {
      await monter();

      expect(champ().getAttribute('aria-describedby')).toBe(parTestId('erreur-theme')?.id);
    });

    it('s’arrête à 50 thèmes, et dit comment en ajouter un autre', async () => {
      await monter(Array.from({ length: 50 }, (_, i) => `Thème numéro ${i}`));

      expect(racine.querySelector('form')).toBeNull();
      expect(texte(parTestId('complet'))).toBe(
        'Tu as 50 thèmes, le maximum. Retire un thème pour en ajouter un autre.',
      );
      expect(lignes()).toHaveLength(50);
    });
  });

  describe('retrait d’un thème', () => {
    it('nomme le thème dans le libellé de son bouton', async () => {
      await monter([TONTON, VACANCES]);

      expect(lignes().map((ligne) => texte(boutonRetirer(ligne)))).toEqual([
        `Retirer le thème ${TONTON}`,
        `Retirer le thème ${VACANCES}`,
      ]);
    });

    it('le retire aussitôt, sans confirmation, de la liste et de l’appareil', async () => {
      await monter([TONTON, VACANCES]);

      boutonRetirer(lignes()[0]).click();
      await fixture.whenStable();

      expect(themesAffiches()).toEqual([VACANCES]);
      expect(themesEnregistres()).toEqual([VACANCES]);
    });

    describe('double toucher sur « Retirer »', () => {
      async function toucherRetirerDuPremier(): Promise<void> {
        boutonRetirer(lignes()[0]).click();
        await fixture.whenStable();
      }

      it('ignore le second toucher qui tombe aussitôt sur le bouton suivant', async () => {
        await monter([TONTON, NOEL, VACANCES]);

        await toucherRetirerDuPremier();
        maintenant += DELAI_ENTRE_DEUX_TOUCHERS - 1;
        await toucherRetirerDuPremier();

        expect(themesAffiches()).toEqual([NOEL, VACANCES]);
        expect(themesEnregistres()).toEqual([NOEL, VACANCES]);
      });

      it('retire le thème suivant quand le second toucher vient après le délai', async () => {
        await monter([TONTON, NOEL, VACANCES]);

        await toucherRetirerDuPremier();
        maintenant += DELAI_ENTRE_DEUX_TOUCHERS;
        await toucherRetirerDuPremier();

        expect(themesAffiches()).toEqual([VACANCES]);
        expect(themesEnregistres()).toEqual([VACANCES]);
      });
    });

    describe('focus et annonce', () => {
      async function monterDansLaPage(enregistre: unknown): Promise<void> {
        await monter(enregistre);
        document.body.appendChild(racine);
      }

      afterEach(() => {
        racine.remove();
      });

      async function retirer(position: number): Promise<void> {
        const bouton = boutonRetirer(lignes()[position]);
        bouton.focus();
        bouton.click();
        await fixture.whenStable();
      }

      it('passe au bouton « Retirer » du thème suivant', async () => {
        await monterDansLaPage([TONTON, NOEL, VACANCES]);

        await retirer(1);

        expect(themesAffiches()).toEqual([TONTON, VACANCES]);
        expect(document.activeElement).toBe(boutonRetirer(lignes()[1]));
      });

      it('revient au bouton du thème précédent après le dernier', async () => {
        await monterDansLaPage([TONTON, VACANCES]);

        await retirer(1);

        expect(document.activeElement).toBe(boutonRetirer(lignes()[0]));
      });

      it('rend la main au champ quand il ne reste aucun thème', async () => {
        await monterDansLaPage([TONTON]);

        await retirer(0);

        expect(parTestId('aucun-theme')).not.toBeNull();
        expect(document.activeElement).toBe(champ());
      });

      it('annonce le retrait dans une région de statut', async () => {
        await monterDansLaPage([NOEL, VACANCES]);
        expect(texte(parTestId('annonce'))).toBe('');

        await retirer(0);

        expect(texte(parTestId('annonce'))).toBe(`Thème « ${NOEL} » retiré.`);
        expect(parTestId('annonce')?.getAttribute('role')).toBe('status');
      });

      it('remplace l’annonce du retrait par celle de l’ajout', async () => {
        await monterDansLaPage([NOEL]);
        await retirer(0);

        await ajouter(TONTON);

        expect(texte(parTestId('annonce'))).toBe(`Thème « ${TONTON} » ajouté.`);
      });
    });

    it('rend le formulaire quand on repasse sous les 50 thèmes', async () => {
      await monter(Array.from({ length: 50 }, (_, i) => `Thème numéro ${i}`));

      boutonRetirer(lignes()[0]).click();
      await fixture.whenStable();

      expect(racine.querySelector('form')).not.toBeNull();
      expect(parTestId('complet')).toBeNull();
    });
  });
});
