/* Préférences d'affichage : thème clair ou sombre, langue française ou anglaise.
   Appliquées avant le premier rendu pour éviter tout clignotement. */
const lire = (k) => { try { return localStorage.getItem('jeemko.' + k) } catch { return null } }
const ecrire = (k, v) => { try { localStorage.setItem('jeemko.' + k, v) } catch { /* rien */ } }

export const themeInitial = () => lire('theme') || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair')
export const langueInitiale = () => lire('langue') || 'fr'

export function appliquerTheme(t) {
  document.documentElement.classList.toggle('sombre', t === 'sombre')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'sombre' ? '#0A1119' : '#EEF3F7')
}
export function changerTheme(t) { ecrire('theme', t); appliquerTheme(t); window.dispatchEvent(new CustomEvent('jeemko-theme', { detail: t })) }
// Changer de langue recharge la page : tout le texte repart de zéro dans la bonne langue
export function changerLangue(l) { ecrire('langue', l); window.location.reload() }

appliquerTheme(themeInitial())
document.documentElement.lang = langueInitiale()
