import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { creerStockageEnMemoire } from '../stockage/stockage';
import { ConfortLectureService } from '../preferences/confort-lecture.service';
import { StockageService } from '../stockage/stockage.service';
import { ALIBIS_A_EMPORTER } from './alibis-a-emporter.token';
import { MOTS_A_EMPORTER } from './mots-a-emporter.token';
import { THEMES_A_EMPORTER } from './themes-a-emporter.token';
import {
  encoderReglages,
  type AlibisAEmporter,
  type FusionDesAlibis,
  type FusionDesMots,
  type FusionDesThemes,
  type MotsAEmporter,
  type PaireDeMots,
  type Reglages,
  type ThemesAEmporter,
} from './transfert';
import { TransfertService } from './transfert.service';

const SAPIN: PaireDeMots = ['Sapin', 'Guirlande'];
const MAMIE: PaireDeMots = ['Mamie Jeanne', 'Tata Odile'];
const GERARD = 'Une manie de tonton Gérard';
const REVEILLON = 'Un plat de réveillon raté';
const MAMIE_JEANNE = 'Chez mamie Jeanne';
const KARAOKE = 'Au karaoké de la Baule';

const APPORTES: Reglages = {
  joueurs: ['Alice', 'Bruno'],
  enPause: [],
  motsFamille: [MAMIE],
  themesFamille: [REVEILLON],
  alibisFamille: [KARAOKE],
  preferences: {
    affichageMot: 'maintenir',
    sons: true,
    vibrations: true,
    grandTexte: false,
    fortContraste: null,
  },
};

/** Le jeu qui gère les mots de la famille, simulé : core ne sait pas lequel c'est. */
class MotsSimules implements MotsAEmporter {
  readonly lus: unknown[] = [];
  readonly apportes: (readonly PaireDeMots[])[] = [];
  refuserTout = false;

  paires(): readonly PaireDeMots[] {
    return [SAPIN];
  }

  lire(valeur: unknown): PaireDeMots[] {
    this.lus.push(valeur);
    return this.refuserTout ? [] : (valeur as PaireDeMots[]);
  }

  fusionner(apportees: readonly PaireDeMots[]): FusionDesMots {
    this.apportes.push(apportees);
    return {
      paires: [SAPIN, ...apportees],
      ajoutees: apportees.length,
      deja: 3,
      enTrop: 4,
      maximum: 100,
    };
  }
}

/** Le jeu qui gère les thèmes de la famille, simulé lui aussi. */
class ThemesSimules implements ThemesAEmporter {
  readonly lus: unknown[] = [];
  readonly apportes: (readonly string[])[] = [];
  refuserTout = false;

  themes(): readonly string[] {
    return [GERARD];
  }

  lire(valeur: unknown): string[] {
    this.lus.push(valeur);
    return this.refuserTout ? [] : (valeur as string[]);
  }

  fusionner(apportes: readonly string[]): FusionDesThemes {
    this.apportes.push(apportes);
    return {
      themes: [GERARD, ...apportes],
      ajoutes: apportes.length,
      deja: 2,
      enTrop: 5,
      maximum: 50,
    };
  }
}

/** Le jeu qui gère les alibis de la famille, simulé lui aussi. */
class AlibisSimules implements AlibisAEmporter {
  readonly lus: unknown[] = [];
  readonly apportes: (readonly string[])[] = [];
  refuserTout = false;

  alibis(): readonly string[] {
    return [MAMIE_JEANNE];
  }

  lire(valeur: unknown): string[] {
    this.lus.push(valeur);
    return this.refuserTout ? [] : (valeur as string[]);
  }

  fusionner(apportes: readonly string[]): FusionDesAlibis {
    this.apportes.push(apportes);
    return {
      alibis: [MAMIE_JEANNE, ...apportes],
      ajoutes: apportes.length,
      deja: 6,
      enTrop: 7,
      maximum: 50,
    };
  }
}

describe('TransfertService et les contenus de la famille à emporter', () => {
  let mots: MotsSimules;
  let themes: ThemesSimules;
  let alibis: AlibisSimules;
  let transfert: TransfertService;

  beforeEach(() => {
    mots = new MotsSimules();
    themes = new ThemesSimules();
    alibis = new AlibisSimules();
    TestBed.configureTestingModule({
      providers: [
        { provide: StockageService, useValue: creerStockageEnMemoire() },
        { provide: MOTS_A_EMPORTER, useValue: mots },
        { provide: THEMES_A_EMPORTER, useValue: themes },
        { provide: ALIBIS_A_EMPORTER, useValue: alibis },
      ],
    });
    transfert = TestBed.inject(TransfertService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('emporte les paires que le jeu lui confie', () => {
    expect(transfert.reglagesDuTelephone().motsFamille).toEqual([SAPIN]);
  });

  it('fait relire par le jeu les paires d’un texte collé', () => {
    expect(transfert.decoder(encoderReglages(APPORTES))).toEqual({ ok: true, reglages: APPORTES });
    expect(mots.lus).toEqual([[MAMIE]]);
  });

  it('refuse le texte collé quand le jeu écarte ses paires', () => {
    mots.refuserTout = true;

    expect(transfert.decoder(encoderReglages(APPORTES))).toEqual({
      ok: false,
      erreur: 'TEXTE_ABIME',
    });
  });

  it('emporte « Lecture facile », et n’y touche pas si le texte n’en dit rien', () => {
    const confort = TestBed.inject(ConfortLectureService);
    const { preferences } = APPORTES;
    transfert.reprendre({ ...APPORTES, preferences: { ...preferences, lectureFacile: true } });
    expect(confort.lectureFacile()).toBe(true);
    expect(transfert.reglagesDuTelephone().preferences.lectureFacile).toBe(true);

    transfert.reprendre(APPORTES);
    expect(confort.lectureFacile()).toBe(true);
  });

  it('laisse le jeu ajouter les paires reprises et rend son bilan', () => {
    const bilan = transfert.reprendre(APPORTES);

    expect(mots.apportes).toEqual([[MAMIE]]);
    expect(bilan.mots).toEqual({
      paires: [SAPIN, MAMIE],
      ajoutees: 1,
      deja: 3,
      enTrop: 4,
      maximum: 100,
    });
  });

  it('emporte les thèmes que le jeu lui confie', () => {
    expect(transfert.reglagesDuTelephone().themesFamille).toEqual([GERARD]);
  });

  it('fait relire par le jeu les thèmes d’un texte collé', () => {
    expect(transfert.decoder(encoderReglages(APPORTES))).toEqual({ ok: true, reglages: APPORTES });
    expect(themes.lus).toEqual([[REVEILLON]]);
  });

  it('refuse le texte collé quand le jeu écarte ses thèmes', () => {
    themes.refuserTout = true;

    expect(transfert.decoder(encoderReglages(APPORTES))).toEqual({
      ok: false,
      erreur: 'TEXTE_ABIME',
    });
  });

  it('laisse le jeu ajouter les thèmes repris et rend son bilan', () => {
    const bilan = transfert.reprendre(APPORTES);

    expect(themes.apportes).toEqual([[REVEILLON]]);
    expect(bilan.themes).toEqual({
      themes: [GERARD, REVEILLON],
      ajoutes: 1,
      deja: 2,
      enTrop: 5,
      maximum: 50,
    });
  });

  it('ne touche pas aux thèmes du téléphone quand le texte collé n’en dit rien', () => {
    const { joueurs, enPause, motsFamille, preferences } = APPORTES;
    const ancien: Reglages = { joueurs, enPause, motsFamille, preferences };

    const bilan = transfert.reprendre(ancien);

    expect(themes.apportes).toEqual([]);
    expect(bilan.themes).toBeNull();
  });

  it('emporte les alibis que le jeu lui confie', () => {
    expect(transfert.reglagesDuTelephone().alibisFamille).toEqual([MAMIE_JEANNE]);
  });

  it('fait relire par le jeu les alibis d’un texte collé', () => {
    expect(transfert.decoder(encoderReglages(APPORTES))).toEqual({ ok: true, reglages: APPORTES });
    expect(alibis.lus).toEqual([[KARAOKE]]);
  });

  it('refuse le texte collé quand le jeu écarte ses alibis', () => {
    alibis.refuserTout = true;

    expect(transfert.decoder(encoderReglages(APPORTES))).toEqual({
      ok: false,
      erreur: 'TEXTE_ABIME',
    });
  });

  it('laisse le jeu ajouter les alibis repris et rend son bilan', () => {
    const bilan = transfert.reprendre(APPORTES);

    expect(alibis.apportes).toEqual([[KARAOKE]]);
    expect(bilan.alibis).toEqual({
      alibis: [MAMIE_JEANNE, KARAOKE],
      ajoutes: 1,
      deja: 6,
      enTrop: 7,
      maximum: 50,
    });
  });

  it('ne touche pas aux alibis du téléphone quand le texte collé n’en dit rien', () => {
    const { joueurs, enPause, motsFamille, themesFamille, preferences } = APPORTES;
    const ancien: Reglages = { joueurs, enPause, motsFamille, themesFamille, preferences };

    const bilan = transfert.reprendre(ancien);

    expect(alibis.apportes).toEqual([]);
    expect(bilan.alibis).toBeNull();
    expect(bilan.themes).not.toBeNull();
  });
});
