/* ======================================================================
   Serveur Jeemko Lab (Node 18+, sans dépendance)
   Ce qui ne peut pas tourner sur GitHub Pages (site statique) :
   - analyse et validation des STL côté serveur (le prix ne dépend pas du navigateur) ;
   - base des créations sauvegardées (code JMK, retrouvable sur tous les appareils) ;
   - calcul du prix d'un pack et d'un objet qui fait foi au moment de la commande ;
   - back-office de l'Atelier : fichiers STL à vérifier, créations, réglages des packs.

   Lancer :   ATELIER_TOKEN=un-secret node server/index.js     (port 8787 par défaut)
   Site :     VITE_API_URL=https://api.exemple.sn npm run build
   Données :  fichiers JSON dans server/donnees/ (à remplacer par PostgreSQL ou Supabase
              en production, voir server/LISEZMOI.md).
   ====================================================================== */
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { analyserStl } from '../src/lib/stl.js'
import { appliquerConfig, TOUS_PRODUITS, prixUnitaire, LIMITES } from '../src/data.js'
import { packsVisibles, tousLesPacks, packDe, prixPack } from '../src/packs.js'

const ICI = dirname(fileURLToPath(import.meta.url))
const DOSSIER = process.env.DONNEES || join(ICI, 'donnees')
const PORT = +process.env.PORT || 8787
const JETON = process.env.ATELIER_TOKEN || ''
const ORIGINE = process.env.ORIGINE_AUTORISEE || '*'
const MAX_STL = (LIMITES.stlMo || 20) * 1024 * 1024
const DUREE_CREATION = 90 * 864e5
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/* ---------- Stockage JSON (une écriture à la fois) ---------- */
let file = Promise.resolve()
const chemin = (nom) => join(DOSSIER, `${nom}.json`)
async function lire(nom, defaut) { try { return JSON.parse(await readFile(chemin(nom), 'utf8')) } catch { return defaut } }
function ecrire(nom, val) { file = file.then(() => writeFile(chemin(nom), JSON.stringify(val, null, 1))); return file }
async function modifier(nom, defaut, fn) { let r; file = file.then(async () => { const v = await lire(nom, defaut); r = await fn(v); await writeFile(chemin(nom), JSON.stringify(v, null, 1)) }); await file; return r }

const code = () => { const b = randomBytes(8); const c = [...b].map((n) => ALPHA[n % ALPHA.length]).join(''); return `JMK-${c.slice(0, 4)}-${c.slice(4)}` }
const telPropre = (t) => String(t || '').replace(/\D/g, '').replace(/^221/, '')
async function config() { const c = await lire('config', {}); appliquerConfig(c); return c }

/* ---------- HTTP ---------- */
function envoyer(res, statut, corps) {
  res.writeHead(statut, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': ORIGINE, 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS' })
  res.end(JSON.stringify(corps))
}
function corpsBrut(req, max) {
  return new Promise((ok, ko) => {
    const morceaux = []; let n = 0
    req.on('data', (c) => { n += c.length; if (n > max) { ko(Object.assign(new Error(`Fichier trop lourd (maximum ${Math.round(max / 1048576)} Mo).`), { statut: 413 })); req.destroy() } else morceaux.push(c) })
    req.on('end', () => ok(Buffer.concat(morceaux))); req.on('error', ko)
  })
}
const corpsJson = async (req) => { const b = await corpsBrut(req, 2 * 1024 * 1024); try { return JSON.parse(b.toString('utf8') || '{}') } catch { throw Object.assign(new Error('JSON invalide'), { statut: 400 }) } }
function atelier(req) {
  if (!JETON) return true // développement local : pas de jeton configuré
  const j = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  return j.length === JETON.length && timingSafeEqual(Buffer.from(j), Buffer.from(JETON))
}
const interdit = (res) => envoyer(res, 401, { erreur: 'Accès réservé à l’atelier.' })

const routes = [
  ['GET', /^\/api\/sante$/, async () => ({ ok: true, version: 1 })],

  /* ----- Prix ----- */
  ['GET', /^\/api\/packs$/, async () => { const c = await config(); return packsVisibles(c).map((p) => ({ ...p, prix: prixPack(p) })) }],
  ['POST', /^\/api\/prix\/pack$/, async (req) => {
    const { id, choix } = await corpsJson(req); const c = await config(); const p = packDe(id, c)
    if (!p) throw Object.assign(new Error('Pack inconnu'), { statut: 404 })
    if (p.surDevis) return { surDevis: true }
    return prixPack(p, choix || {})
  }],
  ['POST', /^\/api\/prix\/objet$/, async (req) => {
    const { produit, taille, texte, logo, qte = 1 } = await corpsJson(req); await config()
    const p = TOUS_PRODUITS.find((x) => x.id === produit)
    if (!p) throw Object.assign(new Error('Objet inconnu'), { statut: 404 })
    const u = prixUnitaire(p, { taille, texte, logo }); return { unitaire: u, total: u * Math.max(1, +qte || 1) }
  }],

  /* ----- STL ----- */
  ['POST', /^\/api\/stl\/analyse$/, async (req, res, m, url) => {
    const buf = await corpsBrut(req, MAX_STL + 1)
    await config()
    let r
    try { r = analyserStl(new Uint8Array(buf), { cat: url.searchParams.get('cat') || 'accessoires', octets: buf.length, limiteAretes: 2000000 }) } catch (e) { throw Object.assign(e, { statut: 422 }) }
    delete r.pos
    const id = 'stl-' + Date.now().toString(36) + randomBytes(2).toString('hex')
    await mkdir(join(DOSSIER, 'stl'), { recursive: true })
    await writeFile(join(DOSSIER, 'stl', `${id}.stl`), buf)
    await modifier('fichiers', [], (l) => { l.unshift({ id, nom: (url.searchParams.get('nom') || 'fichier.stl').slice(0, 120), octets: buf.length, date: new Date().toISOString(), ...r, statut: r.validation.statut === 'ok' ? 'a-verifier' : r.validation.statut }) })
    return { id, ...r }
  }],
  ['GET', /^\/api\/stl$/, async (req, res) => (atelier(req) ? lire('fichiers', []) : interdit(res))],
  ['PATCH', /^\/api\/stl\/([\w-]+)$/, async (req, res, m) => {
    if (!atelier(req)) return interdit(res)
    const { statut, motif } = await corpsJson(req)
    if (!['a-verifier', 'valide', 'a-reparer', 'refuse'].includes(statut)) throw Object.assign(new Error('Statut inconnu'), { statut: 400 })
    return modifier('fichiers', [], (l) => { const f = l.find((x) => x.id === m[1]); if (!f) throw Object.assign(new Error('Fichier inconnu'), { statut: 404 }); Object.assign(f, { statut, motif: motif || '', maj: new Date().toISOString() }); return f })
  }],

  /* ----- Créations sauvegardées ----- */
  ['POST', /^\/api\/creations$/, async (req) => {
    const c = await corpsJson(req)
    const propre = { type: String(c.type || 'objet'), titre: String(c.titre || 'Ma création').slice(0, 120), ref: String(c.ref || ''), etat: c.etat || {}, prix: +c.prix || 0, statut: c.statut || 'prete', tel: telPropre(c.tel), apercu: typeof c.apercu === 'string' && c.apercu.length < 400000 ? c.apercu : undefined }
    return modifier('creations', [], (l) => {
      let x = c.code && l.find((y) => y.code === c.code)
      if (x) Object.assign(x, propre, { maj: new Date().toISOString() })
      else { x = { code: code(), date: new Date().toISOString(), maj: new Date().toISOString(), ...propre }; l.unshift(x) }
      return x
    })
  }],
  ['GET', /^\/api\/creations\/(JMK-[A-Z2-9]{4}-[A-Z2-9]{4})$/, async (req, res, m) => {
    const c = (await lire('creations', [])).find((x) => x.code === m[1] && Date.now() - new Date(x.maj) < DUREE_CREATION)
    return c || envoyer(res, 404, { erreur: 'Aucune création avec ce code (ou création de plus de 90 jours).' })
  }],
  ['DELETE', /^\/api\/creations\/(JMK-[A-Z2-9]{4}-[A-Z2-9]{4})$/, async (req, res, m) => modifier('creations', [], (l) => { const i = l.findIndex((x) => x.code === m[1]); if (i >= 0) l.splice(i, 1); return { ok: true } })],
  ['GET', /^\/api\/creations$/, async (req, res, m, url) => {
    const l = (await lire('creations', [])).filter((x) => Date.now() - new Date(x.maj) < DUREE_CREATION)
    const tel = telPropre(url.searchParams.get('tel'))
    if (tel) return l.filter((x) => x.tel === tel)
    return atelier(req) ? l : interdit(res)
  }],

  /* ----- Réglages de l'atelier (packs, saisons, prix) ----- */
  ['GET', /^\/api\/config$/, async () => lire('config', {})],
  ['PUT', /^\/api\/config$/, async (req, res) => { if (!atelier(req)) return interdit(res); const c = await corpsJson(req); await ecrire('config', c); appliquerConfig(c); return { ok: true, packs: tousLesPacks(c).length } }],
]

await mkdir(DOSSIER, { recursive: true })
createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return envoyer(res, 204, {})
  const url = new URL(req.url, 'http://local')
  for (const [methode, motif, fn] of routes) {
    const m = url.pathname.match(motif)
    if (!m || methode !== req.method) continue
    try { const r = await fn(req, res, m, url); if (!res.writableEnded) envoyer(res, 200, r) } catch (e) { if (!res.writableEnded) envoyer(res, e.statut || 500, { erreur: e.message || 'Erreur' }) }
    return
  }
  envoyer(res, 404, { erreur: 'Route inconnue' })
}).listen(PORT, () => console.log(`Serveur Jeemko Lab sur http://localhost:${PORT}`))
