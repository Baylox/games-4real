import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { choisirLaVoix, type VoixDuNavigateur } from './voix';

const voix = (lang: string, localService: boolean, defaut = false): VoixDuNavigateur => ({
  lang,
  localService,
  default: defaut,
});

describe('choisirLaVoix', () => {
  it('prend une voix française installée sur le téléphone', () => {
    const francaise = voix('fr-FR', true);
    assert.equal(choisirLaVoix([voix('en-US', true, true), francaise]), francaise);
  });

  it('écarte les voix en ligne : la lecture marche sans réseau, ou n’est pas proposée', () => {
    assert.equal(choisirLaVoix([voix('fr-FR', false)]), null);
  });

  it('n’en propose aucune sans voix française', () => {
    assert.equal(choisirLaVoix([]), null);
    assert.equal(choisirLaVoix([voix('en-US', true), voix('fro', true)]), null);
  });

  it('préfère la voix par défaut du téléphone, puis le français de France', () => {
    const quebec = voix('fr-CA', true);
    const france = voix('fr_FR', true);
    assert.equal(choisirLaVoix([quebec, france]), france);
    const choisie = voix('fr-CA', true, true);
    assert.equal(choisirLaVoix([france, choisie]), choisie);
  });
});
