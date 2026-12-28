/* Commandes enregistrées sur le serveur (Supabase), voir supabase/LISEZMOI.md.
   Sans VITE_SUPABASE_URL et VITE_SUPABASE_CLE, SERVEUR vaut false et tout reste sur l'appareil. */
const URL_SERVEUR = import.meta.env?.VITE_SUPABASE_URL || ''
const CLE = import.meta.env?.VITE_SUPABASE_CLE || ''
export const SERVEUR = !!(URL_SERVEUR && CLE)

let client
const connexion = () => (client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(URL_SERVEUR, CLE, { auth: { storageKey: 'jeemko.serveur' } })).catch((e) => { client = undefined; throw e }))
const resultat = ({ data, error }) => { if (error) throw error; return data }
const appeler = async (nom, args) => resultat(await (await connexion()).rpc(nom, args))

/* ---------- Client ---------- */
const MAX_APERCUS = 1200000 // poids total des images jointes ; au-delà, seul le nom du fichier est envoyé
export async function passerCommande(cle, commande) {
  let poids = 0
  const lignes = commande.lignes.map(({ apercu, ...l }) => { poids += apercu?.length || 0; return apercu && poids <= MAX_APERCUS ? { ...l, apercu } : l })
  return resultat(await (await connexion()).rpc('passer_commande', { p_cle: cle, p: { ...commande, lignes } }).abortSignal(AbortSignal.timeout(25000)))
}
export const suivreCommandes = (jetons) => appeler('suivre_commandes', { p_jetons: jetons })
export const ecrireMessage = (jeton, texte) => appeler('ecrire_message', { p_jeton: jeton, p_texte: texte })

/* ---------- Atelier ---------- */
// Renvoie 'ok', 'refus' (identifiants) ou 'membre' (compte sans accès à l'atelier)
export async function connecterAtelier(email, motDePasse) {
  const s = await connexion()
  const { error } = await s.auth.signInWithPassword({ email, password: motDePasse })
  if (error) { if (error.status === 400) return 'refus'; throw error }
  if (await appeler('est_atelier')) return 'ok'
  await s.auth.signOut({ scope: 'local' })
  return 'membre'
}
export const deconnecterAtelier = async () => { await (await connexion()).auth.signOut({ scope: 'local' }) }
export const sessionAtelier = async () => !!(await (await connexion()).auth.getSession()).data.session

export const modifierCommande = (code, champs, message) => appeler('modifier_commande', { p_code: code, p_champs: champs, ...(message ? { p_message: message } : {}) })
export const supprimerCommande = async (code) => { resultat(await (await connexion()).from('commandes').delete().eq('code', code)) }

// Le serveur renvoie 1 000 lignes au plus par appel
const PAGE = 1000, LOT = 50
async function versions() {
  const s = await connexion(), tout = []
  for (let i = 0; ; i += PAGE) {
    const l = resultat(await s.from('commandes').select('code,maj').order('cree_le', { ascending: false }).order('code').range(i, i + PAGE - 1))
    tout.push(...l)
    if (l.length < PAGE) return tout
  }
}
// Relit la liste légère (code et version), puis seulement les commandes nouvelles ou modifiées.
// « connues » : Map code → { maj, commande }. Renvoie la nouvelle Map, dans l'ordre d'arrivée.
export async function lireCommandes(connues) {
  const s = await connexion(), liste = await versions(), neuves = new Map()
  const aLire = liste.filter((v) => connues.get(v.code)?.maj !== v.maj).map((v) => v.code)
  for (let i = 0; i < aLire.length; i += LOT) {
    for (const r of resultat(await s.from('commandes').select('code,jeton,maj,donnees').in('code', aLire.slice(i, i + LOT)))) neuves.set(r.code, { maj: r.maj, commande: { ...r.donnees, code: r.code, jeton: r.jeton } })
  }
  return new Map(liste.map((v) => [v.code, neuves.get(v.code) || connues.get(v.code)]).filter(([, x]) => x))
}
