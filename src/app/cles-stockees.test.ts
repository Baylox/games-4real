import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CLE_MATERIEL } from './accueil/choix/choix';
import { CLE_DERNIER_JEU } from './core/dernier-jeu/dernier-jeu';
import { CLE_HISTORIQUE } from './core/historique/historique';
import { CLE_PLUS_TARD } from './core/installation/installation';
import { CLE_COULEURS_DES_JOUEURS } from './core/joueurs/couleurs';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from './core/joueurs/joueurs';
import { CLE_PALMARES } from './core/palmares/palmares';
import { CLE_MODE_AFFICHAGE_MOT } from './core/preferences/affichage-mot';
import {
  CLE_GRAND_TEXTE,
  CLE_FORT_CONTRASTE,
  CLE_LECTURE_FACILE,
} from './core/preferences/confort-lecture';
import { CLE_SONS } from './core/preferences/sons';
import { CLE_VIBRATIONS } from './core/preferences/vibrations';
import { CLE_SESSION_PAIRE, CLE_REGLAGES_PAIRE } from './games/echec-et-paire/session/cles';
import {
  CLE_SESSION_ECHECS_AU_DE,
  CLE_REGLAGES_ECHECS_AU_DE,
} from './games/echecs-au-de/session/cles';
import {
  CLE_SESSION_INTRUS,
  CLE_HISTORIQUE_INTRUS,
  CLE_MOTS_FAMILLE_INTRUS,
  CLE_REGLAGES_INTRUS,
} from './games/intrus/session/cles';
import {
  CLE_SESSION_BOMBE,
  CLE_THEMES_JOUES_BOMBE,
  CLE_FAMILLES_ECARTEES_BOMBE,
  CLE_REGLAGES_BOMBE,
  CLE_THEMES_FAMILLE_BOMBE,
  CLE_THEMES_FAMILLE_COCHES_BOMBE,
} from './games/la-bombe/session/cles';
import { CLE_SESSION_PENDULE, CLE_REGLAGES_PENDULE } from './games/la-pendule/session/cles';
import { CLE_SESSION_TAUPE, CLE_REGLAGES_TAUPE } from './games/la-taupe/session/cles';
import {
  CLE_SESSION_COMPLICES,
  CLE_DEJA_VUS_COMPLICES,
  CLE_ALIBIS_FAMILLE_COMPLICES,
  CLE_REGLAGES_COMPLICES,
} from './games/les-complices/session/cles';
import {
  CLE_SESSION_FAUSSAIRES,
  CLE_REGLAGES_FAUSSAIRES,
} from './games/les-faussaires/session/cles';
import { CLE_SESSION_FILOUS, CLE_REGLAGES_FILOUS } from './games/les-filous/session/cles';
import { CLE_SESSION_NUIT, CLE_DEJA_VUS_NUIT } from './games/ne-quittez-pas/session/cles';

/**
 * Contrat des noms de données enregistrées : renommer une clé fait perdre à chaque famille ce qui
 * est stocké sur son téléphone. Un changement ici doit être un choix explicite, avec migration.
 */
const CLES_ATTENDUES: readonly (readonly [string, string])[] = [
  [CLE_MATERIEL, 'accueil:materiel'],
  [CLE_DERNIER_JEU, 'dernier-jeu'],
  [CLE_HISTORIQUE, 'historique'],
  [CLE_PLUS_TARD, 'installation:plus-tard'],
  [CLE_COULEURS_DES_JOUEURS, 'joueurs-couleurs'],
  [CLE_JOUEURS, 'joueurs'],
  [CLE_JOUEURS_EN_PAUSE, 'joueurs-en-pause'],
  [CLE_PALMARES, 'palmares'],
  [CLE_MODE_AFFICHAGE_MOT, 'preferences:affichage-mot'],
  [CLE_GRAND_TEXTE, 'preferences:grand-texte'],
  [CLE_FORT_CONTRASTE, 'preferences:fort-contraste'],
  [CLE_LECTURE_FACILE, 'preferences:lecture-facile'],
  [CLE_SONS, 'preferences:sons'],
  [CLE_VIBRATIONS, 'preferences:vibrations'],
  [CLE_SESSION_PAIRE, 'echec-et-paire:session'],
  [CLE_REGLAGES_PAIRE, 'echec-et-paire:reglages'],
  [CLE_SESSION_ECHECS_AU_DE, 'echecs-au-de:session'],
  [CLE_REGLAGES_ECHECS_AU_DE, 'echecs-au-de:reglages'],
  [CLE_SESSION_INTRUS, 'intrus:session'],
  [CLE_HISTORIQUE_INTRUS, 'intrus:paires-jouees'],
  [CLE_MOTS_FAMILLE_INTRUS, 'intrus:mots-famille'],
  [CLE_REGLAGES_INTRUS, 'intrus:reglages'],
  [CLE_SESSION_BOMBE, 'la-bombe:session'],
  [CLE_THEMES_JOUES_BOMBE, 'la-bombe:themes-joues'],
  [CLE_FAMILLES_ECARTEES_BOMBE, 'la-bombe:familles-ecartees'],
  [CLE_REGLAGES_BOMBE, 'la-bombe:reglages'],
  [CLE_THEMES_FAMILLE_BOMBE, 'la-bombe:themes-famille'],
  [CLE_THEMES_FAMILLE_COCHES_BOMBE, 'la-bombe:themes-famille-coches'],
  [CLE_SESSION_PENDULE, 'la-pendule:session'],
  [CLE_REGLAGES_PENDULE, 'la-pendule:reglages'],
  [CLE_SESSION_TAUPE, 'la-taupe:session'],
  [CLE_REGLAGES_TAUPE, 'la-taupe:reglages'],
  [CLE_SESSION_COMPLICES, 'les-complices:session'],
  [CLE_DEJA_VUS_COMPLICES, 'les-complices:deja-vus'],
  [CLE_ALIBIS_FAMILLE_COMPLICES, 'les-complices:alibis-famille'],
  [CLE_REGLAGES_COMPLICES, 'les-complices:reglages'],
  [CLE_SESSION_FAUSSAIRES, 'les-faussaires:session'],
  [CLE_REGLAGES_FAUSSAIRES, 'les-faussaires:reglages'],
  [CLE_SESSION_FILOUS, 'les-filous:session'],
  [CLE_REGLAGES_FILOUS, 'les-filous:reglages'],
  [CLE_SESSION_NUIT, 'ne-quittez-pas:session'],
  [CLE_DEJA_VUS_NUIT, 'ne-quittez-pas:deja-vus'],
];

describe('clés des données enregistrées', () => {
  for (const [valeur, attendue] of CLES_ATTENDUES) {
    it(`garde le nom « ${attendue} »`, () => {
      assert.equal(valeur, attendue);
    });
  }

  it('n’utilise jamais deux fois le même nom', () => {
    const valeurs = CLES_ATTENDUES.map(([valeur]) => valeur);
    assert.equal(new Set(valeurs).size, valeurs.length);
  });
});
