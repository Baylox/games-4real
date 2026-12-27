import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLE_HISTORIQUE, estHistorique } from '../../core/historique/historique';
import { HistoriqueService } from '../../core/historique/historique.service';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../core/joueurs/joueurs';
import { JoueursService } from '../../core/joueurs/joueurs.service';
import { CLE_MODE_AFFICHAGE_MOT } from '../../core/preferences/affichage-mot';
import { CLE_FORT_CONTRASTE, CLE_GRAND_TEXTE } from '../../core/preferences/confort-lecture';
import { CLE_SONS } from '../../core/preferences/sons';
import { CLE_VIBRATIONS } from '../../core/preferences/vibrations';
import { ScoresService } from '../../core/scores/scores.service';
import { creerStockageEnMemoire, type Stockage } from '../../core/stockage/stockage';
import { StockageService } from '../../core/stockage/stockage.service';
import { decoderReglages, encoderReglages, type Reglages } from '../../core/transfert/transfert';
import { CLE_THEMES_FAMILLE_BOMBE } from '../../games/la-bombe/session/cles';
import { lireThemesFamille } from '../../games/la-bombe/session/themes-famille';
import {
  fournirThemesFamilleAuTransfert,
  ThemesFamilleService,
} from '../../games/la-bombe/ui/themes-famille.service';
import { lireAlibisFamille } from '../../games/les-complices/session/alibis-famille';
import { CLE_ALIBIS_FAMILLE_COMPLICES } from '../../games/les-complices/session/cles';
import {
  AlibisFamilleService,
  fournirAlibisFamilleAuTransfert,
} from '../../games/les-complices/ui/alibis-famille.service';
import { CLE_MOTS_FAMILLE_INTRUS } from '../../games/intrus/session/cles';
import { lirePairesFamille } from '../../games/intrus/session/mots-famille';
import {
  fournirMotsFamilleAuTransfert,
  MotsFamilleService,
} from '../../games/intrus/ui/mots-famille.service';
import { ChangerDeTelephoneComponent } from './changer-de-telephone.component';

const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

/** Les règles de chaque jeu, pour relire un texte copié comme le fait le téléphone. */
const LECTEURS = {
  mots: lirePairesFamille,
  themes: lireThemesFamille,
  alibis: (valeur: unknown) => lireAlibisFamille(valeur),
};

/** Un texte d'une version d'avant les alibis de la famille. */
function avantLesAlibis(reglages: Reglages): Reglages {
  const { joueurs, enPause, motsFamille, themesFamille, preferences } = reglages;
  return { joueurs, enPause, motsFamille, themesFamille, preferences };
}

/** Un texte d'une version d'avant les thèmes, et donc d'avant les alibis. */
function avantLesThemes(reglages: Reglages): Reglages {
  const { joueurs, enPause, motsFamille, preferences } = reglages;
  return { joueurs, enPause, motsFamille, preferences };
}

const APPORTES: Reglages = {
  joueurs: ['Marie-Christine', 'Maximilien', 'Zoé'],
  enPause: ['Zoé'],
  motsFamille: [
    ['Mamie Jeanne', 'Tata Odile'],
    ['La Baule', 'Arcachon'],
  ],
  themesFamille: ['Le Noël du sapin penché', 'Nos vacances à La Baule'],
  alibisFamille: ['au mariage de Kevin', 'chez mamie Jeanne'],
  preferences: {
    affichageMot: 'toucher',
    sons: false,
    vibrations: false,
    grandTexte: true,
    fortContraste: true,
  },
};

type Capacite = 'share' | 'clipboard';

describe('ChangerDeTelephoneComponent', () => {
  let fixture: ComponentFixture<ChangerDeTelephoneComponent>;
  let racine: HTMLElement;

  function equiperLeNavigateur(capacite: Capacite, valeur: unknown): void {
    Object.defineProperty(navigator, capacite, { configurable: true, value: valeur });
  }

  afterEach(() => {
    for (const capacite of ['share', 'clipboard'] as const) {
      Reflect.deleteProperty(navigator, capacite);
    }
    TestBed.resetTestingModule();
  });

  async function monter(stockage: Stockage = creerStockageEnMemoire()): Promise<Stockage> {
    TestBed.configureTestingModule({
      providers: [
        { provide: StockageService, useValue: stockage },
        fournirMotsFamilleAuTransfert(),
        fournirThemesFamilleAuTransfert(),
        fournirAlibisFamilleAuTransfert(),
      ],
    });
    fixture = TestBed.createComponent(ChangerDeTelephoneComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    return stockage;
  }

  function telephoneGarni(): Stockage {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS, ['Alice', 'Bruno', 'Chloé']);
    stockage.ecrire(CLE_JOUEURS_EN_PAUSE, ['Bruno']);
    stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, [['Sapin', 'Guirlande']]);
    stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, ['Une manie de tonton Gérard']);
    stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, ['au bowling de Saint-Malo']);
    stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, 'toucher');
    stockage.ecrire(CLE_SONS, false);
    stockage.ecrire(CLE_GRAND_TEXTE, true);
    return stockage;
  }

  const texte = (noeud: Element | null | undefined): string =>
    noeud?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  const parTestId = <T extends HTMLElement = HTMLElement>(id: string): T | null =>
    racine.querySelector<T>(`[data-testid="${id}"]`);

  function bouton(libelle: string): HTMLButtonElement {
    const trouve = Array.from(racine.querySelectorAll('button')).find(
      (candidat) => texte(candidat) === libelle,
    );
    if (trouve === undefined) {
      throw new Error(`Bouton « ${libelle} » introuvable`);
    }
    return trouve;
  }

  async function toucher(libelle: string): Promise<void> {
    bouton(libelle).click();
    // Laisse le partage, asynchrone, aller à son terme avant de relire l'écran.
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  async function coller(valeur: string): Promise<void> {
    const champ = racine.querySelector<HTMLTextAreaElement>(
      'textarea[data-testid="champ-reglages"]',
    );
    if (champ === null) {
      throw new Error('Zone où coller introuvable');
    }
    champ.value = valeur;
    champ.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  }

  const dialogue = (): HTMLDialogElement | null => racine.querySelector('dialog');

  const champReglages = (): HTMLTextAreaElement | null =>
    racine.querySelector<HTMLTextAreaElement>('textarea[data-testid="champ-reglages"]');

  const contenu = (stockage: Stockage, cle: string): unknown =>
    stockage.lire<unknown>(cle, null, estQuelconque);

  it('se présente comme un volet replié « Changer de téléphone »', async () => {
    await monter();

    const volet = parTestId<HTMLDetailsElement>('volet-changer-de-telephone');
    expect(volet?.tagName).toBe('DETAILS');
    expect(volet?.open).toBe(false);
    expect(texte(volet?.querySelector('summary'))).toContain('Changer de téléphone');
    expect(texte(volet?.querySelector('summary'))).toContain('tes alibis de la famille');
    expect(bouton('Copier mes réglages')).toBeTruthy();
    expect(bouton('Reprendre ces réglages')).toBeTruthy();
  });

  describe('copier mes réglages', () => {
    it('copie un texte qui contient joueurs, pauses, mots, thèmes et alibis de la famille et préférences', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      equiperLeNavigateur('clipboard', { writeText });
      await monter(telephoneGarni());

      await toucher('Copier mes réglages');

      expect(writeText).toHaveBeenCalledOnce();
      const copie = String(writeText.mock.calls[0][0]);
      expect(copie).toMatch(/^PAPILLOTES:1:/);
      expect(decoderReglages(copie, LECTEURS)).toEqual({
        ok: true,
        reglages: {
          joueurs: ['Alice', 'Bruno', 'Chloé'],
          enPause: ['Bruno'],
          motsFamille: [['Sapin', 'Guirlande']],
          themesFamille: ['Une manie de tonton Gérard'],
          alibisFamille: ['au bowling de Saint-Malo'],
          preferences: {
            affichageMot: 'toucher',
            sons: false,
            vibrations: true,
            grandTexte: true,
            fortContraste: null,
            lectureFacile: false,
          },
        },
      });
      expect(texte(parTestId('message-copie'))).toContain('Réglages copiés');
    });

    it('emporte les thèmes de la famille enregistrés pour La bombe', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      equiperLeNavigateur('clipboard', { writeText });
      await monter(telephoneGarni());

      await toucher('Copier mes réglages');

      const resultat = decoderReglages(String(writeText.mock.calls[0][0]), LECTEURS);
      expect(resultat.ok && resultat.reglages.themesFamille).toEqual([
        'Une manie de tonton Gérard',
      ]);
    });

    it('emporte les alibis de la famille enregistrés pour Les complices', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      equiperLeNavigateur('clipboard', { writeText });
      await monter(telephoneGarni());

      await toucher('Copier mes réglages');

      const resultat = decoderReglages(String(writeText.mock.calls[0][0]), LECTEURS);
      expect(resultat.ok && resultat.reglages.alibisFamille).toEqual(['au bowling de Saint-Malo']);
    });

    it('n’emporte ni les scores ni la partie en cours', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      equiperLeNavigateur('clipboard', { writeText });
      const stockage = telephoneGarni();
      stockage.ecrire('scores', [{ prenom: 'Alice', points: 7 }]);
      stockage.ecrire('intrus:session', { etape: 'vote', secret: 'Bûche' });
      await monter(stockage);

      await toucher('Copier mes réglages');

      const copie = String(writeText.mock.calls[0][0]);
      const resultat = decoderReglages(copie, LECTEURS);
      expect(resultat.ok && Object.keys(resultat.reglages)).toEqual([
        'joueurs',
        'enPause',
        'motsFamille',
        'themesFamille',
        'alibisFamille',
        'preferences',
      ]);
      const contenuBrut = atob(copie.split(':')[2].replace(/-/g, '+').replace(/_/g, '/'));
      expect(contenuBrut).not.toContain('7');
      expect(contenuBrut).not.toContain('vote');
    });

    it('propose la feuille de partage quand le téléphone en a une', async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      const writeText = vi.fn().mockResolvedValue(undefined);
      equiperLeNavigateur('share', share);
      equiperLeNavigateur('clipboard', { writeText });
      await monter(telephoneGarni());

      await toucher('Copier mes réglages');

      expect(share).toHaveBeenCalledOnce();
      expect(String(share.mock.calls[0][0].text)).toMatch(/^PAPILLOTES:1:/);
      expect(writeText).not.toHaveBeenCalled();
      expect(texte(parTestId('message-copie'))).toContain('Réglages envoyés');
    });

    it('montre le texte à copier à la main quand le téléphone ne sait ni partager ni copier', async () => {
      await monter(telephoneGarni());
      expect(parTestId('texte-a-copier')).toBeNull();

      await toucher('Copier mes réglages');

      const champ = parTestId<HTMLTextAreaElement>('texte-a-copier');
      expect(champ?.readOnly).toBe(true);
      expect(champ?.value).toMatch(/^PAPILLOTES:1:/);
      expect(texte(parTestId('message-copie'))).toContain('à la main');
    });
  });

  describe('coller des réglages', () => {
    it('montre ce qui sera repris dès qu’un texte valide est collé', async () => {
      await monter();
      expect(texte(parTestId('apercu-reprise'))).toBe('');

      await coller(encoderReglages(APPORTES));

      expect(texte(parTestId('apercu-reprise'))).toContain(
        '3 joueurs, 2 paires de mots, 2 thèmes, 2 alibis',
      );
    });

    it('ne parle pas des thèmes pour un texte copié avant leur arrivée', async () => {
      await monter();

      await coller(encoderReglages(avantLesThemes(APPORTES)));

      expect(texte(parTestId('apercu-reprise'))).toContain('3 joueurs, 2 paires de mots.');
      expect(texte(parTestId('apercu-reprise'))).not.toContain('thème');
      expect(texte(parTestId('apercu-reprise'))).not.toContain('alibi');
    });

    it('ne parle pas des alibis pour un texte copié avant leur arrivée', async () => {
      await monter();

      await coller(encoderReglages(avantLesAlibis(APPORTES)));

      expect(texte(parTestId('apercu-reprise'))).toContain(
        '3 joueurs, 2 paires de mots, 2 thèmes.',
      );
      expect(texte(parTestId('apercu-reprise'))).not.toContain('alibi');
    });

    it('reprend tout d’un coup sur un téléphone sans joueur, sans rien demander', async () => {
      const stockage = await monter();
      await coller(encoderReglages(APPORTES));

      await toucher('Reprendre ces réglages');

      expect(dialogue()?.open ?? false).toBe(false);
      expect(TestBed.inject(JoueursService).prenoms()).toEqual(APPORTES.joueurs);
      expect(TestBed.inject(JoueursService).enPause()).toEqual(['Zoé']);
      expect(TestBed.inject(MotsFamilleService).paires()).toEqual(APPORTES.motsFamille);
      expect(contenu(stockage, CLE_JOUEURS)).toEqual(APPORTES.joueurs);
      expect(contenu(stockage, CLE_JOUEURS_EN_PAUSE)).toEqual(['Zoé']);
      expect(contenu(stockage, CLE_MOTS_FAMILLE_INTRUS)).toEqual(APPORTES.motsFamille);
      expect(contenu(stockage, CLE_MODE_AFFICHAGE_MOT)).toBe('toucher');
      expect(contenu(stockage, CLE_SONS)).toBe(false);
      expect(contenu(stockage, CLE_VIBRATIONS)).toBe(false);
      expect(contenu(stockage, CLE_GRAND_TEXTE)).toBe(true);
      expect(contenu(stockage, CLE_FORT_CONTRASTE)).toBe(true);
      expect(parTestId('message-reprise')?.textContent?.trim()).toBe(
        'C’est repris : 3 joueurs, 2 nouvelles paires de mots, 2 nouveaux thèmes. Alibis de la famille : 2 nouveaux.',
      );
      expect(TestBed.inject(ThemesFamilleService).themes()).toEqual(APPORTES.themesFamille);
      expect(contenu(stockage, CLE_THEMES_FAMILLE_BOMBE)).toEqual(APPORTES.themesFamille);
      expect(TestBed.inject(AlibisFamilleService).alibis()).toEqual(APPORTES.alibisFamille);
      expect(contenu(stockage, CLE_ALIBIS_FAMILLE_COMPLICES)).toEqual(APPORTES.alibisFamille);
      expect(racine.querySelector('textarea')?.value).toBe('');
    });

    it('laisse le fort contraste au choix de ce téléphone quand l’autre n’avait rien choisi', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_FORT_CONTRASTE, true);
      await monter(stockage);
      await coller(
        encoderReglages({
          ...APPORTES,
          preferences: { ...APPORTES.preferences, fortContraste: null },
        }),
      );

      await toucher('Reprendre ces réglages');

      expect(contenu(stockage, CLE_FORT_CONTRASTE)).toBe(true);
    });

    it('ajoute les mots de la famille sans doublon et sans effacer ceux du téléphone', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, [
        ['Sapin', 'Guirlande'],
        ['tata odile', 'MAMIE JEANNE'],
      ]);
      await monter(stockage);
      await coller(encoderReglages(APPORTES));

      await toucher('Reprendre ces réglages');

      expect(contenu(stockage, CLE_MOTS_FAMILLE_INTRUS)).toEqual([
        ['Sapin', 'Guirlande'],
        ['tata odile', 'MAMIE JEANNE'],
        ['La Baule', 'Arcachon'],
      ]);
      expect(texte(parTestId('message-reprise'))).toContain('1 nouvelle paire de mots (1 déjà là)');
    });

    it('ajoute les thèmes sans doublon et sans effacer ceux du téléphone, et le bilan les cite', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, [
        'Une manie de tonton Gérard',
        'NOS VACANCES À LA BAULE',
      ]);
      await monter(stockage);
      await coller(encoderReglages(APPORTES));

      await toucher('Reprendre ces réglages');

      expect(contenu(stockage, CLE_THEMES_FAMILLE_BOMBE)).toEqual([
        'Une manie de tonton Gérard',
        'NOS VACANCES À LA BAULE',
        'Le Noël du sapin penché',
      ]);
      expect(texte(parTestId('message-reprise'))).toContain('1 nouveau thème (1 déjà là)');
    });

    it('ajoute les alibis sans doublon et sans effacer ceux du téléphone, et le bilan les cite', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, [
        'au bowling de Saint-Malo',
        'CHEZ MAMIE JEANNE',
      ]);
      await monter(stockage);
      await coller(encoderReglages(APPORTES));

      await toucher('Reprendre ces réglages');

      expect(contenu(stockage, CLE_ALIBIS_FAMILLE_COMPLICES)).toEqual([
        'au bowling de Saint-Malo',
        'CHEZ MAMIE JEANNE',
        'au mariage de Kevin',
      ]);
      expect(TestBed.inject(AlibisFamilleService).alibis()).toHaveLength(3);
      expect(texte(parTestId('message-reprise'))).toContain(
        'Alibis de la famille : 1 nouveau (1 déjà là).',
      );
    });

    it('laisse les alibis du téléphone intacts avec un texte copié avant leur arrivée', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, ['au bowling de Saint-Malo']);
      await monter(stockage);
      await coller(encoderReglages(avantLesAlibis(APPORTES)));

      await toucher('Reprendre ces réglages');

      expect(contenu(stockage, CLE_ALIBIS_FAMILLE_COMPLICES)).toEqual(['au bowling de Saint-Malo']);
      expect(contenu(stockage, CLE_THEMES_FAMILLE_BOMBE)).toEqual(APPORTES.themesFamille);
      expect(texte(parTestId('message-reprise'))).not.toContain('Alibis');
    });

    it('laisse les thèmes du téléphone intacts avec un texte copié avant leur arrivée', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, ['Une manie de tonton Gérard']);
      await monter(stockage);
      await coller(encoderReglages(avantLesThemes(APPORTES)));

      await toucher('Reprendre ces réglages');

      expect(contenu(stockage, CLE_THEMES_FAMILLE_BOMBE)).toEqual(['Une manie de tonton Gérard']);
      expect(texte(parTestId('message-reprise'))).toBe(
        'C’est repris : 3 joueurs, 2 nouvelles paires de mots.',
      );
    });

    it('demande confirmation quand des joueurs sont déjà inscrits, et ne touche à rien si on annule', async () => {
      const stockage = await monter(telephoneGarni());
      await coller(encoderReglages(APPORTES));

      await toucher('Reprendre ces réglages');

      expect(dialogue()?.open).toBe(true);
      expect(texte(dialogue())).toContain('Remplacer les joueurs');
      expect(texte(dialogue())).toContain('Alice, Bruno et Chloé quittent aussi le classement.');
      expect(texte(dialogue())).toContain(
        'Les mots, les thèmes et les alibis de la famille s’ajoutent',
      );

      await toucher('Annuler');

      expect(dialogue()?.open).toBe(false);
      expect(contenu(stockage, CLE_JOUEURS)).toEqual(['Alice', 'Bruno', 'Chloé']);
      expect(contenu(stockage, CLE_MOTS_FAMILLE_INTRUS)).toEqual([['Sapin', 'Guirlande']]);
      expect(contenu(stockage, CLE_SONS)).toBe(false);
      expect(texte(parTestId('message-reprise'))).toBe('');
    });

    it('remplace les joueurs une fois confirmé, et retire du classement ceux qui ne sont plus là', async () => {
      const stockage = telephoneGarni();
      stockage.ecrire('scores', [
        { prenom: 'Alice', points: 4 },
        { prenom: 'Zoé', points: 2 },
      ]);
      await monter(stockage);
      await coller(encoderReglages(APPORTES));
      await toucher('Reprendre ces réglages');

      await toucher('Remplacer les joueurs');

      expect(dialogue()?.open).toBe(false);
      expect(TestBed.inject(JoueursService).prenoms()).toEqual(APPORTES.joueurs);
      expect(TestBed.inject(JoueursService).enPause()).toEqual(['Zoé']);
      expect(
        TestBed.inject(ScoresService)
          .classement()
          .map(({ prenom }) => prenom),
      ).toEqual(['Zoé']);
      expect(contenu(stockage, CLE_MOTS_FAMILLE_INTRUS)).toEqual([
        ['Sapin', 'Guirlande'],
        ...APPORTES.motsFamille,
      ]);
      expect(texte(parTestId('message-reprise'))).toContain('C’est repris');
    });

    it('retire de l’historique de la soirée ceux qui ne sont plus là, et garde ceux qui restent', async () => {
      const stockage = telephoneGarni();
      stockage.ecrire(CLE_HISTORIQUE, [
        {
          jeu: 'intrus',
          vainqueur: 'intrus',
          joueurs: [
            { prenom: 'Alice', role: 'civil', tourElimination: 1 },
            { prenom: 'Bruno', role: 'intrus', tourElimination: null },
            { prenom: 'Chloé', role: 'civil', tourElimination: null },
          ],
        },
      ]);
      await monter(stockage);
      await coller(encoderReglages({ ...APPORTES, joueurs: ['Alice', 'Zoé'], enPause: [] }));
      await toucher('Reprendre ces réglages');

      await toucher('Remplacer les joueurs');

      expect(
        TestBed.inject(HistoriqueService)
          .parties()
          .map((partie) => partie.joueurs.map(({ prenom }) => prenom)),
      ).toEqual([['Alice']]);
      expect(
        stockage
          .lire(CLE_HISTORIQUE, [], estHistorique)
          .map((partie) => partie.joueurs.map(({ prenom }) => prenom)),
      ).toEqual([['Alice']]);
    });

    it('refuse un texte abîmé avec un message clair, sans rien modifier', async () => {
      const stockage = await monter(telephoneGarni());
      const avant = JSON.stringify(
        [CLE_JOUEURS, CLE_MOTS_FAMILLE_INTRUS, CLE_SONS].map((cle) => contenu(stockage, cle)),
      );
      const tronque = encoderReglages(APPORTES).slice(0, -5);
      await coller(tronque);
      expect(texte(parTestId('apercu-reprise'))).toBe('');

      await toucher('Reprendre ces réglages');

      expect(dialogue()?.open ?? false).toBe(false);
      expect(texte(parTestId('erreur-reprise'))).toContain('abîmé ou incomplet');
      expect(texte(parTestId('erreur-reprise'))).toContain('Rien n’a changé');
      expect(
        JSON.stringify(
          [CLE_JOUEURS, CLE_MOTS_FAMILLE_INTRUS, CLE_SONS].map((cle) => contenu(stockage, cle)),
        ),
      ).toBe(avant);
      expect(
        racine
          .querySelector('textarea[data-testid="champ-reglages"]')
          ?.getAttribute('aria-invalid'),
      ).toBe('true');
    });

    it('refuse un texte d’une autre version', async () => {
      await monter();
      await coller(encoderReglages(APPORTES).replace('PAPILLOTES:1:', 'PAPILLOTES:2:'));

      await toucher('Reprendre ces réglages');

      expect(texte(parTestId('erreur-reprise'))).toContain('autre version');
      expect(TestBed.inject(JoueursService).prenoms()).toEqual([]);
    });

    it('ne signale l’erreur qu’après « Reprendre ces réglages », et l’efface quand on corrige', async () => {
      await monter();
      await coller('Bonjour mamie');
      expect(texte(parTestId('erreur-reprise'))).toBe('');

      await toucher('Reprendre ces réglages');
      expect(texte(parTestId('erreur-reprise'))).toContain('ne vient pas de La Veillée');

      await coller(encoderReglages(APPORTES));
      expect(texte(parTestId('erreur-reprise'))).toBe('');
    });

    it('demande de coller d’abord quand le champ est vide, sans reprise juste avant', async () => {
      await monter();

      await toucher('Reprendre ces réglages');

      expect(texte(parTestId('erreur-reprise'))).toBe(
        'Colle d’abord le texte copié sur l’autre téléphone.',
      );
      expect(champReglages()?.getAttribute('aria-invalid')).toBe('true');
    });

    it('laisse le bilan seul quand on touche une seconde fois « Reprendre ces réglages »', async () => {
      await monter();
      await coller(encoderReglages(APPORTES));
      await toucher('Reprendre ces réglages');

      await toucher('Reprendre ces réglages');

      expect(texte(parTestId('message-reprise'))).toContain('C’est repris');
      expect(texte(parTestId('erreur-reprise'))).toBe('');
      expect(champReglages()?.getAttribute('aria-invalid')).not.toBe('true');
    });

    it('laisse le bilan seul au second toucher après « Remplacer les joueurs »', async () => {
      await monter(telephoneGarni());
      await coller(encoderReglages(APPORTES));
      await toucher('Reprendre ces réglages');
      await toucher('Remplacer les joueurs');

      await toucher('Reprendre ces réglages');

      expect(dialogue()?.open ?? false).toBe(false);
      expect(texte(parTestId('message-reprise'))).toContain('C’est repris');
      expect(texte(parTestId('erreur-reprise'))).toBe('');
      expect(champReglages()?.getAttribute('aria-invalid')).not.toBe('true');
    });

    it('retrouve l’erreur dès qu’on colle un texte invalide après une reprise', async () => {
      await monter();
      await coller(encoderReglages(APPORTES));
      await toucher('Reprendre ces réglages');

      await coller('Bonjour mamie');
      await toucher('Reprendre ces réglages');

      expect(texte(parTestId('message-reprise'))).toBe('');
      expect(texte(parTestId('erreur-reprise'))).toContain('ne vient pas de La Veillée');
    });
  });
});
