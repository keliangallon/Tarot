// Installation et mises à jour. Importé au démarrage : l'événement d'installation arrive très tôt.
import { registerSW } from 'virtual:pwa-register';

let etat = { invite: null, installee: false, majDisponible: false };
const abonnes = new Set();
const changer = (champs) => { etat = { ...etat, ...champs }; abonnes.forEach((f) => f()); };

export const lireEtat = () => etat;
export const abonner = (f) => { abonnes.add(f); return () => abonnes.delete(f); };

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); changer({ invite: e }); });
window.addEventListener('appinstalled', () => changer({ invite: null, installee: true }));

const appliquer = registerSW({ onNeedRefresh: () => changer({ majDisponible: true }) });
export const mettreAJour = () => appliquer(true);

export async function installer() {
  const { invite } = etat;
  if (!invite) return;
  changer({ invite: null }); // une invite ne sert qu'une fois
  await invite.prompt();
}

export const ouverteCommeApplication = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

export function appareil() {
  const ua = navigator.userAgent;
  // Les iPad récents se présentent comme des Mac, mais avec un écran tactile.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Firefox|Edg/.test(ua)) return 'safariMac';
  return 'ordinateur';
}
