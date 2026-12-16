import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../stockage/stockage';
import {
  CLE_VIBRATIONS,
  enregistrerVibrations,
  lireVibrations,
  MOMENTS_DE_VIBRATION,
  motifDeVibration,
} from './vibrations';

const dureeTotale = (motif: readonly number[]): number =>
  motif.reduce((somme, duree) => somme + duree, 0);

describe('réglage des vibrations', () => {
  it('est activé tant que rien n’est enregistré', () => {
    assert.equal(lireVibrations(creerStockageEnMemoire()), true);
  });

  it('relit le réglage enregistré', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerVibrations(stockage, false);
    assert.equal(lireVibrations(stockage), false);
    enregistrerVibrations(stockage, true);
    assert.equal(lireVibrations(stockage), true);
  });

  it('ignore une valeur inconnue ou abîmée dans le stockage', () => {
    const stockage = creerStockageEnMemoire();
    for (const valeur of ['non', 0, null, { actives: false }]) {
      stockage.ecrire(CLE_VIBRATIONS, valeur);
      assert.equal(lireVibrations(stockage), true, JSON.stringify(valeur));
    }
  });
});

describe('motifDeVibration', () => {
  it('ne donne aucun motif quand les vibrations sont coupées', () => {
    for (const moment of MOMENTS_DE_VIBRATION) {
      assert.equal(motifDeVibration(moment, false), null, moment);
    }
  });

  it('donne une seule vibration courte à l’apparition du mot', () => {
    const motif = motifDeVibration('mot', true);
    assert.ok(motif !== null);
    assert.equal(motif.length, 1);
    assert.ok(motif[0] > 0 && motif[0] <= 50);
  });

  it('donne une vibration plus marquée à la révélation', () => {
    const mot = motifDeVibration('mot', true);
    const revelation = motifDeVibration('revelation', true);
    assert.ok(mot !== null && revelation !== null);
    assert.ok(revelation.length > mot.length);
    assert.ok(dureeTotale(revelation) > dureeTotale(mot));
    assert.ok(Math.max(...revelation) > Math.max(...mot));
  });

  it('ne donne que des durées entières et positives, vibrations et pauses alternées', () => {
    for (const moment of MOMENTS_DE_VIBRATION) {
      const motif = motifDeVibration(moment, true);
      assert.ok(motif !== null, moment);
      // Un nombre impair de durées : le motif commence et finit par une vibration.
      assert.equal(motif.length % 2, 1, moment);
      for (const duree of motif) {
        assert.ok(Number.isInteger(duree) && duree > 0, `${moment} ${duree}`);
      }
    }
  });

  it('donne à l’explosion de la bombe la vibration la plus marquée de toutes', () => {
    const revelation = motifDeVibration('revelation', true);
    const explosion = motifDeVibration('explosion', true);
    assert.ok(revelation !== null && explosion !== null);
    assert.ok(explosion.length > revelation.length);
    assert.ok(dureeTotale(explosion) >= 2 * dureeTotale(revelation));
    assert.ok(Math.max(...explosion) > Math.max(...revelation));
  });

  it('fait vibrer une papillote fausse de La guirlande : deux secousses, moins que l’explosion', () => {
    assert.ok((MOMENTS_DE_VIBRATION as readonly string[]).includes('erreur'));
    const erreur = motifDeVibration('erreur', true);
    const explosion = motifDeVibration('explosion', true);
    assert.ok(erreur !== null && explosion !== null);
    assert.equal(erreur.length, 3);
    assert.ok(dureeTotale(erreur) < dureeTotale(explosion));
  });

  it('marque le « Stop » du Chrono à l’aveugle d’une seule secousse brève', () => {
    assert.ok((MOMENTS_DE_VIBRATION as readonly string[]).includes('stop'));
    const stop = motifDeVibration('stop', true);
    assert.ok(stop !== null);
    assert.equal(stop.length, 1);
    assert.ok(stop[0] > 0 && stop[0] <= 80);
  });

  it('marque la chute du temps de La pendule d’échecs de trois secousses, moins que l’explosion', () => {
    assert.ok((MOMENTS_DE_VIBRATION as readonly string[]).includes('chute'));
    const chute = motifDeVibration('chute', true);
    const explosion = motifDeVibration('explosion', true);
    assert.ok(chute !== null && explosion !== null);
    assert.equal(chute.length, 5);
    assert.ok(dureeTotale(chute) < dureeTotale(explosion));
  });

  it('reste bref : moins d’une demi-seconde en tout, moins de deux secondes pour l’explosion', () => {
    for (const moment of MOMENTS_DE_VIBRATION) {
      const motif = motifDeVibration(moment, true);
      const limite = moment === 'explosion' ? 2_000 : 500;
      assert.ok(motif !== null && dureeTotale(motif) < limite, moment);
    }
  });

  it('ne dépend que du moment : le même motif pour tous les joueurs', () => {
    for (const moment of MOMENTS_DE_VIBRATION) {
      assert.deepEqual(motifDeVibration(moment, true), motifDeVibration(moment, true), moment);
    }
    assert.equal(motifDeVibration.length, 2);
  });
});
