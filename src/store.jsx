import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'

const Ctx = createContext(null)

function useLocal(cle, initial) {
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
  return [v, setV]
}

// Commandes de démonstration visibles dans l'espace atelier
const DEMO = [
  { code: 'JKL-1041', nom: 'Fatou S.', tel: '771112233', lignes: [{ nom: 'Support de téléphone', couleur: 'Noir', qte: 1, prix: 8100 }], total: 9600, acompte: 4800, zone: 'Dakar zone 2', statut: 3, date: '2026-12-05T10:20:00Z' },
  { code: 'JKL-1040', nom: 'Ousmane F.', tel: '781234567', lignes: [{ nom: 'Lot 30 supports logo (devis)', couleur: 'Blanc', qte: 30, prix: 6000 }], total: 180000, acompte: 90000, zone: 'Dakar zone 1', statut: 1, date: '2026-12-04T15:00:00Z' },
  { code: 'JKL-1038', nom: 'Ibrahima K.', tel: '761234567', lignes: [{ nom: 'Fichier .STL client', couleur: 'Gris', qte: 1, prix: 12500 }], total: 16000, acompte: 8000, zone: 'Régions du Sénégal', statut: 4, date: '2026-12-02T09:00:00Z' },
]

export function routeDepuisHash() {
  const h = window.location.hash.replace(/^#\/?/, '')
  const [chemin, query] = h.split('?')
  const morceaux = (chemin || '').split('/').filter(Boolean)
  return { page: morceaux[0] || 'accueil', id: morceaux[1], query: new URLSearchParams(query || '') }
}

export function Fournisseur({ children }) {
  const [route, setRoute] = useState(routeDepuisHash)
  const [panier, setPanier] = useLocal('panier', [])
  const [favoris, setFavoris] = useLocal('favoris', [])
  const [commandes, setCommandes] = useLocal('commandes', DEMO)
  const [devis, setDevis] = useLocal('devis', [])
  const [aideOuverte, setAideOuverte] = useState(false)
  const [comptes, setComptes] = useLocal('comptes', [])
  const [session, setSession] = useLocal('session', null)
  const [modaleCompte, setModaleCompte] = useState(null) // { apres: fonction } quand ouverte
  const utilisateur = comptes.find((c) => c.tel === session) || null
  const [toast, setToast] = useState(null)

  useEffect(() => {
    const f = () => { const r = routeDepuisHash(); setRoute(r); window.scrollTo(0, 0); if (!['studio', 'favoris'].includes(r.page)) setModaleCompte(null) }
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

  const basculerFavori = (id) => demanderCompte(() => {
    const dedans = favoris.includes(id)
    setFavoris((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
    if (dedans) notifier('Favori supprimé', { libelle: 'Annuler', fn: () => setFavoris((f) => (f.includes(id) ? f : [...f, id])) })
    else notifier('Ajouté à vos favoris', { libelle: 'Voir', fn: () => aller('favoris') })
  })

  const ajouterAuPanier = (ligne) => {
    setPanier((p) => [...p, { ...ligne, cle: Date.now() + Math.random() }])
    notifier('Objet ajouté au panier', { libelle: 'Voir le panier', fn: () => aller('panier?ajout=1') })
  }

  const valeur = {
    route, aller, panier, setPanier, ajouterAuPanier, favoris, basculerFavori,
    commandes, setCommandes, devis, setDevis, aideOuverte, setAideOuverte, toast, setToast, notifier,
    comptes, utilisateur, demanderCompte, inscrire, connecter, deconnecter, majCompte, modaleCompte, setModaleCompte,
  }
  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>
}

export const useApp = () => useContext(Ctx)
