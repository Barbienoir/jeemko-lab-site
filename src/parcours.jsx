/* Parcours V2 : « Envie d'un objet ? » → univers → objets les plus demandés → personnalisation.
   Le client n'est pas forcé de passer par un catalogue : il choisit une gamme, ou demande librement
   ce qu'il veut (texte, photo ou fichier STL). */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { PRODUITS, UNIVERS, CATEGORIES, REALISATIONS, LIMITES, dansUnivers, universDe, suggestions, deviner, fcfa, prixDepart, cheminDevis } from './data.js'
import { Icone, CarteProduit, Conteneur, ImageCarte, TitrePage } from './ui.jsx'
import { Temoignages } from './avis.jsx'
import { EncartEquipes } from './accueil.jsx'

const populaires = (l) => [...l].sort((a, b) => (b.populaire || 0) - (a.populaire || 0))
const sansAccents = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/* Fichier STL choisi sur la page Demande, repris par le Studio */
let stlEnAttente = null
export const prendreStlEnAttente = () => { const f = stlEnAttente; stlEnAttente = null; return f }

/* Tuile d'un univers */
function TuileUnivers({ u }) {
  return (
    <a href={`#/univers/${u.id}`} className="carte group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-encre">
      <ImageCarte src={u.photo} alt="" ratio="aspect-[4/3]" />
      <span className="flex flex-1 flex-col gap-1 p-3 md:px-4 md:pb-4">
        <b className="font-titre text-[17px] leading-tight md:text-xl">{u.nom}</b>
        <span className="hidden text-sm text-gris md:block">{u.accroche}</span>
      </span>
    </a>
  )
}

/* Encart « Rien ne vous intéresse ? » : demande libre, photo ou STL */
export function EncartDemande({ u }) {
  return (
    <section className="nuit mt-6 grid gap-4 rounded-3xl p-5 text-creme md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-7">
      <div>
        <h2 className="text-2xl font-extrabold md:text-3xl">Rien ne vous intéresse ?</h2>
        <p className="mt-1 text-[#C3CEDA]">Vous n’avez pas trouvé ce que vous cherchez ? Décrivez votre besoin ou envoyez-nous une photo. Nous étudions votre idée et vous proposons une solution adaptée.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
        <a href={`#/demande${u ? `?u=${u}` : ''}`} className="btn-primaire text-sm"><Icone nom="etincelle" taille={18} /> Décrire mon idée</a>
        <a href={`#/demande?mode=photo${u ? `&u=${u}` : ''}`} className="btn border border-white/30 text-sm text-creme hover:bg-white/10"><Icone nom="envoi" taille={18} /> Envoyer une photo</a>
        <a href="#/demande?mode=stl" className="btn border border-white/30 text-sm text-creme hover:bg-white/10"><Icone nom="fichier" taille={18} /> Importer un STL</a>
      </div>
    </section>
  )
}

/* Carrousel de l'accroche : fondu automatique, pause (bouton, survol ou clavier), points et balayage au doigt */
const PHOTOS_ACCROCHE = [
  ['photos/marque-porte-cles.jpg', 'Porte-clés jaune et son étiquette Jeemko Lab'],
  ['photos/marque-support-tel.jpg', 'Support de téléphone noir avec carte Jeemko Lab'],
  ['photos/marque-pot.jpg', 'Pot hexagonal jaune personnalisé'],
  ['photos/marque-volumes.jpg', 'Volumes éducatifs : cube, sphère, cylindre et cône'],
  ['photos/pc-prenoms-3d.jpg', 'Porte-clés prénoms en relief'],
  ['photos/vase-spirale.jpg', 'Vase spirale rouge'],
  ['photos/support-vague.jpg', 'Supports de téléphone en vague'],
  ['photos/dragons.jpg', 'Dragons articulés multicolores'],
]
const mouvementReduit = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
function CarrouselAccroche() {
  const n = PHOTOS_ACCROCHE.length
  const [vue, setVue] = useState(0)
  const [lecture, setLecture] = useState(() => !mouvementReduit())
  const [retenu, setRetenu] = useState(false) // survol à la souris ou focus clavier
  const depart = useRef(null)
  useEffect(() => {
    if (!lecture || retenu) return
    const id = setTimeout(() => setVue((v) => (v + 1) % n), 4200)
    return () => clearTimeout(id)
  }, [lecture, retenu, vue, n])
  const finGeste = (e) => {
    if (depart.current === null) return
    const dx = e.changedTouches[0].clientX - depart.current
    depart.current = null
    if (Math.abs(dx) > 40) setVue((v) => (v + (dx < 0 ? 1 : n - 1)) % n)
  }
  return (
    <div role="group" aria-roledescription="carrousel" aria-label="Objets imprimés par Jeemko Lab" className="relative"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setRetenu(true) }} onPointerLeave={() => setRetenu(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setRetenu(true) }} onBlur={() => setRetenu(false)}
      onTouchStart={(e) => { depart.current = e.touches[0].clientX }} onTouchEnd={finGeste} onTouchCancel={() => { depart.current = null }}>
      <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[2rem] bg-pierre/40">
        {PHOTOS_ACCROCHE.map(([src, alt], i) => (
          <img key={src} src={src} alt={i === vue ? alt : ''} aria-hidden={i !== vue} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 motion-reduce:transition-none ${i === vue ? 'opacity-100' : 'opacity-0'}`} />
        ))}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0E1621]/55 to-transparent" aria-hidden="true" />
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <div className="flex">
            {PHOTOS_ACCROCHE.map(([src, alt], i) => (
              <button key={src} type="button" onClick={() => setVue(i)} aria-label={`Photo ${i + 1} : ${alt}`} aria-current={i === vue ? 'true' : undefined} className="grid h-11 w-6 place-items-center">
                <span className={`block h-2 rounded-full transition-all ${i === vue ? 'w-5 bg-[#F4BD3F]' : 'w-2 bg-[#F1F5F9]'}`} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setLecture(!lecture)} aria-label={lecture ? 'Mettre le carrousel en pause' : 'Lancer le carrousel'} className="grid h-11 w-11 flex-none place-items-center rounded-full bg-[#0E1621]/80 text-[#F1F5F9] hover:bg-[#0E1621]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={lecture ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5v14l11-7z'} /></svg>
          </button>
        </div>
      </div>
      <span className="absolute -top-4 right-4 rotate-3 rounded-2xl border-2 border-[#0E1621] bg-[#FFFFFF] px-3 py-1.5 font-titre text-sm font-extrabold text-[#0E1621] md:px-4 md:py-2 md:text-lg">Fabriqué à Dakar</span>
    </div>
  )
}

/* ------------------------------------------------------------------ Accueil */
const FILTRES_ACCUEIL = [['tous', 'Tout'], ['accessoires', 'Porte-clés et accessoires'], ['supports', 'Supports'], ['bureau', 'Bureau'], ['deco', 'Décoration'], ['education', 'Éducation']]

/* Les trois façons de commencer. Une photo, une action, un résultat : le client choisit selon ce qu'il a déjà. */
const PORTES = [
  ['#/catalogue', 'photos/pc-prenoms-3d.jpg', 'Personnaliser un objet', 'Couleur, texte, taille, logo'],
  ['#/demande?mode=stl', 'photos/vase-spirale.jpg', 'Imprimer mon fichier 3D', 'Fichier STL, vérifié avant impression'],
  ['#/demande?mode=photo', 'photos/deco-cerf-ajoure.jpg', 'Partir d’une photo ou d’une idée', 'L’atelier vous propose un prix'],
]
function TroisPortes() {
  return (
    <ul className="relative mt-7 space-y-2.5">
      <span className="absolute bottom-10 left-[43px] top-10 w-1 bg-fil" aria-hidden="true" />
      {PORTES.map(([lien, photo, t, d]) => (
        <li key={lien}>
          <a href={lien} className="group relative flex min-h-[88px] items-center gap-4 rounded-2xl border border-[#C3CFDA] bg-white p-2.5 pr-4 transition hover:border-encre">
            <img src={photo} alt="" className="h-[68px] w-[68px] flex-none rounded-xl border-[3px] border-fil object-cover" />
            <span className="min-w-0 flex-1"><b className="block font-titre text-lg leading-tight md:text-xl">{t}</b><span className="mt-0.5 block text-[15px] leading-snug text-gris">{d}</span></span>
            <Icone nom="fleche" taille={22} className="flex-none transition group-hover:translate-x-1" />
          </a>
        </li>
      ))}
    </ul>
  )
}

/* Le parcours complet, relié par le fil : ce que fait le client, puis l'atelier */
const PARCOURS_ACCUEIL = [
  ['Vous créez', 'Un modèle à personnaliser, un fichier ou une idée.'],
  ['Vous versez l’acompte', 'L’atelier le vérifie, puis le délai commence.'],
  ['Nous imprimons', 'En PLA+, couche par couche, chaque pièce est contrôlée.'],
  ['Vous recevez', 'Retrait à Yeumbeul ou livraison. Vous payez le solde.'],
]
export function Accueil() {
  const [filtre, setFiltre] = useState('tous')
  const demandes = populaires(PRODUITS.filter((p) => filtre === 'tous' || p.cat === filtre)).slice(0, 8)
  return (
    <>
      <section className="border-b border-[#E1E7ED] bg-white">
        <Conteneur className="grid items-center gap-8 py-8 md:py-14 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <div>
            <h1 className="text-[40px] font-extrabold leading-[1.02] md:text-6xl">Votre idée prend forme <mark className="whitespace-nowrap rounded-2xl bg-ambre px-2 text-[#0E1621]">en 3D.</mark></h1>
            <p className="mt-3 max-w-md text-lg text-gris">Imprimé à Dakar, à votre nom. Par quoi <span className="whitespace-nowrap">commencez-vous ?</span></p>
            <TroisPortes />
          </div>
          <CarrouselAccroche />
        </Conteneur>
      </section>

      {/* Les objets, tout de suite */}
      <Conteneur className="py-10 md:py-14">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl font-extrabold md:text-4xl">Les objets qui plaisent le plus</h2>
          <a href="#/catalogue" className="flex min-h-[44px] items-center gap-1 whitespace-nowrap font-bold text-olive underline underline-offset-4">Tout le catalogue <Icone nom="fleche" taille={18} /></a>
        </div>
        <div role="group" aria-label="Filtrer par catégorie" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {FILTRES_ACCUEIL.map(([id, t]) => (
            <button key={id} type="button" aria-pressed={filtre === id} onClick={() => setFiltre(id)} className={`puce flex-none !min-h-[44px] !px-4 ${filtre === id ? 'puce-on' : ''}`}>{t}</button>
          ))}
        </div>
        <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">{demandes.map((p) => <CarteProduit key={p.id} p={p} />)}</div>
      </Conteneur>

      {/* Univers */}
      <section className="border-y border-[#E1E7ED] bg-white py-10 md:py-14">
        <Conteneur>
          <h2 className="text-3xl font-extrabold md:text-4xl">Découvrez nos univers</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-5">
            {UNIVERS.map((x) => <li key={x.id}><TuileUnivers u={x} /></li>)}
          </ul>
        </Conteneur>
      </section>

      {/* L'atelier : le vrai parcours, et de vraies pièces */}
      <section className="nuit text-creme" aria-labelledby="titre-atelier">
        <Conteneur className="grid gap-9 py-12 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14 md:py-16">
          <div>
            <h2 id="titre-atelier" className="text-3xl font-extrabold leading-tight text-[#F1F5F9] md:text-4xl">De votre idée à l’objet, à Dakar</h2>
            <ol className="mt-7">
              {PARCOURS_ACCUEIL.map(([t, d], i) => (
                <li key={t} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < PARCOURS_ACCUEIL.length - 1 && <span className="absolute bottom-0 left-[18px] top-0 w-1 bg-fil" aria-hidden="true" />}
                  <span className="relative grid h-10 w-10 flex-none place-items-center rounded-full border-4 border-fil bg-[#FFFFFF] font-titre text-base font-extrabold text-[#0E1621]">{i + 1}</span>
                  <span className="pt-1"><b className="block text-lg leading-tight text-[#F1F5F9]">{t}</b><span className="mt-0.5 block text-[15px] text-[#DCE4EC]">{d}</span></span>
                </li>
              ))}
            </ol>
          </div>
          <figure>
            <img src="photos/atelier-imprimante-vase.jpg" alt="Imprimante 3D de l’atelier avec un vase terre cuite sur le plateau" loading="lazy" className="aspect-[16/10] w-full rounded-2xl object-cover" />
            <ul className="mt-2.5 grid grid-cols-3 gap-2.5">
              {REALISATIONS.slice(1, 4).map((r) => <li key={r.src}><a href="#/realisations" aria-label={r.titre}><img src={r.src} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" /></a></li>)}
            </ul>
            <figcaption className="mt-2"><a href="#/realisations" className="inline-flex min-h-[44px] items-center gap-1.5 font-bold text-ambre underline underline-offset-4">Voir nos réalisations <Icone nom="fleche" taille={18} /></a></figcaption>
          </figure>
        </Conteneur>
      </section>

      <Conteneur className="py-10 md:py-14"><EncartEquipes /></Conteneur>
      <Temoignages />
    </>
  )
}

/* ------------------------------------------------------------------ Catalogue : univers, prix, délai et recherche */
const PRIX = [['tous', 'Tous', () => true], ['bas', '≤ 2 500', (x) => x <= 2500], ['moyen', '2 500 à 10 000', (x) => x >= 2500 && x <= 10000], ['haut', '+ de 10 000', (x) => x > 10000]]
const TRIS = [['populaires', 'Les plus demandés'], ['prix', 'Prix croissant'], ['prix-', 'Prix décroissant'], ['delai', 'Délai le plus court']]
const PAR_PAGE = 12
const DELAIS = [['tous', 'Tous'], ['24', '24 h'], ['48', '48 h'], ['72', '72 h']]
function Filtre({ titre, valeur, choisir, options }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-bold">{titre}</legend>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
        {options.map(([id, t]) => <button key={id} type="button" aria-pressed={valeur === id} onClick={() => choisir(id)} className={`puce flex-none !min-h-[44px] whitespace-nowrap !px-4 ${valeur === id ? 'puce-on' : ''}`}>{t}</button>)}
      </div>
    </fieldset>
  )
}
export function Univers() {
  const { route } = useApp()
  const cat = CATEGORIES.find((c) => c.id === route.query.get('cat')) // ouvert depuis « Toutes les catégories »
  const [id, setId] = useState(route.id || 'tous')
  const [q, setQ] = useState(route.query.get('q') || '')
  const [prix, setPrix] = useState('tous')
  const [delai, setDelai] = useState('tous')
  const [tri, setTri] = useState('populaires')
  const [montres, setMontres] = useState(PAR_PAGE)
  const [ouvert, setOuvert] = useState(false) // filtres repliés sur mobile
  const u = cat ? null : universDe(id)
  const liste = useMemo(() => {
    const mots = sansAccents(q).split(/\s+/).filter((m) => m.length > 1)
    const dansPrix = PRIX.find(([x]) => x === prix)[2]
    return populaires(PRODUITS.filter((p) => (cat ? p.cat === cat.id : !u || dansUnivers(p, u)) && dansPrix(prixDepart(p)) && (delai === 'tous' || parseInt(p.delai, 10) === +delai) && (() => {
      const t = sansAccents(`${p.nom} ${p.desc || ''} ${CATEGORIES.find((c) => c.id === p.cat)?.nom || ''}`)
      return mots.every((m) => t.includes(m.replace(/s$/, '')))
    })()))
  }, [u, cat, q, prix, delai])
  const heures = (p) => (/semaine|jour/.test(p.delai) ? parseInt(p.delai, 10) * (/semaine/.test(p.delai) ? 168 : 24) : parseInt(p.delai, 10) || 999)
  const triee = tri === 'populaires' ? liste : [...liste].sort((a, b) => (tri === 'prix' ? prixDepart(a) - prixDepart(b) : tri === 'prix-' ? prixDepart(b) - prixDepart(a) : heures(a) - heures(b)))
  const nbFiltres = (prix !== 'tous') + (delai !== 'tous')
  const { aller } = useApp()
  const changer = (x) => { if (cat) return aller(x === 'tous' ? 'catalogue' : `univers/${x}`); setId(x); window.history.replaceState(null, '', x === 'tous' ? '#/catalogue' : `#/univers/${x}`) }
  const filtre = prix !== 'tous' || delai !== 'tous' || q
  const effacer = () => { setQ(''); setPrix('tous'); setDelai('tous') }
  return (
    <Conteneur className="py-6 md:py-10">
      <TitrePage surtitre="Catalogue" titre={cat ? cat.nom : u ? u.nom : 'Trouvez l’objet qui vous correspond.'}>{u ? u.accroche : null}</TitrePage>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <label htmlFor="q-univers" className="sr-only">Rechercher un objet</label>
        <div className="flex h-12 w-full items-center gap-2 rounded-full border border-[#C3CFDA] bg-white px-4 focus-within:border-encre md:w-96">
          <Icone nom="recherche" taille={18} className="flex-none text-gris" />
          <input id="q-univers" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un objet" className="w-full min-w-0 bg-transparent outline-none" />
          {q && <button type="button" onClick={() => setQ('')} aria-label="Effacer la recherche" className="grid h-9 w-9 flex-none place-items-center"><Icone nom="croix" taille={16} /></button>}
        </div>
        <a href="#/categories" className="inline-flex min-h-[44px] items-center font-bold text-olive underline underline-offset-4">Toutes les catégories</a>
      </div>
      <div className="mt-5"><Filtre titre="Catégorie" valeur={cat ? '' : id} choisir={changer} options={[['tous', 'Tous'], ...UNIVERS.map((x) => [x.id, x.court])]} /></div>
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} aria-controls="filtres" className="btn-contour mt-3 w-full md:hidden">{ouvert ? 'Masquer les filtres' : nbFiltres ? `Prix et délai (${nbFiltres})` : 'Filtrer par prix et délai'}</button>
      <div id="filtres" className={`mt-4 gap-4 md:flex md:flex-wrap md:gap-x-10 ${ouvert ? 'grid' : 'hidden'}`}>
        <Filtre titre="Prix (FCFA)" valeur={prix} choisir={setPrix} options={PRIX} />
        <Filtre titre="Délai" valeur={delai} choisir={setDelai} options={DELAIS} />
      </div>

      <div className="mb-3 mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold"><p aria-live="polite">{`${liste.length} objet${liste.length > 1 ? 's' : ''}`}</p>{filtre && <button type="button" onClick={effacer} className="min-h-[32px] text-olive underline">Effacer les filtres</button>}
        <label className="ml-auto flex items-center gap-2"><span className="sr-only sm:not-sr-only">Trier</span><select value={tri} onChange={(e) => setTri(e.target.value)} className="min-h-[44px] rounded-xl border border-[#C3CFDA] bg-white px-3 font-bold">{TRIS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      </div>
      {liste.length
        ? <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">{triee.slice(0, montres).map((p) => <CarteProduit key={p.id} p={p} />)}</div>
        : (
          <div className="carte mx-auto max-w-2xl p-8 text-center">
            <h2 className="text-2xl font-extrabold">Cet objet n’est pas encore au catalogue</h2>
            <p className="mt-2 text-gris">Nous pouvons le fabriquer pour vous. Décrivez votre idée, ajoutez une photo ou un croquis : l’atelier vous répond avec un prix et un délai.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2"><a href="#/demande" className="btn-primaire">Demander un objet sur mesure</a><button type="button" onClick={() => { effacer(); changer('tous') }} className="btn-contour">Voir tout le catalogue</button></div>
          </div>
        )}

      {triee.length > montres && <div className="mt-6 text-center"><button type="button" onClick={() => setMontres(montres + PAR_PAGE)} className="btn-contour w-full sm:w-auto">{`Afficher plus d’objets (${triee.length - montres})`}</button></div>}

      <a href="#/packs" className="carte mt-6 flex items-center gap-4 p-4 transition hover:border-encre">
        <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-citron text-olive"><Icone nom="couches" /></span>
        <span className="min-w-0 flex-1"><b className="block text-lg leading-tight">Packs personnalisables</b><span className="text-sm text-gris">Plusieurs objets assortis, composés à votre façon.</span></span>
        <Icone nom="fleche" taille={18} className="flex-none" />
      </a>
      <EncartDemande u={u?.id} />
    </Conteneur>
  )
}

/* ------------------------------------------------------------------ Demande libre : idée, photo ou STL */
export function Demande() {
  const { route, aller, utilisateur, devis, setDevis, signaler, retenirTel } = useApp()
  const [mode, setMode] = useState(['stl', 'photo'].includes(route.query.get('mode')) ? route.query.get('mode') : 'idee')
  const [titre, setTitre] = useState('')
  const [budget, setBudget] = useState('')
  const [texte, setTexte] = useState('')
  const [univers, setUnivers] = useState(route.query.get('u') || '')
  const [photo, setPhoto] = useState(null) // { nom, src }
  const [nom, setNom] = useState(utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : '')
  const [tel, setTel] = useState(utilisateur?.tel || '')
  const [err, setErr] = useState('')
  const [ref, setRef] = useState(null)
  const champPhoto = useRef(null)
  const idee = `${titre} ${texte}`.trim()
  const devine = univers || deviner(idee) || ''
  const propositions = useMemo(() => suggestions(idee, devine, 3), [idee, devine])

  const choisirPhoto = (f) => {
    setErr(''); if (!f) return
    if (!/^image\//.test(f.type) && !/\.pdf$/i.test(f.name)) return setErr('Formats acceptés : photo, croquis ou PDF.')
    if (f.size > 10 * 1024 * 1024) return setErr('Fichier trop lourd : 10 Mo au maximum.')
    const r = new FileReader(); r.onload = () => setPhoto({ nom: f.name, src: /^image\//.test(f.type) ? r.result : '' }); r.readAsDataURL(f)
  }
  const choisirStl = (f) => {
    setErr(''); if (!f) return
    if (!/\.stl$/i.test(f.name)) return setErr('Seuls les fichiers .STL sont acceptés.')
    if (f.size > LIMITES.stlMo * 1024 * 1024) return setErr(`Fichier trop lourd : ${LIMITES.stlMo} Mo au maximum. Envoyez-le plutôt sur WhatsApp.`)
    stlEnAttente = f
    aller('studio/stl')
  }
  const envoyer = (e) => {
    e.preventDefault()
    if (idee.length < 5 && !photo) return setErr('Décrivez votre idée en quelques mots, ou ajoutez une photo.')
    if (!nom.trim() || tel.replace(/\D/g, '').length < 9) return setErr('Indiquez votre nom et un téléphone à 9 chiffres pour recevoir la réponse.')
    const code = `JKL-SM-${String(devis.length + 101).padStart(3, '0')}`
    setDevis((d) => [{ code, type: 'mesure', orga: 'Particulier', contact: nom.trim(), tel, usage: [titre.trim(), texte.trim()].filter(Boolean).join(' : ') || 'Voir la photo jointe', univers: devine, dimensions: '', budget: budget.trim(), fichier: photo?.nom || '', apercu: photo?.src && photo.src.length < 400000 ? photo.src : '', date: new Date().toISOString(), statut: 'Reçue' }, ...d])
    signaler({ pour: 'atelier', type: 'devis', titre: 'Nouvelle demande libre', texte: `${code} · ${nom.trim()}`, lien: 'admin/devis' },
      { pour: 'client', tel, type: 'devis', titre: 'Demande reçue', texte: `${code} : réponse sous 24 h.`, chemin: cheminDevis(code) })
    retenirTel(tel)
    setRef(code)
  }

  const champFichier = (
    <div>
      <span className="etiquette">{mode === 'photo' ? 'Votre photo' : 'Photo, croquis ou PDF (facultatif)'}</span>
      {photo ? (
        <div className="flex items-center gap-3 rounded-2xl border border-[#C3CFDA] p-2">
          {photo.src ? <img src={photo.src} alt="Photo jointe" className="h-20 w-20 flex-none rounded-xl object-cover" /> : <span className="grid h-20 w-20 flex-none place-items-center rounded-xl bg-creme"><Icone nom="fichier" /></span>}
          <span className="min-w-0 flex-1 truncate text-sm font-bold">{photo.nom}</span>
          <button type="button" onClick={() => setPhoto(null)} className="px-2 text-sm font-bold text-olive underline">Retirer</button>
        </div>
      ) : (
        <button type="button" onClick={() => champPhoto.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#C3CFDA] p-5 font-bold hover:border-encre"><Icone nom="envoi" taille={20} /> Ajouter une photo, un croquis ou un PDF</button>
      )}
      <input ref={champPhoto} type="file" accept="image/*,.pdf" className="sr-only" onChange={(e) => { choisirPhoto(e.target.files[0]); e.target.value = '' }} />
    </div>
  )

  if (ref) return (
    <Conteneur className="max-w-xl py-14 text-center">
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={40} /></span>
      <h1 className="mt-5 text-4xl font-extrabold">Demande envoyée</h1>
      <p className="mt-2 text-lg text-gris">Référence <b className="text-encre">{ref}</b>. L’atelier vous répond sous 24 h avec une proposition et un prix.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2"><a href={`#/${cheminDevis(ref)}`} className="btn-primaire">Suivre ma demande</a><a href="#/" className="btn-contour">Retour à l’accueil</a></div>
    </Conteneur>
  )

  return (
    <Conteneur className="max-w-5xl py-6 md:py-10">
      <TitrePage surtitre="Atelier PLA+ Dakar" titre="Donnez forme à votre idée">Pas de fichier 3D ? Décrivez votre idée ou joignez une photo, un croquis ou un PDF : nous modélisons l’objet pour vous.</TitrePage>

      <div role="tablist" aria-label="Type de demande" className="mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-pierre/60 p-1 sm:inline-grid">
        {[['idee', 'J’ai une idée'], ['photo', 'J’ai une photo'], ['stl', 'J’ai un fichier STL']].map(([id, t]) => (
          <button key={id} role="tab" type="button" aria-selected={mode === id} onClick={() => { setMode(id); setErr('') }} className={`min-h-[48px] rounded-xl px-2 text-sm font-bold leading-tight transition sm:px-5 ${mode === id ? 'bg-white text-encre shadow-verre' : 'text-gris'}`}>{t}</button>
        ))}
      </div>

      {mode === 'stl' ? (
        <section className="carte mt-5 p-5 md:p-8">
          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#C3CFDA] p-8 text-center hover:border-encre">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ambre text-[#0E1621]"><Icone nom="fichier" taille={28} /></span>
            <span className="text-lg font-extrabold">Importer mon fichier .STL</span>
            <span className="text-sm text-gris">{`Jusqu’à ${LIMITES.stlMo} Mo · aperçu 3D et prix estimé tout de suite`}</span>
            <input type="file" accept=".stl,model/stl" className="sr-only" onChange={(e) => { choisirStl(e.target.files[0]); e.target.value = '' }} />
          </label>
          {err && <p role="alert" className="mt-3 font-semibold text-alerte">{err}</p>}
        </section>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <form onSubmit={envoyer} noValidate className="carte space-y-5 p-5 md:p-7">
            {mode === 'photo' && champFichier}
            <div><label htmlFor="dm-titre" className="etiquette">Que souhaitez-vous fabriquer ?</label><input id="dm-titre" value={titre} onChange={(e) => setTitre(e.target.value)} className="champ" placeholder="Ex. support mural pour box internet" /></div>
            <div>
              <label htmlFor="dm-texte" className="etiquette">Décrivez votre idée</label>
              <textarea id="dm-texte" rows={4} value={texte} onChange={(e) => setTexte(e.target.value)} className="champ py-3" placeholder="Taille en cm, couleur souhaitée, usage de l’objet…" />
            </div>
            <fieldset>
              <legend className="etiquette">Univers (facultatif)</legend>
              <div className="flex flex-wrap gap-2">
                {UNIVERS.map((x) => <button key={x.id} type="button" aria-pressed={devine === x.id} onClick={() => setUnivers(univers === x.id ? '' : x.id)} className={`puce ${devine === x.id ? 'puce-on' : ''}`}>{x.court}</button>)}
              </div>
            </fieldset>
            {mode !== 'photo' && champFichier}
            <div><label htmlFor="dm-budget" className="etiquette">Budget indicatif (facultatif)</label><input id="dm-budget" value={budget} onChange={(e) => setBudget(e.target.value)} className="champ" inputMode="numeric" placeholder="Ex. 10 000 FCFA" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="dm-nom" className="etiquette">Nom complet</label><input id="dm-nom" value={nom} onChange={(e) => setNom(e.target.value)} className="champ" autoComplete="name" /></div>
              <div><label htmlFor="dm-tel" className="etiquette">Téléphone ou WhatsApp</label><input id="dm-tel" value={tel} onChange={(e) => setTel(e.target.value)} className="champ" type="tel" inputMode="numeric" placeholder="77 123 45 67" /></div>
            </div>
            {err && <p role="alert" className="font-semibold text-alerte">{err}</p>}
            <button type="submit" className="btn-primaire w-full text-base">Envoyer ma demande</button>
          </form>

          <aside className="space-y-3">
            {[['idee', 'On part de votre idée', 'Une photo, un croquis à main levée ou quelques mots suffisent.'], ['cube', 'Modélisation par l’atelier', 'Nous créons le fichier 3D et vous envoyons un aperçu.'], ['portefeuille', 'Prix annoncé avant tout paiement', 'Vous validez le devis, puis versez 50 % d’acompte.'], ['ecole', 'Écoles et entreprises', 'Pour une série, passez par la commande en lot.']].map(([i, t, d]) => (
              <div key={t} className="carte flex gap-3 p-4"><span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-citron"><Icone nom={i} /></span><div><b>{t}</b><p className="text-sm text-gris">{d}</p></div></div>
            ))}
            <a href="#/pro" className="btn-contour w-full justify-between">Commande en lot ou devis entreprise <Icone nom="fleche" taille={18} /></a>
            <h2 className="pt-3 text-xl font-extrabold">{idee.length > 2 ? 'Ces modèles peuvent convenir' : devine ? `Les plus demandés · ${universDe(devine)?.court}` : 'Les plus demandés'}</h2>
            <p className="mb-3 text-sm text-gris">Un modèle vous plaît ? Personnalisez-le directement.</p>
            <ul className="space-y-2">
              {propositions.map((p) => (
                <li key={p.id}>
                  <a href={p.forme ? `#/studio/${p.id}` : `#/produit/${p.id}`} className="carte flex items-center gap-3 p-2 pr-3 transition hover:border-encre">
                    <span className="h-16 w-16 flex-none overflow-hidden rounded-xl bg-pierre/40">{(p.images?.[0] || p.photo) && <img src={p.images?.[0] || p.photo} alt="" className="h-full w-full object-cover" />}</span>
                    <span className="min-w-0 flex-1"><b className="line-clamp-2 text-sm leading-tight">{p.nom}</b><span className="text-sm font-extrabold">{fcfa(prixDepart(p))}</span></span>
                    <Icone nom="fleche" taille={18} className="flex-none" />
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </Conteneur>
  )
}
