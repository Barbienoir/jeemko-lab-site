import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from './store.jsx'
import { cheminSuivi } from './data.js'

/* ======================================================================
   Notifications : cloche, compteur et panneau, côté client et côté atelier.
   Les événements sont créés par signaler() (commande, paiement, statut,
   devis) et synchronisés entre les onglets ouverts.
   ====================================================================== */

const CHEMINS = {
  cloche: 'M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Zm4 4a2 2 0 0 0 4 0',
  commande: 'M7 3h10a1 1 0 0 1 1 1v17l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1Zm2 5h6M9 12h6',
  paiement: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 0 13-4v4m1 6.5h.01',
  statut: 'M5 20h14M6 20V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15M9 8h6l-1 3h-4L9 8Zm3 3v3',
  livraison: 'M3 6h11v10H3V6Zm11 4h4l3 3v3h-7v-6ZM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  devis: 'M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7l-4-4Zm0 0v4h4M9 13h6M9 17h4',
  message: 'M4 5h16v11H9l-5 4V5Z',
  info: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z',
  coche: 'M5 12.5l4.5 4.5L19 7.5',
  avis: 'M12 3.4l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.8l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.4Z',
}
export const IconeNotif = ({ nom, taille = 20, className = '' }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={CHEMINS[nom] || CHEMINS.info} /></svg>
)
const TONS = {
  commande: 'bg-glace text-encre',
  paiement: 'bg-valide/15 text-valide',
  statut: 'bg-ambre/25 text-olive',
  livraison: 'bg-valide text-white',
  devis: 'bg-citron text-olive',
  message: 'bg-glace text-encre',
  info: 'bg-ambre text-[#0E1621]',
  avis: 'bg-ambre/25 text-olive',
}

const unJour = 864e5
export function ilYA(d) {
  const m = Math.round((Date.now() - new Date(d)) / 6e4)
  if (m < 1) return 'à l’instant'
  if (m < 60) return `il y a ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `il y a ${h} h`
  if (h < 48) return 'hier'
  if (h < 24 * 7) return `il y a ${Math.round(h / 24)} j`
  return new Date(d).toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short' })
}
export function jourDe(d) {
  const debut = new Date(); debut.setHours(0, 0, 0, 0)
  const t = new Date(d).getTime()
  if (t >= debut.getTime()) return 'Aujourd’hui'
  if (t >= debut.getTime() - unJour) return 'Hier'
  return 'Plus tôt'
}

/* Une ligne de notification */
export function LigneAlerte({ a, ouvrir, grand = false }) {
  return (
    <li>
      <button type="button" onClick={() => ouvrir(a)}
        className={`group flex w-full items-start gap-3 rounded-2xl text-left transition hover:bg-pierre/60 ${grand ? 'p-4' : 'px-3 py-3'} ${a.lu ? '' : 'bg-ambre/[0.08]'}`}>
        <span className={`grid ${grand ? 'h-11 w-11' : 'h-9 w-9'} flex-none place-items-center rounded-xl ${TONS[a.type] || TONS.info}`}><IconeNotif nom={a.type} taille={grand ? 20 : 18} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className={`text-sm ${a.lu ? 'font-bold' : 'font-extrabold'}`}>{a.titre}</span>
            <span className="flex flex-none items-center gap-1.5 pt-0.5 text-xs font-semibold text-gris">
              <span>{ilYA(a.date)}</span>
              {!a.lu && <span className="h-2 w-2 rounded-full bg-ambre" aria-label="Non lue" />}
            </span>
          </span>
          <span className={`mt-0.5 block text-sm text-gris ${grand ? '' : 'line-clamp-2'}`}>{a.texte}</span>
        </span>
      </button>
    </li>
  )
}

/* Panneau flottant (rendu à la racine pour rester lisible en clair comme en sombre) */
function Panneau({ ouvert, fermer, ancre, position, children, etiquette }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ouvert) return
    const clic = (e) => { if (!ref.current?.contains(e.target) && !ancre.current?.contains(e.target)) fermer() }
    const touche = (e) => { if (e.key === 'Escape') { fermer(); ancre.current?.focus() } }
    document.addEventListener('mousedown', clic); document.addEventListener('keydown', touche)
    return () => { document.removeEventListener('mousedown', clic); document.removeEventListener('keydown', touche) }
  }, [ouvert, fermer, ancre])
  if (!ouvert) return null
  return createPortal(
    <div ref={ref} role="dialog" aria-label={etiquette}
      className={`panneau-ouvre fixed z-[60] flex max-h-[min(640px,calc(100vh-5rem))] flex-col overflow-hidden rounded-3xl border border-pierre bg-creme text-encre shadow-[0_30px_80px_-20px_rgba(11,18,27,.55)] ${position}`}>
      {children}
    </div>,
    document.body,
  )
}

function useNouveautes(nonLues, derniere) {
  // Message bref quand une nouvelle notification arrive (par ex. depuis un autre onglet)
  const { notifier } = useApp()
  const avant = useRef(nonLues)
  useEffect(() => {
    if (nonLues > avant.current && derniere) notifier(derniere.titre)
    avant.current = nonLues
  }, [nonLues, derniere, notifier])
}

function EnTetePanneau({ nonLues, toutLire, fermer }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-pierre py-3.5 pl-5 pr-3">
      <div className="flex min-w-0 items-center gap-2">
        <h2 className="text-lg font-extrabold">Notifications</h2>
        {nonLues > 0 && <span className="rounded-full bg-ambre px-2 py-0.5 text-xs font-extrabold text-[#0E1621]">{nonLues}</span>}
      </div>
      <div className="flex flex-none items-center">
        {nonLues > 0 && <button type="button" onClick={toutLire} className="flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1.5 text-xs font-bold text-olive hover:bg-pierre"><IconeNotif nom="coche" taille={15} /> Tout marquer comme lu</button>}
        <button type="button" onClick={fermer} aria-label="Fermer" className="grid h-9 w-9 place-items-center rounded-full hover:bg-pierre">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Client */
export function ClocheClient() {
  const { alertesClient, marquerLues, utilisateur, aller } = useApp()
  const [ouvert, setOuvert] = useState(false)
  const ancre = useRef(null)
  const nonLues = alertesClient.filter((a) => !a.lu).length
  useNouveautes(nonLues, alertesClient[0])
  const fermer = () => setOuvert(false)
  const ouvrir = (a) => {
    marquerLues([a.id])
    if (a.chemin) { fermer(); aller(a.chemin) }
    else if (a.code) { fermer(); aller(utilisateur && utilisateur.tel === a.tel ? `detail/${a.code}` : cheminSuivi(a.code)) }
  }
  return (
    <>
      <button ref={ancre} type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} aria-haspopup="dialog"
        aria-label={nonLues ? `Notifications (${nonLues} non lues)` : 'Notifications'}
        className="relative grid h-11 w-10 place-items-center rounded-full hover:bg-pierre sm:w-11">
        <span key={nonLues} className={`block ${nonLues ? 'cloche-agite' : ''}`}><IconeNotif nom="cloche" taille={23} /></span>
        {nonLues > 0 && <span key={'b' + nonLues} className="badge-saut absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-alerte px-1 text-[11px] font-extrabold text-white">{nonLues > 9 ? '9+' : nonLues}</span>}
      </button>
      <Panneau ouvert={ouvert} fermer={fermer} ancre={ancre} etiquette="Notifications"
        position="inset-x-2 top-[110px] sm:inset-x-auto sm:right-4 sm:w-[400px] lg:right-[max(1rem,calc((100vw-80rem)/2+1rem))]">
        <EnTetePanneau nonLues={nonLues} toutLire={() => marquerLues(alertesClient.map((a) => a.id))} fermer={fermer} />
        {alertesClient.length ? (
          <ul className="flex-1 space-y-1 overflow-y-auto p-2">{alertesClient.slice(0, 30).map((a) => <LigneAlerte key={a.id} a={a} ouvrir={ouvrir} />)}</ul>
        ) : (
          <div className="grid flex-1 place-items-center p-8 text-center">
            <div><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-pierre text-gris"><IconeNotif nom="cloche" taille={26} /></span>
              <p className="mt-3 font-bold">Aucune notification</p><p className="mt-1 text-sm text-gris">Vos commandes et vos devis apparaîtront ici.</p></div>
          </div>
        )}
        <div className="border-t border-pierre px-5 py-3 text-sm text-gris">
          {utilisateur
            ? <a href="#/profil" onClick={fermer} className="font-bold text-encre underline-offset-2 hover:underline">Voir mes commandes</a>
            : <span><span>Suivi par téléphone, sur cet appareil.</span> <a href="#/connexion" onClick={fermer} className="font-bold text-encre underline">Se connecter</a></span>}
        </div>
      </Panneau>
    </>
  )
}

/* ---------------------------------------------------------------- Atelier */
export function ClocheAtelier({ apercu, sombre = true }) {
  const { alertesAtelier, marquerLues } = useApp()
  const [ouvert, setOuvert] = useState(false)
  const ancre = useRef(null)
  const nonLues = alertesAtelier.filter((a) => !a.lu).length
  useNouveautes(nonLues, alertesAtelier[0])
  const fermer = () => setOuvert(false)
  const ouvrir = (a) => { marquerLues([a.id]); if (a.lien) { fermer(); window.location.hash = '/' + a.lien } }
  return (
    <>
      <button ref={ancre} type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} aria-haspopup="dialog"
        aria-label={nonLues ? `Notifications (${nonLues} non lues)` : 'Notifications'}
        className={`relative grid h-10 w-10 flex-none place-items-center rounded-full ${sombre ? 'bg-white/10 hover:bg-white/20' : 'hover:bg-pierre'}`}>
        <span key={nonLues} className={`block ${nonLues ? 'cloche-agite' : ''}`}><IconeNotif nom="cloche" taille={21} /></span>
        {nonLues > 0 && <span key={'b' + nonLues} className="badge-saut absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-alerte px-1 text-[11px] font-extrabold text-white ring-2 ring-[#0E1621]">{nonLues > 9 ? '9+' : nonLues}</span>}
      </button>
      <Panneau ouvert={ouvert} fermer={fermer} ancre={ancre} etiquette="Notifications de l’atelier"
        position="inset-x-2 top-16 sm:inset-x-auto sm:right-4 sm:w-[420px] lg:left-[276px] lg:right-auto lg:top-5">
        <EnTetePanneau nonLues={nonLues} toutLire={() => marquerLues(alertesAtelier.map((a) => a.id))} fermer={fermer} />
        <div className="border-b border-pierre px-4 py-3">
          <p className="mb-2 px-1 text-xs font-extrabold uppercase tracking-[0.14em] text-gris">Aperçu global</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {apercu.map(([n, t, lien, ton]) => (
              <a key={t} href={`#/${lien}`} onClick={fermer} className="rounded-2xl border border-pierre bg-white/60 px-3 py-2.5 transition hover:border-encre/30">
                <span className={`block font-titre text-2xl font-extrabold leading-none ${n > 0 ? ton : 'text-gris'}`}>{n}</span>
                <span className="mt-1 block text-xs font-bold leading-tight text-gris">{t}</span>
              </a>
            ))}
          </div>
        </div>
        {alertesAtelier.length
          ? <ul className="flex-1 space-y-1 overflow-y-auto p-2">{alertesAtelier.slice(0, 8).map((a) => <LigneAlerte key={a.id} a={a} ouvrir={ouvrir} />)}</ul>
          : <p className="p-8 text-center text-sm text-gris">Aucune notification.</p>}
        <a href="#/admin/notifications" onClick={fermer} className="border-t border-pierre px-5 py-3.5 text-center text-sm font-extrabold hover:bg-pierre/60">Voir toutes les notifications</a>
      </Panneau>
    </>
  )
}
