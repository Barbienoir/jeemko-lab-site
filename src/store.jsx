import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { lireConfig, appliquerConfig } from './data.js'
import { SERVEUR } from './serveur.js'
import { useCommandesServeur } from './commandesServeur.js'

const Ctx = createContext(null)

function useLocal(cle, initial, synchro = false) {
  const [v, setV] = useState(() => {
    try {
      const s = localStorage.getItem('jeemko.' + cle)
      return s ? JSON.parse(s) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try { localStorage.setItem('jeemko.' + cle, JSON.stringify(v)) } catch { /* stockage indisponible */ }
  }, [cle, v])
  // Synchronisation entre onglets : l'atelier et le site public restent à jour en même temps
  useEffect(() => {
    if (!synchro) return
    const f = (e) => { if (e.key === 'jeemko.' + cle && e.newValue) { try { setV(JSON.parse(e.newValue)) } catch { /* rien */ } } }
    window.addEventListener('storage', f)
    return () => window.removeEventListener('storage', f)
  }, [cle, synchro])
  return [v, setV]
}

// Commandes de démonstration visibles dans l'espace atelier
const DEMO = [
  { code: 'JKL-1047', nonLu: true, commentaires: [{ auteur: 'client', texte: 'Bonjour, pouvez-vous livrer après 18 h à Mermoz ?', date: '2026-12-20T10:12:00Z' }], nom: 'Moussa Diop', tel: '774581290', adresse: 'Mermoz, près de la pharmacie', lignes: [{ nom: 'Support de téléphone « MOUSSA »', couleur: 'Jaune', qte: 1, prix: 5000, details: 'grotesque relief S', g: 40, h: 2 }, { nom: 'Porte-clés prénom', couleur: 'Noir', qte: 1, prix: 1500, details: 'logo-dakar-tech.svg · relief +2 mm', g: 8, h: 0.5, fichier: 'logo-dakar-tech.svg' }], total: 7500, acompte: 3800, zone: 'Dakar', paiement: 'Wave', statut: 2, note: 'Vérifier l’orthographe de « MOUSSA » avant l’impression.', historique: [{ statut: 0, date: '2026-12-06T18:20:00Z' }, { statut: 1, date: '2026-12-06T18:45:00Z' }, { statut: 2, date: '2026-12-07T09:10:00Z' }], date: '2026-12-06T18:20:00Z' },
  { code: 'JKL-1046', nom: 'Fatou Ndiaye', tel: '782194410', adresse: 'Plateau, rue Carnot', lignes: [{ nom: 'Fichier boitier-capteur.stl', couleur: 'Noir', qte: 1, prix: 12000, details: 'fichier client à vérifier', g: 68, h: 3.25, fichier: 'boitier-capteur.stl' }], total: 13000, acompte: 6500, zone: 'Dakar', paiement: 'Orange Money', statut: 0, date: '2026-12-06T16:05:00Z' },
  { code: 'JKL-1045', nom: 'Awa Sow', tel: '701234588', adresse: 'Parcelles U17', lignes: [{ nom: 'Porte-clés cœur message « Merci maîtresse »', couleur: 'Rose', qte: 12, prix: 2000, details: 'ronde relief', g: 8, h: 0.5 }], total: 25000, acompte: 12500, zone: 'Dakar', paiement: 'Wave', statut: 1, date: '2026-12-06T11:40:00Z' },
  { code: 'JKL-1044', nom: 'Ibrahima Fall', tel: '763018815', adresse: 'Almadies, villa 12', lignes: [{ nom: 'Organiseur de bureau modulable', couleur: 'Blanc', qte: 1, prix: 10000, details: 'S', g: 160, h: 8 }], total: 10000, acompte: 5000, zone: 'Retrait à l\'atelier', paiement: 'Orange Money', etatPaiement: 'acompte', statut: 3, date: '2026-12-05T14:10:00Z' },
  { code: 'JKL-1043', nom: 'Aminata Ba', tel: '775553311', adresse: 'Thiès, Grand Standing', lignes: [{ nom: 'Kit maths tactile (chiffres, signes, Braille)', couleur: 'Jaune', qte: 1, prix: 33000, details: 'pour une classe', g: 200, h: 12 }], total: 35000, acompte: 17500, zone: 'Régions du Sénégal', paiement: 'Wave', etatPaiement: 'paye', statut: 5, date: '2026-12-03T09:00:00Z' },
  { code: 'JKL-1041', nom: 'Fatou S.', tel: '771112233', adresse: 'Sacré-Cœur 3', lignes: [{ nom: 'Support de téléphone', couleur: 'Noir', qte: 1, prix: 11500, details: 'L', g: 40, h: 2 }], total: 12500, acompte: 6300, zone: 'Dakar', paiement: 'Orange Money', etatPaiement: 'paye', statut: 5, date: '2026-12-02T10:20:00Z' },
  { code: 'JKL-1040', nom: 'Ousmane F.', tel: '781234567', adresse: 'Point E', lignes: [{ nom: 'Lot 30 supports logo (devis)', couleur: 'Blanc', qte: 30, prix: 6000, details: 'logo entreprise', g: 40, h: 2, fichier: 'logo-entreprise.svg' }], total: 181000, acompte: 90500, zone: 'Dakar', paiement: 'Wave', etatPaiement: 'paye', statut: 5, date: '2026-11-28T15:00:00Z' },
  { code: 'JKL-1038', nom: 'Ibrahima K.', tel: '761234567', adresse: 'Saint-Louis, Sor', lignes: [{ nom: 'Fichier support-velo.stl', couleur: 'Gris', qte: 1, prix: 12500, details: 'fichier client validé', g: 90, h: 4, fichier: 'support-velo.stl' }], total: 14500, acompte: 7300, zone: 'Régions du Sénégal', paiement: 'Wave', etatPaiement: 'paye', statut: 5, date: '2026-11-25T09:00:00Z' },
]
const DEMO_DEVIS = [
  { code: 'DEV-002', type: 'lot', orga: 'Dakar Tech Hub', contact: 'Khady Mbaye', tel: '778123000', quantite: '50', objet: 'Porte-clés prénom', usage: 'Porte-clés au logo pour un événement', fichier: 'logo-hub.svg', delai: '2 semaines', date: '2026-12-06T22:00:00Z', statut: 'Reçue' },
  { code: 'DEV-001', type: 'mesure', orga: 'Particulier', contact: 'Abdoulaye Sarr', tel: '785091122', usage: 'Pièce de remplacement : charnière de placard (croquis)', dimensions: '42 × 18 × 6 mm', budget: '5 000 FCFA', fichier: 'croquis-charniere.jpg', date: '2026-12-05T19:30:00Z', statut: 'Reçue' },
]
// Notifications de démonstration : « atelier » pour l'espace admin, « client » pour le site public
// (tel '*' = visible par tout visiteur de l'appareil)
const DEMO_ALERTES = [
  { id: 'n-bienvenue', pour: 'client', tel: '*', type: 'info', titre: 'Bienvenue chez Jeemko Lab', texte: 'Le suivi de vos commandes et de vos devis s’affichera ici.', date: '2026-12-06T08:00:00Z', lu: false },
  { id: 'n-dev2', pour: 'atelier', type: 'devis', titre: 'Nouvelle demande de devis', texte: 'DEV-002 · Dakar Tech Hub · 50 × Porte-clés prénom', lien: 'admin/devis', date: '2026-12-06T22:00:00Z', lu: false },
  { id: 'n-1047p', pour: 'atelier', type: 'paiement', titre: 'Paiement reçu', texte: '3 800 FCFA via Wave · JKL-1047', lien: 'admin/commandes?code=JKL-1047', date: '2026-12-06T18:21:00Z', lu: false },
  { id: 'n-1047', pour: 'atelier', type: 'commande', titre: 'Nouvelle commande', texte: 'JKL-1047 · Moussa Diop · 7 500 FCFA', lien: 'admin/commandes?code=JKL-1047', date: '2026-12-06T18:20:00Z', lu: false },
  { id: 'n-1046p', pour: 'atelier', type: 'paiement', titre: 'Paiement reçu', texte: '6 500 FCFA via Orange Money · JKL-1046', lien: 'admin/commandes?code=JKL-1046', date: '2026-12-06T16:06:00Z', lu: true },
  { id: 'n-1046', pour: 'atelier', type: 'commande', titre: 'Fichier client à vérifier', texte: 'JKL-1046 · Fatou Ndiaye · boitier-capteur.stl', lien: 'admin/commandes?code=JKL-1046', date: '2026-12-06T16:05:00Z', lu: true },
  { id: 'n-dev1', pour: 'atelier', type: 'devis', titre: 'Nouvelle demande sur mesure', texte: 'DEV-001 · Abdoulaye Sarr · Pièce de remplacement : charnière de placard (croquis)', lien: 'admin/devis', date: '2026-12-05T19:30:00Z', lu: true },
]
export const telPropre = (t) => String(t || '').replace(/\D/g, '').replace(/^221/, '')

// V2 : le parcours passe de 5 à 6 étapes (« Contrôle qualité » avant « Prête ») et le paiement a son propre état.
// Une seule fois, avant toute autre mise à jour : Prête passe de 3 à 4 et Livrée de 4 à 5.
try {
  if (localStorage.getItem('jeemko.etapes6') !== '1') {
    const l = JSON.parse(localStorage.getItem('jeemko.commandes') || 'null')
    const six = (s) => (s >= 3 ? s + 1 : s)
    if (l) localStorage.setItem('jeemko.commandes', JSON.stringify(l.map((c) => ({ ...c, statut: six(c.statut), etatPaiement: c.etatPaiement || (c.statut === 4 ? 'paye' : 'acompte'), ...(c.historique ? { historique: c.historique.map((h) => ({ ...h, statut: six(h.statut) })) } : {}) }))))
    const a = JSON.parse(localStorage.getItem('jeemko.alertes') || 'null')
    if (a) localStorage.setItem('jeemko.alertes', JSON.stringify(a.filter((x) => x.type !== 'stock')))
    localStorage.setItem('jeemko.etapes6', '1')
  }
} catch { /* rien */ }

// Ajoute une seule fois les exemples manquants aux données déjà enregistrées sur l'appareil
function completer(cle, liste) {
  try {
    if (localStorage.getItem('jeemko.demo2') === '1') return
    const brut = localStorage.getItem('jeemko.' + cle)
    if (!brut) return
    const l = JSON.parse(brut)
    const codes = new Set(l.map((x) => x.code))
    localStorage.setItem('jeemko.' + cle, JSON.stringify([...l, ...liste.filter((x) => !codes.has(x.code))].sort((a, b) => (a.date < b.date ? 1 : -1))))
  } catch { /* rien */ }
}
completer('commandes', DEMO); completer('devis', DEMO_DEVIS)
try { localStorage.setItem('jeemko.demo2', '1') } catch { /* rien */ }
// Prix validés (16-12) : les commandes d'exemple déjà enregistrées sur l'appareil sont remises à jour une fois
try {
  const brut = localStorage.getItem('jeemko.commandes')
  if (brut && localStorage.getItem('jeemko.demo3') !== '1') {
    const parCode = Object.fromEntries(DEMO.map((x) => [x.code, x]))
    localStorage.setItem('jeemko.commandes', JSON.stringify(JSON.parse(brut).map((x) => parCode[x.code] || x)))
  }
  localStorage.setItem('jeemko.demo3', '1')
} catch { /* rien */ }

export function routeDepuisHash() {
  const h = window.location.hash.replace(/^#\/?/, '')
  const [chemin, query] = h.split('?')
  const morceaux = (chemin || '').split('/').filter(Boolean)
  return { page: morceaux[0] || 'accueil', id: morceaux[1], query: new URLSearchParams(query || '') }
}

// Avis d'exemple pour la démo de l'atelier (relecture, mise en ligne, pagination)
const DEMO_AVIS = [
  ['porte-cles', 5, 'Aïssatou', 'Le prénom est net et la couleur est belle. Ma sœur a adoré.', 'attente'],
  ['support-tel', 5, 'Moussa', 'Très stable sur mon bureau, livré en 2 jours.', 'attente'],
  ['porte-cles-coeur', 4, 'Awa', 'Parfait pour la fête des maîtres, les élèves étaient contents.', 'attente'],
  ['organiseur', 5, 'Fatou', 'Solide et pratique, tout est rangé.', 'attente'],
  ['flexi', 4, 'Ibrahima', 'Mon fils joue avec tous les jours.', 'attente'],
  ['support-pc', 5, 'Cheikh', 'Bonne hauteur, mon dos me remercie.', 'attente'],
  ['vase-spirale', 4, 'Mariama', 'Très joli rendu, un peu plus grand que prévu.', 'attente'],
  ['porte-cles', 5, 'Ndèye', 'Commandé 10 pour un baptême, tout était parfait.', 'publie'],
  ['chiffre', 5, 'Ousmane', 'Le chiffre 7 a fait son effet sur le gâteau.', 'publie'],
  ['support-tel', 1, 'Anonyme', 'Publicité pour un autre site.', 'refuse'],
].map(([produit, note, prenom, texte, statut], i) => ({ id: `demo-avis-${i}`, produit, note, prenom, texte, statut, code: `JKL-10${30 + i}`, tel: '770000000', date: new Date(Date.UTC(2026, 11, 19 - i, 9)).toISOString() }))

// V2 (retours du 21-12) : messages clients et avis d'exemple ajoutés une fois aux données déjà enregistrées
try {
  if (localStorage.getItem('jeemko.demo4') !== '1') {
    const c = JSON.parse(localStorage.getItem('jeemko.commandes') || 'null')
    if (c) localStorage.setItem('jeemko.commandes', JSON.stringify(c.map((x) => (x.code === 'JKL-1047' && !x.commentaires ? { ...x, nonLu: true, commentaires: DEMO[0].commentaires } : x))))
    const a = JSON.parse(localStorage.getItem('jeemko.avis') || 'null')
    if (a && !a.length) localStorage.setItem('jeemko.avis', JSON.stringify(DEMO_AVIS))
    localStorage.setItem('jeemko.demo4', '1')
  }
} catch { /* rien */ }

// Écrans avec des modifications non enregistrées : une fonction qui renvoie true retient le changement d'adresse
export const gardes = new Set()

export function Fournisseur({ children }) {
  const [route, setRoute] = useState(routeDepuisHash)
  const [panier, setPanier] = useLocal('panier', [])
  // Achat direct depuis la fiche produit : l'objet part en commande sans passer par le panier (le panier reste intact)
  const [achatDirect, setAchatDirect] = useLocal('achatDirect', null)
  const [favoris, setFavoris] = useLocal('favoris', [])
  const [commandesLocales, setCommandesLocales] = useLocal('commandes', DEMO, true)
  const [mesCommandes, setMesCommandes] = useLocal('mesCommandes', [], true) // avec le serveur : celles de ce client
  const [devis, setDevis] = useLocal('devis', DEMO_DEVIS, true)
  const [alertes, setAlertes] = useLocal('alertes', DEMO_ALERTES, true)
  // Avis clients : { id, produit, note, texte, prenom, code, date, statut: 'attente' | 'publie' | 'refuse', vitrine }
  const [avis, setAvis] = useLocal('avis', DEMO_AVIS, true)
  const [mesTels, setMesTels] = useLocal('mesTels', [])
  const [aideOuverte, setAideOuverte] = useState(false)
  const [comptes, setComptes] = useLocal('comptes', [])
  const [session, setSession] = useLocal('session', null)
  const [modaleCompte, setModaleCompte] = useState(null) // { apres: fonction } quand ouverte
  const utilisateur = comptes.find((c) => c.tel === session) || null
  const [toast, setToast] = useState(null)
  // Réglages de l'atelier (prix, zones, catalogue, couleurs, limites), appliqués à tout le site
  const [config, setConfig] = useState(lireConfig)
  const majConfig = useCallback((fn) => setConfig((c) => {
    const n = typeof fn === 'function' ? fn(c) : fn
    try { localStorage.setItem('jeemko.config', JSON.stringify(n)) } catch { /* rien */ }
    appliquerConfig(n)
    return n
  }), [])
  const [atelierLocal, setAtelierLocal] = useLocal('atelier', false) // session de l'espace atelier

  useEffect(() => {
    const f = (e) => { for (const retenir of gardes) if (retenir(e)) return; const r = routeDepuisHash(); setRoute(r); window.scrollTo(0, 0); if (!['studio', 'favoris'].includes(r.page)) setModaleCompte(null) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  const aller = useCallback((chemin) => { window.location.hash = '/' + chemin }, [])
  const minuteur = useRef(null)
  // Message bref ; une action facultative (ex. « Annuler ») reste affichée un peu plus longtemps
  const notifier = useCallback((t, action = null) => {
    clearTimeout(minuteur.current)
    setToast({ texte: t, action })
    minuteur.current = setTimeout(() => setToast(null), action ? 5000 : 2600)
  }, [])

  // Navigation libre ; un compte est demandé pour les favoris et la personnalisation.
  // Un compte déjà créé sur cet appareil se reconnecte automatiquement.
  const demanderCompte = (apres) => {
    if (utilisateur) return apres && apres()
    // Reconnexion automatique seulement juste après l'inscription ; après une déconnexion, PIN demandé
    if (comptes.length && localStorage.getItem('jeemko.deconnecte') !== '1') {
      const c = comptes[0]
      setSession(c.tel)
      notifier(`Bon retour, ${c.prenom} ! Vous êtes connecté.`)
      return apres && setTimeout(apres, 0)
    }
    setModaleCompte({ apres })
  }
  const inscrire = (c) => {
    localStorage.removeItem('jeemko.deconnecte')
    setComptes((l) => [c, ...l.filter((x) => x.tel !== c.tel)])
    setSession(c.tel)
    notifier(`Bienvenue ${c.prenom} !`)
    const a = modaleCompte?.apres
    setModaleCompte(null)
    if (a) setTimeout(a, 0)
  }
  // Connexion par numéro et code PIN : renvoie 'ok', 'inconnu' ou 'pin'
  const connecter = (tel, pin, nouveauPin) => {
    const c = comptes.find((x) => x.tel === tel)
    if (!c) return 'inconnu'
    if (nouveauPin) setComptes((l) => l.map((x) => (x.tel === tel ? { ...x, pin: nouveauPin } : x)))
    else if (c.pin && c.pin !== pin) return 'pin'
    localStorage.removeItem('jeemko.deconnecte')
    setSession(tel)
    notifier(`Bon retour, ${c.prenom} !`)
    const a = modaleCompte?.apres
    setModaleCompte(null)
    if (a) setTimeout(a, 0)
    return 'ok'
  }
  const deconnecter = () => { localStorage.setItem('jeemko.deconnecte', '1'); setSession(null); notifier('Vous êtes déconnecté. Votre code PIN vous reconnecte.') }
  const majCompte = (maj) => setComptes((l) => l.map((x) => (x.tel === session ? { ...x, ...maj } : x)))

  const basculerFavori = (id) => {
    const dedans = favoris.includes(id)
    setFavoris((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
    if (dedans) notifier('Favori supprimé', { libelle: 'Annuler', fn: () => setFavoris((f) => (f.includes(id) ? f : [...f, id])) })
    else notifier('Ajouté à vos favoris', { libelle: 'Voir', fn: () => aller('favoris') })
  }

  // Notifications : signaler({ pour, type, titre, texte, lien, tel }) ; marquerLues(liste d'ids)
  const ajouterAlertes = useCallback((...items) => setAlertes((l) => [
    ...items.map((a, i) => ({ id: 'n' + Date.now().toString(36) + i + Math.random().toString(36).slice(2, 5), date: new Date().toISOString(), lu: false, ...a, ...(a.tel ? { tel: telPropre(a.tel) } : {}) })),
    ...l,
  ].slice(0, 200)), [setAlertes])
  // Avec le serveur, les alertes de l'atelier sur les commandes viennent des commandes reçues (commandesServeur.js)
  const signaler = useCallback((...items) => ajouterAlertes(...items.filter((a) => !(SERVEUR && a.pour === 'atelier' && /code=/.test(a.lien)))), [ajouterAlertes])
  const marquerLues = useCallback((ids) => setAlertes((l) => l.map((a) => (ids.includes(a.id) ? { ...a, lu: true } : a))), [setAlertes])
  // Téléphones utilisés sur cet appareil (commande ou devis sans compte) : leurs notifications s'affichent ici
  const retenirTel = useCallback((t) => { const n = telPropre(t); if (n) setMesTels((l) => (l.includes(n) ? l : [n, ...l].slice(0, 5))) }, [setMesTels])
  const telsClient = ['*', ...(utilisateur ? [utilisateur.tel] : []), ...mesTels]
  const alertesClient = alertes.filter((a) => a.pour === 'client' && telsClient.includes(a.tel))

  const serveur = useCommandesServeur({ route, mesCommandes, setMesCommandes, ajouterAlertes, notifier })
  const creerLocale = async (c) => {
    const date = new Date().toISOString()
    const n = { ...c, code: `JKL-${Math.max(1041, ...commandesLocales.map((x) => +x.code.split('-')[1] || 0)) + 1}`, statut: 0, historique: [{ statut: 0, date }], date }
    setCommandesLocales((l) => [n, ...l])
    return n
  }
  const { commandes, setCommandes, creerCommande, atelier, setAtelier, serveurEtat } = SERVEUR ? serveur
    : { commandes: commandesLocales, setCommandes: setCommandesLocales, creerCommande: creerLocale, atelier: atelierLocal, setAtelier: setAtelierLocal, serveurEtat: {} }
  const codeAlerte = (a) => a.lien?.match(/code=(JKL-\d+)/)?.[1]
  const alertesAtelier = alertes.filter((a) => a.pour === 'atelier' && !(SERVEUR && codeAlerte(a) && !commandes.some((c) => c.code === codeAlerte(a))))

  const ajouterAuPanier = (ligne) => {
    setPanier((p) => [...p, { ...ligne, cle: Date.now() + Math.random() }])
    notifier('Objet ajouté au panier', { libelle: 'Voir le panier', fn: () => aller('panier?ajout=1') })
  }

  const commanderDirect = (ligne) => {
    setAchatDirect([{ ...ligne, cle: Date.now() + Math.random() }])
    aller('commande?direct=1')
  }

  const valeur = {
    route, aller, panier, setPanier, ajouterAuPanier, achatDirect, setAchatDirect, commanderDirect, favoris, basculerFavori,
    commandes, setCommandes, creerCommande, serveurEtat, devis, setDevis, avis, setAvis, aideOuverte, setAideOuverte, toast, setToast, notifier,
    config, majConfig, atelier, setAtelier,
    alertes, signaler, marquerLues, retenirTel, mesTels, alertesClient, alertesAtelier,
    comptes, utilisateur, demanderCompte, inscrire, connecter, deconnecter, majCompte, modaleCompte, setModaleCompte,
  }
  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>
}

export const useApp = () => useContext(Ctx)
