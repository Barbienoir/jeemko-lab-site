import { useEffect, useState } from 'react'
import { useApp } from './store.jsx'
import { Icone, IconeWhatsApp, lienWhatsApp, Conteneur } from './ui.jsx'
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

/* Page d'achat en cours (panier rempli ou commande) : pied de page et bulle WhatsApp s'effacent, seule l'étape compte */
export const achatEnCours = ({ route, panier }) => route.page === 'commande' || (route.page === 'panier' && panier.length > 0)

function ColonnePied({ titre, liens }) {
  return (
    <div>
      <h2 className="mb-2 font-sans text-[13px] font-extrabold uppercase tracking-wider text-ambre">{titre}</h2>
      <ul className="text-[15px]">{liens.map(([t, h]) => <li key={t}><a className="flex min-h-[40px] items-center hover:text-ambre" href={h}>{t}</a></li>)}</ul>
    </div>
  )
}

export function PiedDePage() {
  const { utilisateur, route, panier } = useApp()
  if (achatEnCours({ route, panier })) return null
  const finBlanche = ['accueil', 'realisations'].includes(route.page) // ces pages finissent par la section des avis
  return (
    <footer className={`nuit rounded-t-3xl pb-16 text-creme lg:pb-0 ${finBlanche ? '' : 'mt-12 md:mt-16'}`}>
      <Conteneur className="pt-8 lg:pt-12">
        <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
          <div>
            <img src="logo-dark.svg" alt="Jeemko Lab, fabriquer autrement" className="h-14 w-auto" />
            <p className="mt-3 text-[15px] text-[#C3CEDA]">Vos idées prennent forme en 3D. Fabriqué à Dakar.</p>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-x-1 gap-y-1 rounded-2xl bg-white/[.07] p-2 sm:p-3 lg:mt-0 lg:gap-x-6">
            <a href={lienWhatsApp()} target="_blank" rel="noreferrer" className="btn !min-h-[44px] whitespace-nowrap bg-[#25D366] !gap-1.5 !px-2 text-xs text-[#0E1621] hover:bg-[#4be083] sm:!px-3.5 sm:text-sm"><IconeWhatsApp taille={17} /> Discuter sur WhatsApp</a>
            <a href={lienWhatsApp('Bonjour Jeemko Lab, je souhaite recevoir vos nouveautés.')} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap px-0.5 text-xs font-bold sm:text-sm text-ambre hover:underline">Recevoir les nouveautés <Icone nom="fleche" taille={15} /></a>
          </div>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-3 lg:gap-x-8">
          <ColonnePied titre="Commander" liens={[['Choisir un modèle', '#/univers/tous'], ['Importer un fichier 3D', '#/demande?mode=stl'], ['Créer sur mesure', '#/demande'], ['Entreprises et écoles', '#/pro']]} />
          <ColonnePied titre="Aide & infos" liens={[['Suivre ma commande', '#/suivi'], ['Mon compte', utilisateur ? '#/profil' : '#/connexion'], ['Questions fréquentes', '#/aide'], ['Nos réalisations', '#/realisations'], ['Contact', '#/contact']]} />
          <div className="col-span-2 border-t border-white/10 pt-5 lg:col-span-1 lg:border-0 lg:pt-0">
            <h2 className="mb-2 font-sans text-[13px] font-extrabold uppercase tracking-wider text-ambre">Atelier de Yeumbeul, Dakar</h2>
            <ul className="text-[15px]">
              <li><a className="flex min-h-[40px] items-center gap-2.5 hover:text-ambre" href={`tel:+221${TELEPHONE.replace(/ /g, '')}`}><Icone nom="appel" taille={18} className="flex-none text-[#9FAEBD]" />+221 {TELEPHONE}</a></li>
              <li><a className="flex min-h-[40px] items-center gap-2.5 break-all hover:text-ambre" href={`mailto:${EMAIL}`}><Icone nom="courriel" taille={18} className="flex-none text-[#9FAEBD]" />{EMAIL}</a></li>
            </ul>
            <ul className="mt-3 flex flex-wrap gap-2 text-[13px] font-semibold" aria-label="Moyens de paiement">
              {[['Wave', 'paiement/wave.png'], ['Orange Money', 'paiement/orange-money.png'], ['Espèces', null]].map(([t, logo]) => (
                <li key={t} className="flex min-h-[34px] items-center gap-2 rounded-lg border border-white/15 bg-white/[.06] px-2.5">{logo ? <img src={logo} alt="" className="h-5 w-5 rounded bg-white object-contain" /> : <Icone nom="billet" taille={18} />}{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </Conteneur>
      <div className="mt-6 border-t border-white/10"><Conteneur className="py-4 text-xs text-[#9FAEBD]">© 2026 Jeemko Lab · Fabriquer autrement</Conteneur></div>
    </footer>
  )
}

export function Toast() {
  const { toast, setToast, route } = useApp()
  const enHaut = route.page === 'admin' && !!toast // atelier : le message descend du haut de l'écran
  if (!toast) return null
  const { texte, action } = typeof toast === 'string' ? { texte: toast } : toast
  return (
    <div role="status" className={`pointer-events-none fixed inset-x-0 z-[80] flex justify-center px-4 ${enHaut ? 'top-20 lg:top-6' : 'bottom-20 lg:bottom-8'}`}>
      <div className={`${enHaut ? 'toast-descend' : 'apparait-doux'} pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl bg-encre py-2.5 pl-4 pr-2.5 text-sm font-bold text-creme shadow-lg`}>
        <Icone nom="ok" taille={18} className="flex-none text-ambre" /><span className="min-w-0">{texte}</span>
        {action && <button type="button" onClick={() => { action.fn(); setToast(null) }} className="min-h-[36px] flex-none rounded-xl bg-ambre px-3 text-[#0E1621] hover:brightness-95">{action.libelle}</button>}
      </div>
    </div>
  )
}
