import { useState, useSyncExternalStore } from 'react';
import { abonner, lireEtat, installer, ouverteCommeApplication, appareil } from './pwa.js';
import { exporter, lireSauvegarde, fusionner } from './sauvegarde.js';

const ETAPES = {
  ios: ['Ouvre cette page dans Safari.', 'Touche le bouton Partager (le carré avec une flèche).', 'Choisis « Sur l’écran d’accueil », puis « Ajouter ».'],
  android: ['Ouvre cette page dans Chrome.', 'Touche le menu ⋮ en haut à droite.', 'Choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».'],
  safariMac: ['Dans Safari, ouvre le menu Fichier.', 'Choisis « Ajouter au Dock ».'],
  ordinateur: ['Ouvre cette page dans Chrome ou Edge.', 'Clique sur l’icône d’installation à droite de la barre d’adresse.', 'Sinon : menu ⋮ puis « Caster, enregistrer et partager » → « Installer » (Chrome), ou menu … puis « Applications » (Edge).'],
};
const RETROUVER = {
  ios: 'L’icône Tarot est sur ton écran d’accueil.',
  android: 'L’icône Tarot est sur ton écran d’accueil ou dans la liste des applications.',
  safariMac: 'L’icône Tarot est dans le Dock.',
  ordinateur: 'Tarot apparaît dans le menu Démarrer (Windows) ou le Launchpad (Mac), et peut être épinglé.',
};

export function Installation() {
  const { invite, installee } = useSyncExternalStore(abonner, lireEtat);
  const type = appareil();
  return (
    <section>
      <h2>Installer l’application</h2>
      {ouverteCommeApplication() ? <p>Tu utilises l’application installée.</p>
        : installee ? <p>Application installée. {RETROUVER[type]}</p>
          : (
            <>
              {invite && <button type="button" className="principal" onClick={installer}>Installer l’application</button>}
              <p>{invite ? 'Ou manuellement :' : 'Pour installer (si ce n’est pas déjà fait) :'}</p>
              <ol>{ETAPES[type].map((e) => <li key={e}>{e}</li>)}</ol>
              <p className="aide">{RETROUVER[type]}</p>
              {type === 'ios' && <p role="alert">Sur iPhone et iPad, l’application installée ne reprend pas les données de Safari : exporte-les d’abord ci-dessous, puis importe le fichier dans l’application.</p>}
            </>
          )}
    </section>
  );
}

export function Donnees({ parties, setParties, setReglages }) {
  const [message, setMessage] = useState('');

  const telecharger = () => {
    const reglages = JSON.parse(localStorage.getItem('tarot.reglages'));
    const url = URL.createObjectURL(new Blob([exporter(parties, reglages)], { type: 'application/json' }));
    const lien = Object.assign(document.createElement('a'), { href: url, download: 'tarot-sauvegarde.json' });
    lien.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importer = async (e) => {
    const champ = e.target;
    const fichier = champ.files[0];
    if (!fichier) return;
    try {
      const s = lireSauvegarde(await fichier.text());
      setParties(fusionner(parties, s.parties));
      if (window.confirm('Remplacer aussi les réglages actuels par ceux du fichier ?')) setReglages(s.reglages);
      setMessage('Import terminé.');
    } catch {
      setMessage('Ce fichier n’est pas une sauvegarde Tarot valide. Rien n’a été modifié.');
    }
    champ.value = '';
  };

  return (
    <section>
      <h2>Mes données</h2>
      <button type="button" onClick={telecharger}>Exporter une sauvegarde</button>
      <label>Importer une sauvegarde<input type="file" accept=".json,application/json" onChange={importer} /></label>
      <p role="status">{message}</p>
    </section>
  );
}
