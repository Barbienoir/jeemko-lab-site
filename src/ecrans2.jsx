import { packsVisibles } from './packs.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { Icone, Conteneur, TitrePage, Pastille, CarteProduit, Fil, lienWhatsApp, IconeWhatsApp } from './ui.jsx'
import { PRODUITS, CATEGORIES, STATUTS, STATUTS_DETAIL, fcfa, prixDepart, cheminSuivi } from './data.js'
import { FormCompte, FormConnexion } from './compte.jsx'
import { BoutonRecu } from './suivi.jsx'

const sansAccents = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/* ---------- Rechercher : récentes, suggestions, résultats et « aucun résultat » ---------- */
const SUGGESTIONS = ['Porte-clés prénom', 'Support téléphone', 'Vase', 'Cadeau', 'École', 'Bureau', 'Dragon']

export function Recherche() {
  const { route, aller } = useApp()
  const [q, setQ] = useState(route.query.get('q') || '')
  const [recentes, setRecentes] = useState(() => { try { return JSON.parse(localStorage.getItem('jeemko.recherches')) || [] } catch { return [] } })
  const champ = useRef(null)
  useEffect(() => { champ.current?.focus() }, [])
  const qRoute = route.query.get('q') || ''
  useEffect(() => { if (qRoute) setQ(qRoute) }, [qRoute])
  const memoriser = (t) => {
    const v = t.trim(); if (!v) return
    const l = [v, ...recentes.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 6)
    setRecentes(l); try { localStorage.setItem('jeemko.recherches', JSON.stringify(l)) } catch { /* rien */ }
  }
  const effacerRecentes = () => { setRecentes([]); try { localStorage.removeItem('jeemko.recherches') } catch { /* rien */ } }
  const resultats = useMemo(() => {
    const mots = sansAccents(q).split(/\s+/).filter((m) => m.length > 1)
    if (!mots.length) return []
    return PRODUITS.filter((p) => {
      const cat = CATEGORIES.find((c) => c.id === p.cat)?.nom || ''
      const t = sansAccents(`${p.nom} ${p.desc} ${cat} ${p.badge || ''}`)
      return mots.some((m) => t.includes(m.replace(/s$/, '')))
    })
  }, [q])
  const lancer = (t) => { setQ(t); memoriser(t) }
  const populaires = [...PRODUITS].sort((a, b) => b.populaire - a.populaire).slice(0, 4)
  return (
    <Conteneur className="max-w-5xl py-8">
      <TitrePage surtitre="Catalogue" titre="Rechercher">Que souhaitez-vous fabriquer ?</TitrePage>
      <form role="search" onSubmit={(e) => { e.preventDefault(); memoriser(q) }} className="sticky top-[76px] z-20 -mx-1 mb-6 px-1 py-1 md:top-24">
        <label htmlFor="q-recherche" className="sr-only">Rechercher un objet</label>
        <div className="flex h-14 items-center gap-2 rounded-full border border-white/90 bg-white/85 pl-5 pr-2 shadow-verre backdrop-blur-xl focus-within:border-encre">
          <Icone nom="recherche" className="flex-none text-gris" />
          <input ref={champ} id="q-recherche" type="text" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un objet…" className="w-full bg-transparent text-[17px] outline-none" autoComplete="off" />
          {q && <button type="button" onClick={() => { setQ(''); champ.current?.focus() }} className="grid h-10 w-10 flex-none place-items-center rounded-full hover:bg-pierre" aria-label="Effacer la recherche"><Icone nom="croix" taille={18} /></button>}
          <button type="submit" className="btn-primaire hidden !min-h-[44px] flex-none !px-4 text-sm sm:inline-flex">Chercher</button>
        </div>
      </form>

      {!q.trim() ? (
        <div className="grid gap-6 md:grid-cols-[1fr_1.3fr]">
          <div className="space-y-6">
            <section className="carte p-5">
              <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-extrabold">Recherches récentes</h2>{recentes.length > 0 && <button type="button" onClick={effacerRecentes} className="text-sm font-bold text-gris underline">Effacer</button>}</div>
              {recentes.length ? (
                <ul className="divide-y divide-pierre/70">{recentes.map((r) => (
                  <li key={r}><button type="button" onClick={() => lancer(r)} className="flex min-h-[48px] w-full items-center gap-3 text-left text-[15px] font-semibold hover:text-olive"><Icone nom="horloge" taille={18} className="text-gris" />{r}<Icone nom="fleche" taille={16} className="ml-auto text-gris" /></button></li>
                ))}</ul>
              ) : <p className="text-[15px] text-gris">Vos dernières recherches apparaîtront ici.</p>}
            </section>
            <section className="carte p-5">
              <h2 className="mb-3 text-xl font-extrabold">Suggestions</h2>
              <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => lancer(s)} className="puce">{s}</button>)}</div>
            </section>
          </div>
          <section>
            <div className="mb-3 flex items-end justify-between"><h2 className="text-xl font-extrabold">Les plus demandés</h2><a href="#/categories" className="text-sm font-bold text-olive underline underline-offset-4">Toutes les catégories</a></div>
            <div className="grid grid-cols-2 gap-3">{populaires.map((p) => <CarteProduit key={p.id} p={p} />)}</div>
          </section>
        </div>
      ) : resultats.length ? (
        <section aria-live="polite">
          <p className="mb-4 text-sm font-bold">{resultats.length} résultat{resultats.length > 1 ? 's' : ''} pour « {q.trim()} »</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">{resultats.map((p) => <CarteProduit key={p.id} p={p} />)}</div>
        </section>
      ) : (
        <section aria-live="polite" className="givre mx-auto max-w-2xl rounded-[2rem] p-8 text-center md:p-12">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white shadow-verre"><Icone nom="recherche" taille={30} className="text-gris" /></span>
          <h2 className="mt-4 text-3xl font-extrabold">Aucun résultat</h2>
          <p className="mt-2 text-gris">Aucun objet ne correspond à « {q.trim()} ». Essayez un autre mot, ou décrivez-nous votre idée : nous la fabriquons sur mesure.</p>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => { setQ(''); champ.current?.focus() }} className="btn-primaire">Effacer la recherche</button>
            <button type="button" onClick={() => aller('catalogue')} className="btn-contour">Voir toutes les créations</button>
          </div>
          <a href="#/sur-mesure" className="mt-4 inline-block text-sm font-bold text-olive underline">Faire une demande sur mesure</a>
        </section>
      )}
    </Conteneur>
  )
}

/* ---------- Toutes les catégories ---------- */
const VISUELS_CAT = { accessoires: 'photos/pc-prenoms-3d.jpg', supports: 'photos/support-vague.jpg', deco: 'photos/vase-spirale.jpg', bureau: 'photos/organiseur.jpg', evenements: 'photos/pc-coeur-merci.jpg', education: 'real/braille.jpg' }
const ACCROCHES = { accessoires: 'Porte-clés, médailles, petits cadeaux.', supports: 'Téléphone, tablette, ordinateur.', deco: 'Vases, cache-pots, horloges.', bureau: 'Organiseurs, pots, plaques.', evenements: 'Fêtes, mariages, cadeaux d’équipe.', education: 'Braille, chiffres, jeux et formes.' }

export function Categories() {
  const { config } = useApp()
  const n = (c) => PRODUITS.filter((p) => p.cat === c).length
  const des = (c) => { const l = PRODUITS.filter((p) => p.cat === c); return l.length ? Math.min(...l.map(prixDepart)) : null }
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Catalogue" titre="Toutes les catégories">Des objets utiles, à votre façon. Choisissez un univers pour voir ses créations.</TitrePage>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        <a href="#/packs" className="carte group flex items-center gap-4 p-3 ring-2 ring-ambre transition hover:-translate-y-0.5 sm:flex-col sm:items-stretch sm:p-2.5">
          <span className="block h-24 w-24 flex-none overflow-hidden rounded-2xl sm:h-auto sm:w-auto"><img src="packs/bureau-noir.jpg" alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105 sm:aspect-[4/3]" /></span>
          <span className="min-w-0 flex-1 sm:px-2 sm:pb-2">
            <span className="flex items-center justify-between gap-2"><b className="text-lg leading-tight">Packs personnalisables</b><Icone nom="fleche" taille={18} className="flex-none text-gris transition group-hover:translate-x-0.5 group-hover:text-encre" /></span>
            <span className="mt-0.5 block text-sm text-gris">Bureau, cadeaux, étudiant, entreprise, décoration, Noël : plusieurs objets assortis, −10 %.</span>
            <span className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold"><Pastille>{packsVisibles(config).length} packs</Pastille><Pastille ton="ambre">Nouveau</Pastille></span>
          </span>
        </a>
        {CATEGORIES.map((c) => (
          <a key={c.id} href={`#/catalogue?cat=${c.id}`} className="carte group flex items-center gap-4 p-3 transition hover:-translate-y-0.5 sm:flex-col sm:items-stretch sm:p-2.5">
            <span className="block h-24 w-24 flex-none overflow-hidden rounded-2xl sm:h-auto sm:w-auto"><img src={VISUELS_CAT[c.id]} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105 sm:aspect-[4/3]" /></span>
            <span className="min-w-0 flex-1 sm:px-2 sm:pb-2">
              <span className="flex items-center justify-between gap-2"><b className="text-lg leading-tight">{c.nom}</b><Icone nom="fleche" taille={18} className="flex-none text-gris transition group-hover:translate-x-0.5 group-hover:text-encre" /></span>
              <span className="mt-0.5 block text-sm text-gris">{ACCROCHES[c.id]}</span>
              <span className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold"><Pastille>{n(c.id)} objet{n(c.id) > 1 ? 's' : ''}</Pastille>{des(c.id) && <Pastille ton="ambre">dès {fcfa(des(c.id))}</Pastille>}</span>
            </span>
          </a>
        ))}
      </div>
      <div className="nuit mt-8 flex flex-col items-start gap-4 rounded-[2rem] p-6 text-creme md:flex-row md:items-center md:justify-between md:p-8">
        <div><p className="text-2xl font-extrabold">Vous ne trouvez pas votre objet ?</p><p className="text-creme/75">Décrivez votre besoin, l’atelier vous propose une forme et un prix.</p></div>
        <div className="flex flex-wrap gap-2"><a href="#/sur-mesure" className="btn-primaire">Demande sur mesure</a><a href="#/recherche" className="btn-contour !bg-white/10 !text-creme">Rechercher</a></div>
      </div>
    </Conteneur>
  )
}

/* ---------- Espace compte : connexion, création, accès perdu ---------- */
const AVANTAGES = [
  ['Vos commandes au même endroit', 'Retrouvez le détail et le suivi de fabrication.'],
  ['Vos objets à portée de main', 'Gardez vos créations favorites pour plus tard.'],
  ['Tout va plus vite', 'Vos coordonnées de livraison sont déjà remplies.'],
]
const TITRES_COMPTE = {
  connexion: ['Heureux de vous retrouver', 'La suite de vos idées.', 'Votre numéro et votre code PIN suffisent. PIN oublié ? Recevez un code par SMS ou par e-mail.'],
  inscription: ['Votre espace, à votre rythme', 'Vos créations. Votre espace.', 'Vos coordonnées et votre adresse sont gardées : la livraison se remplit toute seule à la commande.'],
}

export function Connexion() {
  const { route, utilisateur, inscrire, aller } = useApp()
  const [mode, setMode] = useState(route.id === 'inscription' ? 'inscription' : 'connexion')
  useEffect(() => { if (utilisateur) aller('') }, [utilisateur]) // eslint-disable-line react-hooks/exhaustive-deps
  const changer = (m) => { setMode(m); window.scrollTo(0, 0) }
  const [surtitre, titre, intro] = TITRES_COMPTE[mode]
  return (
    <Conteneur className="py-8 md:py-12">
      <nav aria-label="Fil d’Ariane" className="mb-4 text-xs font-bold uppercase tracking-wider text-gris"><a href="#/" className="hover:underline">Accueil</a> / Espace compte</nav>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_460px] lg:gap-14">
        <div>
          <p className="surtitre mb-2">{surtitre}</p>
          <h1 className="text-[38px] font-extrabold leading-[1.02] md:text-6xl">{titre}</h1>
          <p className="mt-4 max-w-xl text-lg text-gris">{intro}</p>
          <ol className="mt-8 hidden gap-4 sm:grid sm:grid-cols-3 lg:grid-cols-1">
            {AVANTAGES.map(([t, d], i) => (
              <li key={t} className="carte p-4 lg:flex lg:items-start lg:gap-4 lg:p-5"><span className="font-titre text-2xl font-extrabold text-olive">0{i + 1}</span><span className="mt-1 block lg:mt-0"><b className="block">{t}</b><span className="text-sm text-gris">{d}</span></span></li>
            ))}
          </ol>
        </div>
        <section className="givre rounded-[2rem] p-5 md:p-7" aria-label="Formulaire du compte">
          <div role="tablist" className="mb-5 grid grid-cols-2 rounded-xl bg-pierre/80 p-1">
            {[['connexion', 'Se connecter'], ['inscription', 'Créer un compte']].map(([id, t]) => (<button key={id} role="tab" type="button" aria-selected={mode === id} onClick={() => changer(id)} className={`min-h-[44px] rounded-lg text-sm font-bold ${mode === id ? 'bg-white shadow-sm' : 'text-gris'}`}>{t}</button>))}
          </div>
          {mode === 'inscription' ? <FormCompte onValider={inscrire} libelle="Créer mon compte" /> : <FormConnexion key={route.id || 'c'} depart={route.id === 'oubli' ? 'oubli' : 'tel'} versInscription={() => changer('inscription')} />}
          <div className="mt-5 rounded-2xl bg-ambre/90 p-4">
            <p className="font-bold">Le compte est facultatif et ne bloque jamais une commande.</p>
            <a href="#/catalogue" className="btn-contour mt-3 w-full !bg-white">Continuer sans compte</a>
          </div>
        </section>
      </div>
    </Conteneur>
  )
}

/* ---------- Mon compte : détail d’une commande ---------- */
export function DetailCommande() {
  const { route, commandes, utilisateur, demanderCompte, ajouterAuPanier, notifier } = useApp()
  const c = commandes.find((x) => x.code === route.id)
  if (!utilisateur) return (
    <Conteneur className="max-w-xl py-12 text-center">
      <h1 className="text-3xl font-extrabold">Détail de la commande</h1>
      <p className="mt-2 text-gris">Connectez-vous pour voir le détail de vos commandes, ou suivez-la sans compte avec votre code.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2"><button type="button" onClick={() => demanderCompte()} className="btn-primaire">Me connecter</button><a href={`#/suivi/${route.id || ''}`} className="btn-contour">Suivre sans compte</a></div>
    </Conteneur>
  )
  if (!c || c.tel !== utilisateur.tel) return (
    <Conteneur className="max-w-xl py-12 text-center">
      <h1 className="text-3xl font-extrabold">Commande introuvable</h1>
      <p className="mt-2 text-gris">Cette commande n’est pas liée au numéro +221 {utilisateur.tel}.</p>
      <a href="#/profil?onglet=commandes" className="btn-primaire mt-6">Mes commandes</a>
    </Conteneur>
  )
  const reste = c.total - c.acompte
  const date = new Date(c.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
  const recommander = () => {
    c.lignes.forEach((l) => { const p = PRODUITS.find((x) => l.nom.startsWith(x.nom)); if (p) ajouterAuPanier({ id: p.id, couleur: 'ambre', qte: l.qte, taille: 'M', texte: '', prix: l.prix }) })
    notifier('Objets remis dans le panier', { libelle: 'Voir le panier', fn: () => { window.location.hash = '/panier' } })
  }
  return (
    <Conteneur className="py-8">
      <nav aria-label="Fil d’Ariane" className="mb-4 text-xs font-bold uppercase tracking-wider text-gris"><a href="#/" className="hover:underline">Accueil</a> / <a href="#/profil?onglet=commandes" className="hover:underline">Mon compte</a> / Commande {c.code}</nav>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-4xl font-extrabold md:text-5xl">Commande {c.code}</h1><p className="mt-1 text-gris">Passée le {date} · payée par {c.paiement || 'Wave'}</p></div>
        <Pastille ton={c.statut === 4 ? 'vert' : 'ambre'}>{STATUTS[c.statut]}</Pastille>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section className="carte p-5 md:p-6">
            <h2 className="mb-4 text-xl font-extrabold">Vos objets</h2>
            <ul className="divide-y divide-pierre/70">{c.lignes.map((l, i) => {
              const p = PRODUITS.find((x) => l.nom.startsWith(x.nom))
              return (
                <li key={i} className="flex items-center gap-4 py-3">
                  <span className="h-16 w-16 flex-none overflow-hidden rounded-xl bg-gradient-to-br from-white to-glace/70">{p?.photo ? <img src={p.photo} alt="" className="h-full w-full object-cover" /> : <Icone nom="cube" taille={28} className="m-auto mt-4 text-gris" />}</span>
                  <div className="min-w-0 flex-1"><b className="block truncate">{l.nom}</b><span className="text-sm text-gris">{l.couleur} · quantité {l.qte}</span></div>
                  <b className="whitespace-nowrap">{fcfa(l.prix * l.qte)}</b>
                </li>
              )
            })}</ul>
          </section>
          <section className="carte p-5 md:p-6">
            <h2 className="mb-4 text-xl font-extrabold">Étapes de fabrication</h2>
            <Fil etape={c.statut} />
            <p className="mt-5 rounded-xl bg-creme p-3 text-sm">{STATUTS_DETAIL[c.statut]}</p>
          </section>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <section className="carte space-y-2 p-5 text-[15px]">
            <h2 className="mb-2 text-xl font-extrabold">Paiement</h2>
            <div className="flex justify-between"><span>Total</span><b>{fcfa(c.total)}</b></div>
            <div className="flex justify-between"><span>Acompte payé</span><b className="text-valide">{fcfa(c.acompte)}</b></div>
            <div className="flex justify-between border-t border-pierre pt-2"><span>{c.statut === 4 ? 'Solde' : 'Reste à la livraison'}</span><b>{c.statut === 4 ? 'Réglé' : fcfa(reste)}</b></div>
          </section>
          <section className="carte p-5 text-[15px]">
            <h2 className="mb-2 text-xl font-extrabold">Livraison</h2>
            <p>{c.nom}</p><p className="text-gris">{c.zone.split(' (')[0]}{c.adresse ? ` · ${c.adresse}` : ''}</p><p className="text-gris">+221 {c.tel}</p>
          </section>
          <div className="grid gap-2">
            <a href={`#/${cheminSuivi(c.code)}`} className="btn-primaire">Suivre la fabrication</a>
            <BoutonRecu commande={c} texte="Télécharger le reçu (PDF)" className="btn-contour" />
            <button type="button" onClick={recommander} className="btn-contour">Recommander ces objets</button>
            <a href={lienWhatsApp(`Bonjour, une question sur ma commande ${c.code}`)} target="_blank" rel="noreferrer" className="btn-contour"><IconeWhatsApp /> Une question ?</a>
          </div>
        </aside>
      </div>
    </Conteneur>
  )
}
