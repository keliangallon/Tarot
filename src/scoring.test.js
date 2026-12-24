import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGLAGES_DEFAUT, MODES, nbJoueurs, avecPartenaire, coefficientsValides, scoresDonne, scoresJeuBlanc } from './scoring.js';

// Garde, 2 bouts, 51 points : (25 + 10) × 2 = 70
const base = { contrat: 'garde', bouts: 2, points: 51, preneur: 0 };
const somme = (s) => s.reduce((a, b) => a + b, 0);

test('4 classique', () => assert.deepEqual(scoresDonne('classique4', base), [210, -70, -70, -70]));
test('4 avec partenaire identifié', () => assert.deepEqual(scoresDonne('roi4', { ...base, porteurRoi: 2 }), [105, -70, 35, -70]));
test('4, le preneur a le roi', () => assert.deepEqual(scoresDonne('roi4', { ...base, porteurRoi: 0 }), [210, -70, -70, -70]));
test('5 avec partenaire', () => assert.deepEqual(scoresDonne('cinq', { ...base, porteurRoi: 1 }), [140, 70, -70, -70, -70]));
test('3 joueurs, contrat chuté', () => assert.deepEqual(scoresDonne('trois', { ...base, points: 31 }), [-140, 70, 70]));
test('jeu blanc à 3, 4 et 5', () => {
  assert.deepEqual(scoresJeuBlanc(3, [0]), [20, -10, -10]);
  assert.deepEqual(scoresJeuBlanc(4, [1]), [-10, 30, -10, -10]);
  assert.deepEqual(scoresJeuBlanc(5, [4]), [-10, -10, -10, -10, 40]);
  assert.deepEqual(scoresJeuBlanc(4, [0, 1]), [20, 20, -20, -20]);
});
test('jeu blanc ajouté à la donne, distinct du chelem', () => {
  assert.deepEqual(scoresDonne('classique4', { ...base, jeuxBlancs: [1] }), [200, -40, -80, -80]);
  assert.deepEqual(scoresDonne('classique4', { ...base, chelem: 'reussi' }), [810, -270, -270, -270]);
});
test('jeu blanc seul', () => assert.deepEqual(scoresDonne('trois', { contrat: null, jeuxBlancs: [2] }), [-10, -10, 20]));
test('coefficients par défaut équilibrés', () => {
  for (const [mode, c] of Object.entries(REGLAGES_DEFAUT.coefficients)) assert.ok(coefficientsValides(mode, c), mode);
  assert.equal(coefficientsValides('roi4', { preneur: 2, partenaire: 1, defenseur: -1 }), false);
});
test('somme nulle pour toutes les combinaisons', () => {
  const reglages = { ...REGLAGES_DEFAUT, jeuBlanc: { ...REGLAGES_DEFAUT.jeuBlanc, repartition: 'partage' } };
  for (const mode of Object.keys(MODES)) {
    const n = nbJoueurs(mode);
    for (const contrat of ['petite', 'garde', 'gardeSans', 'gardeContre'])
      for (let points = 0; points <= 91; points += 0.5)
        for (let porteurRoi = 0; porteurRoi < (avecPartenaire(mode) ? n : 1); porteurRoi++)
          for (const r of [REGLAGES_DEFAUT, reglages]) {
            const s = scoresDonne(mode, { contrat, bouts: 1, points, preneur: 0, porteurRoi, petitAuBout: 'defense', poignees: [0], jeuxBlancs: [n - 1] }, r);
            assert.ok(Math.abs(somme(s)) < 1e-9, `${mode} ${contrat} ${points}`);
          }
  }
});
