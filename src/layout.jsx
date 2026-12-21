import { useEffect, useState } from 'react'
import { useApp } from './store.jsx'
import { Icone, lienWhatsApp, Conteneur } from './ui.jsx'
import { TELEPHONE, EMAIL } from './data.js'
import { ClocheClient } from './notifications.jsx'
import { themeInitial, langueInitiale, changerTheme, changerLangue } from './preferences.js'

/* Thème clair / sombre, suivi dans React pour l'icône et le logo */
export function useTheme() {
  const [theme, setTheme] = useState(themeInitial)
  useEffect(() => {
    const f = (e) => setTheme(e.detail)
    window.addEventListener('jeemko-theme', f)
    return () => window.removeEventListener('jeemko-theme', f)
  }, [])
  return theme
}
const Soleil = ({ t = 16 }) => <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" /></svg>
const Lune = ({ t = 16 }) => <svg width={t} height={t} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.3 14.6A8.4 8.4 0 0 1 9.4 3.7a8.6 8.6 0 1 0 10.9 10.9Z" /></svg>

/* Sélecteurs d'affichage : soleil/lune et FR | EN */
export function Preferences({ grand = false }) {
  const theme = useTheme()
  const langue = langueInitiale()
  const sombre = theme === 'sombre'
  const h = grand ? 'h-11' : 'h-7'
  return (
    <div className={`flex flex-none items-center ${grand ? 'gap-3' : 'gap-1.5'}`}>
      <button type="button" onClick={() => changerTheme(sombre ? 'clair' : 'sombre')} aria-label={sombre ? 'Passer en mode clair' : 'Passer en mode sombre'} title={sombre ? 'Mode clair' : 'Mode sombre'}
        className={`${h} inline-flex items-center gap-1.5 rounded-full px-2 transition hover:text-ambre ${grand ? 'border border-pierre bg-white/70 px-4 text-sm font-bold text-encre' : 'bg-pierre/70'}`}>
        {sombre ? <Soleil t={grand ? 18 : 15} /> : <Lune t={grand ? 18 : 14} />}
        {grand && <span>{sombre ? 'Mode clair' : 'Mode sombre'}</span>}
      </button>
      <div role="group" aria-label="Langue" data-sans-traduction className={`${h} inline-flex items-center rounded-full p-0.5 ${grand ? 'border border-pierre bg-white/70 text-encre' : 'bg-pierre/70'}`}>
        {[['fr', 'FR', 'Lire le site en français'], ['en', 'EN', 'Read the site in English']].map(([l, n, a]) => (
          <button key={l} type="button" lang={l} onClick={() => l !== langue && changerLangue(l)} aria-pressed={l === langue} aria-label={a}
            className={`h-full rounded-full ${grand ? 'px-4 text-sm' : 'px-2 text-[11px]'} font-extrabold tracking-wide transition ${l === langue ? 'bg-ambre text-[#0E1621]' : 'hover:text-ambre'}`}>{n}</button>
        ))}
      </div>
    </div>
  )
}

const NAV = [
  ['accueil', '', 'Envie d’un objet ?'],
  ['demande', 'demande', 'Demande libre'],
  ['suivi', 'suivi', 'Suivi'],
  ['aide', 'aide', 'Aide'],
]

/* En-tête unique, sans menu burger : liens directs sur ordinateur, barre d'onglets en bas sur mobile */
export function EnTete() {
  const { route, panier, favoris, aller, utilisateur } = useApp()
  const [q, setQ] = useState('')
  const theme = useTheme()
  const chercher = (e) => { e.preventDefault(); aller(`recherche?q=${encodeURIComponent(q)}`) }
  const actif = (id) => route.page === id || (id === 'accueil' && ['univers', 'catalogue'].includes(route.page))
  return (
    <header className="sticky top-0 z-40 border-b border-[#E1E7ED] bg-white">
      <Conteneur className="flex h-16 items-center gap-2 md:gap-4">
        <a href="#/" aria-label="Jeemko Lab, accueil" className="flex-none"><img src={theme === 'sombre' ? 'logo-dark.svg' : 'logo-light.svg'} alt="Jeemko Lab, fabriquer autrement" className="h-9 w-auto md:h-11" /></a>
        <nav aria-label="Navigation principale" className="ml-2 hidden gap-1 lg:flex">
          {NAV.map(([id, href, t]) => (
            <a key={id} href={`#/${href}`} aria-current={actif(id) ? 'page' : undefined} className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[15px] font-bold hover:bg-pierre/60 ${actif(id) ? 'underline decoration-ambre decoration-[3px] underline-offset-8' : ''} ${id === 'aide' ? 'hidden xl:block' : ''}`}>{t}</a>
          ))}
        </nav>
        <form onSubmit={chercher} role="search" className="ml-auto hidden 2xl:block">
          <label htmlFor="q" className="sr-only">Rechercher un objet</label>
          <div className="flex h-11 items-center gap-2 rounded-full border border-[#C3CFDA] bg-white px-4 focus-within:border-encre">
            <Icone nom="recherche" taille={18} className="text-gris" />
            <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un objet" className="w-44 bg-transparent text-sm outline-none" />
          </div>
        </form>
        <div className="ml-auto flex items-center gap-0.5 2xl:ml-0">
          <span className="mr-1"><Preferences /></span>
          <a href="#/recherche" className="hidden h-11 w-11 place-items-center rounded-full hover:bg-pierre/60 lg:grid 2xl:hidden" aria-label="Rechercher"><Icone nom="recherche" /></a>
          <ClocheClient />
          <a href="#/favoris" className="relative hidden h-11 w-11 place-items-center rounded-full hover:bg-pierre/60 lg:grid" aria-label={`Favoris (${favoris.length})`}>
            <Icone nom="coeur" />{favoris.length > 0 && <span key={favoris.length} className="badge-saut absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-encre px-1 text-[11px] font-bold text-creme">{favoris.length}</span>}
          </a>
          <a href="#/panier" className="relative hidden h-11 w-11 place-items-center rounded-full hover:bg-pierre/60 lg:grid" aria-label={`Panier (${panier.length} article${panier.length > 1 ? 's' : ''})`}>
            <Icone nom="panier" />{panier.length > 0 && <span key={panier.length} className="badge-saut absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-ambre px-1 text-[11px] font-extrabold text-[#0E1621]">{panier.length}</span>}
          </a>
          <a href={utilisateur ? '#/profil' : '#/connexion'} className="hidden h-11 items-center gap-2 rounded-full px-1.5 hover:bg-pierre/60 lg:flex" aria-label={utilisateur ? `Mon profil, ${utilisateur.prenom}` : 'Se connecter'}>
            {utilisateur ? <span className="grid h-8 w-8 place-items-center rounded-full bg-ambre text-sm font-extrabold text-[#0E1621]">{utilisateur.prenom[0]}{utilisateur.nom[0]}</span> : <Icone nom="profil" />}
          </a>
        </div>
      </Conteneur>
    </header>
  )
}

/* Barre d'onglets mobile : remplace le menu burger */
export function BarreOnglets() {
  const { route, panier, utilisateur } = useApp()
  const items = [
    ['accueil', '', 'maison', 'Accueil', ['accueil', 'univers', 'catalogue', 'produit', 'studio']],
    ['recherche', 'recherche', 'recherche', 'Chercher', ['recherche']],
    ['demande', 'demande', 'etincelle', 'Demander', ['demande', 'sur-mesure', 'assistant']],
    ['panier', 'panier', 'panier', 'Panier', ['panier', 'commande']],
    ['compte', utilisateur ? 'profil' : 'connexion', 'profil', 'Compte', ['profil', 'connexion', 'favoris', 'suivi', 's', 'creations']],
  ]
  return (
    <nav aria-label="Navigation rapide" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E1E7ED] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-5">
        {items.map(([id, href, i, t, pages]) => {
          const actif = pages.includes(route.page)
          return (
            <li key={id}>
              <a href={`#/${href}`} aria-current={actif ? 'page' : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${actif ? 'text-encre' : 'text-gris'}`}>
                {actif && <span className="absolute top-0 h-[3px] w-10 rounded-b bg-ambre" aria-hidden="true" />}
                <Icone nom={i} plein={false} />{t}
                {id === 'panier' && panier.length > 0 && <span key={panier.length} className="badge-saut absolute right-[22%] top-2 grid h-5 min-w-5 place-items-center rounded-full bg-ambre px-1 text-[11px] font-extrabold text-[#0E1621]">{panier.length}</span>}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function PiedDePage() {
  return (
    <footer className="nuit mt-12 pb-24 text-creme md:mt-16 lg:pb-0">
      <Conteneur className="grid gap-8 py-10 sm:grid-cols-3">
        <div>
          <img src="logo-dark.svg" alt="Jeemko Lab, fabriquer autrement" className="h-12 w-auto" />
          <p className="mt-3 text-sm text-[#C3CEDA]">Objets personnalisés imprimés en 3D à Dakar.</p>
        </div>
        <div>
          <h2 className="mb-3 font-sans text-sm font-extrabold uppercase tracking-widest text-ambre">Commander</h2>
          <ul className="space-y-2 text-sm"><li><a className="hover:text-ambre" href="#/">Envie d’un objet ?</a></li><li><a className="hover:text-ambre" href="#/demande">Demande libre ou fichier STL</a></li><li><a className="hover:text-ambre" href="#/pro">Entreprises et écoles</a></li><li><a className="hover:text-ambre" href="#/suivi">Suivre ma commande</a></li><li><a className="hover:text-ambre" href="#/aide">Questions fréquentes</a></li></ul>
        </div>
        <div>
          <h2 className="mb-3 font-sans text-sm font-extrabold uppercase tracking-widest text-ambre">Contact</h2>
          <ul className="space-y-2 text-sm"><li>Yeumbeul, Dakar</li><li><a className="hover:text-ambre" href={lienWhatsApp()} target="_blank" rel="noreferrer">WhatsApp +221 {TELEPHONE}</a></li><li><a className="break-all hover:text-ambre" href={`mailto:${EMAIL}`}>{EMAIL}</a></li></ul>
        </div>
      </Conteneur>
      <div className="border-t border-white/10"><Conteneur className="py-4 text-xs text-[#9FAEBD]">© 2026 Jeemko Lab · Fabriquer autrement.</Conteneur></div>
    </footer>
  )
}

export function Toast() {
  const { toast, setToast } = useApp()
  if (!toast) return null
  const { texte, action } = typeof toast === 'string' ? { texte: toast } : toast
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-8">
      <div className="apparait-doux pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl bg-encre py-2.5 pl-4 pr-2.5 text-sm font-bold text-creme shadow-lg">
        <Icone nom="ok" taille={18} className="flex-none text-ambre" /><span className="min-w-0">{texte}</span>
        {action && <button type="button" onClick={() => { action.fn(); setToast(null) }} className="min-h-[36px] flex-none rounded-xl bg-ambre px-3 text-encre hover:brightness-95">{action.libelle}</button>}
      </div>
    </div>
  )
}
