/* ======================================================================
   Analyse et validation d'un fichier STL, sans dépendance (navigateur et serveur Node).
   Utilisé par le Studio 3D (aperçu immédiat) et par le serveur (server/index.js,
   POST /api/stl/analyse) qui refait l'analyse sur le fichier reçu : le prix et la
   validation ne dépendent donc pas de ce que le navigateur annonce.
   ====================================================================== */
import { devis, profil, LIMITES } from '../data.js'

export const PLATEAU = [220, 220, 250] // mm, volume imprimable de l'atelier
const DENSITE_PLA = 1.24 // g/cm³

/* Lecture : STL binaire (en-tête 80 octets + nombre de triangles) ou ASCII */
export function lireTriangles(buffer) {
  const buf = buffer instanceof ArrayBuffer ? buffer : buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
  const dv = new DataView(buf)
  if (buf.byteLength >= 84) {
    const n = dv.getUint32(80, true)
    if (84 + n * 50 === buf.byteLength) {
      const pos = new Float32Array(n * 9); let o = 84
      for (let i = 0; i < n; i++) { o += 12; for (let k = 0; k < 9; k++) { pos[i * 9 + k] = dv.getFloat32(o, true); o += 4 } o += 2 }
      return { pos, format: 'binaire' }
    }
  }
  const txt = new TextDecoder().decode(new Uint8Array(buf))
  if (!/^\s*solid/i.test(txt) && !/facet\s+normal/i.test(txt)) throw new Error('Ce fichier n’est pas un STL lisible.')
  const m = txt.match(/vertex\s+[-+0-9.eE]+\s+[-+0-9.eE]+\s+[-+0-9.eE]+/g)
  if (!m || m.length % 3) throw new Error('Fichier STL illisible ou incomplet.')
  const pos = new Float32Array(m.length * 3)
  m.forEach((l, i) => { const p = l.trim().split(/\s+/); pos[i * 3] = +p[1]; pos[i * 3 + 1] = +p[2]; pos[i * 3 + 2] = +p[3] })
  return { pos, format: 'ascii' }
}

/* Mesures du maillage : dimensions, volume (théorème de la divergence), surface, étanchéité */
export function analyserMaillage(pos, { limiteAretes = 400000 } = {}) {
  const tri = pos.length / 9
  let vol = 0, surf = 0, degeneres = 0
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  for (let t = 0; t < tri; t++) {
    const o = t * 9
    const ax = pos[o], ay = pos[o + 1], az = pos[o + 2], bx = pos[o + 3], by = pos[o + 4], bz = pos[o + 5], cx = pos[o + 6], cy = pos[o + 7], cz = pos[o + 8]
    for (let k = 0; k < 9; k += 3) for (let d = 0; d < 3; d++) { const v = pos[o + k + d]; if (v < min[d]) min[d] = v; if (v > max[d]) max[d] = v }
    vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6
    const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx
    const a = Math.hypot(nx, ny, nz) / 2
    surf += a; if (a < 1e-6) degeneres++
  }
  const dims = tri ? max.map((v, d) => v - min[d]) : [0, 0, 0]
  // Étanchéité : chaque arête doit appartenir à exactement 2 triangles
  let aretesOuvertes = null, aretesMultiples = null
  if (tri && tri <= limiteAretes) {
    const q = (v) => Math.round(v * 1000), cle = (i) => `${q(pos[i * 3])},${q(pos[i * 3 + 1])},${q(pos[i * 3 + 2])}`
    const e = new Map()
    for (let t = 0; t < tri; t++) {
      const k = [cle(t * 3), cle(t * 3 + 1), cle(t * 3 + 2)]
      for (let j = 0; j < 3; j++) { const a = k[j], b = k[(j + 1) % 3]; if (a === b) continue; const id = a < b ? a + '|' + b : b + '|' + a; e.set(id, (e.get(id) || 0) + 1) }
    }
    aretesOuvertes = 0; aretesMultiples = 0
    e.forEach((c) => { if (c === 1) aretesOuvertes++; else if (c > 2) aretesMultiples++ })
  }
  return {
    triangles: tri, dims, min, volumeCm3: Math.abs(vol) / 1000, surfaceCm2: surf / 100, degeneres,
    normalesInversees: vol < 0, aretesOuvertes, aretesMultiples,
    etanche: aretesOuvertes === null ? 'non vérifié' : aretesOuvertes === 0 && aretesMultiples === 0 ? 'oui' : 'non',
  }
}

/* Règles d'imprimabilité de l'atelier.
   statut : 'ok' (devis direct) · 'a-reparer' (l'atelier corrige, prix confirmé) · 'refuse' (sur mesure) */
export function validerStl(a, { octets = 0 } = {}) {
  const p = []
  const mo = octets / 1024 / 1024
  if (mo > (LIMITES.stlMo || 20)) p.push({ niveau: 'refuse', texte: `Fichier de ${mo.toFixed(1)} Mo : ${LIMITES.stlMo || 20} Mo maximum. Envoyez-le en demande sur mesure.` })
  if (!a.triangles) p.push({ niveau: 'refuse', texte: 'Le fichier ne contient aucun triangle.' })
  if (a.triangles > 1500000) p.push({ niveau: 'refuse', texte: 'Modèle trop détaillé (plus de 1,5 million de triangles). Simplifiez-le avant l’export.' })
  const [x, y, z] = a.dims
  const trie = [...a.dims].sort((m, n) => n - m), pl = [...PLATEAU].sort((m, n) => n - m)
  if (trie[0] > pl[0] || trie[1] > pl[1] || trie[2] > pl[2]) p.push({ niveau: 'refuse', texte: `Dépasse le plateau de l’imprimante (${Math.round(x)} × ${Math.round(y)} × ${Math.round(z)} mm pour ${PLATEAU.join(' × ')} mm). Réduisez l’échelle ou passez en sur mesure.` })
  if (a.triangles && Math.max(x, y, z) < 5) p.push({ niveau: 'a-reparer', texte: 'Objet de moins de 5 mm : le fichier est sans doute en centimètres ou en pouces. L’atelier remettra l’échelle en millimètres.' })
  if (a.triangles && a.volumeCm3 < 0.05) p.push({ niveau: 'a-reparer', texte: 'Volume quasi nul : surface sans épaisseur. Donnez une épaisseur d’au moins 1,2 mm aux parois.' })
  if (a.etanche === 'non') p.push({ niveau: 'a-reparer', texte: `Maillage non étanche (${a.aretesOuvertes || 0} arêtes ouvertes, ${a.aretesMultiples || 0} arêtes multiples). L’atelier le répare avant impression.` })
  if (a.normalesInversees) p.push({ niveau: 'a-reparer', texte: 'Faces orientées vers l’intérieur : l’atelier les retourne.' })
  if (a.degeneres > a.triangles * 0.01) p.push({ niveau: 'a-reparer', texte: `${a.degeneres} triangles plats (sans surface) à nettoyer.` })
  const statut = p.some((q) => q.niveau === 'refuse') ? 'refuse' : p.length ? 'a-reparer' : 'ok'
  return { statut, problemes: p }
}

/* Estimation matière, temps et prix (formule de data.js : Matière + Temps machine + Options + Marge).
   Poids = volume × densité × (coque + remplissage) ; la coque pèse plus sur les petites pièces. */
export function estimerStl(a, cat = 'accessoires', taux) {
  const { remplissage, gParHeure } = profil(cat)
  const coque = Math.min(1, (a.surfaceCm2 * 0.12) / Math.max(a.volumeCm3, 0.001)) // ~1,2 mm de paroi
  const part = Math.min(1, coque + (1 - coque) * remplissage)
  const g = Math.max(3, a.volumeCm3 * DENSITE_PLA * part)
  const h = Math.max(0.3, g / gParHeure)
  return { g, h, prix: devis({ g, h, cat }, taux) }
}

// Tout en un : buffer → { analyse, validation, estimation }
export function analyserStl(buffer, { cat = 'accessoires', octets, taux, limiteAretes } = {}) {
  const { pos, format } = lireTriangles(buffer)
  const analyse = { ...analyserMaillage(pos, { limiteAretes }), format }
  const validation = validerStl(analyse, { octets: octets ?? buffer.byteLength })
  return { analyse, validation, estimation: estimerStl(analyse, cat, taux), pos }
}

/* Côté navigateur : analyse par le serveur si VITE_API_URL est défini, sinon sur l'appareil */
export async function analyserFichierStl(fichier, cat) {
  const API = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '')
  const buffer = await fichier.arrayBuffer()
  const local = analyserStl(buffer, { cat, octets: fichier.size, limiteAretes: 300000 })
  if (!API) return { ...local, source: 'appareil' }
  try {
    const r = await fetch(`${API}/api/stl/analyse?cat=${encodeURIComponent(cat)}&nom=${encodeURIComponent(fichier.name)}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: buffer })
    if (!r.ok) throw new Error()
    const s = await r.json()
    return { ...local, analyse: s.analyse, validation: s.validation, estimation: s.estimation, id: s.id, source: 'serveur' }
  } catch {
    return { ...local, source: 'appareil' }
  }
}
