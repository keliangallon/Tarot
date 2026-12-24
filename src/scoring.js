// Calcul des scores. Fonctions pures, sans interface.
export const CONTRATS = { petite: ['Petite', 1], garde: ['Garde', 2], gardeSans: ['Garde sans', 4], gardeContre: ['Garde contre', 6] };
export const SEUILS = [56, 51, 41, 36]; // points à faire avec 0, 1, 2, 3 bouts
export const POIGNEES = { 3: [13, 15, 18], 4: [10, 13, 15], 5: [8, 10, 13] };
export const PRIMES_POIGNEE = [20, 30, 40];
export const MODES = { trois: 'Tarot à 3', classique4: 'Tarot classique à 4', roi4: 'Tarot à 4 avec appel au roi', cinq: 'Tarot à 5' };

export const REGLAGES_DEFAUT = {
  coefficients: {
    classique4: { preneur: 3, defenseur: -1 },
    roi4: { preneur: 1.5, partenaire: 0.5, defenseur: -1 },
    cinq: { preneur: 2, partenaire: 1, defenseur: -1 },
  },
  jeuBlanc: {
    valeur: 10,
    repartition: 'chacun', // 'chacun' : chaque autre joueur paie la valeur ; 'partage' : la valeur est divisée entre eux
    plusieurs: true,
    conditions: 'Annoncé avant le début du jeu de la carte, main montrée aux autres joueurs.',
  },
};

export const avecPartenaire = (mode) => mode === 'roi4' || mode === 'cinq';
export const nbJoueurs = (mode) => ({ trois: 3, classique4: 4, roi4: 4, cinq: 5 })[mode];
const arrondi = (x) => Math.round(x * 100) / 100 || 0;

export function coefficientsValides(mode, c) {
  const n = nbJoueurs(mode);
  const somme = avecPartenaire(mode)
    ? c.preneur + c.partenaire + (n - 2) * c.defenseur
    : c.preneur + (n - 1) * c.defenseur;
  return Math.abs(somme) < 1e-9;
}

// Points d'une donne pour un défenseur, vus du côté de l'attaque (positif si l'attaque gagne).
export function valeurDonne({ contrat, bouts, points, petitAuBout = null, poignees = [], chelem = null }) {
  const mult = CONTRATS[contrat][1];
  const ecart = points - SEUILS[bouts];
  const gagne = ecart >= 0;
  const signe = gagne ? 1 : -1;
  let v = signe * (25 + Math.ceil(Math.abs(ecart))) * mult; // demi-point arrondi en faveur du vainqueur
  if (petitAuBout) v += (petitAuBout === 'attaque' ? 10 : -10) * mult;
  for (const taille of poignees) v += signe * PRIMES_POIGNEE[taille]; // acquise au camp vainqueur
  if (chelem === 'annonceReussi') v += 400;
  if (chelem === 'reussi') v += 200;
  if (chelem === 'annonceChute') v -= 200;
  if (chelem === 'defense') v -= 200;
  return { valeur: v, gagne };
}

export function scoresContrat(mode, donne, reglages = REGLAGES_DEFAUT) {
  const n = nbJoueurs(mode);
  const { preneur } = donne;
  const partenaire = avecPartenaire(mode) && donne.porteurRoi !== preneur ? donne.porteurRoi : null;
  const c = mode === 'trois' ? { preneur: 2, defenseur: -1 } : reglages.coefficients[mode];
  const { valeur } = valeurDonne(donne);
  const scores = Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    if (i === preneur) continue;
    scores[i] = arrondi(valeur * (i === partenaire ? c.partenaire : c.defenseur));
  }
  // Le preneur solde la donne : la somme est toujours nulle, y compris quand il joue seul.
  scores[preneur] = arrondi(-scores.reduce((a, b) => a + b, 0));
  return scores;
}

export function scoresJeuBlanc(n, declarants, reglage = REGLAGES_DEFAUT.jeuBlanc) {
  const scores = Array(n).fill(0);
  const part = reglage.repartition === 'partage' ? arrondi(reglage.valeur / (n - 1)) : reglage.valeur;
  for (const d of declarants) {
    for (let i = 0; i < n; i++) {
      if (i === d) continue;
      scores[i] = arrondi(scores[i] - part);
      scores[d] = arrondi(scores[d] + part);
    }
  }
  return scores;
}

// donne.contrat peut être null : jeu blanc enregistré seul.
export function scoresDonne(mode, donne, reglages = REGLAGES_DEFAUT) {
  const n = nbJoueurs(mode);
  const base = donne.contrat ? scoresContrat(mode, donne, reglages) : Array(n).fill(0);
  const blanc = scoresJeuBlanc(n, donne.jeuxBlancs ?? [], reglages.jeuBlanc);
  return base.map((s, i) => arrondi(s + blanc[i]));
}
