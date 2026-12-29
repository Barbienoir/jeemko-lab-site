/* ======================================================================
   Espace atelier : connexion, menu, tableau de bord et notifications.
   5 rubriques : Tableau de bord, Commandes, Demandes et devis, Catalogue, Paramètres.
   Commandes : sur le serveur s'il est branché (src/serveur.js), sinon sur l'appareil, comme le reste.
   ====================================================================== */
import { useEffect, useState } from 'react'
import { useApp } from './store.jsx'
import { Preferences } from './layout.jsx'
import { Icone } from './ui.jsx'
import { ClocheAtelier, LigneAlerte, IconeNotif, jourDe } from './notifications.jsx'
import { Commandes } from './admin-commandes.jsx'
import { Demandes } from './admin-devis.jsx'
import { Catalogue } from './admin-catalogue.jsx'
import { Parametres } from './admin-reglages.jsx'
import { IA, EnTeteSection, MotDePasse, PastilleStatut, Vide, Chargement } from './admin-ui.jsx'
import { SERVEUR, connecterAtelier } from './serveur.js'
import { LIMITES, ADMIN, EN_FABRICATION, PRETE, LIVREE, etatPaiement, dejaRecu, devisATraiter, objetDevis, fcfa } from './data.js'

// [adresse, titre, nom court (barre du bas), icône]
const SECTIONS = [
  ['tableau', 'Tableau de bord', 'Tableau', 'tableau'],
  ['commandes', 'Commandes', 'Commandes', 'commandes'],
  ['devis', 'Demandes et devis', 'Demandes', 'devis'],
  ['catalogue', 'Catalogue', 'Catalogue', 'cube'],
  ['reglages', 'Paramètres', 'Paramètres', 'reglages'],
]
// Anciennes adresses, encore présentes dans des notifications ou des favoris
const REDIRECTIONS = { production: 'commandes?vue=suivi', fichiers: 'commandes', creations: 'devis?onglet=creations', avis: 'catalogue?onglet=avis', packs: 'catalogue?onglet=packs', filaments: 'catalogue?onglet=couleurs', parametres: 'reglages' }
const ACTION_STATUT = ['Vérifier', 'Lancer', 'Suivre', 'Contrôler', 'Remettre', 'Voir']

/* ---------------------------------------------------------------- Connexion */
function ConnexionAtelier() {
  const { setAtelier } = useApp()
  const [f, setF] = useState({ id: '', mdp: '' })
  const [err, setErr] = useState('')
  const [encours, setEncours] = useState(false)
  const entrer = async (e) => {
    e.preventDefault()
    if (SERVEUR) {
      setEncours(true); setErr('')
      const r = await connecterAtelier(f.id.trim(), f.mdp).catch(() => 'erreur')
      setEncours(false)
      if (r === 'ok') { setAtelier(true); window.location.hash = '/admin' }
      else setErr({ refus: 'E-mail ou mot de passe incorrect.', membre: 'Ce compte n’a pas accès à l’espace atelier.' }[r] || 'Connexion impossible. Vérifiez votre connexion internet.')
      return
    }
    if (f.id.trim().toLowerCase() === ADMIN.identifiant.toLowerCase() && f.mdp === ADMIN.motDePasse) { setAtelier(true); setErr(''); window.location.hash = '/admin' }
    else setErr('Identifiant ou mot de passe incorrect.')
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="nuit relative hidden flex-col justify-between overflow-hidden p-12 text-creme lg:flex">
        <img src="logo-dark.svg" alt="Jeemko Lab" className="h-14 w-auto self-start" />
        <div>
          <p className="surtitre !text-ambre">Atelier 3D · Dakar</p>
          <h1 className="mt-3 max-w-md text-5xl font-extrabold leading-[1.05]">Tout l’atelier au même endroit</h1>
          <p className="mt-4 max-w-md text-[#C3CEDA]">Commandes, demandes et devis, catalogue et paramètres.</p>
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
              <div><label htmlFor="a-id" className="etiquette">{SERVEUR ? 'E-mail' : 'Identifiant atelier'}</label><input id="a-id" type={SERVEUR ? 'email' : 'text'} autoComplete="username" value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })} className="champ" /></div>
              <div><label htmlFor="a-mdp" className="etiquette">Mot de passe</label>
                <MotDePasse id="a-mdp" valeur={f.mdp} changer={(mdp) => setF({ ...f, mdp })} autoComplete="current-password" />
              </div>
            </div>
            {err && <p role="alert" className="mt-4 rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm font-semibold text-alerte">{err}</p>}
            <button type="submit" disabled={encours || !f.id.trim() || !f.mdp} className="btn-primaire mt-6 w-full"><IA nom="cadenas" taille={18} /> Accéder au tableau de bord</button>
            {!SERVEUR && <p className="mt-4 rounded-xl bg-citron/70 p-3 text-sm text-encre"><b>Prototype :</b> <span>identifiant</span> <code className="font-bold">{ADMIN.identifiant}</code>, mot de passe <code className="font-bold">{ADMIN.motDePasse}</code>.</p>}
          </form>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Coquille */
/* Aperçu global de l'atelier, partagé par la cloche et la page Notifications */
function useApercu() {
  const { commandes, devis } = useApp()
  return [
    [commandes.filter((c) => c.statut < EN_FABRICATION).length, 'Commandes à traiter', 'admin/commandes?statut=a-traiter', 'text-encre'],
    [commandes.filter((c) => c.statut >= EN_FABRICATION && c.statut < PRETE).length, 'À l’atelier', 'admin/commandes?vue=suivi', 'text-olive'],
    [devis.filter(devisATraiter).length, 'Devis à traiter', 'admin/devis', 'text-encre'],
    [commandes.filter((c) => c.nonLu).length, 'Messages clients', 'admin/commandes', 'text-alerte'],
  ]
}

function Coquille({ section, children }) {
  const { commandes, devis } = useApp()
  const apercu = useApercu()
  const compteurs = { commandes: commandes.filter((c) => c.statut < EN_FABRICATION).length, devis: devis.filter(devisATraiter).length }
  const titre = section === 'notifications' ? 'Notifications' : SECTIONS.find(([id]) => id === section)?.[1]
  const lienPied = 'flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-bold text-[#C3CEDA] transition hover:bg-white/10 hover:text-creme'
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      {/* Menu latéral (ordinateur) */}
      <aside className="nuit sticky top-0 hidden h-screen flex-col gap-6 overflow-y-auto p-5 text-creme lg:flex">
        <div className="flex items-center justify-between gap-3"><a href="#/admin" className="block"><img src="logo-dark.svg" alt="Jeemko Lab" className="h-11 w-auto" /></a><ClocheAtelier apercu={apercu} /></div>
        <p className="-mt-3 text-xs font-extrabold uppercase tracking-[0.18em] text-ambre">Espace atelier</p>
        <nav aria-label="Espace atelier">
          <ul className="space-y-1">
            {SECTIONS.map(([id, t, , ic]) => (
              <li key={id}><a href={`#/admin/${id}`} aria-current={section === id ? 'page' : undefined} className={`flex min-h-[46px] items-center gap-2.5 rounded-xl px-2.5 text-[15px] font-bold transition-colors duration-200 ${section === id ? 'bg-ambre text-[#0E1621]' : 'text-[#C3CEDA] hover:bg-white/10 hover:text-creme'}`}>
                <IA nom={ic} /><span className="flex-1">{t}</span>
                {compteurs[id] > 0 && <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-extrabold ${section === id ? 'bg-[#0E1621] text-ambre' : 'bg-white/15 text-creme'}`}>{compteurs[id]}</span>}
              </a></li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto space-y-1 border-t border-white/10 pt-5">
          <div className="mb-3"><Preferences /></div>
          <a href="#/" className={lienPied}><IA nom="externe" taille={18} /> Voir le site public</a>
          <a href="#/admin/sortie" className={lienPied}><IA nom="sortie" taille={18} /> Se déconnecter</a>
        </div>
      </aside>

      {/* Mobile et tablette : barre du haut et rubriques en bas de l'écran */}
      <header className="nuit sticky top-0 z-40 text-creme lg:hidden">
        <div className="flex h-16 items-center gap-3 px-4">
          <a href="#/admin" className="flex-none"><img src="logo-dark.svg" alt="Jeemko Lab" className="h-9 w-auto" /></a>
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-[#C3CEDA]">{titre}</span>
          <ClocheAtelier apercu={apercu} />
        </div>
      </header>
      <nav aria-label="Rubriques" className="nuit fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto grid max-w-2xl grid-cols-5">
          {SECTIONS.map(([id, , court, ic]) => (
            <li key={id}><a href={`#/admin/${id}`} aria-current={section === id ? 'page' : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors duration-200 ${section === id ? 'text-ambre' : 'text-[#DCE5EE]'}`}>
              {section === id && <span className="absolute top-0 h-[3px] w-10 rounded-b bg-ambre" aria-hidden="true" />}
              <span className="relative"><IA nom={ic} taille={22} />{compteurs[id] > 0 && <span className="absolute -right-3 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ambre px-1 text-[11px] font-extrabold text-[#0E1621]">{compteurs[id]}</span>}</span>{court}
            </a></li>
          ))}
        </ul>
      </nav>

      <main id="contenu" className="min-w-0 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">
          {children}
          <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-pierre pt-4 text-sm font-bold text-gris lg:hidden">
            <Preferences />
            <a href="#/" className="inline-flex min-h-[44px] items-center gap-2"><IA nom="externe" taille={18} /> Voir le site public</a>
            <a href="#/admin/sortie" className="inline-flex min-h-[44px] items-center gap-2"><IA nom="sortie" taille={18} /> Se déconnecter</a>
          </div>
        </div>
      </main>
    </div>
  )
}

/* ---------------------------------------------------------------- Tableau de bord */
/* Une couleur par type d'action : vert pour faire avancer, encre pour remettre, contour pour suivre */
const BOUTON_ACTION = ['btn-valide', 'btn-valide', 'btn-contour', 'btn-contour', 'btn-noir', 'btn-contour']

function PhasePilote({ livrees, encours, objectif }) {
  const r = 42, C = 2 * Math.PI * r
  const faites = Math.min(livrees, objectif)
  const part = faites / objectif
  return (
    <section className="carte p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="surtitre">Phase pilote</p><h2 className="mt-0.5 text-lg font-extrabold leading-snug">{`Les ${objectif} premières commandes`}</h2></div>
        <span className="flex-none whitespace-nowrap rounded-full bg-citron px-2.5 py-1 text-xs font-extrabold text-olive">{Math.round(part * 100)} %</span>
      </div>
      <div className="mt-4 flex items-center gap-5">
        <div className="relative h-24 w-24 flex-none" role="meter" aria-valuemin={0} aria-valuemax={objectif} aria-valuenow={faites} aria-label="Commandes pilotes livrées">
          <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="48" cy="48" r={r} fill="none" stroke="rgb(var(--pierre))" strokeWidth="10" />
            <circle cx="48" cy="48" r={r} fill="none" stroke="#F4BD3F" strokeWidth="10" strokeDasharray={`${C * part} ${C}`} className="transition-all duration-700" />
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            <p className="font-titre text-xl font-extrabold leading-none">{faites}/{objectif}</p><p className="mt-1 text-[11px] font-bold leading-none text-gris">livrées</p>
          </div>
        </div>
        <ol className="grid min-w-0 flex-1 grid-cols-5 gap-2" aria-label="Avancement des commandes pilotes">
          {Array.from({ length: objectif }).map((_, i) => {
            const etat = i < livrees ? 'livrée' : i < livrees + encours ? 'en cours' : 'à venir'
            return (
              <li key={i} className={`relative grid h-9 place-items-center rounded-lg border text-[13px] font-extrabold ${{ 'livrée': 'border-valide bg-[#E3F5EA] text-valide', 'en cours': 'border-ambre bg-citron text-olive', 'à venir': 'border-transparent bg-pierre/70 text-gris' }[etat]}`}>
                <span>{i + 1}</span><span className="sr-only">{etat}</span>
                {i < livrees && <span className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={10} /></span>}
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

function Tableau() {
  const { commandes, devis } = useApp()
  const nb = (f) => commandes.filter(f).length
  const livrees = nb((c) => c.statut === LIVREE)
  const comptees = commandes.filter((c) => etatPaiement(c) !== 'rembourse')
  const somme = (f) => comptees.reduce((s, c) => s + f(c), 0)
  const total = somme((c) => c.total), recu = somme(dejaRecu)
  const partRecue = total ? Math.min(100, Math.round((recu / total) * 100)) : 0
  const aTraiter = devis.filter(devisATraiter)
  // Les commandes actives les plus anciennes d'abord
  const prioritaires = commandes.filter((c) => c.statut < LIVREE).sort((a, b) => (a.date > b.date ? 1 : -1)).slice(0, 4)
  const cartes = [
    ['À traiter', nb((c) => c.statut < EN_FABRICATION), 'Reçues ou validées', 'horloge', 'commandes?statut=a-traiter'],
    ['En fabrication', nb((c) => c.statut >= EN_FABRICATION && c.statut < PRETE), `Dont ${nb((c) => c.statut === 3)} en contrôle qualité`, 'cube', 'commandes?statut=a-l-atelier'],
    ['Prêtes à remettre', nb((c) => c.statut === PRETE), 'À remettre au client', 'boite', `commandes?statut=${PRETE}`],
    ['Chiffre d’affaires', fcfa(total), `Total des ${comptees.length} commandes`, 'tendance', 'commandes'],
  ]
  return (
    <>
      <EnTeteSection surtitre="Atelier Dakar" titre="Tableau de bord" texte="Ce qui demande votre attention aujourd’hui.">
        <a href="#/admin/commandes" className="btn-primaire"><IA nom="commandes" taille={18} /> Voir les commandes</a>
      </EnTeteSection>
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        {cartes.map(([t, v, sous, ic, lien], i) => (
          <li key={t} className={i < 2 ? 'kpi-1' : 'kpi-2'}><a href={`#/admin/${lien}`} className={`carte carte-survol flex h-full flex-col p-4 sm:p-5 ${i === 0 ? 'carte-urgente' : ''}`}>
            <span className="flex items-start justify-between gap-2"><span className="text-sm font-bold leading-tight">{t}</span><IA nom={ic} taille={20} className="flex-none text-olive" /></span>
            <span className={`mt-2 whitespace-nowrap font-titre font-extrabold leading-none ${i === 3 ? 'text-lg min-[400px]:text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'}`}>{v}</span>
            <span className="mt-2 text-xs leading-snug text-gris">{sous}</span>
            {i === 3 && <>
              <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-pierre" aria-hidden="true"><span className="block h-full rounded-full bg-valide" style={{ width: `${partRecue}%` }} /></span>
              <span className="mt-2 text-xs leading-snug text-gris"><span>{`${fcfa(recu)} encaissés`}</span><span className="hidden sm:inline"> · <span>{`${livrees} livrée${livrees > 1 ? 's' : ''}`}</span></span></span>
            </>}
          </a></li>
        ))}
      </ul>
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_372px]">
        <section className="carte overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-pierre p-5"><h2 className="text-lg font-extrabold sm:text-xl">Commandes prioritaires</h2><a href="#/admin/commandes?statut=a-traiter" className="inline-flex min-h-[40px] flex-none items-center gap-1 text-sm font-bold text-olive hover:underline"><span>Tout voir</span> <span aria-hidden="true">→</span></a></div>
          {prioritaires.length ? (
            <ul className="divide-y divide-pierre">
              {prioritaires.map((c) => (
                <li key={c.code} className="ligne-survol relative flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:flex-nowrap sm:px-5">
                  <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                    <p className="flex flex-wrap items-center gap-2"><b>{`Commande ${c.code}`}</b><PastilleStatut s={c.statut} /></p>
                    <p className="mt-0.5 truncate text-sm text-gris">{c.nom} · {c.lignes.map((l) => l.nom).join(' + ')}</p>
                  </div>
                  <span className="mr-auto whitespace-nowrap text-sm font-extrabold sm:mr-0">{fcfa(c.total)}</span>
                  <a href={`#/admin/commandes?code=${c.code}`} aria-label={`${ACTION_STATUT[c.statut]} ${c.code}`} className={`${BOUTON_ACTION[c.statut]} !px-3 text-sm after:absolute after:inset-0 sm:min-w-[96px]`}>{ACTION_STATUT[c.statut]}</a>
                </li>
              ))}
            </ul>
          ) : <p className="p-6 text-center text-gris">Aucune commande en cours.</p>}
        </section>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-1">
          <section className="carte p-5">
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><span>Devis à traiter</span>{aTraiter.length > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-pierre px-1.5 font-sans text-xs font-extrabold">{aTraiter.length}</span>}</h2>
            {aTraiter.length ? <ul className="mt-1 text-sm">{aTraiter.slice(0, 3).map((d) => <li key={d.code}><a href={`#/admin/devis?code=${d.code}`} className="flex min-h-[40px] items-center gap-2.5 hover:underline"><span className="h-1.5 w-1.5 flex-none rounded-full bg-encre" aria-hidden="true" /><span className="line-clamp-2"><span>{objetDevis(d)}</span>{d.contact && <span className="text-gris"> ({d.contact})</span>}</span></a></li>)}</ul> : <p className="mt-2 text-sm text-gris">Aucune nouvelle demande.</p>}
            <a href="#/admin/devis" className="mt-1 inline-flex min-h-[40px] items-center gap-1 text-sm font-bold text-olive hover:underline"><span>Traiter les devis</span> <span aria-hidden="true">→</span></a>
          </section>
          <PhasePilote livrees={livrees} encours={nb((c) => c.statut < LIVREE)} objectif={LIMITES.objectifPilote} />
        </div>
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- Notifications */
const FILTRES_NOTIF = [['toutes', 'Toutes'], ['non-lues', 'Non lues'], ['commande', 'Commandes'], ['paiement', 'Paiements'], ['devis', 'Devis'], ['avis', 'Avis']]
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
      <EnTeteSection surtitre="Notifications" titre="Activité de l’atelier" texte="Nouvelles commandes, paiements et demandes de devis.">
        {nonLues.length > 0 && <button type="button" onClick={() => marquerLues(nonLues.map((a) => a.id))} className="btn-contour"><IconeNotif nom="coche" taille={18} /> Tout marquer comme lu</button>}
      </EnTeteSection>
      <section aria-label="Aperçu global" className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {apercu.map(([n, t, lien, ton]) => (
          <a key={t} href={`#/${lien}`} className="carte carte-survol p-4">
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
          return <button key={id} type="button" onClick={() => setFiltre(id)} aria-pressed={filtre === id} className={`puce !min-h-[44px] whitespace-nowrap ${filtre === id ? 'puce-on' : ''}`}>{t}{n > 0 && <span className="opacity-70">({n})</span>}</button>
        })}
      </div>
      {groupes.length ? groupes.map(([j, l]) => (
        <section key={j} className="mb-5">
          <h2 className="mb-2 px-1 text-xs font-extrabold uppercase tracking-[0.14em] text-gris">{j}</h2>
          <ul className="carte space-y-1 p-2">{l.map((a) => <LigneAlerte key={a.id} a={a} ouvrir={ouvrir} grand />)}</ul>
        </section>
      )) : <Vide icone="alerte" titre="Aucune notification dans cette catégorie" />}
      <p className="mt-2 text-sm text-gris">
        <span>Les clients reçoivent aussi une notification à chaque changement de statut, devis chiffré ou livraison.</span>{' '}
        <button type="button" onClick={() => signaler({ pour: 'atelier', type: 'commande', titre: 'Notification de test', texte: 'Tout fonctionne : les nouvelles alertes s’affichent ici et sur la cloche.', lien: 'admin/notifications' })} className="font-bold text-encre underline">Envoyer une notification de test</button>
      </p>
    </>
  )
}

function Sortie() {
  const { setAtelier } = useApp()
  useEffect(() => { setAtelier(false); window.location.replace('#/admin') }, [setAtelier])
  return null
}

const VUES = { tableau: Tableau, notifications: Notifications, commandes: Commandes, devis: Demandes, catalogue: Catalogue, reglages: Parametres, sortie: Sortie }

export default function Admin() {
  const { atelier, route, serveurEtat } = useApp()
  const nouvelle = REDIRECTIONS[route.id]
  useEffect(() => { if (nouvelle) window.location.replace(`#/admin/${nouvelle}`) }, [nouvelle])
  if (SERVEUR && atelier === null) return <Chargement texte="Ouverture de l’espace atelier…" />
  if (!atelier) return <ConnexionAtelier />
  if (nouvelle) return null
  const section = VUES[route.id] ? route.id : 'tableau'
  const Vue = VUES[section]
  return <Coquille section={section}><div key={section + route.query.toString()} className="admin-fondu">{!SERVEUR || serveurEtat.pret || section === 'sortie' ? <Vue /> : serveurEtat.erreur
    ? <Vide erreur titre="Commandes indisponibles" action={<button type="button" onClick={serveurEtat.charger} className="btn-primaire">Réessayer</button>}>Vérifiez votre connexion internet, puis réessayez.</Vide>
    : <Chargement texte="Chargement des commandes…" />}</div></Coquille>
}
