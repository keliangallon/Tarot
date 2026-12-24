// Export et import des données. L'import ajoute les parties manquantes et n'en supprime aucune.
import { MODES, nbJoueurs } from './scoring.js';

const partieValide = (p) =>
  p && Number.isFinite(p.id) && Object.hasOwn(MODES, p.mode) &&
  Array.isArray(p.joueurs) && p.joueurs.length === nbJoueurs(p.mode) &&
  Array.isArray(p.donnes) && p.donnes.every((d) => Array.isArray(d?.scores) && d.scores.length === p.joueurs.length && d.scores.every(Number.isFinite));

export const exporter = (parties, reglages) => JSON.stringify({ application: 'tarot', version: 1, parties, reglages }, null, 2);

export function lireSauvegarde(texte) {
  const s = JSON.parse(texte);
  if (s?.application !== 'tarot' || !Array.isArray(s.parties) || !s.parties.every(partieValide)) throw new Error('Fichier non reconnu');
  const r = s.reglages;
  if (!r?.coefficients?.classique4 || !r.coefficients.roi4 || !r.coefficients.cinq || !r.jeuBlanc) throw new Error('Réglages absents');
  return s;
}

export function fusionner(actuelles, importees) {
  const connues = new Set(actuelles.map((p) => p.id));
  return [...actuelles, ...importees.filter((p) => !connues.has(p.id))].sort((a, b) => b.id - a.id);
}
