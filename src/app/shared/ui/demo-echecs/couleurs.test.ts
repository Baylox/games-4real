import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { couleursDuBloc, rapportDeContraste } from '../contraste';

const feuille = readFileSync(new URL('demo-echecs.component.scss', import.meta.url), 'utf8');

describe('les couleurs de l’échiquier', () => {
  const habituelles = couleursDuBloc(feuille, ':host');
  const fortes = {
    ...habituelles,
    ...couleursDuBloc(feuille, ":host-context([data-contraste='fort'])"),
  };

  for (const [affichage, couleurs, seuil] of [
    ['habituel', habituelles, 5],
    ['fort contraste', fortes, 7],
  ] as const) {
    it(`détachent les pièces noires, et le contour des blanches, à ${seuil}:1 (${affichage})`, () => {
      for (const fond of ['--case-claire', '--case-foncee', '--case-montree', '--piece-claire']) {
        const rapport = rapportDeContraste(couleurs['--piece-foncee'], couleurs[fond]);
        assert.ok(rapport >= seuil, `${fond} : ${rapport.toFixed(2)}`);
      }
    });
  }
});
