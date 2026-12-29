/* Espace atelier : éléments partagés par les 5 rubriques
   (icônes, pastilles, onglets, fenêtres, menus déroulants, pagination, formulaire non enregistré). */
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Icone } from './ui.jsx'
import { reduit } from './motion.js'
import { gardes } from './store.jsx'
import { STATUTS, ETATS_PAIEMENT, etatPaiement } from './data.js'

const P = {
  tableau: 'M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-4H4v4Zm10-13h6V4h-6v3Z',
  commandes: 'M7 3h10a1 1 0 0 1 1 1v17l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1Zm2 5h6M9 12h6',
  devis: 'M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7l-4-4Zm0 0v4h4M9 13h6M9 17h4',
  reglages: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 2h-5l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z',
  sortie: 'M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 16l-4-4 4-4M6 12h10',
  externe: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  alerte: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13.5v5m0 3.5h.01',
  crayon: 'M4 20h4L19 9l-4-4L4 16v4Zm11-15 4 4',
  oeil: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  cadenas: 'M6 11h12v9H6v-9Zm2 0V8a4 4 0 0 1 8 0v3',
  graphique: 'M4 20h16M7 20v-6m5 6V7m5 13v-9',
  boite: 'M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8Zm0 0 2-4h12l2 4M9 13.5l2 2 4-4',
  chevron: 'm6 9 6 6 6-6',
  liste: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  kanban: 'M4 4h5v15H4V4Zm5 0h6v9H9V4Zm6 0h5v12h-5V4Z',
  etiquette: 'M4 4h8l8.5 8.5-8 8L4 12V4Zm4.5 4.5h.01',
  horloge: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3.5 2',
  tendance: 'm3 17 6-6 4 4 8-8m-6 0h6v6',
}
export const IA = ({ nom, taille = 20, className = '' }) => (P[nom]
  ? <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={P[nom]} /></svg>
  : <Icone nom={nom} taille={taille} className={className} />)

/* ---------- Mise en forme ---------- */
const langue = () => (document.documentElement.lang === 'en' ? 'en-GB' : 'fr-FR')
export const dateCourte = (d) => new Date(d).toLocaleDateString(langue(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const dateEtape = (d) => { const x = new Date(d); return `${x.toLocaleDateString(langue(), { day: '2-digit', month: '2-digit' })} · ${x.toLocaleTimeString(langue(), { hour: '2-digit', minute: '2-digit' })}` }
export const telAffiche = (t = '') => String(t).replace(/\D/g, '').replace(/^221/, '').replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4')
export const waClient = (tel, texte) => `https://wa.me/221${String(tel).replace(/\D/g, '').replace(/^221/, '')}?text=${encodeURIComponent(texte)}`
export const heures = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` }

/* ---------- Pastilles ---------- */
// Couleurs douces pour les états : le vert plein est réservé aux boutons d'action
const TON_STATUT = ['bg-glace text-encre', 'bg-[#E3F5EA] text-valide', 'bg-ambre text-[#0E1621]', 'bg-citron text-olive', 'bg-[#E3F5EA] text-valide ring-1 ring-inset ring-valide/50', 'bg-pierre text-encre']
const TON_PAIEMENT = { 'a-verifier': 'bg-glace text-encre', acompte: 'bg-citron text-olive', paye: 'bg-[#E3F5EA] text-valide', impaye: 'bg-[#FBEBEB] text-alerte', rembourse: 'bg-pierre text-encre' }
export const Etat = ({ ton = 'bg-pierre text-encre', children }) => <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${ton}`}>{children}</span>
export const PastilleStatut = ({ s }) => <Etat ton={TON_STATUT[s]}>{STATUTS[s]}</Etat>
export const PastillePaiement = ({ c }) => <Etat ton={TON_PAIEMENT[etatPaiement(c)]}>{ETATS_PAIEMENT[etatPaiement(c)]}</Etat>
export const Puce = ({ hex, taille = 16 }) => <span className="inline-block flex-none rounded-full border border-black/15" style={{ width: taille, height: taille, background: hex }} aria-hidden="true" />

/* ---------- Structure d'écran ---------- */
export function EnTeteSection({ surtitre, titre, texte, retour, children }) {
  return (
    <div className="mb-6">
      {retour && <a href={retour[0]} className="mb-4 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-olive hover:underline"><Icone nom="retour" taille={18} /> {retour[1]}</a>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0"><p className="surtitre">{surtitre}</p><h1 className="mt-1 break-words text-3xl font-extrabold leading-tight md:text-4xl">{titre}</h1>{texte && <p className="mt-1.5 max-w-2xl text-gris">{texte}</p>}</div>
        {children && <div className="flex w-full flex-wrap gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{children}</div>}
      </div>
    </div>
  )
}
export function Onglets({ items, actif, etiquette }) {
  return (
    <nav aria-label={etiquette} className="mb-5 flex gap-6 overflow-x-auto border-b border-pierre [scrollbar-width:none]">
      {items.map(([id, t, lien]) => (
        <a key={id} href={lien} aria-current={actif === id ? 'page' : undefined} className={`-mb-px flex min-h-[44px] items-center whitespace-nowrap border-b-[3px] text-[15px] font-bold transition ${actif === id ? 'border-ambre text-encre' : 'border-transparent text-gris hover:text-encre'}`}>{t}</a>
      ))}
    </nav>
  )
}
/* Choix entre deux affichages d'une même page. items = [[id, libellé, lien, icône], …] */
export function Bascule({ items, actif, etiquette }) {
  return (
    <nav aria-label={etiquette} className="flex rounded-xl border border-[#C3CFDA] bg-pierre/50 p-1">
      {items.map(([id, t, lien, ic]) => (
        <a key={id} href={lien} aria-current={actif === id ? 'page' : undefined} className={`flex min-h-[40px] flex-auto items-center justify-center gap-2 rounded-lg px-2.5 text-sm leading-tight min-[360px]:whitespace-nowrap sm:px-3 font-bold transition-colors duration-200 ${actif === id ? 'bg-encre text-creme' : 'text-gris hover:text-encre'}`}><IA nom={ic} taille={17} className="flex-none" /><span>{t}</span></a>
      ))}
    </nav>
  )
}
export function Bloc({ titre, extra, children, className = '' }) {
  return (
    <section className={`carte p-5 sm:p-6 ${className}`}>
      {titre && <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold">{titre}</h2>{extra}</div>}
      {children}
    </section>
  )
}
export const Ligne = ({ t, fort = false, children }) => <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm"><dt className="flex-none text-gris">{t}</dt><dd className={`min-w-0 break-words text-right font-bold ${fort ? 'text-base font-extrabold' : ''}`}>{children}</dd></div>

export function Vide({ icone = 'commandes', titre, children, action, erreur = false }) {
  return (
    <div className="carte flex flex-col items-center px-5 py-10 text-center">
      <span className={`grid h-14 w-14 place-items-center rounded-full ${erreur ? 'bg-[#FBEBEB] text-alerte' : 'bg-pierre/60 text-gris'}`}><IA nom={icone} taille={24} /></span>
      <h2 className="mt-3 text-lg font-extrabold">{titre}</h2>
      {children && <p className="mt-1 max-w-lg text-sm text-gris">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
/* Blocs gris affichés le temps de la lecture des données */
export function Chargement({ texte }) {
  return (
    <div role="status">
      <p className="mb-3 text-sm font-semibold text-gris">{texte}</p>
      <ul className="space-y-3" aria-hidden="true">{[0, 1, 2, 3].map((i) => <li key={i} className="carte squelette space-y-3 p-5"><span className="block h-3 w-1/3 rounded-full bg-pierre" /><span className="block h-3 w-2/3 rounded-full bg-pierre" /><span className="block h-3 w-1/2 rounded-full bg-pierre" /></li>)}</ul>
    </div>
  )
}

/* Parcours daté : horizontal sur ordinateur, vertical sur téléphone. etapes = [[nom, date ou null], …] */
export function Parcours({ etapes, courante, refuse = false }) {
  return (
    <ol className="flex flex-col lg:grid lg:grid-cols-6">
      {etapes.map(([nom, date], i) => {
        const fait = i <= courante
        return (
          <li key={nom} aria-current={i === courante ? 'step' : undefined} className="relative flex gap-3 pb-5 last:pb-0 lg:block lg:pb-0 lg:pr-3">
            {i < etapes.length - 1 && <span aria-hidden="true" className={`absolute bottom-0 left-[13px] top-7 w-0.5 lg:bottom-auto lg:left-9 lg:right-2 lg:top-[13px] lg:h-0.5 lg:w-auto ${i < courante ? 'bg-valide/40' : 'bg-pierre'}`} />}
            <span className={`relative grid h-7 w-7 flex-none place-items-center rounded-full text-xs font-extrabold transition-colors duration-300 ${fait ? (refuse && i === courante ? 'bg-[#FBEBEB] text-alerte' : 'bg-[#E3F5EA] text-valide') : 'border border-pierre bg-creme text-gris'}`}>{fait ? <Icone nom={refuse && i === courante ? 'croix' : 'ok'} taille={15} /> : i + 1}</span>
            <span className="min-w-0 lg:mt-2 lg:block"><b className="block text-sm leading-tight">{nom}</b><span className="mt-0.5 block text-xs text-gris">{date ? dateEtape(date) : fait ? 'Date non notée' : 'Pas encore'}</span></span>
          </li>
        )
      })}
    </ol>
  )
}

export function Pagination({ page, pages, setPage }) {
  if (pages < 2) return null
  const rond = 'grid h-11 w-11 place-items-center rounded-full border border-[#C3CFDA] bg-white transition hover:border-encre disabled:cursor-not-allowed disabled:opacity-40'
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-4">
      <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Page précédente" className={rond}><Icone nom="retour" taille={18} /></button>
      <span className="text-sm font-bold" aria-live="polite">{`${page + 1} / ${pages}`}</span>
      <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="Page suivante" className={rond}><Icone nom="fleche" taille={18} /></button>
    </nav>
  )
}

/* ---------- Champs ---------- */
export function Champ({ label, aide, erreur, className = '', children }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="etiquette">{label}</label>
      {children(id)}
      {erreur ? <p role="alert" className="mt-1 text-xs font-bold text-alerte">{erreur}</p> : aide && <p className="mt-1 text-xs text-gris">{aide}</p>}
    </div>
  )
}
export function Interrupteur({ titre, aide, actif, changer, etat, avant }) {
  return (
    <button type="button" role="switch" aria-checked={actif} onClick={() => changer(!actif)} className="flex min-h-[44px] w-full items-center gap-3 rounded-lg text-left">
      {avant}
      <span className="min-w-0 flex-1"><b className="block text-sm">{titre}</b>{aide && <span className="block text-xs text-gris">{aide}</span>}</span>
      {etat && <span className="text-xs text-gris">{etat}</span>}
      <span aria-hidden="true" className={`relative h-6 w-11 flex-none rounded-full transition-colors duration-200 ${actif ? 'bg-valide' : 'bg-[#B9C5D0]'}`}><span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-[#FFFFFF] shadow transition-transform duration-200 ${actif ? 'translate-x-5' : ''}`} /></span>
    </button>
  )
}
export function MotDePasse({ id, valeur, changer, autoComplete = 'off' }) {
  const [voir, setVoir] = useState(false)
  return (
    <div className="relative">
      <input id={id} type={voir ? 'text' : 'password'} autoComplete={autoComplete} value={valeur} onChange={(e) => changer(e.target.value)} className="champ pr-12" />
      <button type="button" onClick={() => setVoir(!voir)} aria-pressed={voir} aria-label={voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-gris hover:text-encre"><IA nom="oeil" /></button>
    </div>
  )
}

/* Menu déroulant : liste animée, utilisable au clavier (flèches, Entrée, Échap) */
export function Menu({ id, valeur, options, changer, etiquette, className = '' }) {
  const [ouvert, setOuvert] = useState(false)
  const [vise, setVise] = useState(0)
  const boite = useRef(null), liste = useRef(null)
  const base = useId()
  const courant = Math.max(0, options.findIndex(([v]) => v === valeur))
  useEffect(() => {
    if (!ouvert) return
    const f = (e) => { if (!boite.current?.contains(e.target)) setOuvert(false) }
    document.addEventListener('mousedown', f)
    return () => document.removeEventListener('mousedown', f)
  }, [ouvert])
  useEffect(() => { if (ouvert) liste.current?.children[vise]?.scrollIntoView({ block: 'nearest' }) }, [ouvert, vise])
  const choisir = (i) => { changer(options[i][0]); setOuvert(false) }
  const touche = (e) => {
    if (e.key === 'Escape' && ouvert) { e.stopPropagation(); setOuvert(false) } else if (e.key === 'Tab') setOuvert(false)
    else if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      if (!ouvert) { setVise(courant); setOuvert(true) } else setVise((v) => (v + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    } else if (['Enter', ' '].includes(e.key) && ouvert) { e.preventDefault(); choisir(vise) }
  }
  return (
    <div ref={boite} className={`relative ${className}`}>
      <button id={id} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={ouvert} aria-controls={base} aria-label={etiquette} aria-activedescendant={ouvert ? `${base}-${vise}` : undefined} onKeyDown={touche} onClick={() => { setVise(courant); setOuvert(!ouvert) }} className="champ flex items-center justify-between gap-2 text-left">
        <span className="truncate">{options[courant]?.[1]}</span><IA nom="chevron" taille={18} className={`flex-none transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`} />
      </button>
      {ouvert && (
        <ul ref={liste} id={base} role="listbox" aria-label={etiquette} className="menu-descend absolute left-0 right-0 z-30 mt-1.5 max-h-72 min-w-[12rem] overflow-y-auto rounded-xl border border-[#C3CFDA] bg-white p-1.5 shadow-xl">
          {options.map(([v, t], i) => (
            <li key={v} id={`${base}-${i}`} role="option" aria-selected={i === courant} onMouseEnter={() => setVise(i)} onClick={() => choisir(i)} className={`flex min-h-[40px] cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-sm ${i === vise ? 'bg-pierre/60' : ''} ${i === courant ? 'font-extrabold' : 'font-semibold'}`}><span>{t}</span>{i === courant && <Icone nom="ok" taille={16} />}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* Bouton « … » et ses actions. actions = [[libellé, icône, fonction], …] ; clavier : flèches, Échap */
export function MenuActions({ etiquette, actions, className = '' }) {
  const [ouvert, setOuvert] = useState(false)
  const boite = useRef(null), bouton = useRef(null)
  useEffect(() => {
    if (!ouvert) return
    boite.current.querySelector('[role=menuitem]')?.focus()
    const f = (e) => { if (!boite.current?.contains(e.target)) setOuvert(false) }
    document.addEventListener('mousedown', f)
    return () => document.removeEventListener('mousedown', f)
  }, [ouvert])
  const touche = (e) => {
    if (!ouvert) return
    if (e.key === 'Escape') { e.stopPropagation(); setOuvert(false); bouton.current.focus() } else if (e.key === 'Tab') setOuvert(false)
    else if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      const l = [...boite.current.querySelectorAll('[role=menuitem]')]
      l[(l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus()
    }
  }
  return (
    <div ref={boite} onKeyDown={touche} className={`relative ${ouvert ? 'z-20' : 'z-[1]'} ${className}`}>
      <button ref={bouton} type="button" aria-haspopup="menu" aria-expanded={ouvert} aria-label={etiquette} onClick={() => setOuvert(!ouvert)} className="grid h-11 w-11 place-items-center rounded-full text-gris transition hover:bg-pierre hover:text-encre"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg></button>
      {ouvert && (
        <ul role="menu" aria-label={etiquette} className="menu-descend absolute right-0 top-full mt-1 w-60 rounded-xl border border-[#C3CFDA] bg-white p-1.5 shadow-xl">
          {actions.map(([t, ic, fn]) => (
            <li key={t} role="none"><button type="button" role="menuitem" tabIndex={-1} onClick={() => { setOuvert(false); bouton.current.focus(); fn() }} className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold hover:bg-pierre/60 focus:bg-pierre/60 focus:outline-none"><IA nom={ic} taille={18} className="flex-none text-gris" /><span>{t}</span></button></li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------- Fenêtres ---------- */
export function Fenetre({ titre, texte, fermer, children, actions, large = false }) {
  const [sort, setSort] = useState(false)
  const boite = useRef(null)
  const idTitre = useId()
  const partir = useCallback((suite) => { setSort(true); setTimeout(() => { fermer(); if (typeof suite === 'function') suite() }, reduit() ? 0 : 180) }, [fermer])
  useEffect(() => {
    const avant = document.activeElement
    boite.current?.focus()
    return () => avant?.focus?.()
  }, [])
  const touche = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); return partir() }
    if (e.key !== 'Tab') return
    const f = [...boite.current.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),textarea,select')]
    if (!f.length) return
    const [un, der] = [f[0], f[f.length - 1]]
    if (e.shiftKey && [un, boite.current].includes(document.activeElement)) { e.preventDefault(); der.focus() } else if (!e.shiftKey && document.activeElement === der) { e.preventDefault(); un.focus() }
  }
  return (
    <div className={`fenetre-fond fixed inset-0 z-[70] flex items-end justify-center bg-[#0B121B]/55 sm:items-center sm:p-4 ${sort ? 'fenetre-sort' : ''}`} onMouseDown={(e) => { if (e.target === e.currentTarget) partir() }}>
      <div ref={boite} role="dialog" aria-modal="true" aria-labelledby={idTitre} tabIndex={-1} onKeyDown={touche} className={`fenetre-boite max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-encre shadow-2xl !outline-none sm:rounded-2xl sm:p-6 ${large ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
        <div className="flex items-start justify-between gap-3">
          <h2 id={idTitre} className="text-xl font-extrabold leading-tight">{titre}</h2>
          <button type="button" onClick={() => partir()} aria-label="Fermer" className="grid h-10 w-10 flex-none place-items-center rounded-full bg-pierre/50 hover:bg-pierre"><Icone nom="croix" taille={18} /></button>
        </div>
        {texte && <p className="mt-2 text-[15px] text-gris">{texte}</p>}
        {children && <div className="mt-4">{typeof children === 'function' ? children(partir) : children}</div>}
        {actions && <div className="mt-5 flex flex-wrap justify-end gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{actions(partir)}</div>}
      </div>
    </div>
  )
}
export const BTN_ROUGE = 'btn bg-alerte text-white hover:bg-[#8F1E18] active:bg-[#74160F]'
export function Confirmation({ titre, texte, action, danger = false, annuler = 'Annuler', valider, fermer }) {
  return (
    <Fenetre titre={titre} texte={texte} fermer={fermer} actions={(partir) => (
      <><button type="button" onClick={() => partir()} className="btn-contour">{annuler}</button>
        <button type="button" onClick={() => partir(valider)} className={danger ? BTN_ROUGE : 'btn-primaire'}>{action}</button></>
    )} />
  )
}

/* Fichier reçu : aperçu quand l'image est enregistrée avec la commande, sinon explication */
export function FichierClient({ nom, apercu, client }) {
  const [vue, setVue] = useState(false)
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-pierre p-3.5">
      <div className="min-w-0 flex-1 basis-40"><p className="text-xs text-gris">Fichier du client</p><p className="break-all text-sm font-bold" data-sans-traduction>{nom}</p></div>
      <button type="button" onClick={() => setVue(true)} className="min-h-[40px] text-sm font-bold text-olive hover:underline">Aperçu</button>
      {apercu && <a href={apercu} download={nom} className="inline-flex min-h-[40px] items-center text-sm font-bold text-olive hover:underline">Télécharger</a>}
      {vue && (
        <Fenetre titre={apercu ? 'Aperçu du fichier' : 'Aperçu indisponible'} texte={apercu ? '' : 'Seul le nom de ce fichier est enregistré avec la demande. Demandez-le au client sur WhatsApp.'} fermer={() => setVue(false)}
          actions={client && !apercu ? () => <a href={client} target="_blank" rel="noreferrer" className="btn-primaire">Écrire sur WhatsApp</a> : null}>
          {apercu && <img src={apercu} alt={nom} className="mx-auto max-h-[55vh] rounded-xl bg-[#EEF3F7] object-contain p-3" />}
        </Fenetre>
      )}
    </div>
  )
}

/* ---------- Formulaire non enregistré ----------
   Tant que « modifie » est vrai, quitter l'écran (lien, bouton retour, fermeture de l'onglet) demande confirmation. */
export function useGarde(modifie) {
  const [cible, setCible] = useState(null)
  const actif = useRef(modifie)
  useEffect(() => { actif.current = modifie }, [modifie])
  useEffect(() => {
    const change = (e) => {
      if (!actif.current) return false
      history.pushState(null, '', e.oldURL)
      setCible(new URL(e.newURL).hash)
      return true
    }
    const ferme = (e) => { if (actif.current) e.preventDefault() }
    gardes.add(change)
    window.addEventListener('beforeunload', ferme)
    return () => { gardes.delete(change); window.removeEventListener('beforeunload', ferme) }
  }, [])
  const liberer = () => { actif.current = false }
  const fenetre = cible !== null && (
    <Confirmation titre="Quitter sans enregistrer ?" texte="Vos modifications ne sont pas enregistrées. Elles seront perdues si vous quittez cet écran." annuler="Continuer à modifier" action="Quitter sans enregistrer" danger
      fermer={() => setCible(null)} valider={() => { liberer(); window.location.hash = cible }} />
  )
  return { fenetre, liberer }
}
export const RappelModifie = ({ modifie }) => (modifie ? <p role="status" className="apparait-doux mb-4 flex items-center gap-2 rounded-xl bg-citron px-4 py-2.5 text-sm font-bold text-olive"><IA nom="alerte" taille={18} /> Modifications non enregistrées</p> : null)
