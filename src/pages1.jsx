import { useEffect, useMemo, useState } from 'react'
import { useApp } from './store.jsx'
import { Imprimante, CarrouselDeco } from './accueil.jsx'
import { PRODUITS, CATEGORIES, COULEURS, REALISATIONS, INSPIRATIONS, FAQ, fcfa, prixDepart, TELEPHONE, EMAIL } from './data.js'
import { Icone, Visuel, CarteProduit, Reassurance, TitrePage, Conteneur, Pastille, lienWhatsApp, IconeWhatsApp } from './ui.jsx'
import { AvisProduit, NoteProduit, Temoignages } from './avis.jsx'

const HERO = [
  ['photos/marque-porte-cles.jpg', 'Porte-clés jaune et son étiquette Jeemko Lab'],
  ['photos/marque-support-tel.jpg', 'Support de téléphone noir avec carte Jeemko Lab'],
  ['photos/marque-pot.jpg', 'Pot hexagonal jaune personnalisé'],
  ['photos/marque-volumes.jpg', 'Volumes éducatifs : cube, sphère, cylindre et cône'],
  ['photos/pc-prenoms-3d.jpg', 'Porte-clés prénoms en relief'],
  ['photos/vase-spirale.jpg', 'Vase spirale rouge'],
  ['photos/support-vague.jpg', 'Supports de téléphone en vague'],
  ['photos/dragons.jpg', 'Dragons articulés multicolores'],
]
/* Chiffres de l'atelier, en colonne à côté de l'imprimante */
const IconeCouches = () => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 16.5 9 4.5 9-4.5" /></svg>
const CarteSenegal = () => (
  <svg width="44" height="32" viewBox="-1 0 64 46" aria-hidden="true">
    <path d="M11.0 7.5 L16.0 3.5 L23.0 2.5 L30.0 1.5 L36.0 4.0 L42.0 7.0 L47.0 11.5 L51.5 18.5 L54.0 22.0 L56.0 25.0 L59.0 29.0 L61.5 34.0 L60.5 39.0 L57.0 43.5 L52.5 44.5 L46.0 43.0 L39.0 41.8 L31.0 41.2 L24.0 41.2 L16.0 43.0 L8.8 44.7 L8.2 42.0 L8.0 37.4 L13.0 37.0 L20.0 35.5 L27.0 35.0 L33.0 35.0 L38.0 34.0 L38.0 31.8 L32.0 32.5 L25.0 31.5 L18.0 32.0 L10.5 32.1 L8.5 28.5 L6.0 24.0 L4.0 21.5 L0.7 20.7 L4.5 19.0 L7.0 15.5 L9.5 11.0Z" fill="currentColor" fillOpacity=".22" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <circle cx="2.4" cy="20.6" r="3.4" fill="#E5484D" stroke="#fff" strokeWidth="1.4" />
  </svg>
)
const CHIFFRES = [
  [<IconeCouches key="c" />, '0,2 mm', 'par couche'],
  [<Icone key="h" nom="horloge" taille={26} />, '24–72 h', 'de fabrication'],
  [<CarteSenegal key="s" />, '14', 'régions livrées'],
]
function ChiffresAtelier() {
  return (
    <dl className="grid grid-cols-3 gap-3 md:grid-cols-1 md:grid-rows-3">
      {CHIFFRES.map(([icone, v, l]) => (
        <div key={l} className="carte flex flex-col items-center justify-center gap-2 p-3 text-center transition duration-300 hover:-translate-y-1 md:p-5">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-citron text-olive">{icone}</span>
          <dt className="sr-only">{l}</dt>
          <dd className="whitespace-nowrap font-titre text-xl font-extrabold leading-none sm:text-2xl md:text-3xl">{v}</dd>
          <dd className="text-xs font-semibold text-gris sm:text-sm">{l}</dd>
        </div>
      ))}
    </dl>
  )
}
const FILTRES = [['tous', 'Tout'], ['accessoires', 'Porte-clés et accessoires'], ['supports', 'Supports'], ['bureau', 'Bureau'], ['deco', 'Décoration'], ['education', 'Éducation']]
const BANDEAU = 'PLA+ · FABRIQUÉ À DAKAR · PERSONNALISATION 3D · WAVE · ORANGE MONEY · LIVRAISON DAKAR ET RÉGIONS · 24 À 72 H · '

export function Accueil() {
  const { aller } = useApp()
  const [filtre, setFiltre] = useState('tous')
  const [vue, setVue] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setVue((v) => (v + 1) % HERO.length), 4200)
    return () => clearInterval(id)
  }, [])
  const petits = PRODUITS.filter((p) => prixDepart(p) <= 2500)
  const creations = [...PRODUITS].filter((p) => filtre === 'tous' || p.cat === filtre).sort((a, b) => b.populaire - a.populaire).slice(0, 8)
  return (
    <>
      {/* 1 · Héros */}
      <section className="relative overflow-hidden">
        <div className="points absolute inset-0 opacity-60" aria-hidden="true" />
        <Conteneur className="relative grid items-center gap-10 py-10 sm:grid-cols-[1.05fr_1fr] sm:gap-6 md:gap-10 md:py-14 lg:py-16">
          <div>
            <p className="surtitre mb-3">Impression 3D · Dakar</p>
            <h1 className="text-[44px] font-extrabold leading-[0.98] tracking-tight sm:text-[40px] md:text-5xl lg:text-6xl xl:text-7xl">Créez, personnalisez, offrez <mark className="rounded-2xl bg-ambre px-2 text-encre [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">autrement.</mark></h1>
            <p className="mt-5 max-w-lg text-lg text-gris sm:text-base md:text-lg">Vos idées prennent vie grâce à l’impression 3D, fabriquée à Dakar. Voyez votre objet en 3D avant de payer.</p>
            <div className="mt-6 flex flex-wrap gap-2 sm:gap-3">
              <a href="#/studio/support-tel" className="btn-primaire !min-h-[40px] flex-1 whitespace-nowrap !px-3 py-2 text-sm lg:flex-none lg:!px-5 lg:text-[15px]">Découvrir le studio 3D <Icone nom="fleche" taille={18} className="hidden lg:block" /></a>
              <a href="#/catalogue" className="btn-contour !min-h-[40px] flex-1 whitespace-nowrap !px-3 py-2 text-sm lg:flex-none lg:!px-5 lg:text-[15px]">Voir le catalogue</a>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute inset-[8%] rounded-full bg-ambre/60 blur-3xl" aria-hidden="true" />
            <figure className="givre verre relative overflow-hidden rounded-[2.25rem] p-2">
              <div className="relative aspect-[5/4] overflow-hidden rounded-[1.8rem]">
                {HERO.map(([src, alt], i) => (
                  <img key={src} src={src} alt={i === vue ? alt : ''} aria-hidden={i !== vue} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === vue ? 'opacity-100' : 'opacity-0'}`} />
                ))}
              </div>
              <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-1.5">
                {HERO.map(([, alt], i) => (<button key={i} type="button" onClick={() => setVue(i)} aria-label={`Photo ${i + 1} : ${alt}`} className="grid h-6 w-6 place-items-center"><span className={`block h-2 rounded-full transition-all ${i === vue ? 'w-6 bg-ambre' : 'w-2 bg-white/80'}`} /></button>))}
              </div>
            </figure>
            <span className="absolute -right-2 -top-4 rotate-[8deg] rounded-2xl border-2 border-encre bg-white px-4 py-2 font-titre text-xl font-extrabold leading-tight shadow-lg lg:-right-4 lg:text-2xl">Fabriqué<br />à <span className="rounded-md bg-ambre px-1">Dakar</span></span>
          </div>
        </Conteneur>
      </section>

      {/* 2 · Bandeau défilant */}
      <div className="nuit overflow-hidden py-1.5 text-creme" aria-label="PLA+, fabriqué à Dakar, personnalisation 3D, Wave, Orange Money, livraison à Dakar et en régions en 24 à 72 h">
        <div className="defile flex w-max whitespace-nowrap font-titre text-xs font-bold tracking-[.14em] md:text-sm" aria-hidden="true"><span>{BANDEAU.repeat(3)}</span><span>{BANDEAU.repeat(3)}</span></div>
      </div>

      {/* 3 · Nos créations */}
      <Conteneur className="py-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="surtitre mb-1">Catalogue</p><h2 className="text-3xl font-extrabold md:text-4xl">Nos créations</h2></div>
          <a href="#/catalogue" className="flex items-center gap-1 whitespace-nowrap font-bold text-olive underline underline-offset-4">Voir tout <Icone nom="fleche" taille={18} /></a>
        </div>
        <div role="tablist" aria-label="Filtrer les créations" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {FILTRES.map(([id, t]) => (<button key={id} role="tab" type="button" aria-selected={filtre === id} onClick={() => setFiltre(id)} className={`puce flex-none !min-h-[44px] !px-4 !text-[15px] ${filtre === id ? 'puce-on' : ''}`}>{t}</button>))}
          <a href="#/sur-mesure" className="puce flex-none !min-h-[44px] !px-4 !text-[15px]">Sur mesure</a>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">{creations.map((p) => <CarteProduit key={p.id} p={p} />)}</div>
        <p className="mt-4 text-sm text-gris">Prix affichés pour la plus petite taille. Le délai démarre au paiement de l’acompte.</p>
      </Conteneur>

      {/* 4 · Atelier local collé à l'impression en cours, puis les étapes et les réalisations */}
      <section className="border-y border-white/70 bg-gradient-to-r from-white/40 via-glace/30 to-ambre/10 py-12">
        <Conteneur>
          <div className="grid items-stretch gap-5 md:grid-cols-[minmax(0,1fr)_190px] lg:grid-cols-[420px_180px_minmax(0,1fr)]">
            <Imprimante />
            <ChiffresAtelier />
            <div className="nuit givre order-first flex flex-col justify-between rounded-[2rem] p-7 text-creme md:col-span-2 md:p-9 lg:order-none lg:col-span-1">
              <div>
                <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-ambre"><span className="h-2 w-2 animate-pulse rounded-full bg-[#E5484D]" aria-hidden="true" />En direct de l’atelier · Dakar</p>
                <h2 className="mt-2 text-3xl font-extrabold leading-tight md:text-4xl">Un atelier local, des objets qui vous ressemblent.</h2>
                <p className="mt-3 text-[#C3CEDA]">Ici, à côté, une imprimante fabrique un vase couche par couche. C’est exactement comme ça que naît votre objet : PLA+, production à Dakar, livraison chez vous.</p>
                <ul className="mt-5 space-y-2 text-[15px] text-[#DCE5EE]">
                  {['Découpage du modèle en 300 couches', 'Buse chauffée à 210 °C', 'Contrôle de chaque pièce avant livraison'].map((t) => <li key={t} className="flex items-center gap-2"><Icone nom="ok" taille={18} className="text-ambre" />{t}</li>)}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12">
            <p className="surtitre mb-1">Simple</p>
            <h2 className="mb-6 text-3xl font-extrabold md:text-4xl">Comment ça marche</h2>
            <ol className="grid gap-4 md:grid-cols-3">
              {[
                ['grille', 'Choisir', 'Parcourez le catalogue, ou partez de votre propre fichier 3D ou d’une photo.'],
                ['cube', 'Personnaliser', 'Cliquez sur l’objet pour changer la couleur, le texte ou le logo. Vous voyez l’aperçu avant de payer.'],
                ['camion', 'Commander et suivre', 'Acompte de 50 % par Wave, Orange Money ou carte, solde à la livraison. Reçu PDF téléchargeable, suivi avec votre numéro de téléphone.'],
              ].map(([i, t, d], n) => (
                <li key={t} className="carte flex gap-4 p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-20px_rgba(30,60,90,.35)]">
                  <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-ambre shadow-lueur"><Icone nom={i} /></span>
                  <div><p className="text-sm font-extrabold text-olive">Étape {n + 1}</p><h3 className="font-sans text-lg font-extrabold">{t}</h3><p className="mt-1 text-[15px] text-gris">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-12">
            <div className="mb-4 flex items-end justify-between"><h2 className="text-2xl font-extrabold md:text-3xl">Réalisations</h2><a href="#/realisations" className="whitespace-nowrap text-sm font-bold text-olive underline underline-offset-4">Tout voir</a></div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {REALISATIONS.slice(0, 4).map((r) => (
                <a key={r.src} href="#/realisations" className="carte group overflow-hidden transition duration-300 hover:-translate-y-1">
                  <img src={r.src} alt={r.titre} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
                  <span className="block p-2.5 text-sm font-bold leading-tight">{r.titre}</span>
                </a>
              ))}
            </div>
          </div>
        </Conteneur>
      </section>

      {/* 6 · Carrousel déco */}
      <CarrouselDeco />

      {/* 7 · Garanties */}
      <Conteneur className="py-12">
        <ul className="carte grid gap-6 p-6 sm:grid-cols-2 md:p-8 lg:grid-cols-4">
          {[['Qualité', 'Impression PLA+ contrôlée avant expédition.'], ['Matière PLA+', 'Plastique d’origine végétale, solide, finition soignée.'], ['Délais tenus', 'Affichés sur chaque objet, confirmés par l’atelier.'], ['Commande simple', 'Acompte mobile, reçu PDF, suivi par téléphone.']].map(([t, d]) => (
            <li key={t} className="flex gap-3"><span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={18} /></span><span><b className="block">{t}</b><span className="text-[15px] text-gris">{d}</span></span></li>
          ))}
        </ul>
      </Conteneur>

      {/* 8 · Petit budget et assistant */}
      <section className="border-y border-white/70 bg-gradient-to-r from-ambre/15 via-white/40 to-glace/50 py-10">
        <Conteneur>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div><p className="surtitre mb-1">Petit budget</p><h2 className="text-2xl font-extrabold md:text-3xl">À 2 500 FCFA ou moins</h2></div>
            <a href="#/catalogue?prix=2500" className="flex items-center gap-1 whitespace-nowrap text-sm font-bold text-olive underline underline-offset-4">Tout voir <Icone nom="fleche" taille={16} /></a>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{petits.slice(0, 4).map((p) => <CarteProduit key={p.id} p={p} />)}</div>
          <a href="#/assistant" className="givre verre mt-6 flex items-center gap-4 rounded-3xl p-4 transition hover:-translate-y-0.5 hover:bg-white/80 md:p-5">
            <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-ambre shadow-lueur"><Icone nom="etincelle" /></span>
            <span className="flex-1"><span className="block text-lg font-extrabold">Vous ne savez pas quoi choisir ?</span><span className="text-[15px] text-gris">Décrivez votre idée à l’assistant, à l’écrit ou en vocal. Il vous propose des objets.</span></span>
            <Icone nom="fleche" />
          </a>
        </Conteneur>
      </section>

      {/* 9 · Entreprises */}
      <Conteneur className="py-12">
        <div className="carte flex flex-col items-start gap-4 border-2 !border-encre p-6 md:flex-row md:items-center md:p-8">
          <span className="grid h-14 w-14 flex-none place-items-center rounded-2xl bg-citron"><Icone nom="ecole" taille={28} /></span>
          <div className="flex-1"><h2 className="text-2xl font-extrabold md:text-3xl">Entreprise ou établissement ?</h2><p className="mt-1 text-gris">Commandes en lot, personnalisation par nom ou logo, devis sur mesure sous 24 h.</p></div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row"><button type="button" onClick={() => aller('pro')} className="btn-noir">Demander un devis</button><a href="#/sur-mesure" className="btn-contour">Projet sur mesure</a></div>
        </div>
      </Conteneur>

      {/* 10 · Avis client : dernière section, juste avant le pied de page et ses coordonnées */}
      <Temoignages />
    </>
  )
}

export function Catalogue() {
  const { route } = useApp()
  const [cat, setCat] = useState(route.query.get('cat') || 'tous')
  const [prix, setPrix] = useState(route.query.get('prix') || 'tous')
  const [delai, setDelai] = useState('tous')
  const [tri, setTri] = useState('populaires')
  const [q, setQ] = useState(route.query.get('q') || '')
  const [feuille, setFeuille] = useState(false)
  const liste = useMemo(() => {
    let l = PRODUITS.filter((p) => (cat === 'tous' || p.cat === cat))
      .filter((p) => prix === 'tous' || (prix === '2500' ? prixDepart(p) <= 2500 : prix === '10000' ? prixDepart(p) > 2500 && prixDepart(p) <= 10000 : prixDepart(p) > 10000))
      .filter((p) => delai === 'tous' || p.delai === delai)
      .filter((p) => !q || (p.nom + ' ' + p.desc).toLowerCase().includes(q.toLowerCase()))
    if (tri === 'populaires') l = [...l].sort((a, b) => b.populaire - a.populaire)
    if (tri === 'prix') l = [...l].sort((a, b) => prixDepart(a) - prixDepart(b))
    return l
  }, [cat, prix, delai, tri, q])
  const n = (c) => (c === 'tous' ? PRODUITS.length : PRODUITS.filter((p) => p.cat === c).length)
  const nbFiltres = [cat !== 'tous', prix !== 'tous', delai !== 'tous'].filter(Boolean).length
  const reinitialiser = () => { setCat('tous'); setPrix('tous'); setDelai('tous'); setQ('') }
  const filtres = (
    <>
          <fieldset>
            <legend className="mb-2 text-sm font-extrabold">Catégorie</legend>
            <div className="flex flex-wrap gap-2 lg:flex-col lg:items-stretch">
              {[{ id: 'tous', nom: 'Tout' }, ...CATEGORIES].map((c) => (
                <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)} className={`puce justify-between ${cat === c.id ? 'puce-on' : ''}`}><span>{c.nom}</span><span className="opacity-70">{n(c.id)}</span></button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-extrabold">Prix</legend>
            <div className="flex flex-wrap gap-2">
              {[['tous', 'Tous'], ['2500', '≤ 2 500 F'], ['10000', '2 500 à 10 000 F'], ['plus', '+ de 10 000 F']].map(([v, t]) => (<button key={v} type="button" aria-pressed={prix === v} onClick={() => setPrix(v)} className={`puce ${prix === v ? 'puce-on' : ''}`}>{t}</button>))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-extrabold">Délai de fabrication</legend>
            <div className="flex flex-wrap gap-2">
              {[['tous', 'Tous'], ['24 h', '24 h'], ['48 h', '48 h'], ['72 h', '72 h']].map(([v, t]) => (<button key={v} type="button" aria-pressed={delai === v} onClick={() => setDelai(v)} className={`puce ${delai === v ? 'puce-on' : ''}`}>{t}</button>))}
            </div>
          </fieldset>
    </>
  )
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Catalogue" titre="Nos objets à personnaliser">Prix affiché, délai annoncé. Touchez « Personnaliser » pour le voir en 3D.</TitrePage>
      <div className="mb-4 flex items-center gap-2">
        <label htmlFor="rech" className="sr-only">Rechercher</label>
        <div className="flex h-12 items-center gap-2 rounded-full border border-white/90 bg-white/70 px-4 shadow-verre backdrop-blur-md focus-within:border-encre md:max-w-md">
          <Icone nom="recherche" className="text-gris" />
          <input id="rech" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Porte-clés, support, chiffre…" className="w-full bg-transparent outline-none" />
        </div>
        <button type="button" onClick={() => setFeuille(true)} className="relative flex h-12 flex-none items-center gap-2 rounded-full border border-white/90 bg-white/70 px-4 text-sm font-bold shadow-verre backdrop-blur-md lg:hidden" aria-haspopup="dialog">
          <Icone nom="grille" taille={18} /> Filtrer{nbFiltres > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ambre px-1 text-[11px] font-extrabold">{nbFiltres}</span>}
        </button>
        <a href="#/categories" className="hidden h-12 flex-none items-center rounded-full px-3 text-sm font-bold text-olive underline underline-offset-4 md:flex">Toutes les catégories</a>
      </div>
      {feuille && (
        <div className="fixed inset-0 z-[60] flex items-end bg-black/40 lg:hidden" onClick={() => setFeuille(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="titre-filtres" onClick={(e) => e.stopPropagation()} className="apparait-doux max-h-[88vh] w-full overflow-y-auto rounded-t-[2rem] bg-creme p-5 pb-8">
            <span className="mx-auto mb-4 block h-1.5 w-12 rounded-full bg-pierre" aria-hidden="true" />
            <div className="mb-1 flex items-center justify-between"><h2 id="titre-filtres" className="text-2xl font-extrabold">Filtrer les créations</h2><button type="button" onClick={() => setFeuille(false)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-pierre" aria-label="Fermer"><Icone nom="croix" /></button></div>
            <p className="mb-5 text-sm text-gris">Affinez votre sélection.</p>
            <div className="space-y-5">{filtres}</div>
            <div className="sticky bottom-0 mt-6 grid grid-cols-[auto_1fr] gap-2 bg-creme pt-2">
              <button type="button" onClick={reinitialiser} className="btn-contour">Réinitialiser</button>
              <button type="button" onClick={() => setFeuille(false)} className="btn-primaire">Voir {liste.length} objet{liste.length > 1 ? 's' : ''}</button>
            </div>
          </section>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside aria-label="Filtres" className="hidden space-y-5 lg:block">{filtres}</aside>
        <section aria-label="Résultats">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm font-bold" aria-live="polite">{liste.length} objet{liste.length > 1 ? 's' : ''}</p>
            <label className="flex items-center gap-2 text-sm font-semibold">Trier
              <select value={tri} onChange={(e) => setTri(e.target.value)} className="h-11 rounded-xl border border-[#C3CFDA] bg-white px-3 font-semibold">
                <option value="populaires">Populaires</option><option value="prix">Prix croissant</option>
              </select>
            </label>
          </div>
          {liste.length ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">{liste.map((p) => <CarteProduit key={p.id} p={p} />)}</div>
          ) : (
            <div className="givre rounded-[2rem] p-8 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white shadow-verre"><Icone nom="recherche" taille={26} className="text-gris" /></span><p className="mt-3 text-2xl font-extrabold">Aucun résultat</p><p className="mt-1 text-gris">Aucun objet ne correspond{q ? ` à « ${q} »` : ' à ces filtres'}. Votre idée n'existe pas encore ? Nous la fabriquons sur mesure.</p><div className="mt-5 flex flex-wrap justify-center gap-2"><button type="button" onClick={reinitialiser} className="btn-primaire">Effacer la recherche</button><a href="#/sur-mesure" className="btn-contour">Demande sur mesure</a></div></div>
          )}
        </section>
      </div>
    </Conteneur>
  )
}

export function Fiche() {
  const { route, aller, favoris, basculerFavori, ajouterAuPanier, commanderDirect } = useApp()
  const p = PRODUITS.find((x) => x.id === route.id) || PRODUITS[0]
  const [couleur, setCouleur] = useState('ambre')
  const [vue, setVue] = useState(0)
  const demandeAvis = route.query.get('avis') === '1' // lien « Donner mon avis » depuis le suivi d'une commande livrée
  const [onglet, setOnglet] = useState(demandeAvis ? 'avis' : 'desc')
  useEffect(() => { if (demandeAvis) setTimeout(() => document.getElementById('infos-produit')?.scrollIntoView({ behavior: 'smooth' }), 350) }, [demandeAvis])
  const voirAvis = () => { setOnglet('avis'); document.getElementById('infos-produit')?.scrollIntoView({ behavior: 'smooth' }) }
  const fav = favoris.includes(p.id)
  const similaires = PRODUITS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4)
  const photos = [...new Set([...(p.images || []), ...(p.photo ? [p.photo] : [])])]
  const galerie = [...(p.photo ? [] : [{ nom: 'Votre modèle' }]), ...photos.map((img, i) => ({ nom: i === 0 && p.photo ? 'Photo' : 'Exemple', img }))].slice(0, 4)
  return (
    <Conteneur className="py-6">
      <nav aria-label="Fil d'Ariane" className="mb-4 text-sm text-gris"><a href="#/catalogue" className="hover:underline">Catalogue</a> › <a href={`#/catalogue?cat=${p.cat}`} className="hover:underline">{CATEGORIES.find((c) => c.id === p.cat)?.nom}</a> › <span className="font-semibold text-encre">{p.nom}</span></nav>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-2">
        <div className="min-w-0">
          <div className="carte relative aspect-square overflow-hidden bg-gradient-to-br from-white to-glace/70">
            {galerie[vue].img ? <img src={galerie[vue].img} alt={`${p.nom}, ${galerie[vue].nom}`} className="absolute inset-0 h-full w-full object-cover" />
              : <Visuel produit={p} couleur={couleur} className={`absolute inset-0 m-auto ${p.photo ? '' : 'h-[80%] w-[80%]'} transition-transform duration-300`} />}
            <span className="absolute bottom-3 left-3"><Pastille>{vue + 1} / {galerie.length} · {galerie[vue].nom}</Pastille></span>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {galerie.map((v, i) => (<button key={i} type="button" onClick={() => setVue(i)} aria-label={`Vue ${i + 1} : ${v.nom}`} aria-pressed={vue === i} className={`carte aspect-square overflow-hidden ${v.img ? '' : 'p-1.5'} ${vue === i ? '!border-encre border-2' : ''}`}>{v.img ? <img src={v.img} alt="" className="h-full w-full object-cover" /> : <Visuel produit={p} couleur={couleur} className="h-full w-full" />}</button>))}
          </div>
        </div>
        <div>
          <div className="mb-3 flex flex-wrap gap-2">{p.badge && <Pastille ton="ambre">{p.badge}</Pastille>}<Pastille ton="vert"><Icone nom="ok" taille={14} /> Fabriqué à Dakar</Pastille></div>
          <h1 className="text-[34px] font-extrabold leading-tight md:text-5xl">{p.nom}</h1>
          <NoteProduit id={p.id} ouvrir={voirAvis} />
          <p className="mt-3 text-lg text-gris">{p.desc}</p>
          <p className="mt-4 text-3xl font-extrabold">{p.prixFixe || p.tailles === false ? '' : 'dès '}{fcfa(prixDepart(p))}</p>
          <p className="mt-1 flex items-center gap-1.5 font-semibold"><Icone nom="horloge" taille={18} /> Fabriqué en {p.delai} après l'acompte</p>
          <div className="mt-6">
            <p className="etiquette">Couleur : {COULEURS.find((c) => c.id === couleur).nom}</p>
            <div className="flex flex-wrap gap-2.5">
              {COULEURS.map((c) => (
                <button key={c.id} type="button" disabled={c.rupture} onClick={() => setCouleur(c.id)} aria-pressed={couleur === c.id} aria-label={`${c.nom}${c.rupture ? ', indisponible' : ''}`} title={c.rupture ? `${c.nom} : indisponible` : c.nom}
                  className={`relative h-11 w-11 rounded-full border-2 ${couleur === c.id ? 'border-encre ring-2 ring-encre ring-offset-2 ring-offset-creme' : 'border-pierre'} disabled:cursor-not-allowed disabled:opacity-40`} style={{ background: c.hex }}>
                  {c.rupture && <span className="absolute left-1/2 top-1/2 h-[2px] w-12 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-encre" aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap xl:flex-nowrap">
            {p.forme ? <>
              <button type="button" onClick={() => aller(`studio/${p.id}`)} className="btn-primaire flex-1 whitespace-nowrap text-base"><Icone nom="cube" /> Personnaliser ce modèle</button>
              <button type="button" onClick={() => ajouterAuPanier({ id: p.id, couleur, texte: '', police: 'grotesque', taille: 'M', qte: 1 })} className="btn-contour flex-1 whitespace-nowrap text-base"><Icone nom="panier" /> Ajouter au panier</button>
            </> : <>
              <button type="button" onClick={() => commanderDirect({ id: p.id, couleur, texte: '', police: 'grotesque', taille: 'M', qte: 1 })} className="btn-primaire flex-1 whitespace-nowrap text-base">Commander <Icone nom="fleche" /></button>
              <a href={lienWhatsApp(`Bonjour Jeemko Lab, je voudrais une variante de « ${p.nom} » (taille, couleur ou détail).`)} target="_blank" rel="noreferrer" className="btn-contour flex-1 whitespace-nowrap text-base"><IconeWhatsApp /> Demander une variante</a>
            </>}
            <div className="flex gap-3">
              {!p.forme && <button type="button" onClick={() => ajouterAuPanier({ id: p.id, couleur, texte: '', police: 'grotesque', taille: 'M', qte: 1 })} aria-label="Ajouter au panier" title="Ajouter au panier (pour commander plusieurs objets)" className="btn-contour flex-1 !px-3 sm:flex-none"><Icone nom="panier" /><span className="sm:sr-only">Ajouter au panier</span></button>}
              <button type="button" onClick={() => basculerFavori(p.id)} aria-pressed={fav} aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} className="btn-contour btn-fav !px-3"><Icone nom="coeur" plein={fav} /></button>
            </div>
          </div>
          <a href="#/pro" className="mt-4 inline-flex items-center gap-1.5 font-bold text-olive underline underline-offset-4"><Icone nom="ecole" taille={18} /> Commander en lot (entreprises, écoles)</a>
          <ul className="carte mt-6 grid grid-cols-2 gap-4 p-4 text-sm">
            <li className="flex gap-2"><Icone nom="cube" /><span><b className="block">PLA+</b>couches de 0,2 mm</span></li>
            <li className="flex gap-2"><Icone nom="grille" /><span><b className="block">Dimensions</b>{p.dims}</span></li>
            <li className="flex gap-2"><Icone nom="portefeuille" /><span><b className="block">Acompte 50 %</b>Wave ou Orange Money</span></li>
            <li className="flex gap-2"><Icone nom="camion" /><span><b className="block">Livraison</b>Dakar et régions</span></li>
          </ul>
        </div>
      </div>
      <section id="infos-produit" className="mt-10 scroll-mt-28">
        <div role="tablist" aria-label="Informations produit" className="flex gap-1 border-b border-pierre sm:gap-2">
          {[['desc', 'Description'], ['dims', 'Dimensions et matière'], ['avis', 'Avis clients']].map(([id, t]) => (
            <button key={id} role="tab" type="button" aria-selected={onglet === id} onClick={() => setOnglet(id)} className={`-mb-px min-h-[44px] border-b-[3px] px-2 text-[15px] font-bold sm:px-3 sm:text-base ${onglet === id ? 'border-ambre' : 'border-transparent text-gris'}`}>{t}</button>
          ))}
        </div>
        <div role="tabpanel" className="max-w-2xl py-5 text-[16px] leading-relaxed">
          {onglet === 'desc' && <p>{p.desc} Chaque objet est contrôlé avant envoi : finitions, solidité, lisibilité du texte.</p>}
          {onglet === 'dims' && <p>{p.dims} · PLA+ d'origine végétale · poids indicatif {p.g} g · impression d'environ {Math.round(p.h * 60)} min.</p>}
          {onglet === 'avis' && <AvisProduit key={p.id} p={p} formulaireOuvert={demandeAvis} />}
        </div>
      </section>
      {similaires.length > 0 && (<section className="mt-6"><h2 className="mb-4 text-2xl font-extrabold">Dans la même catégorie</h2><div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{similaires.map((x) => <CarteProduit key={x.id} p={x} />)}</div></section>)}
    </Conteneur>
  )
}

export function Favoris() {
  const { favoris } = useApp()
  const l = PRODUITS.filter((p) => favoris.includes(p.id))
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Mes envies" titre="Mes favoris">Enregistrés dans votre compte. Retrouvez-les quand vous voulez.</TitrePage>
      {l.length ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{l.map((p) => <CarteProduit key={p.id} p={p} />)}</div> : (
        <div className="carte p-10 text-center"><Icone nom="coeur" taille={40} className="mx-auto text-gris" /><p className="mt-3 text-lg font-bold">Aucun favori pour l'instant.</p><p className="text-gris">Touchez le cœur d'un objet pour le garder ici.</p><a href="#/catalogue" className="btn-primaire mt-5">Parcourir le catalogue</a></div>
      )}
    </Conteneur>
  )
}

export function Realisations() {
  return (
    <>
    <Conteneur className="py-8">
      <TitrePage surtitre="Réalisations" titre="Déjà imprimé à Dakar">De vraies photos de nos impressions, non retouchées. PLA+, couches de 0,2 mm, contrôle qualité avant envoi.</TitrePage>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        {REALISATIONS.map((r) => (
          <figure key={r.src} className="carte overflow-hidden">
            <img src={r.src} alt={r.titre} className="aspect-[3/4] w-full object-cover" loading="lazy" />
            <figcaption className="p-3"><b className="block text-[15px]">{r.titre}</b><span className="text-sm text-gris">{r.legende}</span></figcaption>
          </figure>
        ))}
      </div>
      <section className="mt-12" aria-labelledby="idees">
        <h2 id="idees" className="text-2xl font-extrabold md:text-3xl">Idées que l’atelier peut imprimer</h2>
        <p className="mt-1 text-gris">Photos d’illustration : votre objet est fabriqué à Dakar dans la couleur de votre choix.</p>
        <div className="mt-5 columns-2 gap-3 md:columns-3 md:gap-5 lg:columns-4">
          {INSPIRATIONS.map((r) => (
            <a key={r.src} href={`#/catalogue?cat=${r.cat}`} className="carte group mb-3 block break-inside-avoid overflow-hidden md:mb-5">
              <img src={r.src} alt={r.titre} className="w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
              <span className="flex items-center justify-between gap-2 p-3 text-[15px] font-bold">{r.titre}<Icone nom="fleche" taille={16} /></span>
            </a>
          ))}
        </div>
      </section>
      <div className="carte mt-8 p-6"><h2 className="text-2xl font-extrabold">Nos finitions PLA+</h2><p className="mt-2 max-w-2xl text-gris">Le PLA+ est un plastique d'origine végétale, solide et agréable au toucher. Les fines lignes visibles de près sont les couches d'impression : c'est la signature de l'objet imprimé en 3D.</p></div>
    </Conteneur>
    <Temoignages />
    </>
  )
}

export function Aide() {
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Aide" titre="Questions fréquentes" />
      <div className="max-w-3xl space-y-3">
        {FAQ.map((f) => (<details key={f.q} className="carte group p-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[17px] font-bold">{f.q}<Icone nom="plus" className="transition-transform group-open:rotate-45" /></summary><p className="mt-3 text-gris">{f.r}</p></details>))}
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <a href="#/assistant" className="btn-primaire"><Icone nom="etincelle" /> Décrire mon idée à l'assistant</a>
        <a href={lienWhatsApp()} target="_blank" rel="noreferrer" className="btn-noir"><IconeWhatsApp /> Écrire à l'atelier</a>
      </div>
      <p className="mt-6 text-gris">Atelier Jeemko Lab, Yeumbeul (Dakar) · WhatsApp et téléphone : <a className="font-bold text-encre underline" href={`tel:+221${TELEPHONE.replace(/ /g, '')}`}>+221 {TELEPHONE}</a> · E-mail : <a className="font-bold text-encre underline" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
    </Conteneur>
  )
}
