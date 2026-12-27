import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { HORLOGE } from '../../../../core/horloge.token';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../../../core/toucher/toucher';
import { TransfertService } from '../../../../core/transfert/transfert.service';
import { fournirMotsFamilleAuTransfert } from '../../../intrus/ui/mots-famille.service';
import { fournirThemesFamilleAuTransfert } from '../../../la-bombe/ui/themes-famille.service';
import { fournirAlibisFamilleAuTransfert } from '../alibis-famille.service';
import { CLE_ALIBIS_FAMILLE_COMPLICES } from '../../session/cles';
import { AlibisFamilleComponent } from './alibis-famille.component';

const MAMIE = 'chez mamie Jeanne';
const CHALET = 'au chalet de Megève';
const CAVE = 'dans la cave de Gérard';

const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('AlibisFamilleComponent', () => {
  let fixture: ComponentFixture<AlibisFamilleComponent>;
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
      stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, enregistre);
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
    fixture = TestBed.createComponent(AlibisFamilleComponent);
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
      (candidate) => texte(candidate) === 'Nouvel alibi',
    );
    const trouve = etiquette && racine.querySelector<HTMLInputElement>(`#${etiquette.htmlFor}`);
    if (!trouve) {
      throw new Error('Champ « Nouvel alibi » introuvable');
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
    Array.from(racine.querySelectorAll<HTMLElement>('[data-testid="alibi-famille"]'));

  const alibisAffiches = (): string[] =>
    lignes().map((ligne) => texte(ligne.querySelector('[data-testid="texte-alibi"]')));

  const alibisEnregistres = (): unknown =>
    stockage.lire<unknown>(CLE_ALIBIS_FAMILLE_COMPLICES, null, estQuelconque);

  const erreur = (): string => texte(parTestId('erreur-alibi'));

  function boutonRetirer(ligne: HTMLElement): HTMLButtonElement {
    const bouton = ligne.querySelector('button');
    if (bouton === null) {
      throw new Error('Bouton de retrait introuvable');
    }
    return bouton;
  }

  describe('à l’arrivée', () => {
    it('s’intitule « Alibis de la famille » et ramène aux Complices, en haut et en bas', async () => {
      await monter();

      expect(texte(racine.querySelector('h1'))).toBe('Alibis de la famille');
      const retour = racine.querySelector<HTMLAnchorElement>('a.retour');
      expect(texte(retour)).toBe('Les complices');
      expect(retour?.getAttribute('href')).toBe('/les-complices');
      const bas = racine.querySelector<HTMLAnchorElement>('.zone-pouce a');
      expect(texte(bas)).toBe('Revenir aux Complices');
      expect(bas?.getAttribute('href')).toBe('/les-complices');
    });

    it('invite à écrire le premier alibi quand il n’y en a aucun', async () => {
      await monter();

      expect(lignes()).toEqual([]);
      expect(texte(parTestId('aucun-alibi'))).toContain('Aucun alibi pour l’instant');
      expect(texte(parTestId('aucun-alibi'))).toContain('Avec les alibis de la famille');
      expect(erreur()).toBe('');
    });

    it('montre sous le champ comment écrire un alibi, et l’y relie', async () => {
      await monter();

      const aide = parTestId('aide-alibi');
      expect(texte(aide)).toBe(
        'Écris-le comme après « Tu étais », par exemple « chez mamie Jeanne ».',
      );
      const decrit = (champ().getAttribute('aria-describedby') ?? '').split(' ');
      expect(decrit).toContain(aide?.id);
    });

    it('ne met pas de majuscule d’office au début de l’alibi', async () => {
      await monter();

      expect(champ().getAttribute('autocapitalize')).toBe('off');
    });

    it('liste les alibis déjà écrits, avec leur nombre', async () => {
      await monter([MAMIE, CHALET]);

      expect(alibisAffiches()).toEqual([MAMIE, CHALET]);
      expect(texte(parTestId('compte-alibis'))).toBe('2 alibis');
      expect(parTestId('aucun-alibi')).toBeNull();
    });

    it('dit où cocher l’option pour jouer les alibis', async () => {
      await monter([MAMIE]);

      expect(texte(racine)).toContain(
        'Coche « Avec les alibis de la famille » dans la configuration des Complices pour les jouer.',
      );
    });

    it('ne trouve aucun alibi dans une valeur illisible', async () => {
      await monter({ alibis: 'cassé' });

      expect(lignes()).toEqual([]);
    });
  });

  describe('alibis repris d’un autre téléphone', () => {
    it('les montre sans que l’écran soit recréé', async () => {
      await monter([MAMIE]);

      TestBed.inject(TransfertService).reprendre({
        joueurs: [],
        enPause: [],
        motsFamille: [],
        alibisFamille: [CHALET, CAVE],
        preferences: {
          affichageMot: 'maintenir',
          sons: true,
          vibrations: true,
          grandTexte: false,
          fortContraste: null,
        },
      });
      await fixture.whenStable();

      expect(alibisAffiches()).toEqual([MAMIE, CHALET, CAVE]);
      expect(texte(parTestId('compte-alibis'))).toBe('3 alibis');
    });
  });

  describe('ajout d’un alibi', () => {
    it('l’ajoute à la liste, le garde sur l’appareil et vide le champ', async () => {
      await monter();

      await ajouter('  chez   mamie Jeanne ');

      expect(alibisAffiches()).toEqual([MAMIE]);
      expect(alibisEnregistres()).toEqual([MAMIE]);
      expect(champ().value).toBe('');
      expect(erreur()).toBe('');
      expect(texte(parTestId('compte-alibis'))).toBe('1 alibi');
    });

    it('rend la main au champ, pour enchaîner les alibis', async () => {
      await monter();
      document.body.appendChild(racine);

      await ajouter(MAMIE);

      expect(document.activeElement).toBe(champ());
      racine.remove();
    });

    it('annonce l’ajout dans la région de statut', async () => {
      await monter();

      await ajouter('  chez   mamie Jeanne ');

      expect(texte(parTestId('annonce'))).toBe(`Alibi « ${MAMIE} » ajouté.`);
      expect(parTestId('annonce')?.getAttribute('role')).toBe('status');
    });

    it('ne dit rien quand l’ajout est refusé', async () => {
      await monter();

      await ajouter('');

      expect(texte(parTestId('annonce'))).toBe('');
    });

    it('met le focus sur le message « complet » quand l’ajout remplit la liste', async () => {
      await monter(Array.from({ length: 49 }, (_, i) => `chez le voisin ${i}`));
      document.body.appendChild(racine);

      await ajouter(MAMIE);

      const complet = parTestId('complet');
      expect(complet).not.toBeNull();
      expect(complet?.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(complet);
      expect(texte(parTestId('annonce'))).toBe(`Alibi « ${MAMIE} » ajouté.`);
      racine.remove();
    });

    it('ne reproche pas un champ vide avant qu’on ait tenté d’ajouter', async () => {
      await monter();

      await saisir('chez');
      await saisir('');

      expect(erreur()).toBe('');
    });

    it('demande un alibi quand le champ est vide', async () => {
      await monter();

      await ajouter('');

      expect(erreur()).toBe('Écris un alibi.');
      expect(champ().getAttribute('aria-invalid')).toBe('true');
      expect(lignes()).toEqual([]);
    });

    it('accepte un alibi de 40 caractères', async () => {
      await monter();

      await ajouter('a'.repeat(40));

      expect(erreur()).toBe('');
      expect(lignes()).toHaveLength(1);
    });

    it('refuse un alibi de plus de 40 caractères, dès la saisie', async () => {
      await monter();

      await saisir('a'.repeat(41));

      expect(erreur()).toBe('Un alibi tient en 40 caractères au plus. Raccourcis-le.');
      await ajouter('a'.repeat(41));
      expect(lignes()).toEqual([]);
    });

    it('refuse un alibi déjà écrit, même autrement orthographié, en le nommant', async () => {
      await monter([CHALET]);

      await ajouter('AU CHALET DE MEGEVE');

      expect(erreur()).toBe('« au chalet de Megève » est déjà dans ta liste.');
      expect(alibisAffiches()).toEqual([CHALET]);
      expect(alibisEnregistres()).toEqual([CHALET]);
    });

    it('refuse un alibi du jeu, en le nommant tel que le jeu l’écrit', async () => {
      await monter();

      await ajouter('AU CASINO');

      expect(erreur()).toBe('« au casino » est déjà un alibi du jeu.');
      expect(lignes()).toEqual([]);
      expect(alibisEnregistres()).toBeNull();
    });

    it('relie le message d’erreur au champ', async () => {
      await monter();

      const decrit = (champ().getAttribute('aria-describedby') ?? '').split(' ');
      expect(decrit).toContain(parTestId('erreur-alibi')?.id);
    });

    it('s’arrête à 50 alibis, et dit comment en ajouter un autre', async () => {
      await monter(Array.from({ length: 50 }, (_, i) => `chez le voisin ${i}`));

      expect(racine.querySelector('form')).toBeNull();
      expect(texte(parTestId('complet'))).toBe(
        'Tu as 50 alibis, le maximum. Retire un alibi pour en ajouter un autre.',
      );
      expect(lignes()).toHaveLength(50);
    });
  });

  describe('retrait d’un alibi', () => {
    it('nomme l’alibi dans le libellé de son bouton', async () => {
      await monter([MAMIE, CHALET]);

      expect(lignes().map((ligne) => texte(boutonRetirer(ligne)))).toEqual([
        `Retirer l’alibi ${MAMIE}`,
        `Retirer l’alibi ${CHALET}`,
      ]);
    });

    it('le retire aussitôt, sans confirmation, de la liste et de l’appareil', async () => {
      await monter([MAMIE, CHALET]);

      boutonRetirer(lignes()[0]).click();
      await fixture.whenStable();

      expect(alibisAffiches()).toEqual([CHALET]);
      expect(alibisEnregistres()).toEqual([CHALET]);
    });

    describe('double toucher sur « Retirer »', () => {
      async function toucherRetirerDuPremier(): Promise<void> {
        boutonRetirer(lignes()[0]).click();
        await fixture.whenStable();
      }

      it('ignore le second toucher qui tombe aussitôt sur le bouton suivant', async () => {
        await monter([MAMIE, CHALET, CAVE]);

        await toucherRetirerDuPremier();
        maintenant += DELAI_ENTRE_DEUX_TOUCHERS - 1;
        await toucherRetirerDuPremier();

        expect(alibisAffiches()).toEqual([CHALET, CAVE]);
        expect(alibisEnregistres()).toEqual([CHALET, CAVE]);
      });

      it('retire l’alibi suivant quand le second toucher vient après le délai', async () => {
        await monter([MAMIE, CHALET, CAVE]);

        await toucherRetirerDuPremier();
        maintenant += DELAI_ENTRE_DEUX_TOUCHERS;
        await toucherRetirerDuPremier();

        expect(alibisAffiches()).toEqual([CAVE]);
        expect(alibisEnregistres()).toEqual([CAVE]);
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

      it('passe au bouton « Retirer » de l’alibi suivant', async () => {
        await monterDansLaPage([MAMIE, CAVE, CHALET]);

        await retirer(1);

        expect(alibisAffiches()).toEqual([MAMIE, CHALET]);
        expect(document.activeElement).toBe(boutonRetirer(lignes()[1]));
      });

      it('revient au bouton de l’alibi précédent après le dernier', async () => {
        await monterDansLaPage([MAMIE, CHALET]);

        await retirer(1);

        expect(document.activeElement).toBe(boutonRetirer(lignes()[0]));
      });

      it('rend la main au champ quand il ne reste aucun alibi', async () => {
        await monterDansLaPage([MAMIE]);

        await retirer(0);

        expect(parTestId('aucun-alibi')).not.toBeNull();
        expect(document.activeElement).toBe(champ());
      });

      it('annonce le retrait dans une région de statut', async () => {
        await monterDansLaPage([CAVE, CHALET]);
        expect(texte(parTestId('annonce'))).toBe('');

        await retirer(0);

        expect(texte(parTestId('annonce'))).toBe(`Alibi « ${CAVE} » retiré.`);
        expect(parTestId('annonce')?.getAttribute('role')).toBe('status');
      });

      it('remplace l’annonce du retrait par celle de l’ajout', async () => {
        await monterDansLaPage([CAVE]);
        await retirer(0);

        await ajouter(MAMIE);

        expect(texte(parTestId('annonce'))).toBe(`Alibi « ${MAMIE} » ajouté.`);
      });
    });

    it('rend le formulaire quand on repasse sous les 50 alibis', async () => {
      await monter(Array.from({ length: 50 }, (_, i) => `chez le voisin ${i}`));

      boutonRetirer(lignes()[0]).click();
      await fixture.whenStable();

      expect(racine.querySelector('form')).not.toBeNull();
      expect(parTestId('complet')).toBeNull();
    });
  });
});
