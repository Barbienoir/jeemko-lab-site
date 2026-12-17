import { useMemo, useState } from 'react'
import { useApp } from './store.jsx'
import { Preferences } from './layout.jsx'
import { Icone, Visuel } from './ui.jsx'
import { ClocheAtelier, LigneAlerte, IconeNotif, jourDe } from './notifications.jsx'
import { CarteAvis } from './avis.jsx'
import { AtelierPacks, AtelierFichiers, AtelierCreations } from './atelier.jsx'
import {
  TOUS_PRODUITS, CATEGORIES, COULEURS, ZONES, TAUX, LIMITES, ADMIN, STATUTS, STATUTS_DETAIL,
  fcfa, prixDepart, devis, stockDe, origine, lienSuivi,
} from './data.js'

/* ======================================================================
   Espace atelier : connexion, tableau de bord, commandes, production,
   filaments, catalogue, devis et réglages. Données enregistrées sur l'appareil.
   ====================================================================== */

const P = {
  tableau: 'M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-4H4v4Zm10-13h6V4h-6v3Z',
  commandes: 'M7 3h10a1 1 0 0 1 1 1v17l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1Zm2 5h6M9 12h6',
  production: 'M5 20h14M6 20V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15M9 8h6l-1 3h-4L9 8Zm3 3v3M9 17h6',
  bobine: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0-12v6',
  devis: 'M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7l-4-4Zm0 0v4h4M9 13h6M9 17h4',
  reglages: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 2h-5l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z',
  sortie: 'M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 16l-4-4 4-4M6 12h10',
  telecharger: 'M12 4v11m0 0-4-4m4 4 4-4M5 20h14',
  externe: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  alerte: 'M12 4 2.5 20h19L12 4Zm0 6v4m0 3h.01',
  crayon: 'M4 20h4L19 9l-4-4L4 16v4Zm11-15 4 4',
  oeil: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  cadenas: 'M6 11h12v9H6v-9Zm2 0V8a4 4 0 0 1 8 0v3',
}
const IA = ({ nom, taille = 20, className = '' }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={P[nom]} /></svg>
)

const SECTIONS = [
  ['tableau', 'Tableau de bord', 'tableau'],
  ['notifications', 'Notifications', 'cloche'],
  ['commandes', 'Commandes', 'commandes'],
  ['production', 'Production', 'production'],
  ['filaments', 'Filaments PLA+', 'bobine'],
  ['catalogue', 'Catalogue', 'cube'],
  ['fichiers', 'Fichiers STL', 'devis'],
  ['packs', 'Packs', 'commandes'],
  ['creations', 'Créations clients', 'etoile'],
  ['devis', 'Devis', 'devis'],
  ['avis', 'Avis clients', 'etoile'],
  ['reglages', 'Réglages', 'reglages'],
]
const TON_STATUT = ['bg-pierre text-encre', 'bg-glace text-encre', 'bg-ambre text-[#0E1621]', 'bg-citron text-olive', 'bg-valide text-white']
const ACTION_STATUT = ['Vérifier', 'Lancer', 'Suivre', 'Contrôler', 'Voir']
const FORMES = ['etiquette', 'support', 'aimant', 'marque', 'clip', 'bagage', 'laptop', 'serpent', 'chiffre', 'arche', 'topper']
const DELAIS = ['24 h', '48 h', '72 h']

const dateCourte = (d) => new Date(d).toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const telAffiche = (t = '') => t.replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4')
const waClient = (tel, texte) => `https://wa.me/221${String(tel).replace(/\D/g, '').replace(/^221/, '')}?text=${encodeURIComponent(texte)}`
const dureeCommande = (c) => c.lignes.reduce((s, l) => s + (l.h || 0) * l.qte, 0)
const grammesCommande = (c) => c.lignes.reduce((s, l) => s + (l.g || 0) * l.qte, 0)
const heures = (h) => { const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` }
const progression = (c) => (c.debut ? Math.min(0.99, Math.max(0.02, (Date.now() - new Date(c.debut)) / (dureeCommande(c) * 3600e3 || 1))) : 0)
const couleurId = (nom) => COULEURS.find((x) => x.nom === nom)?.id

function PastilleStatut({ s }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${TON_STATUT[s]}`}>{STATUTS[s]}</span>
}
function Puce({ hex, taille = 16 }) {
  return <span className="inline-block flex-none rounded-full border border-black/15" style={{ width: taille, height: taille, background: hex }} aria-hidden="true" />
}
function EnTeteSection({ surtitre, titre, texte, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0"><p className="surtitre">{surtitre}</p><h1 className="mt-1 text-3xl font-extrabold leading-tight md:text-4xl">{titre}</h1>{texte && <p className="mt-1.5 max-w-2xl text-gris">{texte}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}
function Vide({ children }) {
  return <p className="rounded-2xl border border-dashed border-pierre p-6 text-center text-gris">{children}</p>
}

/* Changement de statut commun : déduit le filament au lancement de l'impression */
const TITRE_STATUT = ['Commande reçue', 'Commande validée', 'Fabrication lancée', 'Commande prête', 'Commande livrée']
function useActions() {
  const { setCommandes, majConfig, notifier, signaler, config } = useApp()
  const changerStatut = (c, s, extra = {}) => {
    const lancer = s >= 2 && !c.stockDeduit
    const avis = []
    if (s !== c.statut) avis.push({ pour: 'client', tel: c.tel, type: s === 4 ? 'livraison' : 'statut', titre: TITRE_STATUT[s], texte: `${c.code} : ${STATUTS_DETAIL[s]}`, code: c.code })
    if (lancer) {
      // Alerte atelier quand une couleur passe sous le seuil ou s'épuise
      const conso = {}
      c.lignes.forEach((l) => { const id = couleurId(l.couleur); if (id) conso[id] = (conso[id] || 0) + (l.g || 0) * l.qte })
      Object.entries(conso).forEach(([id, g]) => {
        const st = stockDe(config, id), apres = Math.max(0, Math.round(st.g - g))
        const nom = COULEURS.find((x) => x.id === id)?.nom || id
        if (apres <= 0 && st.g > 0) avis.push({ pour: 'atelier', type: 'stock', titre: 'Couleur épuisée', texte: `${nom} : 0 g restants`, lien: 'admin/filaments' })
        else if (apres <= st.seuil && st.g > st.seuil) avis.push({ pour: 'atelier', type: 'stock', titre: 'Stock bas', texte: `${nom} : ${apres} g restants`, lien: 'admin/filaments' })
      })
      majConfig((conf) => {
        const stock = { ...(conf.stock || {}) }
        c.lignes.forEach((l) => {
          const id = couleurId(l.couleur)
          if (!id) return
          const st = stockDe(conf, id)
          stock[id] = { ...(stock[id] || {}), g: Math.max(0, Math.round(st.g - (l.g || 0) * l.qte)) }
        })
        return { ...conf, stock }
      })
    }
    setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, statut: s, ...(lancer ? { stockDeduit: true } : {}), ...(s === 2 && !x.debut ? { debut: new Date().toISOString() } : {}), ...extra } : x)))
    if (avis.length) signaler(...avis)
    notifier(`${c.code} : ${STATUTS[s]}`)
  }
  return { changerStatut }
}

/* ---------------------------------------------------------------- Connexion */
function ConnexionAtelier() {
  const { setAtelier } = useApp()
  const [f, setF] = useState({ id: '', mdp: '' })
  const [voir, setVoir] = useState(false)
  const [err, setErr] = useState('')
  const entrer = (e) => {
    e.preventDefault()
    if (f.id.trim().toLowerCase() === ADMIN.identifiant.toLowerCase() && f.mdp === ADMIN.motDePasse) { setAtelier(true); setErr(''); window.location.hash = '/admin' }
    else setErr('Identifiant ou mot de passe incorrect.')
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="nuit relative hidden flex-col justify-between overflow-hidden p-12 text-creme lg:flex">
        <img src="logo-dark.svg" alt="Jeemko Lab" className="h-14 w-auto self-start" />
        <div>
          <p className="surtitre !text-ambre">Atelier 3D · Dakar</p>
          <h1 className="mt-3 max-w-md text-5xl font-extrabold leading-[1.05]">Espace d’administration et de production 3D</h1>
          <p className="mt-4 max-w-md text-[#C3CEDA]">Commandes, file d’impression, filaments, catalogue, devis et réglages : tout l’atelier au même endroit.</p>
        </div>
        <p className="text-sm text-[#C3CEDA]">© 2026 Jeemko Lab · Atelier d’impression 3D PLA+ à Dakar</p>
        <div className="pointer-events-none absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-ambre/25 blur-3xl" aria-hidden="true" />
      </div>
      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-3 p-4 sm:p-6">
          <a href="#/" className="inline-flex items-center gap-1.5 text-sm font-bold text-gris hover:text-encre"><Icone nom="retour" taille={18} /> Retour au site</a>
          <div className="rounded-full bg-encre p-1 text-creme"><Preferences /></div>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12">
          <form onSubmit={entrer} className="carte w-full max-w-md p-6 sm:p-8" noValidate>
            <img src="logo-mark.svg" alt="" className="h-14 w-14" />
            <p className="surtitre mt-5">Admin</p>
            <h2 className="mt-1 text-3xl font-extrabold">Connexion atelier</h2>
            <p className="mt-1 text-gris">Réservé à l’équipe Jeemko Lab.</p>
            <div className="mt-6 space-y-4">
              <div><label htmlFor="a-id" className="etiquette">Identifiant atelier</label><input id="a-id" autoComplete="username" value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })} className="champ" /></div>
              <div><label htmlFor="a-mdp" className="etiquette">Mot de passe</label>
                <div className="relative"><input id="a-mdp" type={voir ? 'text' : 'password'} autoComplete="current-password" value={f.mdp} onChange={(e) => setF({ ...f, mdp: e.target.value })} className="champ pr-12" />
                  <button type="button" onClick={() => setVoir(!voir)} aria-label={voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-gris hover:text-encre"><IA nom="oeil" /></button></div>
              </div>
            </div>
            {err && <p role="alert" className="mt-4 rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm font-semibold text-alerte">{err}</p>}
            <button type="submit" className="btn-primaire mt-6 w-full"><IA nom="cadenas" taille={18} /> Accéder au tableau de bord</button>
            <p className="mt-4 rounded-xl bg-citron/70 p-3 text-sm text-encre"><b>Prototype :</b> <span>identifiant</span> <code className="font-bold">{ADMIN.identifiant}</code>, mot de passe <code className="font-bold">{ADMIN.motDePasse}</code>.</p>
          </form>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Coquille */
function Navigation({ section, compteurs, fermer }) {
  return (
    <ul className="space-y-1">
      {SECTIONS.map(([id, t, ic]) => {
        const actif = section === id
        return (
          <li key={id}>
            <a href={`#/admin/${id}`} onClick={fermer} aria-current={actif ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition ${actif ? 'bg-ambre text-[#0E1621] shadow-lueur' : 'text-[#C3CEDA] hover:bg-white/10 hover:text-creme'}`}>
              {ic === 'cube' || ic === 'etoile' ? <Icone nom={ic} taille={20} /> : ic === 'cloche' ? <IconeNotif nom="cloche" /> : <IA nom={ic} />}
              <span className="flex-1">{t}</span>
              {compteurs[id] > 0 && <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-extrabold ${actif ? 'bg-[#0E1621] text-ambre' : 'bg-white/15 text-creme'}`}>{compteurs[id]}</span>}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/* Aperçu global de l'atelier, partagé par la cloche et la page Notifications */
function useApercu() {
  const { commandes, devis, config } = useApp()
  const alertes = COULEURS.filter((c) => { const s = stockDe(config, c.id); return s.epuise || s.g <= s.seuil }).length
  return [
    [commandes.filter((c) => c.statut === 0).length, 'Commandes à vérifier', 'admin/commandes', 'text-encre'],
    [commandes.filter((c) => c.statut >= 1 && c.statut <= 3).length, 'En production', 'admin/production', 'text-olive'],
    [devis.filter((d) => d.statut === 'Reçue').length, 'Devis à traiter', 'admin/devis', 'text-encre'],
    [alertes, 'Alertes stock', 'admin/filaments', 'text-alerte'],
  ]
}

function Coquille({ section, children }) {
  const { commandes, devis, avis, setAtelier, config, alertesAtelier } = useApp()
  const [menu, setMenu] = useState(false)
  const apercu = useApercu()
  const alertes = COULEURS.filter((c) => { const s = stockDe(config, c.id); return s.epuise || s.g <= s.seuil }).length
  const compteurs = {
    notifications: alertesAtelier.filter((a) => !a.lu).length,
    commandes: commandes.filter((c) => c.statut === 0).length,
    production: commandes.filter((c) => c.statut === 1 || c.statut === 2).length,
    filaments: alertes,
    devis: devis.filter((d) => d.statut === 'Reçue').length,
    fichiers: commandes.reduce((n, c) => n + c.lignes.filter((l) => /\.stl$/i.test(l.fichier || '') && !l.verif).length, 0),
    avis: avis.filter((a) => a.statut === 'attente').length,
  }
  const sortir = () => { setAtelier(false); window.location.hash = '/admin' }
  const titre = SECTIONS.find(([id]) => id === section)?.[1]
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      {/* Menu latéral (ordinateur) */}
      <aside className="nuit sticky top-0 hidden h-screen flex-col gap-6 overflow-y-auto p-5 text-creme lg:flex">
        <div className="flex items-center justify-between gap-3"><a href="#/admin" className="block"><img src="logo-dark.svg" alt="Jeemko Lab" className="h-11 w-auto" /></a><ClocheAtelier apercu={apercu} /></div>
        <p className="-mt-3 text-xs font-extrabold uppercase tracking-[0.18em] text-ambre">Espace atelier</p>
        <nav aria-label="Espace atelier"><Navigation section={section} compteurs={compteurs} /></nav>
        <div className="mt-auto space-y-3 border-t border-white/10 pt-5">
          <Preferences />
          <a href="#/" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#C3CEDA] hover:bg-white/10 hover:text-creme"><IA nom="externe" taille={18} /> Voir le site public</a>
          <button type="button" onClick={sortir} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#C3CEDA] hover:bg-white/10 hover:text-creme"><IA nom="sortie" taille={18} /> Se déconnecter</button>
        </div>
      </aside>

      {/* Barre du haut (mobile et tablette) */}
      <header className="nuit sticky top-0 z-40 text-creme lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <a href="#/admin" className="flex-none"><img src="logo-dark.svg" alt="Jeemko Lab" className="h-8 w-auto" /></a>
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-[#C3CEDA]">{titre}</span>
          <span className="hidden sm:block"><Preferences /></span>
          <ClocheAtelier apercu={apercu} />
          <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><Icone nom={menu ? 'croix' : 'menu'} /></button>
        </div>
        <nav aria-label="Sections" className="flex gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
          {SECTIONS.map(([id, t]) => (
            <a key={id} href={`#/admin/${id}`} aria-current={section === id ? 'page' : undefined} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-bold ${section === id ? 'bg-ambre text-[#0E1621]' : 'bg-white/10 text-[#DCE5EE]'}`}>
              {t}{compteurs[id] > 0 && <span className="ml-1.5 opacity-80">{compteurs[id]}</span>}
            </a>
          ))}
        </nav>
        {menu && (
          <div className="border-t border-white/10 px-4 py-4">
            <Navigation section={section} compteurs={compteurs} fermer={() => setMenu(false)} />
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
              <span className="px-3 py-2 sm:hidden"><Preferences /></span>
              <a href="#/" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#C3CEDA] hover:bg-white/10"><IA nom="externe" taille={18} /> Voir le site public</a>
              <button type="button" onClick={sortir} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#C3CEDA] hover:bg-white/10"><IA nom="sortie" taille={18} /> Se déconnecter</button>
            </div>
          </div>
        )}
      </header>

      <main id="contenu" className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  )
}

/* ---------------------------------------------------------------- Tableau de bord */
function JaugePilote({ livrees, encours, objectif }) {
  const r = 54, C = 2 * Math.PI * r
  const part = Math.min(1, livrees / objectif)
  const partEnCours = Math.min(1 - part, encours / objectif)
  return (
    <div className="carte flex flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div><p className="surtitre">Phase pilote</p><h2 className="mt-1 text-xl font-extrabold">{`Les ${objectif} premières commandes`}</h2></div>
        <span className="whitespace-nowrap rounded-full bg-citron px-2.5 py-1 text-xs font-extrabold text-olive">{Math.round(part * 100)} %</span>
      </div>
      <div className="mt-4 flex flex-1 flex-col items-center gap-5 sm:flex-row">
        <div className="relative h-40 w-40 flex-none" role="meter" aria-valuemin={0} aria-valuemax={objectif} aria-valuenow={livrees} aria-label="Commandes pilotes livrées">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
            <circle cx="70" cy="70" r={r} fill="none" stroke="rgb(var(--pierre))" strokeWidth="14" />
            <circle cx="70" cy="70" r={r} fill="none" stroke="#F4BD3F" strokeOpacity=".45" strokeWidth="14" strokeDasharray={`${C * (part + partEnCours)} ${C}`} strokeLinecap="round" />
            <circle cx="70" cy="70" r={r} fill="none" stroke="#1F7A4D" strokeWidth="14" strokeDasharray={`${C * part} ${C}`} strokeLinecap="round" className="transition-all duration-700" />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div><p className="font-titre text-4xl font-extrabold leading-none">{livrees}<span className="text-xl text-gris">/{objectif}</span></p><p className="mt-1 text-xs font-bold text-gris">livrées</p></div>
          </div>
        </div>
        <div className="w-full min-w-0 flex-1">
          <ol className="grid grid-cols-5 gap-2" aria-label="Avancement des commandes pilotes">
            {Array.from({ length: objectif }).map((_, i) => (
              <li key={i} className={`grid h-9 place-items-center rounded-xl text-xs font-extrabold ${i < livrees ? 'bg-valide text-white' : i < livrees + encours ? 'bg-ambre text-[#0E1621]' : 'bg-pierre/70 text-gris'}`}>{i < livrees ? <Icone nom="ok" taille={16} /> : i + 1}</li>
            ))}
          </ol>
          <ul className="mt-4 space-y-1.5 text-sm">
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-valide" aria-hidden="true" /> <b>{livrees}</b> <span>livrées</span></li>
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-ambre" aria-hidden="true" /> <b>{Math.min(encours, Math.max(0, objectif - livrees))}</b> <span>en cours</span></li>
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-pierre" aria-hidden="true" /> <b>{Math.max(0, objectif - livrees - encours)}</b> <span>à venir</span></li>
          </ul>
        </div>
      </div>
    </div>
  )
}

function Tableau() {
  const { commandes, devis, config } = useApp()
  const actives = commandes.filter((c) => c.statut < 4)
  const livrees = commandes.filter((c) => c.statut === 4).length
  const encaisse = commandes.reduce((s, x) => s + x.acompte + (x.statut === 4 ? x.total - x.acompte : 0), 0)
  const aEncaisser = actives.reduce((s, x) => s + (x.total - x.acompte), 0)
  const bas = COULEURS.map((c) => ({ c, s: stockDe(config, c.id) })).filter(({ s }) => s.epuise || s.g <= s.seuil)
  const prioritaires = [...actives].sort((a, b) => (a.date > b.date ? 1 : -1)).slice(0, 4)
  const enImpression = commandes.filter((c) => c.statut === 2)
  const devisRecus = devis.filter((d) => d.statut === 'Reçue')
  const kpis = [
    ['À vérifier', commandes.filter((c) => c.statut === 0).length, 'Fichiers et personnalisations', 'commandes', '#/admin/commandes?statut=0'],
    ['À imprimer', commandes.filter((c) => c.statut === 1 || c.statut === 2).length, 'Délai 24 à 72 h', 'production', '#/admin/production'],
    ['Encaissé', fcfa(encaisse), `${fcfa(aEncaisser)} à la livraison`, 'devis', '#/admin/commandes'],
    ['Alertes stock', bas.length, bas.length ? bas.map(({ c }) => c.nom).join(', ') : 'Tout est en stock', 'bobine', '#/admin/filaments'],
  ]
  return (
    <>
      <EnTeteSection surtitre="Atelier Dakar" titre="Tableau de bord" texte="La charge d’impression et les commandes du jour.">
        <a href="#/admin/commandes" className="btn-primaire !min-h-[42px] text-sm"><IA nom="commandes" taille={18} /> Voir les commandes</a>
      </EnTeteSection>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([t, v, sous, ic, lien]) => (
          <a key={t} href={lien} className="carte group flex flex-col gap-2 p-4 transition hover:-translate-y-0.5 sm:p-5">
            <span className="flex items-center justify-between gap-2"><span className="text-sm font-bold text-gris">{t}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-citron text-olive">{ic === 'cube' ? <Icone nom="cube" taille={18} /> : <IA nom={ic} taille={18} />}</span></span>
            <span className="font-titre text-2xl font-extrabold leading-none sm:text-3xl">{v}</span>
            <span className="truncate text-xs font-semibold text-gris">{sous}</span>
          </a>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <JaugePilote livrees={livrees} encours={actives.length} objectif={LIMITES.objectifPilote} />
        <section className="carte p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-extrabold">Imprimantes</h2><a href="#/admin/production" className="text-sm font-bold text-olive underline">File de production</a></div>
          <ul className="mt-4 space-y-3">
            {Array.from({ length: LIMITES.imprimantes || 2 }).map((_, i) => {
              const c = enImpression.find((x) => (x.imprimante || 1) === i + 1)
              const pr = c ? progression(c) : 0
              return (
                <li key={i} className="rounded-2xl bg-creme p-3.5">
                  <div className="flex items-center justify-between gap-2 text-sm"><b className="flex items-center gap-2"><IA nom="production" taille={18} /> <span>{`Imprimante #${i + 1}`}</span></b>{c ? <span className="font-bold text-olive">{Math.round(pr * 100)} %</span> : <span className="font-semibold text-gris">Libre</span>}</div>
                  {c ? <>
                    <p className="mt-1 truncate text-sm text-gris"><a href={`#/admin/commandes?code=${c.code}`} className="font-bold text-encre underline-offset-2 hover:underline">{c.code}</a> · {c.lignes[0].nom}</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-pierre"><div className="h-full rounded-full bg-ambre" style={{ width: `${pr * 100}%` }} /></div>
                  </> : <p className="mt-1 text-sm text-gris">Prête pour la prochaine commande.</p>}
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section className="carte overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-pierre p-5"><h2 className="text-xl font-extrabold">Commandes prioritaires</h2><a href="#/admin/commandes" className="text-sm font-bold text-olive underline">Tout voir</a></div>
          {prioritaires.length ? (
            <ul className="divide-y divide-pierre">
              {prioritaires.map((c) => (
                <li key={c.code} className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2"><b>{c.code}</b><PastilleStatut s={c.statut} /></p>
                    <p className="mt-0.5 truncate text-sm text-gris">{c.nom} · {c.lignes.map((l) => l.nom).join(' + ')}</p>
                  </div>
                  <span className="whitespace-nowrap text-sm font-extrabold">{fcfa(c.total)}</span>
                  <a href={`#/admin/commandes?code=${c.code}`} className="btn-contour !min-h-[38px] !px-3 text-sm">{ACTION_STATUT[c.statut]}</a>
                </li>
              ))}
            </ul>
          ) : <div className="p-5"><Vide>Aucune commande en cours.</Vide></div>}
        </section>
        <section className="space-y-4">
          <div className={`carte p-5 ${bas.length ? 'border-l-4 !border-l-alerte' : ''}`}>
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><IA nom="alerte" className={bas.length ? 'text-alerte' : 'text-valide'} /> Filaments</h2>
            {bas.length ? <ul className="mt-2 space-y-1.5 text-sm">{bas.map(({ c, s }) => (<li key={c.id} className="flex items-center gap-2"><Puce hex={c.hex} /><b>{c.nom}</b><span className="text-gris">{s.epuise ? 'Épuisé' : `${s.g} g`}</span></li>))}</ul> : <p className="mt-2 text-sm text-gris">Tout est en stock.</p>}
            <a href="#/admin/filaments" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-olive underline">Gérer le stock PLA+</a>
          </div>
          <div className="carte p-5">
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><IA nom="devis" /> Devis à traiter</h2>
            <p className="mt-2 text-sm text-gris">{devisRecus.length ? devisRecus.map((d) => (d.type === 'lot' ? `${d.quantite} × ${d.objet}` : d.usage)).join(' · ') : 'Aucune nouvelle demande.'}</p>
            <a href="#/admin/devis" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-olive underline">Traiter les devis</a>
          </div>
        </section>
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- Commandes */
function Commandes() {
  const { commandes, route } = useApp()
  const code = route.query.get('code')
  const [statut, setStatut] = useState(route.query.get('statut') ?? 'tous')
  const [paiement, setPaiement] = useState('tous')
  const [q, setQ] = useState('')
  const paiements = [...new Set(commandes.map((c) => c.paiement || 'Wave'))]
  const liste = useMemo(() => commandes.filter((c) => (statut === 'tous' || c.statut === +statut) && (paiement === 'tous' || (c.paiement || 'Wave') === paiement)
    && (!q || `${c.code} ${c.nom} ${c.tel} ${c.lignes.map((l) => l.nom).join(' ')}`.toLowerCase().includes(q.toLowerCase()))), [commandes, statut, paiement, q])
  const c = code && commandes.find((x) => x.code === code)
  if (c) return <DetailCommande c={c} />
  return (
    <>
      <EnTeteSection surtitre="Commandes" titre="Gestion des commandes" texte="Filtrez par statut de fabrication ou par moyen de paiement." />
      <div className="carte mb-4 grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div className="relative"><label htmlFor="q-cmd" className="sr-only">Rechercher une commande</label><Icone nom="recherche" taille={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gris" /><input id="q-cmd" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Code, client, téléphone, objet" className="champ !min-h-[44px] pl-10" /></div>
        <div><label htmlFor="f-statut" className="sr-only">Statut</label><select id="f-statut" value={statut} onChange={(e) => setStatut(e.target.value)} className="champ !min-h-[44px]"><option value="tous">Tous les statuts</option>{STATUTS.map((s, i) => <option key={s} value={i}>{s}</option>)}</select></div>
        <div><label htmlFor="f-paie" className="sr-only">Paiement</label><select id="f-paie" value={paiement} onChange={(e) => setPaiement(e.target.value)} className="champ !min-h-[44px]"><option value="tous">Tous les paiements</option>{paiements.map((p) => <option key={p}>{p}</option>)}</select></div>
      </div>
      <p className="mb-3 text-sm font-semibold text-gris"><span>{liste.length}</span> <span>commande(s)</span></p>
      {liste.length ? (
        <ul className="space-y-3">
          {liste.map((x) => (
            <li key={x.code}>
              <a href={`#/admin/commandes?code=${x.code}`} className="carte grid gap-3 p-4 transition hover:-translate-y-0.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2"><b className="text-lg">{x.code}</b><PastilleStatut s={x.statut} /><span className="rounded-full border border-pierre px-2.5 py-0.5 text-xs font-bold">{x.paiement || 'Wave'}</span>{x.lignes.some((l) => l.fichier) && <span className="rounded-full bg-glace px-2.5 py-0.5 text-xs font-bold">Fichier client</span>}</p>
                  <p className="mt-1 text-sm"><b>{x.nom}</b> <span className="text-gris">· +221 {telAffiche(x.tel)} · {x.zone}</span></p>
                  <p className="mt-0.5 truncate text-sm text-gris">{x.lignes.map((l) => `${l.qte} × ${l.nom}`).join(' + ')}</p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                  <span className="font-extrabold">{fcfa(x.total)}</span>
                  <span className="text-xs font-semibold text-gris">{dateCourte(x.date)}</span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      ) : <Vide>Aucune commande ne correspond à ces filtres.</Vide>}
    </>
  )
}

function ficheTechnique(c) {
  const l = [
    `JEEMKO LAB · FICHE TECHNIQUE ${c.code}`, `Date : ${new Date(c.date).toLocaleString('fr-FR')}`, `Statut : ${STATUTS[c.statut]}`, '',
    `Client : ${c.nom} · +221 ${telAffiche(c.tel)}`, `Livraison : ${c.zone}${c.adresse ? ' · ' + c.adresse : ''}`, `Paiement : ${c.paiement || 'Wave'} · acompte ${fcfa(c.acompte)} · solde ${fcfa(c.total - c.acompte)}`, '',
    'OBJETS', ...c.lignes.map((x, i) => `${i + 1}. ${x.qte} × ${x.nom} · PLA+ ${x.couleur}${x.details ? ' · ' + x.details : ''}${x.fichier ? ' · fichier ' + x.fichier : ''}${x.g ? ` · ≈ ${Math.round(x.g * x.qte)} g · ${heures((x.h || 0) * x.qte)}` : ''}`),
    '', `Total matière : ≈ ${Math.round(grammesCommande(c))} g · temps d’impression ≈ ${heures(dureeCommande(c))}`,
    `Réglages : PLA+ · couches 0,2 mm · buse 210 °C · plateau ${LIMITES.plateau}`, c.note ? `Note atelier : ${c.note}` : '',
  ].join('\n')
  const url = URL.createObjectURL(new Blob([l], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = `fiche-${c.code}.txt`; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function DetailCommande({ c }) {
  const { setCommandes, notifier } = useApp()
  const { changerStatut } = useActions()
  const [choix, setChoix] = useState(c.statut)
  const [note, setNote] = useState(c.note || '')
  const message = `Bonjour ${c.nom.split(' ')[0]}, votre commande Jeemko Lab ${c.code} : ${STATUTS[choix]}. ${STATUTS_DETAIL[choix]}\nVotre suivi : ${lienSuivi(c.code)}`
  return (
    <>
      <a href="#/admin/commandes" className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-gris hover:text-encre"><Icone nom="retour" taille={18} /> Retour aux commandes</a>
      <EnTeteSection surtitre={dateCourte(c.date)} titre={`Commande ${c.code}`}>
        <button type="button" onClick={() => ficheTechnique(c)} className="btn-contour !min-h-[42px] text-sm"><IA nom="telecharger" taille={18} /> Fiche technique</button>
        <a href={waClient(c.tel, message)} target="_blank" rel="noreferrer" className="btn !min-h-[42px] bg-[#25D366] text-sm text-[#0E1621] hover:bg-[#1ebe5a]"><Icone nom="bulle" taille={18} /> Notifier sur WhatsApp</a>
      </EnTeteSection>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className="carte p-5 sm:p-6">
            <h2 className="text-xl font-extrabold">Fichiers clients et paramètres d’impression</h2>
            <ul className="mt-4 space-y-3">
              {c.lignes.map((l, i) => {
                const hex = COULEURS.find((x) => x.nom === l.couleur)?.hex || '#ccc'
                return (
                  <li key={i} className="rounded-2xl bg-creme p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-bold"><span>{i + 1}.</span> {l.qte} × {l.nom}</p>
                      <span className="whitespace-nowrap font-extrabold">{fcfa(l.prix * l.qte)}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-gris">
                      <span className="flex items-center gap-1.5"><Puce hex={hex} taille={14} /> PLA+ {l.couleur}</span>
                      {l.details && <span>{l.details}</span>}
                      {l.g ? <span>≈ {Math.round(l.g * l.qte)} g · {heures((l.h || 0) * l.qte)}</span> : null}
                    </div>
                    {l.fichier && <p className="mt-2 inline-flex items-center gap-2 rounded-xl border border-pierre bg-white/70 px-3 py-1.5 text-sm font-semibold"><Icone nom="fichier" taille={16} /> {l.fichier}</p>}
                  </li>
                )
              })}
            </ul>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-pierre pt-4 text-sm"><span><b>≈ {Math.round(grammesCommande(c))} g</b> <span className="text-gris">de PLA+</span></span><span><b>{heures(dureeCommande(c))}</b> <span className="text-gris">d’impression</span></span><span className="text-gris">Couches 0,2 mm · buse 210 °C</span></p>
          </section>
          <section className="carte p-5 sm:p-6">
            <h2 className="text-xl font-extrabold">Statut de fabrication</h2>
            <ol className="mt-4 space-y-2">
              {STATUTS.map((s, i) => (
                <li key={s}>
                  <button type="button" onClick={() => setChoix(i)} aria-pressed={choix === i}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${choix === i ? 'border-ambre bg-citron/60' : 'border-transparent bg-creme hover:border-pierre'}`}>
                    <span className={`grid h-8 w-8 flex-none place-items-center rounded-full text-sm font-extrabold ${i < c.statut ? 'bg-valide text-white' : i === c.statut ? 'bg-ambre text-[#0E1621]' : 'bg-pierre text-gris'}`}>{i < c.statut ? <Icone nom="ok" taille={16} /> : `0${i + 1}`}</span>
                    <span className="min-w-0"><b className="block">{s}</b><span className="block text-sm text-gris">{STATUTS_DETAIL[i]}</span></span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" disabled={choix === c.statut} onClick={() => changerStatut(c, choix)} className="btn-primaire !min-h-[42px] text-sm">Mettre à jour le suivi client</button>
              <a href="#/admin/production" className="btn-contour !min-h-[42px] text-sm">Voir la file de production</a>
            </div>
            <p className="mt-2 text-xs text-gris">Le client voit le nouveau statut sur sa page de suivi. Envoyez-lui aussi le message WhatsApp.</p>
          </section>
        </div>
        <aside className="space-y-5">
          <section className="carte p-5">
            <h2 className="text-lg font-extrabold">Client et livraison</h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div><dt className="text-gris">Client</dt><dd className="font-bold">{c.nom}</dd></div>
              <div><dt className="text-gris">WhatsApp</dt><dd className="font-bold"><a href={waClient(c.tel, `Bonjour ${c.nom.split(' ')[0]}, c’est l’atelier Jeemko Lab à propos de votre commande ${c.code}.`)} target="_blank" rel="noreferrer" className="underline">+221 {telAffiche(c.tel)}</a></dd></div>
              <div><dt className="text-gris">Livraison</dt><dd className="font-bold">{c.zone}{c.adresse ? ` · ${c.adresse}` : ''}</dd></div>
            </dl>
          </section>
          <section className="carte p-5">
            <h2 className="text-lg font-extrabold">Paiement</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2"><dt className="text-gris">Moyen</dt><dd className="font-bold">{c.paiement || 'Wave'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-gris">Acompte reçu</dt><dd className="font-bold text-valide">{fcfa(c.acompte)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-gris">Solde à la livraison</dt><dd className="font-bold">{c.statut === 4 ? fcfa(0) : fcfa(c.total - c.acompte)}</dd></div>
              <div className="flex justify-between gap-2 border-t border-pierre pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-extrabold">{fcfa(c.total)}</dd></div>
            </dl>
          </section>
          <section className="carte p-5">
            <label htmlFor="note" className="text-lg font-extrabold">Note de l’atelier</label>
            <textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. vérifier l’épaisseur du logo" className="champ mt-3 py-2.5" />
            <button type="button" onClick={() => { setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, note } : x))); notifier('Note enregistrée') }} className="btn-contour mt-2 !min-h-[40px] w-full text-sm">Enregistrer la note</button>
          </section>
        </aside>
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- Production */
function Production() {
  const { commandes, setCommandes } = useApp()
  const { changerStatut } = useActions()
  const n = LIMITES.imprimantes || 2
  const occupees = commandes.filter((c) => c.statut === 2).map((c) => c.imprimante || 1)
  const libre = Array.from({ length: n }, (_, i) => i + 1).find((i) => !occupees.includes(i)) || 1
  const colonnes = [
    [0, 'À vérifier', 'Fichier ou personnalisation à valider'],
    [1, 'À lancer', 'Prêt à trancher et imprimer'],
    [2, 'Impression en cours', 'Sur les imprimantes'],
    [3, 'Contrôle & finition', 'Ébavurage, solidité, lisibilité'],
  ]
  const choisirImprimante = (c, i) => setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, imprimante: i } : x)))
  return (
    <>
      <EnTeteSection surtitre="Production" titre="File de production 3D" texte="Suivez chaque plateau, de la vérification au contrôle qualité." />
      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
        {colonnes.map(([s, titre, sous]) => {
          const l = commandes.filter((c) => c.statut === s)
          return (
            <section key={s} className="w-[280px] flex-none snap-start rounded-3xl bg-pierre/40 p-3 lg:w-auto">
              <div className="mb-3 flex items-center justify-between gap-2 px-1"><div><h2 className="font-extrabold">{titre}</h2><p className="text-xs text-gris">{sous}</p></div><span className={`grid h-7 min-w-7 place-items-center rounded-full px-2 text-sm font-extrabold ${TON_STATUT[s]}`}>{l.length}</span></div>
              <ul className="space-y-3">
                {l.map((c) => {
                  const pr = progression(c)
                  const coul = COULEURS.find((x) => x.nom === c.lignes[0].couleur)
                  return (
                    <li key={c.code} className="carte p-3.5">
                      <a href={`#/admin/commandes?code=${c.code}`} className="font-extrabold underline-offset-2 hover:underline">{c.code}</a>
                      <p className="mt-0.5 line-clamp-2 text-sm">{c.lignes.map((x) => `${x.qte} × ${x.nom}`).join(' + ')}</p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-gris"><span className="flex items-center gap-1"><Puce hex={coul?.hex || '#ccc'} taille={12} /> {c.lignes[0].couleur}</span><span>≈ {heures(dureeCommande(c))}</span><span>{Math.round(grammesCommande(c))} g</span></p>
                      {c.lignes.some((x) => x.fichier) && <p className="mt-1.5 truncate text-xs font-bold"><Icone nom="fichier" taille={13} className="-mt-0.5 mr-1 inline" />{c.lignes.find((x) => x.fichier).fichier}</p>}
                      {s === 2 && <>
                        <div className="mt-2.5 flex items-center justify-between text-xs font-bold"><span>{`Imprimante #${c.imprimante || 1}`}</span><span className="text-olive">{Math.round(pr * 100)} %</span></div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-pierre"><div className="h-full rounded-full bg-ambre" style={{ width: `${pr * 100}%` }} /></div>
                      </>}
                      {s === 1 && (
                        <div className="mt-2.5"><label htmlFor={`imp-${c.code}`} className="sr-only">Imprimante</label>
                          <select id={`imp-${c.code}`} value={c.imprimante || libre} onChange={(e) => choisirImprimante(c, +e.target.value)} className="champ !min-h-[38px] text-sm">{Array.from({ length: n }, (_, i) => <option key={i} value={i + 1}>{`Imprimante #${i + 1}${occupees.includes(i + 1) ? ' (occupée)' : ''}`}</option>)}</select></div>
                      )}
                      <button type="button" onClick={() => changerStatut(c, s + 1, s === 1 ? { imprimante: c.imprimante || libre, debut: new Date().toISOString() } : {})} className={`${s === 1 ? 'btn-primaire' : 'btn-contour'} mt-3 !min-h-[38px] w-full !px-3 text-sm`}>
                        {['Valider le fichier', 'Lancer l’impression', 'Marquer prête', 'Marquer livrée'][s]}
                      </button>
                    </li>
                  )
                })}
                {!l.length && <li className="rounded-2xl border border-dashed border-pierre p-4 text-center text-sm text-gris">Rien ici pour l’instant.</li>}
              </ul>
            </section>
          )
        })}
      </div>
      <p className="mt-4 text-sm text-gris">Au lancement d’une impression, le filament utilisé est déduit du stock automatiquement.</p>
    </>
  )
}

/* ---------------------------------------------------------------- Filaments */
function Filaments() {
  const { config, majConfig, notifier } = useApp()
  const [ajout, setAjout] = useState(null)
  const majStock = (id, maj) => majConfig((c) => ({ ...c, stock: { ...(c.stock || {}), [id]: { ...(c.stock?.[id] || {}), ...maj } } }))
  const ajouter = (e) => {
    e.preventDefault()
    if (!ajout.nom.trim()) return
    const id = 'c' + Date.now().toString(36)
    majConfig((c) => ({ ...c, couleursAjout: [...(c.couleursAjout || []), { id, nom: ajout.nom.trim(), hex: ajout.hex }], stock: { ...(c.stock || {}), [id]: { g: +ajout.g || 0 } } }))
    setAjout(null); notifier('Bobine ajoutée')
  }
  const total = COULEURS.reduce((s, c) => s + stockDe(config, c.id).g, 0)
  return (
    <>
      <EnTeteSection surtitre="Filaments" titre="Stock des filaments PLA+" texte="Une couleur épuisée est aussitôt désactivée dans le Studio 3D et sur les fiches produits.">
        <button type="button" onClick={() => setAjout({ nom: '', hex: '#2F8F83', g: String(LIMITES.bobine) })} className="btn-primaire !min-h-[42px] text-sm"><Icone nom="plus" taille={18} /> Ajouter une bobine</button>
      </EnTeteSection>
      <p className="mb-4 text-sm text-gris"><b className="text-encre">{(total / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} kg</b> <span>de PLA+ en stock</span> · <span>seuil d’alerte</span> <b className="text-encre">{LIMITES.seuilBas} g</b></p>
      {ajout && (
        <form onSubmit={ajouter} className="carte mb-5 grid gap-3 p-5 sm:grid-cols-[minmax(0,1fr)_120px_140px_auto] sm:items-end">
          <div><label htmlFor="b-nom" className="etiquette">Nom de la couleur</label><input id="b-nom" value={ajout.nom} onChange={(e) => setAjout({ ...ajout, nom: e.target.value })} placeholder="Ex. Vert Menthe" className="champ" required /></div>
          <div><label htmlFor="b-hex" className="etiquette">Teinte</label><input id="b-hex" type="color" value={ajout.hex} onChange={(e) => setAjout({ ...ajout, hex: e.target.value })} className="h-[46px] w-full cursor-pointer rounded-xl border border-[#C3CFDA] bg-white/85 p-1" /></div>
          <div><label htmlFor="b-g" className="etiquette">Grammes</label><input id="b-g" type="number" min="0" step="50" value={ajout.g} onChange={(e) => setAjout({ ...ajout, g: e.target.value })} className="champ" /></div>
          <div className="flex gap-2"><button type="submit" className="btn-primaire">Ajouter</button><button type="button" onClick={() => setAjout(null)} className="btn-contour">Annuler</button></div>
        </form>
      )}
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {COULEURS.map((c) => {
          const s = stockDe(config, c.id)
          const bas = !s.epuise && s.g <= s.seuil
          const etat = s.epuise ? ['Épuisé', 'bg-alerte text-white'] : bas ? ['Bas', 'bg-ambre text-[#0E1621]'] : ['En stock', 'bg-valide text-white']
          return (
            <li key={c.id} className={`carte flex flex-col p-5 ${s.epuise ? 'opacity-80' : ''}`}>
              <div className="flex items-center gap-3">
                <span className="relative grid h-14 w-14 flex-none place-items-center rounded-full shadow-inner" style={{ background: c.hex }}><span className="h-5 w-5 rounded-full border-4 border-white/70 bg-creme" /></span>
                <div className="min-w-0 flex-1"><h2 className="truncate text-lg font-extrabold">{c.nom}</h2><p className="text-sm text-gris">{s.epuise ? 'Masqué du Studio 3D' : <><b className="text-encre">{s.g.toLocaleString('fr-FR')} g</b> <span>disponibles</span></>}</p></div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${etat[1]}`}>{etat[0]}</span>
              </div>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-pierre" aria-hidden="true"><div className={`h-full rounded-full ${s.epuise ? 'bg-alerte' : bas ? 'bg-ambre' : 'bg-valide'}`} style={{ width: `${Math.min(100, (s.g / (LIMITES.bobine * 2.5)) * 100)}%` }} /></div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => { majStock(c.id, { g: s.g + LIMITES.bobine, epuise: false }); notifier(`${c.nom} : +${LIMITES.bobine} g`) }} className="btn-contour !min-h-[38px] !px-3 text-sm"><Icone nom="plus" taille={16} /> Bobine</button>
                {s.epuise
                  ? <button type="button" onClick={() => majStock(c.id, { epuise: false, g: s.g > 0 ? s.g : LIMITES.bobine })} className="btn-primaire !min-h-[38px] !px-3 text-sm">Remettre en stock</button>
                  : <button type="button" onClick={() => majStock(c.id, { epuise: true })} className="btn-contour !min-h-[38px] !px-3 text-sm">Marquer épuisé</button>}
                <label className="ml-auto flex items-center gap-1.5 text-xs font-bold text-gris"><span>Ajuster</span>
                  <input type="number" min="0" step="10" value={s.g} onChange={(e) => majStock(c.id, { g: Math.max(0, +e.target.value || 0) })} className="h-9 w-20 rounded-lg border border-[#C3CFDA] bg-white/85 px-2 text-sm text-encre" aria-label={`Grammes de ${c.nom}`} /> g</label>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/* ---------------------------------------------------------------- Catalogue */
function Catalogue() {
  const { config, majConfig, notifier } = useApp()
  const [cat, setCat] = useState('tous')
  const [edition, setEdition] = useState(null)
  const liste = TOUS_PRODUITS.filter((p) => cat === 'tous' || (cat === 'petit' ? prixDepart(p) <= 2500 : p.cat === cat))
  const ajoute = (id) => (config.ajouts || []).some((p) => p.id === id)
  const enregistrer = (p) => {
    const champs = ['nom', 'cat', 'prixFixe', 'g', 'h', 'delai', 'texteMax', 'badge', 'actif', 'desc', 'forme']
    const val = Object.fromEntries(champs.map((k) => [k, p[k]]))
    if (!val.prixFixe) delete val.prixFixe
    majConfig((c) => ajoute(p.id) || p.nouveau
      ? { ...c, ajouts: [...(c.ajouts || []).filter((x) => x.id !== p.id), { ...p, nouveau: undefined, ...val, populaire: 30 }] }
      : { ...c, produits: { ...(c.produits || {}), [p.id]: val } })
    setEdition(null); notifier('Modèle enregistré')
  }
  const basculer = (p) => majConfig((c) => ajoute(p.id)
    ? { ...c, ajouts: c.ajouts.map((x) => (x.id === p.id ? { ...x, actif: p.actif === false } : x)) }
    : { ...c, produits: { ...(c.produits || {}), [p.id]: { ...(c.produits?.[p.id] || {}), actif: p.actif === false } } })
  const nouveau = () => setEdition({ id: 'm' + Date.now().toString(36), nouveau: true, nom: '', cat: 'accessoires', forme: 'etiquette', g: 20, h: 1, delai: '48 h', texteMax: 10, badge: '', actif: true, desc: '' })
  const filtres = [['tous', 'Tous'], ...CATEGORIES.map((c) => [c.id, c.nom]), ['petit', '≤ 2 500 FCFA']]
  return (
    <>
      <EnTeteSection surtitre="Catalogue" titre="Catalogue et modèles 3D" texte="Prix de base, délais, limites de texte et visibilité sur le site.">
        <button type="button" onClick={nouveau} className="btn-primaire !min-h-[42px] text-sm"><Icone nom="plus" taille={18} /> Ajouter un modèle 3D</button>
      </EnTeteSection>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {filtres.map(([id, t]) => (<button key={id} type="button" onClick={() => setCat(id)} aria-pressed={cat === id} className={`puce whitespace-nowrap ${cat === id ? 'puce-on' : ''}`}>{t}{id === 'tous' && <span className="opacity-70">({TOUS_PRODUITS.length})</span>}</button>))}
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {liste.map((p) => {
          const img = p.images?.[0] || p.photo
          const masque = p.actif === false
          return (
            <li key={p.id} className={`carte flex min-w-0 gap-4 p-4 ${masque ? 'opacity-60' : ''}`}>
              <div className="relative h-24 w-24 flex-none overflow-hidden rounded-2xl bg-gradient-to-br from-white via-[#EEF4F8] to-glace/70">
                {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : <Visuel produit={p} className="absolute inset-0 m-auto h-[80%] w-[80%]" />}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-xs font-bold text-gris">{CATEGORIES.find((c) => c.id === p.cat)?.nom}</p>
                <h2 className="truncate font-extrabold">{p.nom || '—'}</h2>
                <p className="text-sm"><span className="text-gris">Base :</span> <b>{fcfa(prixDepart(p))}</b> · <span className="text-gris">{p.delai}</span></p>
                <p className="text-xs text-gris">{p.texteMax ? <><span>Texte</span> {p.texteMax} <span>caractères max.</span></> : 'Sans texte'}</p>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                  <button type="button" onClick={() => setEdition({ ...p })} className="btn-contour !min-h-[34px] !px-3 text-sm"><IA nom="crayon" taille={16} /> Modifier</button>
                  <button type="button" role="switch" aria-checked={!masque} onClick={() => basculer(p)} className="flex items-center gap-2 text-xs font-bold text-gris">
                    <span className={`relative h-6 w-10 rounded-full transition ${masque ? 'bg-pierre' : 'bg-valide'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${masque ? 'left-0.5' : 'left-[18px]'}`} /></span>
                    {masque ? 'Masqué' : 'Visible'}
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      {edition && <EditionProduit p={edition} setP={setEdition} enregistrer={enregistrer} fermer={() => setEdition(null)}
        reinitialiser={!edition.nouveau && !ajoute(edition.id) && config.produits?.[edition.id] ? () => { majConfig((c) => { const pr = { ...(c.produits || {}) }; delete pr[edition.id]; return { ...c, produits: pr } }); setEdition(null); notifier('Modèle remis à l’original') } : null} />}
    </>
  )
}

function EditionProduit({ p, setP, enregistrer, fermer, reinitialiser }) {
  const fixe = !!p.prixFixe
  const ch = (k, v) => setP({ ...p, [k]: v })
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B121B]/55 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="ed-titre" onClick={fermer}>
      <form onSubmit={(e) => { e.preventDefault(); if (p.nom.trim()) enregistrer({ ...p, nom: p.nom.trim() }) }} onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-creme p-5 shadow-2xl sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div><p className="surtitre">{p.nouveau ? 'Nouveau modèle' : 'Modifier le modèle'}</p><h2 id="ed-titre" className="mt-1 text-2xl font-extrabold">{p.nom || 'Sans nom'}</h2></div>
          <button type="button" onClick={fermer} aria-label="Fermer" className="grid h-10 w-10 place-items-center rounded-full hover:bg-pierre"><Icone nom="croix" /></button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-[120px_minmax(0,1fr)]">
          <div className="relative grid aspect-square place-items-center rounded-2xl bg-gradient-to-br from-white via-[#EEF4F8] to-glace/70">
            {p.images?.[0] || p.photo ? <img src={p.images?.[0] || p.photo} alt="" className="h-full w-full rounded-2xl object-cover" /> : <Visuel produit={p} className="h-[80%] w-[80%]" />}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label htmlFor="e-nom" className="etiquette">Nom du modèle</label><input id="e-nom" value={p.nom} onChange={(e) => ch('nom', e.target.value)} className="champ" required /></div>
            <div><label htmlFor="e-cat" className="etiquette">Catégorie</label><select id="e-cat" value={p.cat} onChange={(e) => ch('cat', e.target.value)} className="champ">{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}</select></div>
            {p.nouveau || !(p.images?.[0] || p.photo) ? <div><label htmlFor="e-forme" className="etiquette">Forme de l’aperçu</label><select id="e-forme" value={p.forme || 'etiquette'} onChange={(e) => ch('forme', e.target.value)} className="champ">{FORMES.map((f) => <option key={f}>{f}</option>)}</select></div>
              : <div><label htmlFor="e-delai0" className="etiquette">Délai de fabrication</label><select id="e-delai0" value={p.delai} onChange={(e) => ch('delai', e.target.value)} className="champ">{DELAIS.map((d) => <option key={d}>{d}</option>)}</select></div>}
          </div>
        </div>
        <fieldset className="mt-5 rounded-2xl border border-pierre p-4">
          <legend className="px-1 text-sm font-extrabold">Prix</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => ch('prixFixe', fixe ? 0 : prixDepart(p))} aria-pressed={fixe} className={`puce ${fixe ? 'puce-on' : ''}`}>Prix fixe</button>
            <button type="button" onClick={() => ch('prixFixe', 0)} aria-pressed={!fixe} className={`puce ${!fixe ? 'puce-on' : ''}`}>Selon la taille</button>
          </div>
          {fixe
            ? <div className="mt-3 max-w-xs"><label htmlFor="e-prix" className="etiquette">Prix (FCFA)</label><input id="e-prix" type="number" min="0" step="100" value={p.prixFixe} onChange={(e) => ch('prixFixe', +e.target.value)} className="champ" /></div>
            : <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <div><label htmlFor="e-pv" className="etiquette">Prix taille S (FCFA)</label><input id="e-pv" type="number" min="0" step="500" value={p.prix || 0} onChange={(e) => ch('prix', +e.target.value)} className="champ" /></div>
              <div><label htmlFor="e-g" className="etiquette">Matière (g)</label><input id="e-g" type="number" min="1" value={p.g} onChange={(e) => ch('g', +e.target.value)} className="champ" /></div>
              <div><label htmlFor="e-h" className="etiquette">Impression (h)</label><input id="e-h" type="number" min="0.1" step="0.1" value={p.h} onChange={(e) => ch('h', +e.target.value)} className="champ" /></div>
              {(() => { const base = prixDepart({ ...p, prixFixe: 0 }); const cout = (TAUX.parGramme * p.g + TAUX.parHeure * p.h) * 0.7; const m = base ? Math.round(((base - cout) / base) * 100) : 0; return (
                <div className="rounded-xl bg-citron/70 p-3"><p className="text-xs font-bold text-olive">Prix de base · marge</p><p className="text-lg font-extrabold">{fcfa(base)} · <span className={m < 66 ? 'text-alerte' : 'text-valide'}>{m} %</span></p></div>) })()}
              <p className="text-xs text-gris sm:col-span-4">Prix à 0 : calculé depuis le poids et la durée (Matière + Temps machine + Marge de la catégorie). Poids et durée : valeurs du logiciel de tranchage.</p>
            </div>}
        </fieldset>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {(p.nouveau || !(p.images?.[0] || p.photo)) && <div><label htmlFor="e-delai" className="etiquette">Délai</label><select id="e-delai" value={p.delai} onChange={(e) => ch('delai', e.target.value)} className="champ">{DELAIS.map((d) => <option key={d}>{d}</option>)}</select></div>}
          <div><label htmlFor="e-texte" className="etiquette">Texte max. (caractères)</label><input id="e-texte" type="number" min="0" max="30" value={p.texteMax} onChange={(e) => ch('texteMax', Math.max(0, Math.min(30, +e.target.value)))} className="champ" /></div>
          <div><label htmlFor="e-badge" className="etiquette">Badge (facultatif)</label><input id="e-badge" value={p.badge || ''} onChange={(e) => ch('badge', e.target.value)} placeholder="Nouveau" className="champ" /></div>
        </div>
        <div className="mt-4"><label htmlFor="e-desc" className="etiquette">Description</label><textarea id="e-desc" rows={2} value={p.desc || ''} onChange={(e) => ch('desc', e.target.value)} className="champ py-2.5" /></div>
        <label className="mt-4 flex items-center gap-3 font-bold"><input type="checkbox" checked={p.actif !== false} onChange={(e) => ch('actif', e.target.checked)} className="h-5 w-5 accent-[#1F7A4D]" /> Visible sur le site</label>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="submit" className="btn-primaire">Enregistrer</button>
          <button type="button" onClick={fermer} className="btn-contour">Annuler</button>
          {reinitialiser && <button type="button" onClick={reinitialiser} className="ml-auto text-sm font-bold text-gris underline">Revenir à l’original</button>}
        </div>
      </form>
    </div>
  )
}

/* ---------------------------------------------------------------- Devis */
function Devis() {
  const { devis, setDevis, commandes, setCommandes, notifier, signaler } = useApp()
  const [onglet, setOnglet] = useState('tous')
  const [chiffrage, setChiffrage] = useState({})
  const liste = devis.filter((d) => onglet === 'tous' || d.type === onglet || (onglet === 'ouverts' && !['Acceptée', 'Refusée'].includes(d.statut)))
  const maj = (code, m) => setDevis((l) => l.map((d) => (d.code === code ? { ...d, ...m } : d)))
  const TON = { Reçue: 'bg-ambre text-[#0E1621]', 'Devis envoyé': 'bg-glace text-encre', Acceptée: 'bg-valide text-white', Refusée: 'bg-pierre text-gris' }
  const accepter = (d) => {
    const total = +d.prix || 0
    const max = Math.max(1041, ...commandes.map((c) => +c.code.split('-')[1] || 0))
    const code = `JKL-${max + 1}`
    const q = d.type === 'lot' ? +d.quantite || 1 : 1
    setCommandes((c) => [{ code, nom: d.contact, tel: String(d.tel).replace(/\D/g, '').replace(/^221/, ''), adresse: d.orga !== 'Particulier' ? d.orga : '', lignes: [{ nom: d.type === 'lot' ? `${d.objet} (devis ${d.code})` : `Sur mesure : ${d.usage}`.slice(0, 80), couleur: 'Noir', qte: q, prix: Math.round(total / q), details: d.dimensions || d.usage || '', fichier: d.fichier || '' }], total, acompte: Math.round(total / 2), zone: 'Dakar zone 1', paiement: 'Wave', statut: 0, date: new Date().toISOString() }, ...c])
    maj(d.code, { statut: 'Acceptée', commande: code })
    signaler({ pour: 'client', tel: d.tel, type: 'commande', titre: 'Devis accepté', texte: `Commande ${code} créée à partir du devis ${d.code}.`, code },
      { pour: 'atelier', type: 'commande', titre: 'Nouvelle commande', texte: `${code} · ${d.contact} · ${fcfa(total)}`, lien: `admin/commandes?code=${code}` })
    notifier(`Commande ${code} créée`, { libelle: 'Ouvrir', fn: () => { window.location.hash = `/admin/commandes?code=${code}` } })
  }
  return (
    <>
      <EnTeteSection surtitre="Devis" titre="Devis B2B et demandes sur mesure" texte="Chiffrez les commandes en lot et les projets de modélisation, puis transformez-les en commandes." />
      <div className="mb-5 flex flex-wrap gap-2">
        {[['tous', 'Tous'], ['ouverts', 'À traiter'], ['lot', 'Lots B2B'], ['mesure', 'Sur mesure']].map(([id, t]) => (<button key={id} type="button" onClick={() => setOnglet(id)} aria-pressed={onglet === id} className={`puce ${onglet === id ? 'puce-on' : ''}`}>{t}</button>))}
      </div>
      {liste.length ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {liste.map((d) => {
            const prix = chiffrage[d.code] ?? (d.prix ? String(d.prix) : '')
            const msg = d.statut === 'Reçue'
              ? `Bonjour ${d.contact}, c’est l’atelier Jeemko Lab à propos de votre demande ${d.code}. Pouvez-vous nous préciser les dimensions et la couleur souhaitées ?`
              : `Bonjour ${d.contact}, voici le devis Jeemko Lab ${d.code} : ${fcfa(+d.prix || 0)}${d.delaiProd ? `, fabrication en ${d.delaiProd}` : ''}. Un acompte de 50 % lance la fabrication.`
            return (
              <li key={d.code} className="carte flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${d.type === 'lot' ? 'bg-encre text-creme' : 'bg-citron text-olive'}`}>{d.type === 'lot' ? 'Lot B2B' : 'Sur mesure'}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${TON[d.statut] || TON['Reçue']}`}>{d.statut}</span>
                  <span className="ml-auto text-xs font-semibold text-gris">{d.code} · {dateCourte(d.date)}</span>
                </div>
                <h2 className="mt-3 text-lg font-extrabold">{d.type === 'lot' ? `${d.quantite} × ${d.objet}` : d.usage}</h2>
                <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                  <div><dt className="inline text-gris">{d.type === 'lot' ? 'Organisation' : 'Client'} : </dt><dd className="inline font-bold">{d.orga !== 'Particulier' ? d.orga : d.contact}</dd></div>
                  <div><dt className="inline text-gris">Contact : </dt><dd className="inline font-bold">{d.contact} · <span className="whitespace-nowrap">{telAffiche(String(d.tel).replace(/\D/g, '').replace(/^221/, ''))}</span></dd></div>
                  {d.type === 'lot' && d.usage && <div className="sm:col-span-2"><dt className="inline text-gris">Usage : </dt><dd className="inline">{d.usage}</dd></div>}
                  {d.dimensions && <div><dt className="inline text-gris">Dimensions : </dt><dd className="inline font-bold">{d.dimensions}</dd></div>}
                  {d.budget && <div><dt className="inline text-gris">Budget : </dt><dd className="inline font-bold">{d.budget}</dd></div>}
                  {d.delai && <div><dt className="inline text-gris">Délai souhaité : </dt><dd className="inline font-bold">{d.delai}</dd></div>}
                  {d.fichier && <div className="sm:col-span-2"><dt className="sr-only">Fichier</dt><dd className="mt-1 inline-flex items-center gap-2 rounded-xl border border-pierre bg-white/70 px-3 py-1 font-semibold"><Icone nom="fichier" taille={15} /> {d.fichier}</dd></div>}
                </dl>
                {d.statut === 'Acceptée' ? (
                  <p className="mt-4 rounded-xl bg-[#E3F5EA] p-3 text-sm font-bold text-valide">Accepté · <span>commande</span> <a href={`#/admin/commandes?code=${d.commande}`} className="underline">{d.commande}</a></p>
                ) : d.statut === 'Refusée' ? null : (
                  <div className="mt-4 border-t border-pierre pt-4">
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                      <div><label htmlFor={`p-${d.code}`} className="etiquette !text-xs">Prix total (FCFA)</label><input id={`p-${d.code}`} type="number" min="0" step="500" value={prix} onChange={(e) => setChiffrage({ ...chiffrage, [d.code]: e.target.value })} className="champ !min-h-[42px]" placeholder="Ex. 75000" /></div>
                      <div><label htmlFor={`d-${d.code}`} className="etiquette !text-xs">Délai de fabrication</label><select id={`d-${d.code}`} value={d.delaiProd || '72 h'} onChange={(e) => maj(d.code, { delaiProd: e.target.value })} className="champ !min-h-[42px]">{['48 h', '72 h', '1 semaine', '2 semaines'].map((x) => <option key={x}>{x}</option>)}</select></div>
                      <button type="button" disabled={!+prix} onClick={() => { maj(d.code, { prix: +prix, statut: 'Devis envoyé' }); signaler({ pour: 'client', tel: d.tel, type: 'devis', titre: 'Votre devis est prêt', texte: `${d.code} : ${fcfa(+prix)} · délai ${d.delaiProd || '72 h'}` }); notifier(`Devis ${d.code} chiffré : ${fcfa(+prix)}`) }} className="btn-primaire !min-h-[42px] text-sm">Chiffrer</button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={waClient(d.tel, msg)} target="_blank" rel="noreferrer" className="btn !min-h-[38px] bg-[#25D366] !px-3 text-sm text-[#0E1621] hover:bg-[#1ebe5a]"><Icone nom="bulle" taille={16} /> {d.statut === 'Reçue' ? 'Demander des précisions' : 'Envoyer le devis par WhatsApp'}</a>
                      {d.statut === 'Devis envoyé' && <button type="button" onClick={() => accepter(d)} className="btn-contour !min-h-[38px] !px-3 text-sm">Accepté : créer la commande</button>}
                      <button type="button" onClick={() => maj(d.code, { statut: 'Refusée' })} className="ml-auto text-sm font-bold text-gris underline">Refuser</button>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      ) : <Vide>Aucune demande dans cette catégorie.</Vide>}
    </>
  )
}

/* ---------------------------------------------------------------- Avis clients */
const ONGLETS_AVIS = [['attente', 'À relire'], ['publie', 'Publiés'], ['refuse', 'Refusés']]
function AvisClients() {
  const { avis, setAvis, notifier, signaler } = useApp()
  const [onglet, setOnglet] = useState('attente')
  const liste = avis.filter((a) => a.statut === onglet)
  const maj = (id, m) => setAvis((l) => l.map((a) => (a.id === id ? { ...a, ...m } : a)))
  const publier = (a) => {
    maj(a.id, { statut: 'publie' })
    signaler({ pour: 'client', tel: a.tel, type: 'info', titre: 'Votre avis est en ligne', texte: 'Merci ! Il aide les prochains clients à choisir.', lien: `produit/${a.produit}` })
    notifier('Avis publié sur la fiche produit')
  }
  return (
    <>
      <EnTeteSection surtitre="Avis clients" titre="Relire et publier les avis" texte="Chaque avis vient d’une commande livrée (code et téléphone vérifiés). Publiez-le sur la fiche produit, et mettez les meilleurs en avant dans les témoignages de l’accueil." />
      <div className="mb-5 flex flex-wrap gap-2">
        {ONGLETS_AVIS.map(([id, t]) => {
          const n = avis.filter((a) => a.statut === id).length
          return <button key={id} type="button" onClick={() => setOnglet(id)} aria-pressed={onglet === id} className={`puce ${onglet === id ? 'puce-on' : ''}`}>{t}{n > 0 && <span className="opacity-70">({n})</span>}</button>
        })}
      </div>
      {liste.length ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {liste.map((a) => {
            const p = TOUS_PRODUITS.find((x) => x.id === a.produit)
            return (
              <li key={a.id} className="flex flex-col gap-2">
                <p className="flex flex-wrap items-center gap-x-2 px-1 text-sm text-gris"><a href={`#/produit/${a.produit}`} className="font-bold text-encre underline">{p?.nom || a.produit}</a><span>· {a.code} · {dateCourte(a.date)}</span></p>
                <CarteAvis a={a} />
                <div className="flex flex-wrap items-center gap-2 px-1">
                  {a.statut !== 'publie' && <button type="button" onClick={() => publier(a)} className="btn-primaire !min-h-[38px] !px-3 text-sm"><Icone nom="ok" taille={16} /> Publier</button>}
                  {a.statut === 'publie' && (
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
                      <input type="checkbox" checked={!!a.vitrine} onChange={(e) => { maj(a.id, { vitrine: e.target.checked }); notifier(e.target.checked ? 'Avis mis en avant dans les témoignages' : 'Avis retiré des témoignages') }} className="h-5 w-5 accent-[#F4BD3F]" />
                      Mettre en avant dans les témoignages
                    </label>
                  )}
                  {a.statut !== 'refuse' && <button type="button" onClick={() => maj(a.id, { statut: 'refuse', vitrine: false })} className="ml-auto text-sm font-bold text-gris underline">{a.statut === 'publie' ? 'Retirer' : 'Refuser'}</button>}
                </div>
              </li>
            )
          })}
        </ul>
      ) : <Vide>{onglet === 'attente' ? 'Aucun avis à relire pour le moment.' : 'Aucun avis dans cette catégorie.'}</Vide>}
    </>
  )
}

/* ---------------------------------------------------------------- Réglages */
function Reglages() {
  const { config, majConfig, notifier } = useApp()
  const [taux, setTaux] = useState(structuredClone(TAUX))
  const [zones, setZones] = useState(ZONES.map((z) => ({ ...z })))
  const [lim, setLim] = useState({ ...LIMITES })
  const [acces, setAcces] = useState({ ...ADMIN })
  const [raz, setRaz] = useState(false)
  // Champs du formulaire (texte) → nombres
  const nombres = (t) => ({ parGramme: +t.parGramme, parHeure: +t.parHeure, options: { texte: +t.options.texte, logo: +t.options.logo }, categories: Object.fromEntries(Object.entries(t.categories).map(([k, v]) => [k, { marge: +v.marge, remplissage: +v.remplissage, gParHeure: +v.gParHeure || 1 }])) })
  const enregistrer = (e) => {
    e.preventDefault()
    majConfig((c) => ({ ...c, taux: nombres(taux), zones: zones.filter((z) => z.nom.trim()).map((z) => ({ ...z, frais: +z.frais || 0 })), limites: { ...lim, logoMo: +lim.logoMo, stlMo: +lim.stlMo, objectifPilote: +lim.objectifPilote, seuilBas: +lim.seuilBas, imprimantes: +lim.imprimantes || 1, bobine: +lim.bobine }, admin: acces.motDePasse.length >= 6 ? acces : c.admin }))
    notifier('Réglages enregistrés')
  }
  const Champ = ({ id, label, children, aide }) => (<div><label htmlFor={id} className="etiquette">{label}</label>{children}{aide && <p className="mt-1 text-xs text-gris">{aide}</p>}</div>)
  return (
    <form onSubmit={enregistrer}>
      <EnTeteSection surtitre="Réglages" titre="Prix, zones et limites" texte="Les changements s’appliquent à tout le site dès l’enregistrement.">
        <button type="submit" className="btn-primaire !min-h-[42px] text-sm"><Icone nom="ok" taille={18} /> Enregistrer</button>
      </EnTeteSection>
      <div className="grid gap-5 xl:grid-cols-2 [&>*]:min-w-0">
        <section className="carte p-5 sm:p-6">
          <h2 className="text-xl font-extrabold">Calcul des prix</h2>
          <p className="mt-1 text-sm text-gris">Devis d’un fichier STL : Prix = Matière + Temps machine + Options + Marge, arrondi au 500 FCFA supérieur. La marge est la part du prix de vente gardée par l’atelier, selon la catégorie. Les produits du catalogue ont leur prix validé.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {Champ({ id: 'r-g', label: 'Matière (F/g)', children: <input id="r-g" type="number" min="1" value={taux.parGramme} onChange={(e) => setTaux({ ...taux, parGramme: e.target.value })} className="champ" /> })}
            {Champ({ id: 'r-h', label: 'Temps machine (F/h)', children: <input id="r-h" type="number" min="0" step="10" value={taux.parHeure} onChange={(e) => setTaux({ ...taux, parHeure: e.target.value })} className="champ" /> })}
            {Champ({ id: 'r-ot', label: 'Option texte ou prénom (F, 0 = inclus)', children: <input id="r-ot" type="number" min="0" step="10" value={taux.options.texte} onChange={(e) => setTaux({ ...taux, options: { ...taux.options, texte: e.target.value } })} className="champ" /> })}
            {Champ({ id: 'r-ol', label: 'Option logo (F, 0 = inclus)', children: <input id="r-ol" type="number" min="0" step="10" value={taux.options.logo} onChange={(e) => setTaux({ ...taux, options: { ...taux.options, logo: e.target.value } })} className="champ" /> })}
          </div>
          <h3 className="mt-5 text-sm font-extrabold">Profil d’impression et marge par catégorie</h3>
          <p className="mt-1 text-xs text-gris">Remplissage et vitesse servent à estimer un fichier STL client ; reprenez les réglages de votre logiciel de tranchage. Les produits du catalogue utilisent leur poids et leur durée tranchés.</p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-gris"><tr><th className="py-2 font-bold">Catégorie</th><th className="py-2 font-bold">Marge (% du prix)</th><th className="py-2 font-bold">Remplissage (%)</th><th className="py-2 font-bold">Vitesse (g/h)</th></tr></thead>
              <tbody>{CATEGORIES.filter((c) => taux.categories[c.id]).map((c) => { const v = taux.categories[c.id]; const maj = (k, x) => setTaux({ ...taux, categories: { ...taux.categories, [c.id]: { ...v, [k]: x } } }); return (
                <tr key={c.id} className="border-t border-pierre">
                  <td className="py-2 pr-2">{c.nom}</td>
                  <td className="py-1 pr-2"><label className="sr-only" htmlFor={`m-${c.id}`}>Marge {c.nom}</label><input id={`m-${c.id}`} type="number" min="0" max="95" step="1" value={Math.round(v.marge * 100)} onChange={(e) => maj('marge', e.target.value / 100)} className="champ !min-h-[38px] w-24 text-sm" /></td>
                  <td className="py-1 pr-2"><label className="sr-only" htmlFor={`r-${c.id}`}>Remplissage {c.nom}</label><input id={`r-${c.id}`} type="number" min="5" max="100" step="5" value={Math.round(v.remplissage * 100)} onChange={(e) => maj('remplissage', e.target.value / 100)} className="champ !min-h-[38px] w-24 text-sm" /></td>
                  <td className="py-1"><label className="sr-only" htmlFor={`v-${c.id}`}>Vitesse {c.nom}</label><input id={`v-${c.id}`} type="number" min="1" step="1" value={v.gParHeure} onChange={(e) => maj('gParHeure', e.target.value)} className="champ !min-h-[38px] w-24 text-sm" /></td>
                </tr>) })}</tbody>
            </table>
          </div>
          <table className="mt-4 w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-gris"><tr><th className="py-2 font-bold">Aperçu devis STL (supports)</th><th className="py-2 text-right font-bold">Actuel</th><th className="py-2 text-right font-bold">Nouveau</th></tr></thead>
            <tbody>{[20, 50, 120].map((g) => { const t = nombres(taux), h0 = g / (TAUX.categories.supports?.gParHeure || 10), h1 = g / (t.categories.supports?.gParHeure || 10); const a = devis({ g, h: h0, cat: 'supports' }).total, n = devis({ g, h: h1, cat: 'supports' }, t).total; return (
              <tr key={g} className="border-t border-pierre"><td className="py-2">Fichier de {g} g</td><td className="py-2 text-right">{fcfa(a)}</td><td className={`py-2 text-right font-extrabold ${n > a ? 'text-alerte' : n < a ? 'text-valide' : ''}`}>{fcfa(n)}</td></tr>) })}</tbody>
          </table>
        </section>

        <section className="carte p-5 sm:p-6">
          <h2 className="text-xl font-extrabold">Zones de livraison</h2>
          <ul className="mt-4 space-y-2">
            {zones.map((z, i) => (
              <li key={z.id} className="grid grid-cols-[minmax(0,1fr)_110px_auto] items-center gap-2">
                <label className="sr-only" htmlFor={`z-n-${i}`}>Nom de la zone</label><input id={`z-n-${i}`} value={z.nom} onChange={(e) => setZones(zones.map((x, j) => (j === i ? { ...x, nom: e.target.value } : x)))} className="champ !min-h-[42px] text-sm" />
                <label className="sr-only" htmlFor={`z-f-${i}`}>Frais (FCFA)</label><input id={`z-f-${i}`} type="number" min="0" step="100" value={z.frais} onChange={(e) => setZones(zones.map((x, j) => (j === i ? { ...x, frais: e.target.value } : x)))} className="champ !min-h-[42px] text-right text-sm" />
                <button type="button" disabled={zones.length < 2} onClick={() => setZones(zones.filter((_, j) => j !== i))} aria-label={`Supprimer ${z.nom}`} className="grid h-10 w-10 place-items-center rounded-lg text-gris hover:bg-pierre hover:text-alerte disabled:opacity-30"><Icone nom="poubelle" taille={18} /></button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setZones([...zones, { id: 'z' + Date.now().toString(36), nom: '', frais: 2000 }])} className="btn-contour mt-3 !min-h-[38px] !px-3 text-sm"><Icone nom="plus" taille={16} /> Ajouter une zone</button>
          <p className="mt-2 text-xs text-gris">Frais en FCFA. 0 = gratuit.</p>
        </section>

        <section className="carte p-5 sm:p-6">
          <h2 className="text-xl font-extrabold">Limites de personnalisation</h2>
          <p className="mt-1 text-sm text-gris">La longueur du texte se règle pour chaque modèle dans le catalogue.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {Champ({ id: 'l-logo', label: 'Logo importé (Mo max.)', children: <input id="l-logo" type="number" min="1" max="50" value={lim.logoMo} onChange={(e) => setLim({ ...lim, logoMo: e.target.value })} className="champ" /> })}
            {Champ({ id: 'l-stl', label: 'Fichier STL (Mo max.)', children: <input id="l-stl" type="number" min="1" max="200" value={lim.stlMo} onChange={(e) => setLim({ ...lim, stlMo: e.target.value })} className="champ" /> })}
            {Champ({ id: 'l-plateau', label: 'Plateau d’impression', children: <input id="l-plateau" value={lim.plateau} onChange={(e) => setLim({ ...lim, plateau: e.target.value })} className="champ" /> })}
            {Champ({ id: 'l-imp', label: 'Nombre d’imprimantes', children: <input id="l-imp" type="number" min="1" max="12" value={lim.imprimantes || 2} onChange={(e) => setLim({ ...lim, imprimantes: e.target.value })} className="champ" /> })}
          </div>
        </section>

        <section className="carte p-5 sm:p-6">
          <h2 className="text-xl font-extrabold">Atelier</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {Champ({ id: 'a-pilote', label: 'Commandes pilotes', children: <input id="a-pilote" type="number" min="1" max="100" value={lim.objectifPilote} onChange={(e) => setLim({ ...lim, objectifPilote: e.target.value })} className="champ" /> })}
            {Champ({ id: 'a-seuil', label: 'Alerte stock (g)', children: <input id="a-seuil" type="number" min="0" step="50" value={lim.seuilBas} onChange={(e) => setLim({ ...lim, seuilBas: e.target.value })} className="champ" /> })}
            {Champ({ id: 'a-bobine', label: 'Bobine (g)', children: <input id="a-bobine" type="number" min="100" step="100" value={lim.bobine} onChange={(e) => setLim({ ...lim, bobine: e.target.value })} className="champ" /> })}
          </div>
          <h3 className="mt-5 font-extrabold">Accès à l’espace atelier</h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {Champ({ id: 'a-id2', label: 'Identifiant', children: <input id="a-id2" value={acces.identifiant} onChange={(e) => setAcces({ ...acces, identifiant: e.target.value })} className="champ" autoComplete="off" /> })}
            {Champ({ id: 'a-mdp2', label: 'Mot de passe', aide: '6 caractères minimum.', children: <input id="a-mdp2" value={acces.motDePasse} onChange={(e) => setAcces({ ...acces, motDePasse: e.target.value })} className="champ" autoComplete="off" /> })}
          </div>
        </section>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primaire">Enregistrer les réglages</button>
        {!raz
          ? <button type="button" onClick={() => setRaz(true)} className="text-sm font-bold text-gris underline">Tout remettre par défaut</button>
          : <span className="flex flex-wrap items-center gap-2 text-sm"><span className="font-bold text-alerte">Prix, zones, catalogue, stock et limites reviendront aux valeurs d’origine.</span>
            <button type="button" onClick={() => { majConfig({}); setTaux({ ...origine.taux }); setZones(origine.zones.map((z) => ({ ...z }))); setLim({ ...origine.limites }); setAcces({ ...origine.admin }); setRaz(false); notifier('Réglages d’origine rétablis') }} className="btn-noir !min-h-[36px] !px-3 text-sm">Confirmer</button>
            <button type="button" onClick={() => setRaz(false)} className="btn-contour !min-h-[36px] !px-3 text-sm">Annuler</button></span>}
      </div>
      {config.taux && <p className="mt-3 text-xs text-gris">Réglages personnalisés actifs.</p>}
    </form>
  )
}

/* ---------------------------------------------------------------- Entrée */
/* ---------------------------------------------------------------- Notifications */
const FILTRES_NOTIF = [['toutes', 'Toutes'], ['non-lues', 'Non lues'], ['commande', 'Commandes'], ['paiement', 'Paiements'], ['devis', 'Devis'], ['avis', 'Avis'], ['stock', 'Stock']]
function Notifications() {
  const { alertesAtelier, marquerLues, alertes, signaler } = useApp()
  const apercu = useApercu()
  const [filtre, setFiltre] = useState('toutes')
  const nonLues = alertesAtelier.filter((a) => !a.lu)
  const liste = alertesAtelier.filter((a) => filtre === 'toutes' || (filtre === 'non-lues' ? !a.lu : a.type === filtre))
  const groupes = ['Aujourd’hui', 'Hier', 'Plus tôt'].map((j) => [j, liste.filter((a) => jourDe(a.date) === j)]).filter(([, l]) => l.length)
  const ouvrir = (a) => { marquerLues([a.id]); if (a.lien) window.location.hash = '/' + a.lien }
  const encaisse = alertes.filter((a) => a.pour === 'atelier' && a.type === 'paiement' && jourDe(a.date) === 'Aujourd’hui')
    .reduce((s, a) => s + (+String(a.texte).split('FCFA')[0].replace(/\D/g, '') || 0), 0)
  return (
    <>
      <EnTeteSection surtitre="Notifications" titre="Activité de l’atelier" texte="Nouvelles commandes, paiements, demandes de devis et alertes de stock, en temps réel.">
        {nonLues.length > 0 && <button type="button" onClick={() => marquerLues(nonLues.map((a) => a.id))} className="btn-contour !min-h-[42px] text-sm"><IconeNotif nom="coche" taille={18} /> Tout marquer comme lu</button>}
      </EnTeteSection>
      <section aria-label="Aperçu global" className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {apercu.map(([n, t, lien, ton]) => (
          <a key={t} href={`#/${lien}`} className="carte p-4 transition hover:-translate-y-0.5">
            <span className={`block font-titre text-3xl font-extrabold leading-none ${n > 0 ? ton : 'text-gris'}`}>{n}</span>
            <span className="mt-1.5 block text-sm font-bold text-gris">{t}</span>
          </a>
        ))}
        <div className="carte col-span-2 p-4 md:col-span-1">
          <span className="block whitespace-nowrap font-titre text-2xl font-extrabold leading-none text-valide sm:text-3xl md:text-2xl xl:text-3xl">{fcfa(encaisse)}</span>
          <span className="mt-1.5 block text-sm font-bold text-gris">Encaissé aujourd’hui</span>
        </div>
      </section>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTRES_NOTIF.map(([id, t]) => {
          const n = id === 'non-lues' ? nonLues.length : 0
          return <button key={id} type="button" onClick={() => setFiltre(id)} aria-pressed={filtre === id} className={`puce whitespace-nowrap ${filtre === id ? 'puce-on' : ''}`}>{t}{n > 0 && <span className="opacity-70">({n})</span>}</button>
        })}
      </div>
      {groupes.length ? groupes.map(([j, l]) => (
        <section key={j} className="mb-5">
          <h2 className="mb-2 px-1 text-xs font-extrabold uppercase tracking-[0.14em] text-gris">{j}</h2>
          <ul className="carte space-y-1 p-2">{l.map((a) => <LigneAlerte key={a.id} a={a} ouvrir={ouvrir} grand />)}</ul>
        </section>
      )) : <Vide>Aucune notification dans cette catégorie.</Vide>}
      <p className="mt-2 text-sm text-gris">
        <span>Les clients reçoivent aussi une notification à chaque changement de statut, devis chiffré ou livraison.</span>{' '}
        <button type="button" onClick={() => signaler({ pour: 'atelier', type: 'commande', titre: 'Notification de test', texte: 'Tout fonctionne : les nouvelles alertes s’affichent ici et sur la cloche.', lien: 'admin/notifications' })} className="font-bold text-encre underline">Envoyer une notification de test</button>
      </p>
    </>
  )
}

const VUES = { tableau: Tableau, notifications: Notifications, commandes: Commandes, production: Production, filaments: Filaments, catalogue: Catalogue, fichiers: AtelierFichiers, packs: AtelierPacks, creations: AtelierCreations, devis: Devis, avis: AvisClients, reglages: Reglages }

export default function Admin() {
  const { atelier, route } = useApp()
  if (!atelier) return <ConnexionAtelier />
  const section = VUES[route.id] ? route.id : 'tableau'
  const Vue = VUES[section]
  return <Coquille section={section}><Vue key={route.query.toString()} /></Coquille>
}
