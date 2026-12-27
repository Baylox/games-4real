import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { HORLOGE } from '../../../../core/horloge.token';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../../../core/toucher/toucher';
import { CLE_MOTS_FAMILLE_INTRUS } from '../../session/cles';
import { lirePairesFamille } from '../../session/mots-famille';
import { MotsFamilleComponent } from './mots-famille.component';

const MAMIE = ['Mamie Jeanne', 'Tata Odile'];
const VACANCES = ['La Baule', 'Arcachon'];

const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('MotsFamilleComponent', () => {
  let fixture: ComponentFixture<MotsFamilleComponent>;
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
      stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, enregistre);
    }
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StockageService, useValue: stockage },
        { provide: HORLOGE, useValue: () => maintenant },
      ],
    });
    fixture = TestBed.createComponent(MotsFamilleComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const texte = (noeud: Element | null | undefined): string =>
    noeud?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  const parTestId = (testId: string): HTMLElement | null =>
    racine.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

  function champ(libelle: string): HTMLInputElement {
    const etiquette = Array.from(racine.querySelectorAll('label')).find(
      (candidate) => texte(candidate) === libelle,
    );
    const trouve = etiquette && racine.querySelector<HTMLInputElement>(`#${etiquette.htmlFor}`);
    if (!trouve) {
      throw new Error(`Champ « ${libelle} » introuvable`);
    }
    return trouve;
  }

  async function saisir(libelle: string, valeur: string): Promise<void> {
    const cible = champ(libelle);
    cible.value = valeur;
    cible.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  }

  async function ajouter(premier: string, second: string): Promise<void> {
    await saisir('Premier mot', premier);
    await saisir('Second mot', second);
    const formulaire = champ('Premier mot').closest('form');
    formulaire?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }

  const lignes = (): HTMLElement[] =>
    Array.from(racine.querySelectorAll<HTMLElement>('[data-testid="paire"]'));

  const pairesAffichees = (): string[][] =>
    lignes().map((ligne) =>
      Array.from(ligne.querySelectorAll('[data-testid="mot-famille"]')).map(texte),
    );

  const pairesEnregistrees = (): unknown =>
    stockage.lire<unknown>(CLE_MOTS_FAMILLE_INTRUS, null, estQuelconque);

  const erreurs = (): string[] => [
    texte(parTestId('erreur-premier')),
    texte(parTestId('erreur-second')),
  ];

  function boutonRetirer(ligne: HTMLElement): HTMLButtonElement {
    const bouton = ligne.querySelector('button');
    if (bouton === null) {
      throw new Error('Bouton de retrait introuvable');
    }
    return bouton;
  }

  describe('à l’arrivée', () => {
    it('s’intitule « Mots de la famille » et ramène à la configuration de L’intrus', async () => {
      await monter();

      expect(texte(racine.querySelector('h1'))).toBe('Mots de la famille');
      const retour = racine.querySelector<HTMLAnchorElement>('a.retour');
      expect(texte(retour)).toBe('L’intrus');
      expect(retour?.getAttribute('href')).toBe('/intrus');
    });

    it('prévient que celui qui écrit les mots les connaît', async () => {
      await monter();

      expect(texte(parTestId('avertissement'))).toBe(
        'Celui qui écrit les mots les connaît : confie-les plutôt à quelqu’un qui ne joue pas.',
      );
    });

    it('invite à écrire la première paire quand il n’y en a aucune', async () => {
      await monter();

      expect(lignes()).toEqual([]);
      expect(texte(parTestId('aucune-paire'))).toContain('Aucune paire pour l’instant');
      expect(erreurs()).toEqual(['', '']);
    });

    it('liste les paires déjà écrites, avec leur nombre', async () => {
      await monter([MAMIE, VACANCES]);

      expect(pairesAffichees()).toEqual([MAMIE, VACANCES]);
      expect(texte(parTestId('compte-paires'))).toBe('2 paires');
      expect(parTestId('aucune-paire')).toBeNull();
    });

    it('ne trouve aucune paire dans une valeur illisible', async () => {
      await monter({ paires: 'cassé' });

      expect(lignes()).toEqual([]);
    });
  });

  describe('ajout d’une paire', () => {
    it('l’ajoute à la liste, la garde sur l’appareil et vide les deux champs', async () => {
      await monter();

      await ajouter('  Mamie   Jeanne ', 'Tata Odile');

      expect(pairesAffichees()).toEqual([MAMIE]);
      expect(pairesEnregistrees()).toEqual([MAMIE]);
      expect(champ('Premier mot').value).toBe('');
      expect(champ('Second mot').value).toBe('');
      expect(erreurs()).toEqual(['', '']);
      expect(texte(parTestId('compte-paires'))).toBe('1 paire');
    });

    it('rend la main au premier champ, pour enchaîner les paires', async () => {
      await monter();
      document.body.appendChild(racine);

      await ajouter('Mamie Jeanne', 'Tata Odile');

      expect(document.activeElement).toBe(champ('Premier mot'));
      racine.remove();
    });

    it('annonce l’ajout dans la région de statut', async () => {
      await monter();

      await ajouter('Mamie Jeanne', 'Tata Odile');

      expect(texte(parTestId('annonce'))).toBe('Paire Mamie Jeanne / Tata Odile ajoutée.');
      expect(parTestId('annonce')?.getAttribute('role')).toBe('status');
    });

    it('ne dit rien quand l’ajout est refusé', async () => {
      await monter();

      await ajouter('', '');

      expect(texte(parTestId('annonce'))).toBe('');
    });

    it('met le focus sur le message « complet » quand l’ajout remplit la liste', async () => {
      await monter(Array.from({ length: 99 }, (_, i) => [`Mot ${i}`, `Autre ${i}`]));
      document.body.appendChild(racine);

      await ajouter('Mamie Jeanne', 'Tata Odile');

      const complet = parTestId('complet');
      expect(complet).not.toBeNull();
      expect(complet?.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(complet);
      expect(texte(parTestId('annonce'))).toBe('Paire Mamie Jeanne / Tata Odile ajoutée.');
      racine.remove();
    });

    it('ne reproche pas un champ vide avant qu’on ait tenté d’ajouter', async () => {
      await monter();

      await saisir('Premier mot', 'Mamie');

      expect(erreurs()).toEqual(['', '']);
    });

    it('demande les deux mots, sous chaque champ resté vide', async () => {
      await monter();

      await ajouter('', '');

      expect(erreurs()).toEqual(['Écris un mot.', 'Écris un mot.']);
      expect(champ('Premier mot').getAttribute('aria-invalid')).toBe('true');
      expect(champ('Second mot').getAttribute('aria-invalid')).toBe('true');
      expect(lignes()).toEqual([]);
    });

    it('refuse un mot de plus de 30 caractères, sous le champ concerné', async () => {
      await monter();

      await ajouter('Mamie', 'a'.repeat(31));

      expect(erreurs()).toEqual(['', 'Choisis un mot de 30 caractères au plus.']);
      expect(lignes()).toEqual([]);
    });

    it('refuse plus de trois mots, sous le champ concerné', async () => {
      await monter();

      await ajouter('La galette des rois', 'Bûche');

      expect(erreurs()).toEqual(['Trois mots au plus, comme « Galette des rois ».', '']);
      expect(lignes()).toEqual([]);
    });

    it('refuse deux fois le même mot, même écrit autrement', async () => {
      await monter();

      await ajouter('Pépé', 'pepe');

      expect(erreurs()).toEqual([
        '',
        'C’est deux fois le même mot. Écris-en un proche, mais différent.',
      ]);
      expect(lignes()).toEqual([]);
    });

    it('refuse une paire déjà écrite, même inversée, en la nommant', async () => {
      await monter([MAMIE]);

      await ajouter('tata odile', 'MAMIE JEANNE');

      expect(erreurs()).toEqual(['', 'La paire Mamie Jeanne / Tata Odile est déjà dans ta liste.']);
      expect(pairesAffichees()).toEqual([MAMIE]);
      expect(pairesEnregistrees()).toEqual([MAMIE]);
    });

    it('relie chaque message à son champ', async () => {
      await monter();

      expect(champ('Premier mot').getAttribute('aria-describedby')).toBe(
        parTestId('erreur-premier')?.id,
      );
      expect(champ('Second mot').getAttribute('aria-describedby')).toBe(
        parTestId('erreur-second')?.id,
      );
    });

    it('s’arrête à 100 paires, et dit comment en ajouter une autre', async () => {
      await monter(Array.from({ length: 100 }, (_, i) => [`Mot ${i}`, `Autre ${i}`]));

      expect(racine.querySelector('form')).toBeNull();
      expect(texte(parTestId('complet'))).toBe(
        'Tu as 100 paires, le maximum. Retire une paire pour en ajouter une autre.',
      );
      expect(lignes()).toHaveLength(100);
    });
  });

  describe('retrait d’une paire', () => {
    it('nomme la paire dans le libellé de son bouton', async () => {
      await monter([MAMIE, VACANCES]);

      expect(lignes().map((ligne) => texte(boutonRetirer(ligne)))).toEqual([
        'Retirer la paire Mamie Jeanne / Tata Odile',
        'Retirer la paire La Baule / Arcachon',
      ]);
    });

    it('la retire aussitôt, sans confirmation, de la liste et de l’appareil', async () => {
      await monter([MAMIE, VACANCES]);

      boutonRetirer(lignes()[0]).click();
      await fixture.whenStable();

      expect(pairesAffichees()).toEqual([VACANCES]);
      expect(lirePairesFamille(pairesEnregistrees())).toEqual([VACANCES]);
      expect(racine.querySelector('dialog[open]')).toBeNull();
    });

    describe('double toucher sur « Retirer »', () => {
      const NOEL = ['Sapin', 'Épicéa'];

      async function toucherRetirerDuPremier(): Promise<void> {
        boutonRetirer(lignes()[0]).click();
        await fixture.whenStable();
      }

      it('ignore le second toucher qui tombe aussitôt sur le bouton suivant', async () => {
        await monter([MAMIE, NOEL, VACANCES]);

        await toucherRetirerDuPremier();
        maintenant += DELAI_ENTRE_DEUX_TOUCHERS - 1;
        await toucherRetirerDuPremier();

        expect(pairesAffichees()).toEqual([NOEL, VACANCES]);
        expect(lirePairesFamille(pairesEnregistrees())).toEqual([NOEL, VACANCES]);
      });

      it('retire la paire suivante quand le second toucher vient après le délai', async () => {
        await monter([MAMIE, NOEL, VACANCES]);

        await toucherRetirerDuPremier();
        maintenant += DELAI_ENTRE_DEUX_TOUCHERS;
        await toucherRetirerDuPremier();

        expect(pairesAffichees()).toEqual([VACANCES]);
        expect(lirePairesFamille(pairesEnregistrees())).toEqual([VACANCES]);
      });
    });

    describe('focus et annonce', () => {
      const NOEL = ['Sapin', 'Épicéa'];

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

      it('passe au bouton « Retirer » de la paire suivante', async () => {
        await monterDansLaPage([MAMIE, NOEL, VACANCES]);

        await retirer(1);

        expect(pairesAffichees()).toEqual([MAMIE, VACANCES]);
        expect(document.activeElement).toBe(boutonRetirer(lignes()[1]));
      });

      it('revient au bouton « Retirer » de la paire précédente après la dernière', async () => {
        await monterDansLaPage([MAMIE, VACANCES]);

        await retirer(1);

        expect(document.activeElement).toBe(boutonRetirer(lignes()[0]));
      });

      it('rend la main au champ « Premier mot » quand il ne reste aucune paire', async () => {
        await monterDansLaPage([MAMIE]);

        await retirer(0);

        expect(parTestId('aucune-paire')).not.toBeNull();
        expect(document.activeElement).toBe(champ('Premier mot'));
      });

      it('annonce le retrait dans une région de statut', async () => {
        await monterDansLaPage([NOEL, VACANCES]);
        const statut = racine.querySelector('[role="status"]');
        expect(texte(statut)).toBe('');

        await retirer(0);

        expect(racine.querySelector('[role="status"]')).toBe(statut);
        expect(texte(statut)).toBe('Paire Sapin / Épicéa retirée.');
      });

      it('garde l’annonce quand la dernière paire part', async () => {
        await monterDansLaPage([NOEL]);

        await retirer(0);

        expect(texte(racine.querySelector('[role="status"]'))).toBe(
          'Paire Sapin / Épicéa retirée.',
        );
      });

      it('remplace l’annonce du retrait par celle de l’ajout', async () => {
        await monterDansLaPage([NOEL]);
        await retirer(0);

        await ajouter('Mamie Jeanne', 'Tata Odile');

        expect(texte(racine.querySelector('[role="status"]'))).toBe(
          'Paire Mamie Jeanne / Tata Odile ajoutée.',
        );
      });
    });

    it('rend le formulaire quand on repasse sous les 100 paires', async () => {
      await monter(Array.from({ length: 100 }, (_, i) => [`Mot ${i}`, `Autre ${i}`]));

      boutonRetirer(lignes()[0]).click();
      await fixture.whenStable();

      expect(racine.querySelector('form')).not.toBeNull();
      expect(parTestId('complet')).toBeNull();
    });
  });
});
