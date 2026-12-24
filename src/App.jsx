import { useEffect, useState, useSyncExternalStore } from 'react';
import { abonner, lireEtat, mettreAJour } from './pwa.js';
import { Installation, Donnees } from './Installation.jsx';
import { CONTRATS, SEUILS, POIGNEES, PRIMES_POIGNEE, MODES, REGLAGES_DEFAUT, avecPartenaire, nbJoueurs, coefficientsValides, scoresDonne } from './scoring.js';

function useStocke(cle, initial) {
  const [valeur, setValeur] = useState(() => {
    try { return JSON.parse(localStorage.getItem(cle)) ?? initial; } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch { /* stockage indisponible */ } }, [cle, valeur]);
  return [valeur, setValeur];
}

const totaux = (p) => p.joueurs.map((_, i) => Math.round(p.donnes.reduce((a, d) => a + d.scores[i], 0) * 100) / 100);
const signe = (x) => (x > 0 ? `+${x}` : `${x}`);

export default function App() {
  const [parties, setParties] = useStocke('tarot.parties', []);
  const [reglages, setReglages] = useStocke('tarot.reglages', REGLAGES_DEFAUT);
  const [onglet, setOnglet] = useState('parties');
  const [ouverte, setOuverte] = useState(null);
  const partie = parties.find((p) => p.id === ouverte);
  const [versionImport, setVersionImport] = useState(0);
  const { majDisponible } = useSyncExternalStore(abonner, lireEtat);
  const majPartie = (p) => setParties(parties.map((x) => (x.id === p.id ? p : x)));

  return (
    <main>
      <h1>Tarot</h1>
      {majDisponible && <button className="principal" onClick={mettreAJour}>Nouvelle version disponible : mettre à jour</button>}
      <nav>
        <button className={onglet === 'parties' ? 'actif' : ''} onClick={() => { setOnglet('parties'); setOuverte(null); }}>Parties</button>
        <button className={onglet === 'parametres' ? 'actif' : ''} onClick={() => setOnglet('parametres')}>Paramètres</button>
      </nav>

      {onglet === 'parametres' && (
        <>
          {/* la clé recharge le formulaire après un import */}
          <Parametres key={versionImport} reglages={reglages} setReglages={setReglages} />
          <Installation />
          <Donnees parties={parties} setParties={setParties} setReglages={(r) => { setReglages(r); setVersionImport((v) => v + 1); }} />
        </>
      )}

      {onglet === 'parties' && !partie && (
        <>
          <NouvellePartie onCreer={(p) => { setParties([p, ...parties]); setOuverte(p.id); }} />
          {parties.length > 0 && <h2>Historique</h2>}
          {parties.map((p) => (
            <button key={p.id} className="ligne" onClick={() => setOuverte(p.id)}>
              <strong>{MODES[p.mode]}</strong>
              <span>{new Date(p.id).toLocaleDateString('fr-FR')} · {p.joueurs.join(', ')} · {p.donnes.length} donne(s)</span>
            </button>
          ))}
        </>
      )}

      {onglet === 'parties' && partie && <Partie partie={partie} reglages={reglages} onMaj={majPartie} />}
    </main>
  );
}

function NouvellePartie({ onCreer }) {
  const [n, setN] = useState(4);
  const [mode4, setMode4] = useState('classique4');
  const [noms, setNoms] = useState(['', '', '', '', '']);
  const mode = n === 3 ? 'trois' : n === 5 ? 'cinq' : mode4;

  const creer = (e) => {
    e.preventDefault();
    const joueurs = noms.slice(0, n).map((nom, i) => nom.trim() || `Joueur ${i + 1}`);
    onCreer({ id: Date.now(), mode, joueurs, donnes: [] });
  };

  return (
    <form onSubmit={creer}>
      <h2>Nouvelle partie</h2>
      <label>Nombre de joueurs
        <select value={n} onChange={(e) => setN(+e.target.value)}>
          {[3, 4, 5].map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      {n === 4 && (
        <fieldset>
          <legend>Variante</legend>
          {['classique4', 'roi4'].map((m) => (
            <label key={m} className="choix">
              <input type="radio" checked={mode4 === m} onChange={() => setMode4(m)} /> {MODES[m]}
            </label>
          ))}
        </fieldset>
      )}
      {noms.slice(0, n).map((nom, i) => (
        <input key={i} placeholder={`Joueur ${i + 1}`} aria-label={`Nom du joueur ${i + 1}`} value={nom}
          onChange={(e) => setNoms(noms.map((x, j) => (j === i ? e.target.value : x)))} />
      ))}
      <button type="submit" className="principal">Commencer</button>
    </form>
  );
}

function Partie({ partie, reglages, onMaj }) {
  const { joueurs, mode, donnes } = partie;
  return (
    <>
      <h2>{MODES[mode]}</h2>
      <table>
        <thead><tr><th>Donne</th>{joueurs.map((j, i) => <th key={i}>{j}</th>)}</tr></thead>
        <tbody>
          {donnes.map((d, k) => (
            <tr key={k}>
              <td>{k + 1}. {d.resume}</td>
              {d.scores.map((s, i) => <td key={i}>{signe(s)}</td>)}
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th>Total</th>{totaux(partie).map((t, i) => <th key={i}>{signe(t)}</th>)}</tr></tfoot>
      </table>
      {donnes.length > 0 && (
        <button onClick={() => window.confirm('Supprimer la dernière donne ?') && onMaj({ ...partie, donnes: donnes.slice(0, -1) })}>
          Supprimer la dernière donne
        </button>
      )}
      <Saisie key={donnes.length} partie={partie} reglages={reglages} onValider={(d) => onMaj({ ...partie, donnes: [...donnes, d] })} />
    </>
  );
}

function Saisie({ partie: { joueurs, mode }, reglages, onValider }) {
  const n = nbJoueurs(mode);
  const [d, setD] = useState({ contrat: 'petite', preneur: 0, bouts: 1, points: '', porteurRoi: null, roi: 'Cœur', rang: 'Roi', petitAuBout: '', poignees: [], chelem: '', jeuxBlancs: [] });
  const maj = (champs) => setD({ ...d, ...champs });
  const bascule = (liste, x, unique) => (liste.includes(x) ? liste.filter((y) => y !== x) : unique ? [x] : [...liste, x]);
  const joue = d.contrat !== '';

  const points = Number(d.points);
  const erreur = !joue
    ? (d.jeuxBlancs.length ? '' : 'Choisis au moins un joueur avec un jeu blanc.')
    : d.points === '' || points < 0 || points > 91 || (points * 2) % 1 !== 0 ? 'Saisis les points du camp preneur (0 à 91).'
      : avecPartenaire(mode) && d.porteurRoi === null ? `Indique qui avait le ${d.rang.toLowerCase()} appelé.` : '';

  const donne = { ...d, contrat: d.contrat || null, points, petitAuBout: d.petitAuBout || null, chelem: d.chelem || null };
  const scores = erreur ? null : scoresDonne(mode, donne, reglages);

  const valider = (e) => {
    e.preventDefault();
    if (erreur) return;
    const parts = [];
    if (joue) {
      parts.push(`${CONTRATS[d.contrat][0]} de ${joueurs[d.preneur]}, ${points} pts, ${d.bouts} bout(s)`);
      if (avecPartenaire(mode)) {
        parts.push(`${d.rang} de ${d.roi} : ${d.porteurRoi === d.preneur ? 'joue seul' : `avec ${joueurs[d.porteurRoi]}`}`);
      }
    }
    if (d.jeuxBlancs.length) parts.push(`jeu blanc : ${d.jeuxBlancs.map((i) => joueurs[i]).join(', ')}`);
    onValider({ ...donne, scores, resume: parts.join(' · ') });
  };

  const options = joueurs.map((j, i) => <option key={i} value={i}>{j}</option>);

  return (
    <form onSubmit={valider}>
      <h2>Nouvelle donne</h2>
      <label>Contrat
        <select value={d.contrat} onChange={(e) => maj({ contrat: e.target.value })}>
          {Object.entries(CONTRATS).map(([k, [nom]]) => <option key={k} value={k}>{nom}</option>)}
          <option value="">Pas de contrat (jeu blanc seul)</option>
        </select>
      </label>

      {joue && (
        <>
          <label>Preneur<select value={d.preneur} onChange={(e) => maj({ preneur: +e.target.value })}>{options}</select></label>
          {avecPartenaire(mode) && (
            <fieldset>
              <legend>Appel</legend>
              <select aria-label="Carte appelée" value={d.rang} onChange={(e) => maj({ rang: e.target.value })}>
                {['Roi', 'Dame', 'Cavalier'].map((r) => <option key={r}>{r}</option>)}
              </select>
              <select aria-label="Couleur appelée" value={d.roi} onChange={(e) => maj({ roi: e.target.value })}>
                {['Cœur', 'Carreau', 'Trèfle', 'Pique'].map((c) => <option key={c}>{c}</option>)}
              </select>
              <label>Qui l'avait ?
                <select value={d.porteurRoi ?? ''} onChange={(e) => maj({ porteurRoi: e.target.value === '' ? null : +e.target.value })}>
                  <option value="">Choisir</option>{options}
                </select>
              </label>
              {d.porteurRoi === d.preneur && <p>Le preneur joue seul.</p>}
            </fieldset>
          )}
          <label>Bouts du camp preneur
            <select value={d.bouts} onChange={(e) => maj({ bouts: +e.target.value })}>
              {SEUILS.map((s, b) => <option key={b} value={b}>{b} (à faire : {s})</option>)}
            </select>
          </label>
          <label>Points du camp preneur
            <input type="number" min="0" max="91" step="0.5" inputMode="decimal" value={d.points} onChange={(e) => maj({ points: e.target.value })} />
          </label>
          <label>Petit au bout
            <select value={d.petitAuBout} onChange={(e) => maj({ petitAuBout: e.target.value })}>
              <option value="">Non</option><option value="attaque">Camp preneur</option><option value="defense">Défense</option>
            </select>
          </label>
          <fieldset>
            <legend>Poignées</legend>
            {POIGNEES[n].map((atouts, t) => (
              <label key={t} className="choix">
                <input type="checkbox" checked={d.poignees.includes(t)} onChange={() => maj({ poignees: bascule(d.poignees, t) })} />
                {['Simple', 'Double', 'Triple'][t]} ({atouts} atouts, {PRIMES_POIGNEE[t]} pts)
              </label>
            ))}
          </fieldset>
          <label>Chelem
            <select value={d.chelem} onChange={(e) => maj({ chelem: e.target.value })}>
              <option value="">Non</option>
              <option value="annonceReussi">Annoncé et réussi</option>
              <option value="reussi">Réussi sans annonce</option>
              <option value="annonceChute">Annoncé et chuté</option>
              <option value="defense">Réussi par la défense</option>
            </select>
          </label>
        </>
      )}

      <fieldset>
        <legend>Jeu blanc</legend>
        <p className="aide">{reglages.jeuBlanc.conditions}</p>
        {joueurs.map((j, i) => (
          <label key={i} className="choix">
            <input type="checkbox" checked={d.jeuxBlancs.includes(i)}
              onChange={() => maj({ jeuxBlancs: bascule(d.jeuxBlancs, i, !reglages.jeuBlanc.plusieurs) })} /> {j}
          </label>
        ))}
      </fieldset>

      <p role="status">{erreur || joueurs.map((j, i) => `${j} ${signe(scores[i])}`).join(' · ')}</p>
      <button type="submit" className="principal" disabled={!!erreur}>Enregistrer la donne</button>
    </form>
  );
}

function Parametres({ reglages, setReglages }) {
  const [brouillon, setBrouillon] = useState(reglages);
  const [message, setMessage] = useState('');
  const { coefficients, jeuBlanc } = brouillon;
  const majBlanc = (champs) => { setMessage(''); setBrouillon({ ...brouillon, jeuBlanc: { ...jeuBlanc, ...champs } }); };
  const majCoef = (mode, role, v) => {
    setMessage('');
    setBrouillon({ ...brouillon, coefficients: { ...coefficients, [mode]: { ...coefficients[mode], [role]: v } } });
  };

  const nombres = (c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v === '' ? NaN : Number(v)]));
  const invalides = Object.keys(coefficients).filter((m) => !coefficientsValides(m, nombres(coefficients[m])));
  const valeurOk = jeuBlanc.valeur !== '' && Number(jeuBlanc.valeur) >= 0;

  const enregistrer = (e) => {
    e.preventDefault();
    if (invalides.length || !valeurOk) return;
    setReglages({
      coefficients: Object.fromEntries(Object.entries(coefficients).map(([m, c]) => [m, nombres(c)])),
      jeuBlanc: { ...jeuBlanc, valeur: Number(jeuBlanc.valeur) },
    });
    setMessage('Enregistré. Les donnes déjà saisies gardent leurs scores.');
  };

  return (
    <form onSubmit={enregistrer}>
      <h2>Personnalisation des points</h2>
      {Object.entries(coefficients).map(([mode, c]) => (
        <fieldset key={mode}>
          <legend>{MODES[mode]}</legend>
          {Object.entries(c).map(([role, v]) => (
            <label key={role}>{{ preneur: 'Preneur', partenaire: 'Partenaire', defenseur: 'Chaque défenseur' }[role]}
              <input type="number" step="0.5" value={v} onChange={(e) => majCoef(mode, role, e.target.value)} />
            </label>
          ))}
          {invalides.includes(mode) && <p role="alert">La somme de la donne doit être égale à zéro.</p>}
        </fieldset>
      ))}
      <fieldset>
        <legend>Jeu blanc</legend>
        <label>Points par personne
          <input type="number" min="0" value={jeuBlanc.valeur} onChange={(e) => majBlanc({ valeur: e.target.value })} />
        </label>
        <label>Répartition
          <select value={jeuBlanc.repartition} onChange={(e) => majBlanc({ repartition: e.target.value })}>
            <option value="chacun">Chaque autre joueur paie cette valeur</option>
            <option value="partage">Les autres joueurs se partagent cette valeur</option>
          </select>
        </label>
        <label className="choix">
          <input type="checkbox" checked={jeuBlanc.plusieurs} onChange={(e) => majBlanc({ plusieurs: e.target.checked })} />
          Plusieurs joueurs peuvent l'annoncer sur une même donne
        </label>
        <label>Conditions d'attribution
          <textarea rows="3" value={jeuBlanc.conditions} onChange={(e) => majBlanc({ conditions: e.target.value })} />
        </label>
      </fieldset>
      <button type="submit" className="principal" disabled={invalides.length > 0 || !valeurOk}>Enregistrer</button>
      <button type="button" onClick={() => { setBrouillon(REGLAGES_DEFAUT); setMessage('Valeurs par défaut rétablies, à enregistrer.'); }}>Valeurs par défaut</button>
      <p role="status">{message}</p>
    </form>
  );
}
