/* ======================================================================
   Créations sauvegardées (écran 40) : un pack ou un objet personnalisé, gardé 90 jours,
   retrouvable avec son code JMK-XXXX-XXXX (avec ou sans compte).

   Deux modes, même interface :
   - serveur : si VITE_API_URL est défini au build, les créations sont enregistrées dans la
     base du serveur Jeemko (server/index.js) et retrouvables depuis n'importe quel appareil ;
   - appareil : sinon (site statique GitHub Pages), elles restent dans le navigateur
     (localStorage). Le code marche alors seulement sur cet appareil.
   ====================================================================== */
export const API = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '')
export const DUREE_JOURS = 90
const CLE = 'jeemko.creations'
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function nouveauCode() {
  const a = new Uint32Array(8); (globalThis.crypto || { getRandomValues: (x) => x.map(() => Math.random() * 2 ** 32) }).getRandomValues(a)
  const c = [...a].map((n) => ALPHA[n % ALPHA.length]).join('')
  return `JMK-${c.slice(0, 4)}-${c.slice(4)}`
}
export const codeValide = (c) => /^JMK-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(String(c || '').trim().toUpperCase())
const expiree = (c) => Date.now() - new Date(c.maj || c.date).getTime() > DUREE_JOURS * 864e5

function lireLocal() {
  try { return (JSON.parse(localStorage.getItem(CLE)) || []).filter((c) => !expiree(c)) } catch { return [] }
}
function ecrireLocal(l) { try { localStorage.setItem(CLE, JSON.stringify(l.slice(0, 100))) } catch { /* stockage plein */ } }

async function appel(chemin, options = {}) {
  const r = await fetch(API + chemin, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur || `Erreur serveur ${r.status}`)
  return r.json()
}

/* creation : { type: 'pack' | 'objet' | 'stl', titre, ref (id du pack ou du produit), etat (choix complets),
   apercu (image), prix, statut: 'a-completer' | 'prete' | 'verifiee', tel? } */
export async function sauverCreation(creation) {
  const c = { ...creation, code: creation.code || nouveauCode(), date: creation.date || new Date().toISOString(), maj: new Date().toISOString() }
  if (API) {
    const r = await appel('/api/creations', { method: 'POST', body: JSON.stringify(c) })
    Object.assign(c, r)
  }
  ecrireLocal([c, ...lireLocal().filter((x) => x.code !== c.code)])
  return c
}

export async function retrouverCreation(code) {
  const k = String(code || '').trim().toUpperCase()
  if (!codeValide(k)) throw new Error('Le code ressemble à JMK-7F3K-29QA (8 lettres ou chiffres).')
  const local = lireLocal().find((c) => c.code === k)
  if (API) {
    try { const c = await appel(`/api/creations/${k}`); ecrireLocal([c, ...lireLocal().filter((x) => x.code !== k)]); return c } catch (e) { if (!local) throw e }
  }
  if (local) return local
  throw new Error('Aucune création avec ce code sur cet appareil. Vérifiez le code, ou ouvrez-le sur l’appareil où vous l’avez créé.')
}

export async function mesCreations(tel) {
  let l = lireLocal()
  if (API && tel) {
    try { const distant = await appel(`/api/creations?tel=${encodeURIComponent(tel)}`); const codes = new Set(l.map((c) => c.code)); l = [...l, ...distant.filter((c) => !codes.has(c.code))] } catch { /* hors ligne : on garde l'appareil */ }
  }
  return l.sort((a, b) => (a.maj < b.maj ? 1 : -1))
}

export async function supprimerCreation(code) {
  ecrireLocal(lireLocal().filter((c) => c.code !== code))
  if (API) await appel(`/api/creations/${code}`, { method: 'DELETE' }).catch(() => {})
}

// Toutes les créations (espace atelier). Serveur si disponible, sinon celles de l'appareil.
export async function toutesLesCreations(jeton) {
  if (API) { try { return await appel('/api/creations', { headers: { Authorization: `Bearer ${jeton || ''}` } }) } catch { /* repli */ } }
  return lireLocal()
}
