import { useEffect, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { Icone, IconeWhatsApp, lienWhatsApp, Conteneur } from './ui.jsx'
import { TELEPHONE, EMAIL, cheminSuivi } from './data.js'
import { ClocheClient, LigneAlerte } from './notifications.jsx'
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
  ['catalogue', 'catalogue', 'Catalogue', ['univers', 'catalogue', 'categories', 'produit', 'recherche', 'packs', 'pack', 'noel']],
  ['studio', 'studio/support-tel', 'Studio 3D', ['studio', 'composer']],
  ['realisations', 'realisations', 'Réalisations', ['realisations']],
  ['assistant', 'assistant', 'Assistant', ['assistant']],
  ['pro', 'pro', 'Entreprises', ['pro']],
  ['suivi', 'suivi', 'Suivi', ['suivi', 's']],
]
const LIENS_MENU = [
  ['Mes commandes', 'suivi'], ['Sur mesure', 'demande'], ['Packs personnalisables', 'packs'], ['Réalisations', 'realisations'],
  ['Assistant', 'assistant'], ['Entreprises et écoles', 'pro'], ['Aide', 'aide'], ['Contact', 'contact'],
]
const Compte = ({ n, className = 'right-1 top-1', ton = 'bg-ambre text-[#0E1621]' }) => n > 0 && <span key={n} className={`badge-saut absolute grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-extrabold ${ton} ${className}`}>{n}</span>

/* Bandeau sombre au-dessus de l'en-tête (ordinateur) : promesse, délai, WhatsApp, thème et langue */
function Bandeau() {
  return (
    <div className="nuit hidden text-creme lg:block">
      <Conteneur className="flex h-10 items-center justify-between gap-6 text-[13px] font-semibold">
        <span>Fabriqué à Dakar, livré partout au Sénégal</span>
        <span className="flex items-center gap-1.5"><Icone nom="horloge" taille={15} className="text-ambre" /><span>Fabrication en 24 à 72 h</span></span>
        <span className="flex items-center gap-4">
          <a href={lienWhatsApp()} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-ambre"><IconeWhatsApp taille={15} /><span>WhatsApp +221 {TELEPHONE}</span></a>
          <span className="[&_.bg-pierre\/70]:bg-white/15"><Preferences /></span>
        </span>
      </Conteneur>
    </div>
  )
}

/* Menu mobile : tout ce qui n'est pas dans la barre d'onglets */
function MenuMobile({ fermer }) {
  const { alertesClient, marquerLues, aller, utilisateur } = useApp()
  const boite = useRef(null)
  useEffect(() => {
    const avant = document.activeElement
    boite.current?.querySelector('button')?.focus()
    document.body.style.overflow = 'hidden'
    const touche = (e) => {
      if (e.key === 'Escape') fermer()
      if (e.key !== 'Tab') return
      const f = [...boite.current.querySelectorAll('a,button')], i = f.indexOf(document.activeElement)
      if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus() } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus() }
    }
    document.addEventListener('keydown', touche)
    return () => { document.removeEventListener('keydown', touche); document.body.style.overflow = ''; avant?.focus?.() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const ouvrir = (a) => { marquerLues([a.id]); if (a.code) { fermer(); aller(utilisateur && utilisateur.tel === a.tel ? `detail/${a.code}` : cheminSuivi(a.code)) } }
  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <button type="button" tabIndex={-1} aria-label="Fermer le menu" onClick={fermer} className="fenetre-fond absolute inset-0 bg-[#0E1621]/60" />
      <div ref={boite} role="dialog" aria-modal="true" aria-label="Menu" className="menu-descend absolute inset-x-0 top-0 max-h-[100dvh] overflow-y-auto rounded-b-3xl bg-white p-4 pb-6">
        <div className="flex items-center justify-between"><p className="font-titre text-xl font-extrabold">Menu</p><button type="button" onClick={fermer} aria-label="Fermer le menu" className="grid h-11 w-11 place-items-center rounded-full hover:bg-pierre"><Icone nom="croix" /></button></div>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {LIENS_MENU.map(([t, h]) => <li key={h}><a href={`#/${h}`} onClick={fermer} className="flex min-h-[48px] items-center rounded-xl border border-[#E1E7ED] px-3 text-[15px] font-bold hover:border-encre">{t}</a></li>)}
        </ul>
        <h2 className="mt-5 font-sans text-sm font-extrabold">Notifications</h2>
        {alertesClient.length
          ? <ul className="mt-1 space-y-1">{alertesClient.slice(0, 3).map((a) => <LigneAlerte key={a.id} a={a} ouvrir={ouvrir} />)}</ul>
          : <p className="mt-1 text-sm text-gris">Aucune notification</p>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-pierre pt-4">
          <Preferences grand />
          <a href={lienWhatsApp()} target="_blank" rel="noreferrer" className="btn-contour text-sm"><IconeWhatsApp taille={18} /> WhatsApp</a>
        </div>
      </div>
    </div>
  )
}

/* En-tête : navigation et recherche sur ordinateur ; logo, recherche, profil et menu sur mobile */
export function EnTete() {
  const { route, panier, favoris, aller, utilisateur, alertesClient } = useApp()
  const [q, setQ] = useState('')
  const [menu, setMenu] = useState(false)
  const theme = useTheme()
  const chercher = (e) => { e.preventDefault(); aller(`recherche?q=${encodeURIComponent(q)}`) }
  const nonLues = alertesClient.filter((a) => !a.lu).length
  const rond = 'relative h-11 w-11 place-items-center rounded-full hover:bg-pierre/60'
  return (
    <>
      <Bandeau />
      <header className="sticky top-0 z-40 border-b border-[#E1E7ED] bg-white">
        <Conteneur className="flex h-16 items-center gap-2 xl:gap-4">
          <a href="#/" aria-label="Jeemko Lab, accueil" className="flex-none"><img src={theme === 'sombre' ? 'logo-dark.svg' : 'logo-light.svg'} alt="Jeemko Lab, fabriquer autrement" className="h-9 w-auto xl:h-11" /></a>
          <nav aria-label="Navigation principale" className="hidden lg:flex">
            {NAV.map(([id, href, t, pages]) => {
              const actif = pages.includes(route.page)
              return <a key={id} href={`#/${href}`} aria-current={actif ? 'page' : undefined} className={`whitespace-nowrap rounded-lg px-2 py-2 text-[14px] font-bold hover:bg-pierre/60 xl:px-2.5 xl:text-[15px] ${actif ? 'underline decoration-ambre decoration-[3px] underline-offset-8' : ''}`}>{t}</a>
            })}
          </nav>
          <div className="ml-auto flex items-center gap-0.5">
            <form onSubmit={chercher} role="search" className="mr-1 hidden xl:block">
              <label htmlFor="q" className="sr-only">Rechercher un objet</label>
              <div className="flex h-11 items-center gap-2 rounded-full border border-[#C3CFDA] bg-white px-4 focus-within:border-encre">
                <Icone nom="recherche" taille={18} className="flex-none text-gris" />
                <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" className="w-24 bg-transparent text-sm outline-none 2xl:w-40" />
              </div>
            </form>
            <a href="#/recherche" className={`${rond} grid xl:hidden`} aria-label="Rechercher"><Icone nom="recherche" /></a>
            <span className="hidden lg:block"><ClocheClient /></span>
            <a href="#/favoris" className={`${rond} hidden lg:grid`} aria-label={`Favoris (${favoris.length})`}><Icone nom="coeur" /><Compte n={favoris.length} ton="bg-encre text-creme" /></a>
            <a href="#/panier" className={`${rond} hidden lg:grid`} aria-label={`Panier (${panier.length} article${panier.length > 1 ? 's' : ''})`}><Icone nom="panier" /><Compte n={panier.length} /></a>
            <a href={utilisateur ? '#/profil' : '#/connexion'} className={`${rond} grid`} aria-label={utilisateur ? `Mon profil, ${utilisateur.prenom}` : 'Se connecter'}>
              {utilisateur ? <span className="grid h-8 w-8 place-items-center rounded-full bg-ambre text-sm font-extrabold text-[#0E1621]">{utilisateur.prenom[0]}{utilisateur.nom[0]}</span> : <Icone nom="profil" />}
            </a>
            <button type="button" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-expanded={menu} aria-label={nonLues ? `Menu, ${nonLues} notifications non lues` : 'Menu'} className={`${rond} grid lg:hidden`}>
              <Icone nom="menu" />{nonLues > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-alerte" aria-hidden="true" />}
            </button>
          </div>
        </Conteneur>
      </header>
      {menu && <MenuMobile fermer={() => setMenu(false)} />}
    </>
  )
}

/* Barre d'onglets mobile */
export function BarreOnglets() {
  const { route, panier, favoris } = useApp()
  const items = [
    ['accueil', '', 'maison', 'Accueil', ['accueil'], 0],
    ['catalogue', 'catalogue', 'grille', 'Catalogue', NAV[0][3], 0],
    ['studio', 'studio/support-tel', 'cube', 'Studio 3D', NAV[1][3], 0],
    ['favoris', 'favoris', 'coeur', 'Favoris', ['favoris'], favoris.length],
    ['panier', 'panier', 'panier', 'Panier', ['panier', 'commande'], panier.length],
  ]
  return (
    <nav aria-label="Navigation rapide" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E1E7ED] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-5">
        {items.map(([id, href, i, t, pages, n]) => {
          const actif = pages.includes(route.page)
          return (
            <li key={id}>
              <a href={`#/${href}`} aria-current={actif ? 'page' : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${actif ? 'text-encre' : 'text-gris'}`}>
                {actif && <span className="absolute top-0 h-[3px] w-10 rounded-b bg-ambre" aria-hidden="true" />}
                <Icone nom={i} /><span>{t}</span>
                <Compte n={n} className="right-[22%] top-2" />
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
          <ColonnePied titre="Commander" liens={[['Choisir un modèle', '#/catalogue'], ['Importer un fichier 3D', '#/demande?mode=stl'], ['Créer sur mesure', '#/demande'], ['Packs personnalisables', '#/packs'], ['Entreprises et écoles', '#/pro']]} />
          <ColonnePied titre="Aide & infos" liens={[['Suivre ma commande', '#/suivi'], ['Mon compte', utilisateur ? '#/profil' : '#/connexion'], ['Questions fréquentes', '#/aide'], ['Nos réalisations', '#/realisations'], ['Contact', '#/contact']]} />
          <div className="col-span-2 border-t border-white/10 pt-5 lg:col-span-1 lg:border-0 lg:pt-0">
            <h2 className="mb-2 font-sans text-[13px] font-extrabold uppercase tracking-wider text-ambre">Atelier de Yeumbeul, Dakar</h2>
            <ul className="text-[15px]">
              <li><a className="flex min-h-[40px] items-center gap-2.5 hover:text-ambre" href={`tel:+221${TELEPHONE.replace(/ /g, '')}`}><Icone nom="appel" taille={18} className="flex-none text-[#9FAEBD]" />+221 {TELEPHONE}</a></li>
              <li><a className="flex min-h-[40px] items-center gap-2.5 break-all hover:text-ambre" href={`mailto:${EMAIL}`}><Icone nom="courriel" taille={18} className="flex-none text-[#9FAEBD]" />{EMAIL}</a></li>
            </ul>
            <ul className="mt-3 flex flex-wrap gap-2 text-[13px] font-semibold" aria-label="Moyens de paiement">
              {[['Wave', 'paiement/wave.png'], ['Orange Money', 'paiement/orange-money.png'], ['Carte', 'paiement/carte.jpg']].map(([t, logo]) => (
                <li key={t} className="flex min-h-[34px] items-center gap-2 rounded-lg border border-white/15 bg-white/[.06] px-2.5"><img src={logo} alt="" className="h-5 w-5 rounded bg-white object-contain" />{t}</li>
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
