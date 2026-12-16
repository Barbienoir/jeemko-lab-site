import { useEffect, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { Icone, IconeWhatsApp, lienWhatsApp, Conteneur } from './ui.jsx'
import { FAQ, PRODUITS, fcfa, prixDepart, TELEPHONE, EMAIL } from './data.js'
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
        className={`${h} inline-flex items-center gap-1.5 rounded-full px-2 transition hover:text-ambre ${grand ? 'border border-pierre bg-white/70 px-4 text-sm font-bold text-encre' : 'bg-white/10'}`}>
        {sombre ? <Soleil t={grand ? 18 : 15} /> : <Lune t={grand ? 18 : 14} />}
        {grand && <span>{sombre ? 'Mode clair' : 'Mode sombre'}</span>}
      </button>
      <div role="group" aria-label="Langue" data-sans-traduction className={`${h} inline-flex items-center rounded-full p-0.5 ${grand ? 'border border-pierre bg-white/70 text-encre' : 'bg-white/10'}`}>
        {[['fr', 'FR', 'Lire le site en français'], ['en', 'EN', 'Read the site in English']].map(([l, n, a]) => (
          <button key={l} type="button" lang={l} onClick={() => l !== langue && changerLangue(l)} aria-pressed={l === langue} aria-label={a}
            className={`h-full rounded-full ${grand ? 'px-4 text-sm' : 'px-2 text-[11px]'} font-extrabold tracking-wide transition ${l === langue ? 'bg-ambre text-[#0E1621]' : 'hover:text-ambre'}`}>{n}</button>
        ))}
      </div>
    </div>
  )
}

const NAV = [
  ['catalogue', 'Catalogue'],
  ['packs', 'Packs'],
  ['studio', 'Studio 3D'],
  ['realisations', 'Réalisations'],
  ['assistant', 'Assistant'],
  ['pro', 'Entreprises'],
  ['suivi', 'Suivi'],
]

export function EnTete() {
  const { route, panier, favoris, aller, utilisateur } = useApp()
  const [q, setQ] = useState('')
  const [menu, setMenu] = useState(false)
  const theme = useTheme()
  const chercher = (e) => { e.preventDefault(); aller(`recherche?q=${encodeURIComponent(q)}`); setMenu(false) }
  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-white/55 shadow-[0_8px_30px_-20px_rgba(30,60,90,.45)] backdrop-blur-2xl backdrop-saturate-150">
      <div className="nuit text-creme">
        <Conteneur className="flex h-9 items-center justify-between gap-4 text-xs font-semibold">
          <span className="flex min-w-0 items-center gap-1.5"><Icone nom="carte" taille={15} className="flex-none" /> <span className="truncate">Fabriqué à Dakar, livré partout au Sénégal</span></span>
          <span className="hidden items-center gap-1.5 lg:flex"><Icone nom="horloge" taille={15} /> Fabrication en 24 à 72 h</span>
          <span className="flex flex-none items-center gap-4">
            <a href={lienWhatsApp()} target="_blank" rel="noreferrer" className="hidden items-center gap-1.5 hover:text-ambre md:flex"><IconeWhatsApp taille={15} /> WhatsApp +221 {TELEPHONE}</a>
            <Preferences />
          </span>
        </Conteneur>
      </div>
      <Conteneur className="flex h-16 items-center gap-2 sm:gap-4 lg:gap-2 xl:gap-3">
        <a href="#/" aria-label="Jeemko Lab, accueil" className="flex-none"><img src={theme === 'sombre' ? 'logo-dark.svg' : 'logo-light.svg'} alt="Jeemko Lab, fabriquer autrement" className="h-9 w-auto sm:h-11 md:h-12" /></a>
        <nav aria-label="Navigation principale" className="ml-2 hidden gap-0.5 lg:flex xl:ml-3">
          {NAV.map(([id, t]) => (
            <a key={id} href={`#/${id}`} aria-current={route.page === id || (id === 'packs' && ['pack', 'composer', 'noel'].includes(route.page)) ? 'page' : undefined} className={`whitespace-nowrap rounded-lg px-2 py-2 text-[15px] font-bold hover:bg-pierre xl:px-2.5 ${route.page === id || (id === 'packs' && ['pack', 'composer', 'noel'].includes(route.page)) ? 'underline decoration-ambre decoration-[3px] underline-offset-8' : ''}`}>{t}</a>
          ))}
        </nav>
        <form onSubmit={chercher} role="search" className="ml-auto hidden md:block lg:hidden xl:block">
          <label htmlFor="q" className="sr-only">Rechercher un objet</label>
          <div className="flex h-11 items-center gap-2 rounded-full border border-white/90 bg-white/70 px-4 shadow-verre focus-within:border-encre">
            <Icone nom="recherche" taille={18} className="text-gris" />
            <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" className="w-40 bg-transparent text-sm outline-none xl:w-28 2xl:w-48" />
          </div>
        </form>
        <div className="ml-auto flex items-center gap-0 sm:gap-1 md:ml-0 lg:ml-auto xl:ml-0">
          <a href="#/recherche" className="grid h-11 w-10 sm:w-11 place-items-center rounded-full hover:bg-pierre md:hidden" aria-label="Rechercher"><Icone nom="recherche" /></a>
          <ClocheClient />
          <a href="#/favoris" className="relative hidden h-11 w-10 place-items-center rounded-full hover:bg-pierre sm:grid sm:w-11" aria-label={`Favoris (${favoris.length})`}>
            <Icone nom="coeur" />{favoris.length > 0 && <span key={favoris.length} className="badge-saut absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-encre px-1 text-[11px] font-bold text-creme">{favoris.length}</span>}
          </a>
          <a href="#/panier" className="relative grid h-11 w-10 sm:w-11 place-items-center rounded-full hover:bg-pierre" aria-label={`Panier (${panier.length} article${panier.length > 1 ? 's' : ''})`}>
            <Icone nom="panier" />{panier.length > 0 && <span key={panier.length} className="badge-saut absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-ambre px-1 text-[11px] font-extrabold text-encre">{panier.length}</span>}
          </a>
          <a href={utilisateur ? '#/profil' : '#/connexion'} className="hidden h-11 items-center gap-2 rounded-full px-2 hover:bg-pierre sm:flex" aria-label={utilisateur ? `Mon profil, ${utilisateur.prenom}` : 'Se connecter'}>
            {utilisateur ? <span className="grid h-8 w-8 place-items-center rounded-full bg-ambre text-sm font-extrabold">{utilisateur.prenom[0]}{utilisateur.nom[0]}</span> : <Icone nom="profil" />}
          </a>
          <button type="button" className="grid h-11 w-10 sm:w-11 place-items-center rounded-full hover:bg-pierre lg:hidden" aria-expanded={menu} aria-label="Menu" onClick={() => setMenu(!menu)}><Icone nom={menu ? 'croix' : 'menu'} /></button>
        </div>
      </Conteneur>
      {menu && (
        <nav aria-label="Menu mobile" className="border-t border-white/70 bg-white/80 backdrop-blur-2xl lg:hidden">
          <Conteneur className="flex flex-col py-2">
            {NAV.map(([id, t]) => (<a key={id} href={`#/${id}`} onClick={() => setMenu(false)} className="rounded-lg px-2 py-3 text-base font-bold hover:bg-pierre">{t}</a>))}
            <a href="#/categories" onClick={() => setMenu(false)} className="rounded-lg px-2 py-3 text-base font-bold hover:bg-pierre">Toutes les catégories</a>
            <a href="#/recherche" onClick={() => setMenu(false)} className="rounded-lg px-2 py-3 text-base font-bold hover:bg-pierre">Rechercher</a>
            <a href="#/sur-mesure" onClick={() => setMenu(false)} className="rounded-lg px-2 py-3 text-base font-bold hover:bg-pierre">Sur mesure</a>
            <a href="#/contact" onClick={() => setMenu(false)} className="rounded-lg px-2 py-3 text-base font-bold hover:bg-pierre">Contact</a>
            <a href={utilisateur ? '#/profil' : '#/connexion'} onClick={() => setMenu(false)} className="rounded-lg px-2 py-3 text-base font-bold hover:bg-pierre">{utilisateur ? `Mon profil (${utilisateur.prenom})` : 'Se connecter / créer un compte'}</a>
            <div className="mt-2 border-t border-pierre px-2 pb-2 pt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-gris">Affichage</p><Preferences grand /></div>
          </Conteneur>
        </nav>
      )}
    </header>
  )
}

export function BarreOnglets() {
  const { route, panier } = useApp()
  const items = [['accueil', '', 'maison', 'Accueil'], ['catalogue', 'catalogue', 'grille', 'Catalogue'], ['studio', 'studio', 'cube', 'Studio 3D'], ['favoris', 'favoris', 'coeur', 'Favoris'], ['panier', 'panier', 'panier', 'Panier']]
  return (
    <nav aria-label="Navigation rapide" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/80 bg-white/70 shadow-[0_-10px_30px_-20px_rgba(30,60,90,.5)] backdrop-saturate-150 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(([p, href, i, t]) => {
          const actif = route.page === p
          return (
            <li key={p}>
              <a href={`#/${href}`} aria-current={actif ? 'page' : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${actif ? 'text-encre' : 'text-gris'}`}>
                {actif && <span className="absolute top-0 h-[3px] w-10 rounded-b bg-ambre" aria-hidden="true" />}
                <Icone nom={i} plein={false} />{t}
                {p === 'panier' && panier.length > 0 && <span key={panier.length} className="badge-saut absolute right-[22%] top-2 grid h-5 min-w-5 place-items-center rounded-full bg-ambre px-1 text-[11px] font-extrabold text-encre">{panier.length}</span>}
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
    <footer className="nuit mt-8 pb-24 text-creme md:mt-16 md:pb-0">
      <Conteneur className="grid gap-10 py-12 md:grid-cols-4">
        <div className="md:col-span-1">
          <img src="logo-dark.svg" alt="Jeemko Lab, fabriquer autrement" className="h-14 w-auto" />
          <p className="mt-4 text-sm text-[#C3CEDA]">Objets personnalisés imprimés en 3D à Dakar. Prix affiché, délai annoncé.</p>
        </div>
        <div>
          <h2 className="mb-3 font-sans text-sm font-extrabold uppercase tracking-widest text-ambre">Commander</h2>
          <ul className="space-y-2 text-sm"><li><a className="hover:text-ambre" href="#/catalogue">Catalogue</a></li><li><a className="hover:text-ambre" href="#/categories">Toutes les catégories</a></li><li><a className="hover:text-ambre" href="#/packs">Packs personnalisables</a></li><li><a className="hover:text-ambre" href="#/studio">Studio 3D</a></li><li><a className="hover:text-ambre" href="#/pro">Commandes en lot</a></li><li><a className="hover:text-ambre" href="#/sur-mesure">Sur mesure</a></li></ul>
        </div>
        <div>
          <h2 className="mb-3 font-sans text-sm font-extrabold uppercase tracking-widest text-ambre">Vous aider</h2>
          <ul className="space-y-2 text-sm"><li><a className="hover:text-ambre" href="#/suivi">Suivre ma commande</a></li><li><a className="hover:text-ambre" href="#/connexion">Mon compte</a></li><li><a className="hover:text-ambre" href="#/creations">Mes créations</a></li><li><a className="hover:text-ambre" href="#/aide">Questions fréquentes</a></li><li><a className="hover:text-ambre" href="#/contact">Contact</a></li><li><a className="hover:text-ambre" href={lienWhatsApp()} target="_blank" rel="noreferrer">WhatsApp</a></li><li><a className="font-bold text-ambre underline underline-offset-4" href={lienWhatsApp('Bonjour Jeemko Lab, je souhaite recevoir vos nouveautés.')} target="_blank" rel="noreferrer">Recevoir les nouveautés</a></li><li><a className="hover:text-ambre" href="#/realisations">Nos réalisations</a></li></ul>
        </div>
        <div>
          <h2 className="mb-3 font-sans text-sm font-extrabold uppercase tracking-widest text-ambre">Jeemko Lab</h2>
          <ul className="space-y-2 text-sm"><li>Atelier à Yeumbeul, Dakar, Sénégal</li><li><a className="hover:text-ambre" href={`tel:+221${TELEPHONE.replace(/ /g, '')}`}>+221 {TELEPHONE}</a></li><li><a className="hover:text-ambre break-all" href={`mailto:${EMAIL}`}>{EMAIL}</a></li><li>Paiement Wave, Orange Money, espèces</li></ul>
        </div>
      </Conteneur>
      <div className="border-t border-white/10"><Conteneur className="py-5 text-xs text-[#9FAEBD]">© 2026 Jeemko Lab · Fabriquer autrement.</Conteneur></div>
    </footer>
  )
}

export function Toast() {
  const { toast, setToast } = useApp()
  if (!toast) return null
  const { texte, action } = typeof toast === 'string' ? { texte: toast } : toast
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-8">
      <div className="apparait-doux pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl bg-encre py-2.5 pl-4 pr-2.5 text-sm font-bold text-creme shadow-lg">
        <Icone nom="ok" taille={18} className="flex-none text-ambre" /><span className="min-w-0">{texte}</span>
        {action && <button type="button" onClick={() => { action.fn(); setToast(null) }} className="min-h-[36px] flex-none rounded-xl bg-ambre px-3 text-encre hover:brightness-95">{action.libelle}</button>}
      </div>
    </div>
  )
}
