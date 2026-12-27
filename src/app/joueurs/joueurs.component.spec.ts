import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { ALEA } from '../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../core/historique/historique';
import { HORLOGE } from '../core/horloge.token';
import { CLE_COULEURS_DES_JOUEURS } from '../core/joueurs/couleurs';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../core/joueurs/joueurs';
import { JoueursService } from '../core/joueurs/joueurs.service';
import { ScoresService } from '../core/scores/scores.service';
import {
  cleStockee,
  creerStockage,
  creerStockageEnMemoire,
  type Stockage,
} from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../core/toucher/toucher';
import { encoderReglages } from '../core/transfert/transfert';
import { fournirMotsFamilleAuTransfert } from '../games/intrus/ui/mots-famille.service';
import { fournirThemesFamilleAuTransfert } from '../games/la-bombe/ui/themes-famille.service';
import { fournirAlibisFamilleAuTransfert } from '../games/les-complices/ui/alibis-famille.service';
import { JoueursComponent } from './joueurs.component';

const TROIS = ['Alice', 'Bruno', 'Chloé'];

const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('JoueursComponent', () => {
  let fixture: ComponentFixture<JoueursComponent>;
  let racine: HTMLElement;
  let maintenant = 0;

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function monter(
    stockage: Stockage = creerStockageEnMemoire(),
    alea: () => number = () => 0,
  ): Promise<Stockage> {
    TestBed.resetTestingModule();
    maintenant = 1_000_000;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: HORLOGE, useValue: () => maintenant },
        { provide: StockageService, useValue: stockage },
        { provide: ALEA, useValue: alea },
        // Le volet « Changer de téléphone » emporte les contenus de la famille, fournis par
        // L'intrus, La bombe et Les complices.
        fournirMotsFamilleAuTransfert(),
        fournirThemesFamilleAuTransfert(),
        fournirAlibisFamilleAuTransfert(),
      ],
    });
    fixture = TestBed.createComponent(JoueursComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    return stockage;
  }

  async function monterAvec(prenoms: readonly string[], enPause?: unknown): Promise<Stockage> {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS, prenoms);
    if (enPause !== undefined) {
      stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
    }
    return monter(stockage);
  }

  async function saisirPuisAjouter(prenom: string): Promise<void> {
    const champ = racine.querySelector<HTMLInputElement>('#nouveau-prenom');
    const formulaire = champ?.closest('form');
    if (!champ || !formulaire) {
      throw new Error('Formulaire d’ajout introuvable');
    }
    champ.value = prenom;
    champ.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    formulaire.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }

  const texte = (noeud: Element | null | undefined): string =>
    noeud?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  const lignes = (): HTMLElement[] =>
    Array.from(racine.querySelectorAll<HTMLElement>('[data-testid="joueur"]'));

  const joueursInscrits = (): string[] =>
    lignes().map((ligne) => texte(ligne.querySelector('[data-testid="prenom"]')));

  function ligneDe(prenom: string): HTMLElement {
    const trouvee = lignes().find(
      (ligne) => texte(ligne.querySelector('[data-testid="prenom"]')) === prenom,
    );
    if (trouvee === undefined) {
      throw new Error(`Joueur ${prenom} introuvable`);
    }
    return trouvee;
  }

  function boutonPause(prenom: string): HTMLButtonElement {
    const bouton = ligneDe(prenom).querySelector<HTMLButtonElement>('[data-testid="bouton-pause"]');
    if (bouton === null) {
      throw new Error(`Bouton de pause de ${prenom} introuvable`);
    }
    return bouton;
  }

  const mentionPause = (prenom: string): string =>
    texte(ligneDe(prenom).querySelector('[data-testid="mention-pause"]'));

  const joueursEnPause = (): string[] =>
    joueursInscrits().filter((prenom) => mentionPause(prenom) !== '');

  async function basculerPause(prenom: string): Promise<void> {
    boutonPause(prenom).click();
    await fixture.whenStable();
  }

  it('invite à ajouter des joueurs quand la liste est vide', async () => {
    await monter();

    expect(joueursInscrits()).toEqual([]);
    expect(racine.textContent).toContain('Personne pour l’instant');
  });

  const annonce = (): HTMLElement | null =>
    racine.querySelector<HTMLElement>('[data-testid="annonce-joueurs"]');

  describe('annonces aux lecteurs d’écran', () => {
    it('prépare une région de statut, vide à l’ouverture de l’écran', async () => {
      await monterAvec(TROIS);

      expect(annonce()).not.toBeNull();
      expect(annonce()?.getAttribute('role')).toBe('status');
      expect(texte(annonce())).toBe('');
    });

    it('annonce le joueur ajouté, sous son prénom nettoyé', async () => {
      await monter();

      await saisirPuisAjouter('  Léa  ');

      expect(texte(annonce())).toBe('Léa rejoint la partie.');
    });

    it('n’annonce rien de plus qu’une erreur quand l’ajout est refusé', async () => {
      await monter();

      await saisirPuisAjouter('');

      expect(texte(annonce())).toBe('');
    });

    it('garde la dernière annonce quand un ajout suivant est refusé', async () => {
      await monter();
      await saisirPuisAjouter('Léa');

      await saisirPuisAjouter('léa');

      expect(texte(annonce())).toBe('Léa rejoint la partie.');
    });
  });

  it('ajoute un joueur puis refuse un doublon écrit avec une autre casse, avec un message précis', async () => {
    await monter();
    await saisirPuisAjouter('Alice');
    expect(joueursInscrits()).toEqual(['Alice']);

    await saisirPuisAjouter('  alice ');

    expect(joueursInscrits()).toEqual(['Alice']);
    const erreur = racine.querySelector('[data-testid="erreur-ajout"]')?.textContent ?? '';
    expect(erreur).toContain('Alice joue déjà');
    expect(racine.querySelector('#nouveau-prenom')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('ne demande un prénom qu’après une tentative d’ajout à vide, jamais sur un champ qu’on vient de vider', async () => {
    await monter();
    const erreur = (): string =>
      racine.querySelector('[data-testid="erreur-ajout"]')?.textContent?.trim() ?? '';
    expect(erreur()).toBe('');

    await saisirPuisAjouter('');
    expect(erreur()).toBe('Écris un prénom.');

    const champ = racine.querySelector<HTMLInputElement>('#nouveau-prenom');
    if (!champ) {
      throw new Error('Champ introuvable');
    }
    for (const valeur of ['A', '']) {
      champ.value = valeur;
      champ.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
      expect(erreur()).toBe('');
    }
  });

  describe('double toucher sur « Ajouter »', () => {
    const erreur = (): string =>
      racine.querySelector('[data-testid="erreur-ajout"]')?.textContent?.trim() ?? '';

    it('ignore le champ vide soumis aussitôt après un ajout : ni erreur, ni doublon', async () => {
      await monter();
      await saisirPuisAjouter('Emma');

      await saisirPuisAjouter('');

      expect(erreur()).toBe('');
      expect(joueursInscrits()).toEqual(['Emma']);
      expect(document.activeElement).toBe(racine.querySelector('#nouveau-prenom'));
    });

    it('demande toujours un prénom quand le champ vide est soumis plus tard', async () => {
      await monter();
      await saisirPuisAjouter('Emma');
      maintenant += DELAI_ENTRE_DEUX_TOUCHERS;

      await saisirPuisAjouter('');

      expect(erreur()).toBe('Écris un prénom.');
    });

    it('refuse toujours un doublon, même juste après un ajout', async () => {
      await monter();
      await saisirPuisAjouter('Emma');

      await saisirPuisAjouter('emma');

      expect(erreur()).toContain('Emma joue déjà');
      expect(joueursInscrits()).toEqual(['Emma']);
    });

    it('inscrit un second prénom tapé et ajouté aussitôt', async () => {
      await monter();
      await saisirPuisAjouter('Emma');

      await saisirPuisAjouter('Bruno');

      expect(joueursInscrits()).toEqual(['Emma', 'Bruno']);
      expect(erreur()).toBe('');
    });
  });

  describe('focus pendant l’édition d’un prénom', () => {
    function bouton(libelle: string): HTMLButtonElement {
      const trouve = Array.from(racine.querySelectorAll<HTMLButtonElement>('button')).find(
        (candidat) => (candidat.getAttribute('aria-label') ?? texte(candidat)) === libelle,
      );
      if (trouve === undefined) {
        throw new Error(`Bouton « ${libelle} » introuvable`);
      }
      return trouve;
    }

    function champEdition(prenom: string): HTMLInputElement {
      const champ = racine.querySelector<HTMLInputElement>(
        `input[aria-label="Nouveau prénom pour ${prenom}"]`,
      );
      if (champ === null) {
        throw new Error(`Champ d’édition de ${prenom} introuvable`);
      }
      return champ;
    }

    async function ouvrirEdition(prenom: string): Promise<void> {
      const modifier = bouton(`Modifier ${prenom}`);
      modifier.focus();
      modifier.click();
      await fixture.whenStable();
    }

    it('place le focus dans le champ du prénom quand l’édition s’ouvre', async () => {
      await monterAvec(TROIS);

      await ouvrirEdition('Bruno');

      expect(document.activeElement).toBe(champEdition('Bruno'));
    });

    it('rend le focus au bouton « Modifier » de la même ligne après « Annuler »', async () => {
      await monterAvec(TROIS);
      await ouvrirEdition('Bruno');

      const annuler = bouton('Annuler');
      annuler.focus();
      annuler.click();
      await fixture.whenStable();

      expect(document.activeElement).toBe(bouton('Modifier Bruno'));
    });

    it('rend le focus au bouton « Modifier » du prénom renommé après « Enregistrer »', async () => {
      await monterAvec(TROIS);
      await ouvrirEdition('Bruno');
      const champ = champEdition('Bruno');

      champ.value = 'Bernard';
      champ.dispatchEvent(new Event('input', { bubbles: true }));
      champ
        .closest('form')
        ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();

      expect(joueursInscrits()).toEqual(['Alice', 'Bernard', 'Chloé']);
      expect(document.activeElement).toBe(bouton('Modifier Bernard'));
    });

    it('garde le focus dans le champ quand l’enregistrement est refusé', async () => {
      await monterAvec(TROIS);
      await ouvrirEdition('Bruno');
      const champ = champEdition('Bruno');

      champ.value = 'alice';
      champ.dispatchEvent(new Event('input', { bubbles: true }));
      champ
        .closest('form')
        ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();

      expect(document.activeElement).toBe(champEdition('Bruno'));
    });

    function boutonDeConfirmation(libelle: string): HTMLButtonElement {
      // La page compte plusieurs confirmations : seule celle qui est ouverte est visée.
      const trouve = Array.from(
        racine.querySelectorAll<HTMLButtonElement>('app-confirmation dialog[open] button'),
      ).find((candidat) => texte(candidat) === libelle);
      if (trouve === undefined) {
        throw new Error(`Bouton « ${libelle} » de la confirmation introuvable`);
      }
      return trouve;
    }

    async function appuyer(element: HTMLButtonElement): Promise<void> {
      element.focus();
      element.click();
      await fixture.whenStable();
    }

    async function demanderRetrait(prenom: string): Promise<HTMLButtonElement> {
      await ouvrirEdition(prenom);
      const retirer = bouton(`Retirer ${prenom}`);
      await appuyer(retirer);
      return retirer;
    }

    it('place le focus dans le champ d’ajout après un retrait confirmé', async () => {
      await monterAvec(TROIS);
      await demanderRetrait('Bruno');

      await appuyer(boutonDeConfirmation('Retirer Bruno'));

      expect(joueursInscrits()).toEqual(['Alice', 'Chloé']);
      expect(document.activeElement).toBe(racine.querySelector('#nouveau-prenom'));
    });

    it('place le focus dans le champ d’ajout réapparu après un retrait dans une liste pleine', async () => {
      const douze = Array.from({ length: 12 }, (_, index) => `Joueur ${index + 1}`);
      await monterAvec(douze);
      expect(racine.querySelector('#nouveau-prenom')).toBeNull();
      await demanderRetrait('Joueur 5');

      await appuyer(boutonDeConfirmation('Retirer Joueur 5'));

      expect(document.activeElement).toBe(racine.querySelector('#nouveau-prenom'));
    });

    it('place le focus sur le message « maximum » après l’ajout du 12ᵉ joueur', async () => {
      const onze = Array.from({ length: 11 }, (_, index) => `Joueur ${index + 1}`);
      await monterAvec(onze);
      racine.querySelector<HTMLInputElement>('#nouveau-prenom')?.focus();

      await saisirPuisAjouter('Joueur 12');

      const message = racine.querySelector<HTMLElement>('[data-testid="message-complet"]');
      expect(racine.querySelector('#nouveau-prenom')).toBeNull();
      expect(message?.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement).toBe(message);
    });

    it('annonce le joueur retiré après la confirmation', async () => {
      await monterAvec(TROIS);
      await demanderRetrait('Bruno');

      await appuyer(boutonDeConfirmation('Retirer Bruno'));

      expect(texte(annonce())).toBe('Bruno ne joue plus.');
    });

    it('n’annonce aucun retrait quand on annule', async () => {
      await monterAvec(TROIS);
      await demanderRetrait('Bruno');

      await appuyer(boutonDeConfirmation('Annuler'));

      expect(texte(annonce())).toBe('');
    });

    it('rend le focus à « Retirer » quand on annule le retrait', async () => {
      await monterAvec(TROIS);
      const retirer = await demanderRetrait('Bruno');

      await appuyer(boutonDeConfirmation('Annuler'));

      expect(retirer.isConnected).toBe(true);
      expect(document.activeElement).toBe(retirer);
    });

    describe('déplacer un joueur', () => {
      it('garde le focus sur « Monter » de la ligne déplacée', async () => {
        await monterAvec(TROIS);
        await ouvrirEdition('Chloé');

        await appuyer(bouton('Monter'));

        expect(TestBed.inject(JoueursService).prenoms()).toEqual(['Alice', 'Chloé', 'Bruno']);
        expect(document.activeElement).toBe(bouton('Monter'));
        expect(champEdition('Chloé')).toBeTruthy();
      });

      it('passe le focus sur « Descendre » quand le joueur arrive en tête', async () => {
        await monterAvec(TROIS);
        await ouvrirEdition('Chloé');

        await appuyer(bouton('Monter'));
        await appuyer(bouton('Monter'));

        expect(TestBed.inject(JoueursService).prenoms()).toEqual(['Chloé', 'Alice', 'Bruno']);
        expect(bouton('Monter').disabled).toBe(true);
        expect(document.activeElement).toBe(bouton('Descendre'));
      });

      it('garde le focus sur « Descendre » de la ligne déplacée', async () => {
        await monterAvec(TROIS);
        await ouvrirEdition('Alice');

        await appuyer(bouton('Descendre'));

        expect(TestBed.inject(JoueursService).prenoms()).toEqual(['Bruno', 'Alice', 'Chloé']);
        expect(document.activeElement).toBe(bouton('Descendre'));
        expect(champEdition('Alice')).toBeTruthy();
      });

      it('annonce la nouvelle place après « Monter », puis après « Descendre »', async () => {
        await monterAvec(TROIS);
        await ouvrirEdition('Chloé');

        await appuyer(bouton('Monter'));
        expect(texte(annonce())).toBe('Chloé est maintenant à la place 2 sur 3.');

        await appuyer(bouton('Monter'));
        expect(texte(annonce())).toBe('Chloé est maintenant à la place 1 sur 3.');

        await appuyer(bouton('Descendre'));
        expect(texte(annonce())).toBe('Chloé est maintenant à la place 2 sur 3.');
      });

      it('passe le focus sur « Monter » quand le joueur arrive en queue', async () => {
        await monterAvec(TROIS);
        await ouvrirEdition('Alice');

        await appuyer(bouton('Descendre'));
        await appuyer(bouton('Descendre'));

        expect(TestBed.inject(JoueursService).prenoms()).toEqual(['Bruno', 'Chloé', 'Alice']);
        expect(bouton('Descendre').disabled).toBe(true);
        expect(document.activeElement).toBe(bouton('Monter'));
      });
    });
  });

  describe('changer de téléphone', () => {
    it('propose le volet « Changer de téléphone », même sans joueur inscrit', async () => {
      await monter();

      const volet = racine.querySelector('[data-testid="volet-changer-de-telephone"]');
      expect(texte(volet?.querySelector('summary'))).toContain('Changer de téléphone');
    });

    it('affiche aussitôt les joueurs repris d’un autre téléphone', async () => {
      await monter();
      const champ = racine.querySelector<HTMLTextAreaElement>('[data-testid="champ-reglages"]');
      const reprendre = Array.from(racine.querySelectorAll('button')).find(
        (bouton) => texte(bouton) === 'Reprendre ces réglages',
      );
      if (!champ || !reprendre) {
        throw new Error('Volet « Changer de téléphone » introuvable');
      }
      champ.value = encoderReglages({
        joueurs: ['Zoé', 'Maximilien'],
        enPause: ['Maximilien'],
        motsFamille: [],
        preferences: {
          affichageMot: 'maintenir',
          sons: true,
          vibrations: true,
          grandTexte: false,
          fortContraste: null,
        },
      });
      champ.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();

      reprendre.click();
      await fixture.whenStable();

      expect(joueursInscrits()).toEqual(['Zoé', 'Maximilien']);
      expect(joueursEnPause()).toEqual(['Maximilien']);
    });

    describe('modification de prénom ouverte pendant la reprise', () => {
      function boutonNomme(libelle: string): HTMLButtonElement {
        const trouve = Array.from(racine.querySelectorAll<HTMLButtonElement>('button')).find(
          (candidat) => (candidat.getAttribute('aria-label') ?? texte(candidat)) === libelle,
        );
        if (trouve === undefined) {
          throw new Error(`Bouton « ${libelle} » introuvable`);
        }
        return trouve;
      }

      async function toucher(libelle: string): Promise<void> {
        boutonNomme(libelle).click();
        await fixture.whenStable();
      }

      async function reprendreEtRemplacer(joueurs: readonly string[]): Promise<void> {
        const champ = racine.querySelector<HTMLTextAreaElement>('[data-testid="champ-reglages"]');
        if (!champ) {
          throw new Error('Volet « Changer de téléphone » introuvable');
        }
        champ.value = encoderReglages({
          joueurs: [...joueurs],
          enPause: [],
          motsFamille: [],
          preferences: {
            affichageMot: 'maintenir',
            sons: true,
            vibrations: true,
            grandTexte: false,
            fortContraste: null,
          },
        });
        champ.dispatchEvent(new Event('input', { bubbles: true }));
        await fixture.whenStable();
        await toucher('Reprendre ces réglages');
        await toucher('Remplacer les joueurs');
      }

      const champsEdition = (): HTMLInputElement[] =>
        Array.from(
          racine.querySelectorAll<HTMLInputElement>('input[aria-label^="Nouveau prénom pour"]'),
        );

      const lignesSansModifier = (): string[] =>
        joueursInscrits().filter(
          (prenom) =>
            ligneDe(prenom).querySelector(`button[aria-label="Modifier ${prenom}"]`) === null,
        );

      it('referme la modification quand les joueurs repris sont plus nombreux', async () => {
        await monterAvec(TROIS);
        await toucher('Modifier Chloé');
        expect(champsEdition()).toHaveLength(1);

        await reprendreEtRemplacer(['Alice', 'Bruno', 'David', 'Emma']);

        expect(champsEdition()).toEqual([]);
        expect(joueursInscrits()).toEqual(['Alice', 'Bruno', 'David', 'Emma']);
        expect(lignesSansModifier()).toEqual([]);
      });

      it('ne met pas en édition le joueur ajouté après une reprise plus courte', async () => {
        await monterAvec(TROIS);
        await toucher('Modifier Chloé');

        await reprendreEtRemplacer(['Alice', 'Bruno']);
        await saisirPuisAjouter('David');

        expect(champsEdition()).toEqual([]);
        expect(joueursInscrits()).toEqual(['Alice', 'Bruno', 'David']);
        expect(lignesSansModifier()).toEqual([]);
      });
    });
  });

  describe('mise en pause', () => {
    it('propose « Mettre en pause » pour chaque joueur, en nommant le joueur concerné', async () => {
      await monterAvec(TROIS);

      for (const prenom of TROIS) {
        expect(texte(boutonPause(prenom))).toBe(`Mettre en pause : ${prenom}`);
        expect(mentionPause(prenom)).toBe('');
      }
    });

    it('écrit « en pause » à côté du prénom et change le bouton en « Reprendre »', async () => {
      await monterAvec(TROIS);

      await basculerPause('Bruno');

      expect(mentionPause('Bruno')).toBe('en pause');
      expect(texte(boutonPause('Bruno'))).toBe('Reprendre : Bruno');
      expect(joueursEnPause()).toEqual(['Bruno']);
    });

    it('fait revenir le joueur dans le jeu avec « Reprendre »', async () => {
      await monterAvec(TROIS, ['Bruno']);

      await basculerPause('Bruno');

      expect(joueursEnPause()).toEqual([]);
      expect(texte(boutonPause('Bruno'))).toBe('Mettre en pause : Bruno');
    });

    it('laisse le joueur en pause à sa place dans la liste et au classement', async () => {
      await monterAvec(TROIS);
      const scores = TestBed.inject(ScoresService);
      scores.ajouter([
        { prenom: 'Alice', points: 1 },
        { prenom: 'Bruno', points: 3 },
      ]);

      await basculerPause('Bruno');

      expect(joueursInscrits()).toEqual(TROIS);
      expect(scores.classement().map(({ prenom, points }) => [prenom, points])).toEqual([
        ['Bruno', 3],
        ['Alice', 1],
      ]);
    });

    it('n’expose aux jeux que les joueurs présents', async () => {
      await monterAvec(TROIS);
      const joueurs = TestBed.inject(JoueursService);

      await basculerPause('Bruno');

      expect(joueurs.prenoms()).toEqual(TROIS);
      expect(joueurs.enPause()).toEqual(['Bruno']);
      expect(joueurs.presents()).toEqual(['Alice', 'Chloé']);
    });

    it('mémorise la pause à part, sans toucher à la liste des prénoms', async () => {
      const stockage = await monterAvec(TROIS);

      await basculerPause('Bruno');

      expect(stockage.lire<unknown>(CLE_JOUEURS, null, estQuelconque)).toEqual(TROIS);
      expect(stockage.lire<unknown>(CLE_JOUEURS_EN_PAUSE, null, estQuelconque)).toEqual(['Bruno']);

      await monter(stockage);
      expect(joueursEnPause()).toEqual(['Bruno']);
    });

    it('relit une liste enregistrée avant ce changement : tout le monde est là, personne en pause', async () => {
      await monterAvec(TROIS);

      expect(joueursInscrits()).toEqual(TROIS);
      expect(joueursEnPause()).toEqual([]);
      expect(TestBed.inject(JoueursService).presents()).toEqual(TROIS);
    });

    it('ignore un état de pause illisible plutôt que de perdre les joueurs', async () => {
      await monterAvec(TROIS, { Bruno: true });

      expect(joueursInscrits()).toEqual(TROIS);
      expect(joueursEnPause()).toEqual([]);
    });

    it('garde en pause un joueur qu’on renomme', async () => {
      await monterAvec(TROIS, ['Bruno']);
      const modifier = ligneDe('Bruno').querySelector<HTMLButtonElement>(
        'button[aria-label="Modifier Bruno, en pause"]',
      );
      modifier?.click();
      await fixture.whenStable();
      const champ = racine.querySelector<HTMLInputElement>(
        'input[aria-label="Nouveau prénom pour Bruno"]',
      );
      const formulaire = champ?.closest('form');
      if (!champ || !formulaire) {
        throw new Error('Formulaire de renommage introuvable');
      }

      champ.value = 'Bruno B.';
      champ.dispatchEvent(new Event('input', { bubbles: true }));
      formulaire.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();

      expect(joueursInscrits()).toEqual(['Alice', 'Bruno B.', 'Chloé']);
      expect(joueursEnPause()).toEqual(['Bruno B.']);
    });

    it('garde la pause d’un joueur qu’on déplace', async () => {
      await monterAvec(TROIS, ['Bruno']);

      TestBed.inject(JoueursService).deplacer(1, 0);
      await fixture.whenStable();

      expect(joueursInscrits()).toEqual(['Bruno', 'Alice', 'Chloé']);
      expect(joueursEnPause()).toEqual(['Bruno']);
    });

    it('oublie la pause d’un joueur retiré : s’il se réinscrit, il joue', async () => {
      const stockage = await monterAvec(TROIS, ['Bruno']);

      TestBed.inject(JoueursService).retirer(1);
      await fixture.whenStable();
      expect(stockage.lire<unknown>(CLE_JOUEURS_EN_PAUSE, null, estQuelconque)).toEqual([]);

      await saisirPuisAjouter('Bruno');
      expect(joueursInscrits()).toEqual(['Alice', 'Chloé', 'Bruno']);
      expect(joueursEnPause()).toEqual([]);
    });
  });

  describe('tirer au sort qui commence', () => {
    const QUATRE = ['Alice', 'Bruno', 'Chloé', 'David'];

    const boutonTirage = (): HTMLButtonElement | undefined =>
      Array.from(racine.querySelectorAll<HTMLButtonElement>('button')).find(
        (bouton) => texte(bouton) === 'Tirer au sort qui commence',
      );

    const annonce = (): string => texte(racine.querySelector('[data-testid="qui-commence"]'));

    async function tirer(): Promise<void> {
      const bouton = boutonTirage();
      if (bouton === undefined) {
        throw new Error('Bouton de tirage introuvable');
      }
      bouton.click();
      await fixture.whenStable();
    }

    async function monterPourTirer(
      prenoms: readonly string[],
      enPause: readonly string[],
      alea: () => number,
    ): Promise<Stockage> {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, prenoms);
      stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
      return monter(stockage, alea);
    }

    it('n’apparaît qu’à partir de deux joueurs présents', async () => {
      await monterPourTirer(['Alice'], [], () => 0);
      expect(boutonTirage()).toBeUndefined();

      await monterPourTirer(['Alice', 'Bruno'], ['Bruno'], () => 0);
      expect(boutonTirage()).toBeUndefined();

      await monterPourTirer(['Alice', 'Bruno'], [], () => 0);
      expect(boutonTirage()).toBeDefined();
    });

    it('fait tourner la tablée autour du joueur tiré et annonce qu’il commence', async () => {
      const stockage = await monterPourTirer(QUATRE, [], () => 0.5);

      await tirer();

      expect(joueursInscrits()).toEqual(['Chloé', 'David', 'Alice', 'Bruno']);
      expect(annonce()).toBe('C’est Chloé qui commence.');
      expect(stockage.lire<unknown>(CLE_JOUEURS, null, estQuelconque)).toEqual([
        'Chloé',
        'David',
        'Alice',
        'Bruno',
      ]);
    });

    it('change l’annonce à chaque toucher, même quand le même joueur ressort', async () => {
      await monterPourTirer(QUATRE, [], () => 0);

      await tirer();
      expect(joueursInscrits()).toEqual(QUATRE);
      expect(annonce()).toBe('C’est Alice qui commence.');

      await tirer();
      expect(joueursInscrits()).toEqual(QUATRE);
      expect(annonce()).toBe('Encore Alice, 2 fois de suite. C’est toujours Alice qui commence.');

      await tirer();
      expect(annonce()).toBe('Encore Alice, 3 fois de suite. C’est toujours Alice qui commence.');
    });

    it('repart du premier message quand un autre joueur est tiré entre-temps', async () => {
      const tirages = [0, 0, 0.5, 0.5];
      await monterPourTirer(QUATRE, [], () => tirages.shift() ?? 0);

      await tirer();
      await tirer();
      expect(annonce()).toBe('Encore Alice, 2 fois de suite. C’est toujours Alice qui commence.');

      await tirer();
      expect(annonce()).toBe('C’est Chloé qui commence.');
    });

    it('ne tire jamais un joueur en pause, qui garde sa place dans la tablée', async () => {
      await monterPourTirer(QUATRE, ['Chloé'], () => 0.5);

      await tirer();

      expect(joueursInscrits()).toEqual(['Bruno', 'Chloé', 'David', 'Alice']);
      expect(joueursEnPause()).toEqual(['Chloé']);
      expect(annonce()).toBe('C’est Bruno qui commence.');
    });

    it('n’enregistre que l’ordre des joueurs : classement, pauses, historique et partie en cours ne bougent pas', async () => {
      const contenu = new Map<string, string>();
      const ecritures: string[] = [];
      const stockage = creerStockage({
        getItem: (cle) => contenu.get(cle) ?? null,
        setItem: (cle, valeur) => {
          ecritures.push(cle);
          contenu.set(cle, valeur);
        },
        removeItem: (cle) => {
          ecritures.push(cle);
          contenu.delete(cle);
        },
      });
      stockage.ecrire(CLE_JOUEURS, QUATRE);
      stockage.ecrire(CLE_JOUEURS_EN_PAUSE, ['Bruno']);
      await monter(stockage, () => 0.99);
      ecritures.length = 0;

      await tirer();

      expect(joueursInscrits()).toEqual(['David', 'Alice', 'Bruno', 'Chloé']);
      expect(ecritures).toEqual([cleStockee(CLE_JOUEURS)]);
    });

    it('n’annonce plus le joueur tiré dès qu’il n’est plus en tête', async () => {
      await monterPourTirer(QUATRE, [], () => 0.5);
      await tirer();

      TestBed.inject(JoueursService).deplacer(0, 1);
      await fixture.whenStable();

      expect(annonce()).toBe('');
    });
  });

  describe('couleur des joueurs', () => {
    const teinteDe = (prenom: string): string | null | undefined =>
      ligneDe(prenom).querySelector('app-carte')?.getAttribute('data-teinte');

    const teintes = (): Record<string, string | null | undefined> =>
      Object.fromEntries(joueursInscrits().map((prenom) => [prenom, teinteDe(prenom)]));

    it('donne à chaque nouvel inscrit la première couleur libre', async () => {
      await monter();
      for (const prenom of ['Alice', 'Bruno', 'Chloé']) {
        await saisirPuisAjouter(prenom);
      }

      expect(teintes()).toEqual({ Alice: 'or', Bruno: 'griotte', Chloé: 'sapin' });
    });

    it('donne d’abord aux joueurs déjà inscrits la couleur de leur place, et l’enregistre', async () => {
      const stockage = await monterAvec(['Chloé', 'Alice', 'Bruno']);

      expect(teintes()).toEqual({ Chloé: 'or', Alice: 'griotte', Bruno: 'sapin' });
      expect(stockage.lire<unknown>(CLE_COULEURS_DES_JOUEURS, null, estQuelconque)).toEqual([
        { prenom: 'Chloé', couleur: 0 },
        { prenom: 'Alice', couleur: 1 },
        { prenom: 'Bruno', couleur: 2 },
      ]);
    });

    it('garde la couleur de chacun quand on tire qui commence, déplace ou met en pause', async () => {
      const QUATRE = ['Alice', 'Bruno', 'Chloé', 'David'];
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, QUATRE);
      await monter(stockage, () => 0.5);
      const avant = teintes();

      const joueurs = TestBed.inject(JoueursService);
      joueurs.tirerQuiCommence(() => 0.5);
      joueurs.deplacer(3, 0);
      await basculerPause('Alice');
      await fixture.whenStable();

      expect(joueursInscrits()).not.toEqual(QUATRE);
      expect(teintes()).toEqual(avant);
    });

    it('retrouve les couleurs enregistrées après un rechargement, même dans un autre ordre', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, TROIS);
      await monter(stockage);
      TestBed.inject(JoueursService).deplacer(2, 0);

      await monter(stockage);

      expect(joueursInscrits()).toEqual(['Chloé', 'Alice', 'Bruno']);
      expect(teintes()).toEqual({ Chloé: 'sapin', Alice: 'or', Bruno: 'griotte' });
    });

    it('garde sa couleur au joueur renommé', async () => {
      await monterAvec(TROIS);

      expect(TestBed.inject(JoueursService).renommer(1, 'Bob')).toBeNull();
      await fixture.whenStable();

      expect(teintes()).toEqual({ Alice: 'or', Bob: 'griotte', Chloé: 'sapin' });
    });

    it('libère la couleur d’un joueur retiré, que le prochain inscrit reprend', async () => {
      await monterAvec(TROIS);

      TestBed.inject(JoueursService).retirer(0);
      await fixture.whenStable();
      await saisirPuisAjouter('Zoé');

      expect(teintes()).toEqual({ Bruno: 'griotte', Chloé: 'sapin', Zoé: 'or' });
    });

    it('après « Changer de téléphone » : les déjà inscrits gardent leur couleur, un nouveau venu prend celle libérée', async () => {
      const stockage = await monterAvec(TROIS);
      expect(teintes()).toEqual({ Alice: 'or', Bruno: 'griotte', Chloé: 'sapin' });

      // Les joueurs collés depuis un autre téléphone : Bruno part, David arrive, l'ordre change.
      TestBed.inject(JoueursService).remplacer(['Chloé', 'David', 'Alice'], []);
      await fixture.whenStable();

      expect(joueursInscrits()).toEqual(['Chloé', 'David', 'Alice']);
      expect(teintes()).toEqual({ Chloé: 'sapin', David: 'griotte', Alice: 'or' });
      expect(stockage.lire<unknown>(CLE_COULEURS_DES_JOUEURS, null, estQuelconque)).toEqual([
        { prenom: 'Chloé', couleur: 2 },
        { prenom: 'David', couleur: 1 },
        { prenom: 'Alice', couleur: 0 },
      ]);

      // Après un rechargement, rien ne bouge.
      await monter(stockage);
      expect(teintes()).toEqual({ Chloé: 'sapin', David: 'griotte', Alice: 'or' });
    });
  });

  describe('classement de la soirée', () => {
    async function monterAvecScores(): Promise<ScoresService> {
      await monterAvec(TROIS);
      const scores = TestBed.inject(ScoresService);
      scores.ajouter([
        { prenom: 'Alice', points: 2 },
        { prenom: 'Bruno', points: 5 },
        { prenom: 'Chloé', points: 1 },
      ]);
      return scores;
    }

    const lignesDuClassement = (scores: ScoresService): [string, number][] =>
      scores.classement().map(({ prenom, points }) => [prenom, points]);

    it('donne au joueur renommé les points qu’il avait sous son ancien prénom', async () => {
      const scores = await monterAvecScores();

      expect(TestBed.inject(JoueursService).renommer(1, ' Bob ')).toBeNull();

      expect(lignesDuClassement(scores)).toEqual([
        ['Bob', 5],
        ['Alice', 2],
        ['Chloé', 1],
      ]);
    });

    it('ne touche pas au classement quand le renommage est refusé', async () => {
      const scores = await monterAvecScores();

      expect(TestBed.inject(JoueursService).renommer(1, 'alice')).toBe('PRENOM_EN_DOUBLE');

      expect(lignesDuClassement(scores)).toEqual([
        ['Bruno', 5],
        ['Alice', 2],
        ['Chloé', 1],
      ]);
    });

    it('retire du classement un joueur retiré, les autres gardent leurs points', async () => {
      const scores = await monterAvecScores();

      TestBed.inject(JoueursService).retirer(1);

      expect(lignesDuClassement(scores)).toEqual([
        ['Alice', 2],
        ['Chloé', 1],
      ]);
    });
  });

  describe('historique de la soirée', () => {
    const PARTIE = {
      jeu: 'intrus',
      vainqueur: 'intrus',
      joueurs: [
        { prenom: 'Alice', role: 'civil', tourElimination: 1 },
        { prenom: 'Bruno', role: 'intrus', tourElimination: null },
        { prenom: 'Chloé', role: 'civil', tourElimination: null },
      ],
    };

    async function monterAvecHistorique(): Promise<Stockage> {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, TROIS);
      stockage.ecrire(CLE_HISTORIQUE, [PARTIE, PARTIE]);
      return monter(stockage);
    }

    const prenomsDeLHistorique = (stockage: Stockage): string[][] =>
      stockage
        .lire(CLE_HISTORIQUE, [], estHistorique)
        .map((partie) => partie.joueurs.map((joueur) => joueur.prenom));

    it('répercute le renommage d’un joueur dans l’historique', async () => {
      const stockage = await monterAvecHistorique();

      expect(TestBed.inject(JoueursService).renommer(1, ' Bob ')).toBeNull();

      expect(prenomsDeLHistorique(stockage)).toEqual([
        ['Alice', 'Bob', 'Chloé'],
        ['Alice', 'Bob', 'Chloé'],
      ]);
    });

    it('ne touche pas à l’historique quand le renommage est refusé', async () => {
      const stockage = await monterAvecHistorique();

      expect(TestBed.inject(JoueursService).renommer(1, 'alice')).toBe('PRENOM_EN_DOUBLE');

      expect(prenomsDeLHistorique(stockage)).toEqual([TROIS, TROIS]);
    });

    it('retire de l’historique les lignes d’un joueur retiré', async () => {
      const stockage = await monterAvecHistorique();

      TestBed.inject(JoueursService).retirer(1);

      expect(prenomsDeLHistorique(stockage)).toEqual([
        ['Alice', 'Chloé'],
        ['Alice', 'Chloé'],
      ]);
    });
  });
});
