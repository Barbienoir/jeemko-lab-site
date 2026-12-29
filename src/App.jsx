import { useEffect } from 'react'
import { Fournisseur, useApp } from './store.jsx'
import { EnTete, BarreOnglets, PiedDePage, Toast } from './layout.jsx'
import { Studio } from './studio.jsx'
import { Bienvenue, Contact } from './ecrans.jsx'
import { PageAssistant, BoutonWhatsApp } from './assistant.jsx'
import { Fiche, Favoris, Realisations, Aide } from './pages1.jsx'
import { Accueil, Univers, Demande } from './parcours.jsx'
import { Panier, Commande, Confirmation, Pro } from './pages2.jsx'
import { Suivi, SuiviPerso } from './suivi.jsx'
import Admin from './admin.jsx'
import { useApparitions } from './motion.js'
import { ModaleCompte, Profil } from './compte.jsx'
import { Conteneur } from './ui.jsx'
import { Recherche, Categories, Connexion, DetailCommande } from './ecrans2.jsx'
import { DevisClient, Introuvable } from './devis-client.jsx'
import { MesCreations, Packs, Noel, FichePack, Composer } from './packs.jsx'

const PAGES = { accueil: Accueil, univers: Univers, catalogue: Univers, demande: Demande, produit: Fiche, favoris: Favoris, realisations: Realisations, aide: Aide, studio: Studio, panier: Panier, commande: Commande, confirmation: Confirmation, suivi: Suivi, s: SuiviPerso, pro: Pro, admin: Admin, profil: Profil, assistant: PageAssistant, bienvenue: Bienvenue, contact: Contact, 'sur-mesure': Demande, recherche: Recherche, categories: Categories, connexion: Connexion, detail: DetailCommande, creations: MesCreations, packs: Packs, noel: Noel, pack: FichePack, composer: Composer, devis: DevisClient }
const PROTEGEES = [] // favoris et Studio 3D sont libres : le compte n'est proposé qu'après la commande

// Favoris et Studio : compte demandé (popup), reconnexion automatique si un compte existe sur l'appareil
function Garde({ children }) {
  const { route, utilisateur, demanderCompte } = useApp()
  const protegee = PROTEGEES.includes(route.page)
  useEffect(() => { if (protegee && !utilisateur) demanderCompte() }, [protegee, utilisateur]) // eslint-disable-line react-hooks/exhaustive-deps
  if (protegee && !utilisateur) return (
    <Conteneur className="max-w-xl py-16 text-center">
      <img src="logo-mark.svg" alt="" className="mx-auto h-20" />
      <h1 className="mt-4 text-3xl font-extrabold">{route.page === 'studio' ? 'Personnalisez votre objet' : 'Retrouvez vos favoris'}</h1>
      <p className="mt-2 text-gris">Créez votre compte en 30 secondes pour enregistrer vos créations.</p>
      <button type="button" onClick={() => demanderCompte()} className="btn-primaire mt-6">Créer un compte ou me connecter</button>
      <p className="mt-4"><a href="#/" className="font-bold text-olive underline">Continuer à regarder</a></p>
    </Conteneur>
  )
  return children
}

function Coquille() {
  const { route } = useApp()
  const Page = PAGES[route.page] || Introuvable
  const cle = route.page + (route.id || '')
  useApparitions(cle)
  if (route.page === 'admin') return <><Admin key={route.id || ''} /><Toast /></>
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[70] focus:rounded-lg focus:bg-ambre focus:px-3 focus:py-2 focus:font-bold">Aller au contenu</a>
      <EnTete />
      <main id="contenu" className="flex-1"><Garde><div key={cle} className="page-entree"><Page /></div></Garde></main>
      <PiedDePage />
      <BarreOnglets />
      <BoutonWhatsApp />
      <ModaleCompte />
      <Toast />
    </div>
  )
}

export default function App() {
  return <Fournisseur><Coquille /></Fournisseur>
}
