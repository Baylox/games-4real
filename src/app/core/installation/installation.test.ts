import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../stockage/stockage';
import {
  carteAMontrer,
  CLE_PLUS_TARD,
  DUREE_PLUS_TARD_EN_MS,
  enregistrerPlusTard,
  estSafariDIPhoneOuDIPad,
  lirePlusTard,
  type ContexteInstallation,
} from './installation';

const MAINTENANT = Date.UTC(2026, 11, 24, 20, 0);
const UN_JOUR_EN_MS = 24 * 60 * 60 * 1000;

const contexte = (modifs: Partial<ContexteInstallation> = {}): ContexteInstallation => ({
  dejaInstallee: false,
  inviteDisponible: false,
  safariDIPhoneOuDIPad: false,
  plusTardLe: null,
  maintenant: MAINTENANT,
  ...modifs,
});

describe('carte d’installation à montrer', () => {
  it('propose l’invite du navigateur quand il signale que l’appli peut s’installer', () => {
    assert.equal(carteAMontrer(contexte({ inviteDisponible: true })), 'invite');
  });

  it('explique le bouton Partager sur iPhone et iPad, où l’invite n’existe pas', () => {
    assert.equal(carteAMontrer(contexte({ safariDIPhoneOuDIPad: true })), 'partager');
  });

  it('préfère l’invite du navigateur quand elle existe', () => {
    assert.equal(
      carteAMontrer(contexte({ inviteDisponible: true, safariDIPhoneOuDIPad: true })),
      'invite',
    );
  });

  it('ne montre rien sur un ordinateur ou un navigateur sans invite', () => {
    assert.equal(carteAMontrer(contexte()), null);
  });

  it('ne montre rien quand l’appli est déjà installée, quelle que soit la plateforme', () => {
    assert.equal(
      carteAMontrer(
        contexte({ dejaInstallee: true, inviteDisponible: true, safariDIPhoneOuDIPad: true }),
      ),
      null,
    );
  });

  it('se tait pendant 30 jours après « Plus tard », puis revient', () => {
    const plusTardLe = MAINTENANT;
    for (const ecart of [0, UN_JOUR_EN_MS, 29 * UN_JOUR_EN_MS, DUREE_PLUS_TARD_EN_MS - 1]) {
      for (const plateforme of [{ inviteDisponible: true }, { safariDIPhoneOuDIPad: true }]) {
        assert.equal(
          carteAMontrer(contexte({ ...plateforme, plusTardLe, maintenant: MAINTENANT + ecart })),
          null,
          `écart de ${ecart} ms`,
        );
      }
    }
    assert.equal(
      carteAMontrer(
        contexte({
          inviteDisponible: true,
          plusTardLe,
          maintenant: MAINTENANT + DUREE_PLUS_TARD_EN_MS,
        }),
      ),
      'invite',
    );
    assert.equal(
      carteAMontrer(
        contexte({
          safariDIPhoneOuDIPad: true,
          plusTardLe,
          maintenant: MAINTENANT + 45 * UN_JOUR_EN_MS,
        }),
      ),
      'partager',
    );
  });

  it('dure exactement 30 jours', () => {
    assert.equal(DUREE_PLUS_TARD_EN_MS, 30 * UN_JOUR_EN_MS);
  });

  it('ne reste pas muette pour toujours si « Plus tard » est daté dans le futur (horloge changée)', () => {
    assert.equal(
      carteAMontrer(contexte({ inviteDisponible: true, plusTardLe: MAINTENANT + UN_JOUR_EN_MS })),
      'invite',
    );
  });
});

describe('« Plus tard » mémorisé sur l’appareil', () => {
  it('est absent tant que personne n’a touché « Plus tard »', () => {
    assert.equal(lirePlusTard(creerStockageEnMemoire()), null);
  });

  it('relit l’heure enregistrée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerPlusTard(stockage, MAINTENANT);
    assert.equal(lirePlusTard(stockage), MAINTENANT);
  });

  it('ignore une valeur inconnue ou abîmée', () => {
    const stockage = creerStockageEnMemoire();
    for (const valeur of ['hier', -1, 1.5, Number.NaN, null, true, {}, []]) {
      stockage.ecrire(CLE_PLUS_TARD, valeur);
      assert.equal(lirePlusTard(stockage), null, JSON.stringify(valeur));
    }
  });
});

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPAD_SAFARI =
  'Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
// Depuis iPadOS 13, Safari sur iPad se présente comme un Mac : seul l'écran tactile le trahit.
const IPAD_EN_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
const IPHONE_FIREFOX =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/133.0 Mobile/15E148 Safari/605.1.15';
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const WINDOWS_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

describe('Safari d’iPhone ou d’iPad', () => {
  it('reconnaît Safari sur iPhone et sur iPad', () => {
    assert.equal(estSafariDIPhoneOuDIPad(IPHONE_SAFARI, 5), true);
    assert.equal(estSafariDIPhoneOuDIPad(IPAD_SAFARI, 5), true);
  });

  it('reconnaît Safari sur un iPad qui se présente comme un Mac, grâce à l’écran tactile', () => {
    assert.equal(estSafariDIPhoneOuDIPad(IPAD_EN_MAC, 5), true);
  });

  it('écarte Safari sur un vrai Mac, sans écran tactile', () => {
    assert.equal(estSafariDIPhoneOuDIPad(IPAD_EN_MAC, 0), false);
  });

  it('écarte les autres navigateurs de l’iPhone, dont le menu diffère', () => {
    assert.equal(estSafariDIPhoneOuDIPad(IPHONE_CHROME, 5), false);
    assert.equal(estSafariDIPhoneOuDIPad(IPHONE_FIREFOX, 5), false);
  });

  it('écarte Edge, Opera, l’appli Google et Yandex sur iPhone', () => {
    const base =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
    const navigateurs = {
      Edge: `${base} Version/18.0 EdgiOS/131.2903.52 Mobile/15E148 Safari/605.1.15`,
      'Opera (OPiOS)': `${base} Version/18.0 OPiOS/16.0.15.124050 Mobile/15E148 Safari/9537.53`,
      'Opera (OPT/)': `${base} Version/18.0 Mobile/15E148 Safari/604.1 OPT/5.4.0`,
      'appli Google': `${base} Version/18.0 Mobile/15E148 Safari/604.1 GSA/340.0.687500000`,
      Yandex: `${base} Version/18.0 YaBrowser/24.10.5.620.10 Mobile/15E148 Safari/605.1.15`,
    };
    for (const [nom, userAgent] of Object.entries(navigateurs)) {
      assert.equal(estSafariDIPhoneOuDIPad(userAgent, 5), false, nom);
    }
  });

  it('écarte un navigateur intégré à une appli, sans jeton Safari/', () => {
    const integre =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
    assert.equal(estSafariDIPhoneOuDIPad(integre, 5), false);
  });

  it('écarte un user-agent Apple sans jeton AppleWebKit/', () => {
    const sansWebKit =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Mobile/15E148 Safari/604.1';
    assert.equal(estSafariDIPhoneOuDIPad(sansWebKit, 5), false);
  });

  it('reconnaît Safari sur un iPod, même sans le mot iPhone dans son user-agent', () => {
    const ipod =
      'Mozilla/5.0 (iPod touch; CPU OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1';
    assert.equal(estSafariDIPhoneOuDIPad(ipod, 5), true);
  });

  it('prend un Mac pour un iPad dès 2 points de contact, pas avant', () => {
    assert.equal(estSafariDIPhoneOuDIPad(IPAD_EN_MAC, 1), false);
    assert.equal(estSafariDIPhoneOuDIPad(IPAD_EN_MAC, 2), true);
  });

  it('écarte Android et les ordinateurs', () => {
    assert.equal(estSafariDIPhoneOuDIPad(ANDROID_CHROME, 5), false);
    assert.equal(estSafariDIPhoneOuDIPad(WINDOWS_CHROME, 0), false);
  });
});
