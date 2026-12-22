import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { CONTRATS } from '../domaine/contrats';
import {
  consigneDuContrat,
  contratEnBref,
  exempleDeManche,
  formaterPlis,
  libelleManchesReussies,
  libelleVerdict,
  messageConfiguration,
  messageJoueursManquants,
  nomDuContrat,
  reglesDuJeu,
  texteDuBilan,
  texteDuVerdict,
  titreFin,
} from './libelles';

const lignesDesRegles = (): readonly string[] => textesDesRegles(reglesDuJeu());
const texteDesRegles = (): string => lignesDesRegles().join(' ');

/** Une phrase longue se perd en route : la lecture reste facile sous vingt mots. */
function phrasesTropLongues(textes: readonly string[]): string[] {
  return textes
    .flatMap((texte) => texte.split(/(?<=[.?!])\s+/))
    .filter((phrase) => phrase.split(/\s+/).filter((mot) => /\p{L}/u.test(mot)).length > 20);
}

describe('les contrats à l’écran', () => {
  it('ont chacun un nom court, tous différents', () => {
    const noms = CONTRATS.map(nomDuContrat);
    assert.equal(new Set(noms).size, 8);
    for (const nom of noms) {
      assert.ok(nom.length <= 12, nom);
    }
  });

  it('nomment le voisin en secret, et disent « ton voisin » dans la liste de tous', () => {
    assert.equal(consigneDuContrat('suiveur'), 'Ramasse moins de plis que ton voisin.');
    assert.equal(consigneDuContrat('suiveur', 'Paul'), 'Ramasse moins de plis que Paul.');
    assert.equal(consigneDuContrat('genereux'), 'Ton voisin doit ramasser au moins 2 plis.');
    assert.equal(consigneDuContrat('genereux', 'Paul'), 'Paul doit ramasser au moins 2 plis.');
  });

  it('se résument en quelques mots pour parler d’un autre', () => {
    const brefs = CONTRATS.map((contrat) => contratEnBref(contrat, 'Paul'));
    assert.deepEqual(brefs, [
      '0 ou 1 pli',
      '2 plis, pas plus',
      'Personne n’a plus de plis',
      'Le dernier pli',
      'Deux plis de suite',
      'Moins de plis que Paul',
      'Paul a au moins 2 plis',
      'Au moins un pli, autant qu’un autre',
    ]);
  });

  it('rappellent que le jumeau doit avoir au moins un pli, comme le verdict', () => {
    assert.match(contratEnBref('jumeau', 'Paul'), /au moins un pli/i);
  });

  it('chaque consigne est une phrase courte', () => {
    assert.deepEqual(phrasesTropLongues(CONTRATS.map((contrat) => consigneDuContrat(contrat))), []);
  });
});

describe('les règles affichées', () => {
  it('disent l’essentiel', () => {
    const regles = texteDesRegles();
    for (const attendu of [
      'De 3 à 5 joueurs',
      '32 ou de 52 cartes',
      '6 cartes chacun',
      'contrat secret',
      'à voix haute',
      'pas d’atout',
      'touche son prénom',
      'un seul joueur',
      'seul en tête',
      'juste après toi',
    ]) {
      assert.ok(regles.includes(attendu), attendu);
    }
  });

  it('tiennent en phrases courtes, comme l’exemple', () => {
    const { intro, etapes } = exempleDeManche();
    assert.deepEqual(fautesDeLectureFacile(reglesDuJeu()), []);
    assert.deepEqual(phrasesTropLongues([...lignesDesRegles(), intro, ...etapes]), []);
  });

  it('gardent la typographie française', () => {
    const { intro, etapes } = exempleDeManche();
    for (const texte of [...lignesDesRegles(), intro, ...etapes]) {
      assert.doesNotMatch(texte, / [:;?!»]|« |'/, texte);
    }
  });

  it('ne parlent ni de points ni de classement', () => {
    assert.doesNotMatch(texteDesRegles(), /points?\b|classement/);
  });
});

describe('les verdicts', () => {
  it('parlent du contrat, pas du joueur : rien ne s’accorde au prénom', () => {
    assert.equal(libelleVerdict('reussi'), 'Contrat réussi');
    assert.equal(libelleVerdict('rate'), 'Contrat raté');
    assert.equal(libelleVerdict('decouvert'), 'Contrat découvert');
  });

  it('disent pourquoi', () => {
    assert.equal(texteDuVerdict('reussi', []), 'Il est rempli, et personne ne l’a deviné.');
    assert.equal(texteDuVerdict('rate', []), 'Il n’est pas rempli.');
    assert.equal(texteDuVerdict('decouvert', ['Alice']), 'Il est rempli, mais Alice l’a deviné.');
    assert.equal(
      texteDuVerdict('decouvert', ['Alice', 'Bruno']),
      'Il est rempli, mais Alice et Bruno l’ont deviné.',
    );
  });
});

describe('le compte', () => {
  it('s’accorde', () => {
    assert.deepEqual([0, 1, 2].map(formaterPlis), ['0 pli', '1 pli', '2 plis']);
    assert.deepEqual([0, 1, 2].map(libelleManchesReussies), [
      'Aucune manche réussie',
      '1 manche réussie',
      '2 manches réussies',
    ]);
  });

  it('le bilan dit ce qui manque pour gagner, ou que c’est fini', () => {
    assert.equal(texteDuBilan([1, 0, 0], 2, 1), 'Il faut 2 manches réussies pour gagner.');
    assert.equal(
      texteDuBilan([2, 2, 0], 2, 3),
      'Égalité en tête. Le premier seul devant gagne la partie.',
    );
    assert.equal(texteDuBilan([1, 0, 0], 2, 5), 'La prochaine manche est la dernière.');
    assert.equal(texteDuBilan([2, 1, 0], 2, 3), 'La partie est jouée.');
  });

  it('la fin nomme le gagnant, les ex æquo, ou personne', () => {
    assert.equal(titreFin(['Chloé']), 'Chloé gagne la partie');
    assert.equal(titreFin(['Chloé', 'David']), 'Chloé et David gagnent ensemble');
    assert.equal(titreFin([]), 'Personne ne gagne');
  });
});

describe('la configuration', () => {
  it('dit ce qui bloque', () => {
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 3 joueurs pour jouer aux Filous. Ajoute ceux qui manquent.',
    );
    assert.equal(
      messageConfiguration('TROP_DE_JOUEURS'),
      'Les filous se jouent à 5 joueurs au plus. Mets quelqu’un en pause, ou passez aux Faussaires.',
    );
  });
});
