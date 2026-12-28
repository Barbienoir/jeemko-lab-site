/* Parcours V2 : « Envie d'un objet ? » → univers → objets les plus demandés → personnalisation.
   Le client n'est pas forcé de passer par un catalogue : il choisit une gamme, ou demande librement
   ce qu'il veut (texte, photo ou fichier STL). */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { PRODUITS, UNIVERS, CATEGORIES, LIMITES, dansUnivers, universDe, suggestions, deviner, fcfa, prixDepart } from './data.js'
import { Icone, CarteProduit, Conteneur, ImageCarte, Etiquette } from './ui.jsx'
import { Temoignages } from './avis.jsx'
import { Atelier, EncartEquipes } from './accueil.jsx'

const populaires = (l) => [...l].sort((a, b) => (b.populaire || 0) - (a.populaire || 0))
const sansAccents = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/* Fichier STL choisi sur la page Demande, repris par le Studio */
let stlEnAttente = null
export const prendreStlEnAttente = () => { const f = stlEnAttente; stlEnAttente = null; return f }

/* Tuile d'un univers */
function TuileUnivers({ u }) {
  const n = PRODUITS.filter((p) => dansUnivers(p, u)).length
  return (
    <a href={`#/univers/${u.id}`} className="carte group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-encre">
      <ImageCarte src={u.photo} alt="" ratio="aspect-[4/3]" />
      <span className="flex flex-1 flex-col items-stretch gap-1 px-3 pb-4 pt-3 sm:px-4">
        <span><Etiquette>{`${n} modèles`}</Etiquette></span>
        <span className="mt-1 flex items-center justify-between gap-2"><b className="font-titre text-lg leading-tight md:text-xl">{u.nom}</b><Icone nom="fleche" taille={20} className="flex-none transition group-hover:translate-x-1" /></span>
        <span className="text-sm text-gris">{u.accroche}</span>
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
        <p className="mt-1 text-[#C3CEDA]">Dites-nous ce que vous voulez. Nous vous proposons les modèles les plus proches, ou nous le créons.</p>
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
      <span className="absolute -top-4 right-4 rounded-2xl border-2 border-[#0E1621] bg-[#FFFFFF] px-3 py-1.5 font-titre text-sm font-extrabold text-[#0E1621] md:px-4 md:py-2 md:text-lg">Fabriqué à Dakar · 24 à 72 h</span>
    </div>
  )
}

/* ------------------------------------------------------------------ Accueil */
export function Accueil() {
  const [filtre, setFiltre] = useState('tous')
  const cible = useRef(null)
  const u = universDe(filtre)
  const demandes = populaires(PRODUITS.filter((p) => !u || dansUnivers(p, u))).slice(0, 4)
  const ouvrir = () => { cible.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); cible.current?.focus({ preventScroll: true }) }
  return (
    <>
      {/* Accroche */}
      <section className="border-b border-[#E1E7ED] bg-white">
        <Conteneur className="grid items-center gap-8 py-10 md:grid-cols-[1.1fr_1fr] md:py-16">
          <div>
            <p className="surtitre mb-3">Impression 3D · Dakar</p>
            <h1 className="text-[44px] font-extrabold leading-[1] md:text-6xl lg:text-7xl">Envie d’un <mark className="rounded-2xl bg-ambre px-2 text-[#0E1621] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">objet ?</mark></h1>
            <p className="mt-4 max-w-md text-lg text-gris">Choisissez un univers, personnalisez le modèle, nous le fabriquons à Dakar.</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button type="button" onClick={ouvrir} className="btn-primaire !min-h-[52px] !px-7 text-base">Cliquez ici <Icone nom="fleche" taille={20} /></button>
              <a href="#/demande" className="font-bold text-olive underline underline-offset-4">J’ai déjà une idée précise</a>
            </div>
          </div>
          <CarrouselAccroche />
        </Conteneur>
      </section>

      {/* Univers */}
      <Conteneur className="py-10 md:py-14">
        <div ref={cible} tabIndex={-1} className="scroll-mt-24 outline-none">
          <p className="surtitre mb-1">Étape 1</p>
          <h2 className="text-3xl font-extrabold md:text-4xl">Quel univers vous tente ?</h2>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {UNIVERS.map((x) => <li key={x.id}><TuileUnivers u={x} /></li>)}
        </ul>
        <EncartDemande />
      </Conteneur>

      {/* Les plus demandés, filtrables */}
      <section className="border-y border-[#E1E7ED] bg-white py-10 md:py-14">
        <Conteneur>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-3xl font-extrabold md:text-4xl">Les plus demandés</h2>
            <a href={`#/univers/${u ? u.id : 'tous'}`} className="flex items-center gap-1 whitespace-nowrap font-bold text-olive underline underline-offset-4">Voir tout <Icone nom="fleche" taille={18} /></a>
          </div>
          <div role="tablist" aria-label="Filtrer par univers" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            {[['tous', 'Tout'], ...UNIVERS.map((x) => [x.id, x.court])].map(([id, t]) => (
              <button key={id} role="tab" type="button" aria-selected={filtre === id} onClick={() => setFiltre(id)} className={`puce flex-none !min-h-[44px] !px-4 ${filtre === id ? 'puce-on' : ''}`}>{t}</button>
            ))}
          </div>
          <div className="grid auto-rows-fr grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">{demandes.map((p) => <CarteProduit key={p.id} p={p} />)}</div>
        </Conteneur>
      </section>

      {/* Comment ça marche */}
      <Conteneur className="py-10 md:py-14">
        <h2 className="mb-6 text-3xl font-extrabold md:text-4xl">Comment ça marche</h2>
        <ol className="grid gap-3 md:grid-cols-3 md:gap-5">
          {[['grille', 'Choisir', 'Un univers, un modèle, ou votre propre idée.'], ['cube', 'Personnaliser', 'Couleur, prénom, logo ou photo, étape par étape.'], ['camion', 'Recevoir', 'Acompte de 50 %, fabrication à Dakar, suivi par lien.']].map(([i, t, d], n) => (
            <li key={t} className="carte flex items-start gap-4 p-5">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-ambre text-[#0E1621]"><Icone nom={i} /></span>
              <div><p className="text-sm font-extrabold text-olive">{n + 1}</p><h3 className="font-sans text-lg font-extrabold">{t}</h3><p className="mt-0.5 text-[15px] text-gris">{d}</p></div>
            </li>
          ))}
        </ol>
      </Conteneur>

      <Atelier />
      <Conteneur className="py-8 md:py-12"><EncartEquipes /></Conteneur>

      <Temoignages />
    </>
  )
}

/* ------------------------------------------------------------------ Univers (remplace le catalogue imposé) */
export function Univers() {
  const { route } = useApp()
  // Anciennes adresses #/catalogue?cat=… : on retrouve l'univers qui contient la catégorie
  const depuisCat = route.query.get('cat') && UNIVERS.find((x) => x.cats.includes(route.query.get('cat')))?.id
  const [id, setId] = useState(route.id || depuisCat || 'tous')
  const [q, setQ] = useState(route.query.get('q') || '')
  const [tri, setTri] = useState('populaires')
  const u = universDe(id)
  const liste = useMemo(() => {
    const mots = sansAccents(q).split(/\s+/).filter((m) => m.length > 1)
    let l = PRODUITS.filter((p) => !u || dansUnivers(p, u)).filter((p) => {
      if (!mots.length) return true
      const t = sansAccents(`${p.nom} ${p.desc || ''} ${CATEGORIES.find((c) => c.id === p.cat)?.nom || ''}`)
      return mots.every((m) => t.includes(m.replace(/s$/, '')))
    })
    l = tri === 'prix' ? [...l].sort((a, b) => prixDepart(a) - prixDepart(b)) : populaires(l)
    return l
  }, [u, q, tri])
  const changer = (x) => { setId(x); window.history.replaceState(null, '', `#/univers/${x}`) }
  return (
    <Conteneur className="py-6 md:py-10">
      <a href="#/" className="mb-3 inline-flex items-center gap-1.5 text-sm font-bold text-gris hover:text-encre"><Icone nom="retour" taille={18} /> Envie d’un objet ?</a>
      <h1 className="text-[34px] font-extrabold leading-tight md:text-5xl">{u ? u.nom : 'Tous les objets'}</h1>
      {u && <p className="mt-1 text-gris">{u.accroche}. Les plus demandés en premier.</p>}

      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
        <div role="tablist" aria-label="Univers" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {[['tous', 'Tout'], ...UNIVERS.map((x) => [x.id, x.court])].map(([x, t]) => (
            <button key={x} role="tab" type="button" aria-selected={id === x} onClick={() => changer(x)} className={`puce flex-none !min-h-[44px] !px-4 ${id === x ? 'puce-on' : ''}`}>{t}</button>
          ))}
        </div>
        <div className="flex gap-2 md:ml-auto">
          <label htmlFor="q-univers" className="sr-only">Rechercher dans cet univers</label>
          <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-[#C3CFDA] bg-white px-4 focus-within:border-encre md:w-64 md:flex-none">
            <Icone nom="recherche" taille={18} className="flex-none text-gris" />
            <input id="q-univers" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" className="w-full min-w-0 bg-transparent text-sm outline-none" />
            {q && <button type="button" onClick={() => setQ('')} aria-label="Effacer la recherche" className="flex-none"><Icone nom="croix" taille={16} /></button>}
          </div>
          <label className="sr-only" htmlFor="tri-univers">Trier</label>
          <select id="tri-univers" value={tri} onChange={(e) => setTri(e.target.value)} className="h-11 flex-none rounded-full border border-[#C3CFDA] bg-white px-3 text-sm font-semibold">
            <option value="populaires">Populaires</option><option value="prix">Prix croissant</option>
          </select>
        </div>
      </div>

      <p className="mb-3 mt-5 text-sm font-bold" aria-live="polite">{liste.length} modèle{liste.length > 1 ? 's' : ''}</p>
      {liste.length
        ? <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">{liste.map((p) => <CarteProduit key={p.id} p={p} />)}</div>
        : <div className="carte p-8 text-center"><p className="text-2xl font-extrabold">Aucun modèle trouvé</p><p className="mt-1 text-gris">{q ? `Rien pour « ${q} » ici.` : 'Cette gamme est vide pour le moment.'} Demandez-le, nous le fabriquons.</p><button type="button" onClick={() => setQ('')} className="btn-contour mt-4">Effacer la recherche</button></div>}

      <EncartDemande u={u?.id} />
    </Conteneur>
  )
}

/* ------------------------------------------------------------------ Demande libre : idée, photo ou STL */
export function Demande() {
  const { route, aller, utilisateur, devis, setDevis, signaler, retenirTel } = useApp()
  const [mode, setMode] = useState(route.query.get('mode') === 'stl' ? 'stl' : 'idee')
  const [texte, setTexte] = useState('')
  const [univers, setUnivers] = useState(route.query.get('u') || '')
  const [photo, setPhoto] = useState(null) // { nom, src }
  const [nom, setNom] = useState(utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : '')
  const [tel, setTel] = useState(utilisateur?.tel || '')
  const [err, setErr] = useState('')
  const [ref, setRef] = useState(null)
  const champPhoto = useRef(null)
  const devine = univers || deviner(texte) || ''
  const propositions = useMemo(() => suggestions(texte, devine, 4), [texte, devine])

  const choisirPhoto = (f) => {
    setErr(''); if (!f) return
    if (!/^image\//.test(f.type)) return setErr('Choisissez une photo (JPG, PNG).')
    if (f.size > 10 * 1024 * 1024) return setErr('Photo trop lourde : 10 Mo au maximum.')
    const r = new FileReader(); r.onload = () => setPhoto({ nom: f.name, src: r.result }); r.readAsDataURL(f)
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
    if (texte.trim().length < 5 && !photo) return setErr('Décrivez votre idée en quelques mots, ou ajoutez une photo.')
    if (!nom.trim() || tel.replace(/\D/g, '').length < 9) return setErr('Indiquez votre nom et un téléphone à 9 chiffres pour recevoir la réponse.')
    const code = `JKL-SM-${String(devis.length + 101).padStart(3, '0')}`
    setDevis((d) => [{ code, type: 'mesure', orga: 'Particulier', contact: nom.trim(), tel, usage: texte.trim() || 'Voir la photo jointe', univers: devine, dimensions: '', budget: '', fichier: photo?.nom || '', photo: photo?.src && photo.src.length < 400000 ? photo.src : '', date: new Date().toISOString(), statut: 'Reçue' }, ...d])
    signaler({ pour: 'atelier', type: 'devis', titre: 'Nouvelle demande libre', texte: `${code} · ${nom.trim()}`, lien: 'admin/devis' },
      { pour: 'client', tel, type: 'devis', titre: 'Demande reçue', texte: `${code} : réponse sous 24 h.` })
    retenirTel(tel)
    setRef(code)
  }

  if (ref) return (
    <Conteneur className="max-w-xl py-14 text-center">
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={40} /></span>
      <h1 className="mt-5 text-4xl font-extrabold">Demande envoyée</h1>
      <p className="mt-2 text-lg text-gris">Référence <b className="text-encre">{ref}</b>. L’atelier vous répond sous 24 h avec une proposition et un prix.</p>
      <a href="#/" className="btn-primaire mt-6">Retour à l’accueil</a>
    </Conteneur>
  )

  return (
    <Conteneur className="max-w-5xl py-6 md:py-10">
      <h1 className="text-[34px] font-extrabold leading-tight md:text-5xl">Que voulez-vous ?</h1>
      <p className="mt-1 text-gris">Décrivez votre idée, envoyez une photo ou importez votre fichier 3D.</p>

      <div role="tablist" aria-label="Type de demande" className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-pierre/60 p-1 sm:inline-grid">
        {[['idee', 'Idée ou photo'], ['stl', 'Fichier STL']].map(([id, t]) => (
          <button key={id} role="tab" type="button" aria-selected={mode === id} onClick={() => { setMode(id); setErr('') }} className={`min-h-[44px] rounded-xl px-5 text-sm font-bold transition ${mode === id ? 'bg-white text-encre shadow-verre' : 'text-gris'}`}>{t}</button>
        ))}
      </div>

      {mode === 'stl' ? (
        <section className="carte mt-5 p-5 md:p-8">
          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#C3CFDA] p-8 text-center hover:border-encre">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ambre text-[#0E1621]"><Icone nom="fichier" taille={28} /></span>
            <span className="text-lg font-extrabold">Importer mon fichier .STL</span>
            <span className="text-sm text-gris">Jusqu’à {LIMITES.stlMo} Mo · aperçu 3D et prix estimé tout de suite</span>
            <input type="file" accept=".stl,model/stl" className="sr-only" onChange={(e) => { choisirStl(e.target.files[0]); e.target.value = '' }} />
          </label>
          {err && <p role="alert" className="mt-3 font-semibold text-alerte">{err}</p>}
        </section>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <form onSubmit={envoyer} noValidate className="carte space-y-5 p-5 md:p-7">
            <div>
              <label htmlFor="dm-texte" className="etiquette">Votre idée</label>
              <textarea id="dm-texte" rows={4} value={texte} onChange={(e) => setTexte(e.target.value)} className="champ py-3" placeholder="Ex. un support de téléphone avec le logo de mon entreprise" />
            </div>
            <fieldset>
              <legend className="etiquette">Univers (facultatif)</legend>
              <div className="flex flex-wrap gap-2">
                {UNIVERS.map((x) => <button key={x.id} type="button" aria-pressed={devine === x.id} onClick={() => setUnivers(univers === x.id ? '' : x.id)} className={`puce ${devine === x.id ? 'puce-on' : ''}`}>{x.court}</button>)}
              </div>
            </fieldset>
            <div>
              <span className="etiquette">Photo de l’objet ou d’un modèle (facultatif)</span>
              {photo ? (
                <div className="flex items-center gap-3 rounded-2xl border border-[#C3CFDA] p-2">
                  <img src={photo.src} alt="Photo jointe" className="h-20 w-20 flex-none rounded-xl object-cover" />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{photo.nom}</span>
                  <button type="button" onClick={() => setPhoto(null)} className="px-2 text-sm font-bold text-olive underline">Retirer</button>
                </div>
              ) : (
                <button type="button" onClick={() => champPhoto.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#C3CFDA] p-5 font-bold hover:border-encre"><Icone nom="envoi" taille={20} /> Ajouter une photo</button>
              )}
              <input ref={champPhoto} type="file" accept="image/*" className="sr-only" onChange={(e) => { choisirPhoto(e.target.files[0]); e.target.value = '' }} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="dm-nom" className="etiquette">Nom</label><input id="dm-nom" value={nom} onChange={(e) => setNom(e.target.value)} className="champ" autoComplete="name" /></div>
              <div><label htmlFor="dm-tel" className="etiquette">Téléphone</label><input id="dm-tel" value={tel} onChange={(e) => setTel(e.target.value)} className="champ" type="tel" inputMode="numeric" placeholder="77 123 45 67" /></div>
            </div>
            {err && <p role="alert" className="font-semibold text-alerte">{err}</p>}
            <button type="submit" className="btn-primaire w-full text-base">Envoyer ma demande</button>
          </form>

          <aside aria-live="polite">
            <h2 className="text-xl font-extrabold">{texte.trim().length > 2 ? 'Ces modèles peuvent convenir' : devine ? `Les plus demandés · ${universDe(devine)?.court}` : 'Les plus demandés'}</h2>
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
