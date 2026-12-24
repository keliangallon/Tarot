import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exporter, lireSauvegarde, fusionner } from './sauvegarde.js';
import { REGLAGES_DEFAUT } from './scoring.js';

const partie = { id: 1, mode: 'trois', joueurs: ['A', 'B', 'C'], donnes: [{ scores: [20, -10, -10] }] };

test('export puis import à l’identique', () => {
  const s = lireSauvegarde(exporter([partie], REGLAGES_DEFAUT));
  assert.deepEqual(s.parties, [partie]);
  assert.deepEqual(s.reglages, REGLAGES_DEFAUT);
});
test('un fichier étranger est refusé', () => {
  assert.throws(() => lireSauvegarde('{}'));
  assert.throws(() => lireSauvegarde(exporter([{ ...partie, mode: 'x' }], REGLAGES_DEFAUT)));
});
test('la fusion ne supprime et n’écrase rien', () => {
  const modifiee = { ...partie, donnes: [] };
  assert.deepEqual(fusionner([partie], [modifiee, { ...partie, id: 2 }]).map((p) => [p.id, p.donnes.length]), [[2, 1], [1, 1]]);
});
