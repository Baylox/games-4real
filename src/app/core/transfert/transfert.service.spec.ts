import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { creerStockageEnMemoire } from '../stockage/stockage';
import { ConfortLectureService } from '../preferences/confort-lecture.service';
import { StockageService } from '../stockage/stockage.service';
import { MOTS_A_EMPORTER } from './mots-a-emporter.token';
import {
  encoderReglages,
  type FusionDesMots,
  type MotsAEmporter,
  type PaireDeMots,
  type Reglages,
} from './transfert';
import { TransfertService } from './transfert.service';

const SAPIN: PaireDeMots = ['Sapin', 'Guirlande'];
const MAMIE: PaireDeMots = ['Mamie Jeanne', 'Tata Odile'];

const APPORTES: Reglages = {
  joueurs: ['Alice', 'Bruno'],
  enPause: [],
  motsFamille: [MAMIE],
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

describe('TransfertService et les mots à emporter', () => {
  let mots: MotsSimules;
  let transfert: TransfertService;

  beforeEach(() => {
    mots = new MotsSimules();
    TestBed.configureTestingModule({
      providers: [
        { provide: StockageService, useValue: creerStockageEnMemoire() },
        { provide: MOTS_A_EMPORTER, useValue: mots },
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
    const fusion = transfert.reprendre(APPORTES);

    expect(mots.apportes).toEqual([[MAMIE]]);
    expect(fusion).toEqual({
      paires: [SAPIN, MAMIE],
      ajoutees: 1,
      deja: 3,
      enTrop: 4,
      maximum: 100,
    });
  });
});
