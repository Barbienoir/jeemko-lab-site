import { useEffect, useRef, useState } from 'react'
import { PRODUITS, REALISATIONS, fcfa, prixDepart } from './data.js'
import { Icone, Visuel, imageChargee } from './ui.jsx'
import { useApp } from './store.jsx'
import { ScenePrinter, COUCHES } from './imprimante3d.js'

const webgl = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false } }

/* Démo d'impression : vraie scène 3D, ou dessin animé si la 3D ou le mouvement ne sont pas disponibles */
export function Imprimante() {
  const [ok] = useState(() => !reduit() && webgl())
  return ok ? <Imprimante3D /> : <ImprimanteSvg />
}

const PHASES = { decoupage: 0, chauffe: 1, impression: 2, controle: 3 }
function Imprimante3D() {
  const hote = useRef(null)
  const [st, setSt] = useState({ phase: 'decoupage', couche: 0 })
  useEffect(() => {
    let sc
    try { sc = new ScenePrinter(hote.current, { surEtat: setSt }) } catch { /* rien : le conteneur reste vide */ }
    return () => sc?.detruire()
  }, [])
  const etape = PHASES[st.phase]
  return (
    <figure className="relative mx-auto w-full max-w-[480px]">
      <div className="absolute inset-[12%] rounded-full bg-ambre/60 blur-3xl" aria-hidden="true" />
      <div ref={hote} role="img" aria-label={`Imprimante 3D en train de fabriquer un vase spiralé. Étape ${etape + 1} sur 4 : ${ETAPES[etape][0]}.`} className="givre relative aspect-[4/4.2] w-full overflow-hidden rounded-[2.5rem] bg-gradient-to-b from-white/80 via-[#EEF4F8]/70 to-[#DCE7F0]/80">
        <span className="absolute left-4 top-4 z-10 flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-bold shadow-sm backdrop-blur"><span className={`h-2 w-2 rounded-full ${etape === 2 ? 'animate-pulse bg-[#E5484D]' : 'bg-valide'}`} aria-hidden="true" />{etape === 2 ? 'Impression en cours' : etape === 1 ? 'Buse à 210 °C' : etape === 3 ? 'Pièce terminée' : 'Préparation'}</span>
        <span className="absolute right-4 top-4 z-10 rounded-full bg-encre/85 px-3 py-1 text-xs font-bold text-creme backdrop-blur">PLA+ · 0,2 mm</span>
      </div>
      <figcaption className="verre relative -mt-6 mx-3 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-extrabold text-olive">Étape {etape + 1} sur 4 · {ETAPES[etape][0]}</p>
          <p className="whitespace-nowrap text-xs font-bold text-gris">{etape === 2 ? `Couche ${st.couche} / ${COUCHES}` : etape === 3 ? 'Prêt' : ''}</p>
        </div>
        <p className="mt-1 min-h-[44px] text-[15px]" aria-live="off">{ETAPES[etape][1]}</p>
        <ol className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
          {ETAPES.map((e, i) => <li key={e[0]} className={`h-1.5 rounded-full transition-colors ${i <= etape ? 'bg-ambre' : 'bg-pierre'}`} />)}
        </ol>
      </figcaption>
    </figure>
  )
}

const reduit = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/* Imprimante 3D animée : l'objet se construit couche par couche, avec l'explication de chaque étape */
const N = 22 // nombre de couches dessinées (illustration : une vraie couche fait 0,2 mm)
const H = 8 // hauteur d'une couche dans le dessin
const BASE = 318 // haut du plateau
const largeur = (i) => {
  const t = i / (N - 1)
  return 80 + 70 * Math.sin(t * Math.PI) // silhouette de vase
}
const ETAPES = [
  ['Découpage', 'Le logiciel découpe votre modèle 3D en fines tranches.'],
  ['Chauffe', 'La buse fond le fil de PLA, un plastique végétal, à 210 °C.'],
  ['Couche par couche', 'Elle dépose une couche de 0,2 mm, puis remonte d’un cran.'],
  ['Contrôle', 'L’atelier vérifie chaque pièce, puis elle part en livraison.'],
]

function ImprimanteSvg() {
  const fixe = reduit()
  const [n, setN] = useState(fixe ? N : -6) // -6..-1 : découpage puis chauffe, N..N+5 : contrôle
  useEffect(() => {
    if (fixe) return
    const id = setInterval(() => setN((v) => (v >= N + 5 ? -6 : v + 1)), 650)
    return () => clearInterval(id)
  }, [fixe])
  const couches = Math.max(0, Math.min(n, N))
  const etape = n < -3 ? 0 : n < 0 ? 1 : n < N ? 2 : 3
  const enCours = n >= 0 && n < N
  const yBuse = BASE - couches * H - (enCours ? H : 0)
  const w = enCours ? largeur(n) : 0
  const pair = n % 2 === 0
  return (
    <figure className="relative mx-auto w-full max-w-[460px]">
      <div className="absolute inset-[10%] rounded-full bg-ambre/70 blur-3xl" aria-hidden="true" />
      <div className="givre verre absolute inset-x-[2%] bottom-[6%] top-[2%] rounded-[2.5rem]" aria-hidden="true" />
      <svg viewBox="0 0 400 380" className="relative w-full" role="img" aria-label={`Imprimante 3D en train de fabriquer un vase. Étape ${etape + 1} sur 4 : ${ETAPES[etape][0]}. ${ETAPES[etape][1]}`}>
        <defs>
          <linearGradient id="pla" x1="0" x2="1"><stop offset="0" stopColor="#E9A92A" /><stop offset=".45" stopColor="#FFD877" /><stop offset="1" stopColor="#D99A1C" /></linearGradient>
        </defs>
        {/* châssis */}
        <rect x="48" y="30" width="16" height="306" rx="4" fill="#1A2430" />
        <rect x="336" y="30" width="16" height="306" rx="4" fill="#1A2430" />
        <rect x="48" y="24" width="304" height="18" rx="6" fill="#1A2430" />
        <rect x="40" y="332" width="320" height="22" rx="8" fill="#1A2430" />
        <rect x="58" y="346" width="40" height="4" rx="2" fill="#F8BE3D" />
        {/* bobine de fil */}
        <path d="M200 42 C 250 60, 300 40, 310 70" stroke="#F8BE3D" strokeWidth="3" fill="none" opacity=".9" />
        {/* plateau */}
        <rect x="88" y={BASE} width="224" height="12" rx="3" fill="#5F5F5A" />
        {/* contour du modèle découpé (étape 1) */}
        {etape === 0 && Array.from({ length: N }, (_, i) => (
          <rect key={`g${i}`} x={200 - largeur(i) / 2} y={BASE - (i + 1) * H} width={largeur(i)} height={H - 1.5} rx="2" fill="none" stroke="#171717" strokeOpacity=".45" strokeDasharray="4 3" />
        ))}
        {/* couches imprimées */}
        {Array.from({ length: couches }, (_, i) => (
          <rect key={i} x={200 - largeur(i) / 2} y={BASE - (i + 1) * H} width={largeur(i)} height={H} rx="3" fill="url(#pla)" stroke="#B8801A" strokeWidth=".8" />
        ))}
        {/* couche en cours de dépôt */}
        {enCours && (
          <rect key={`c${n}`} x={200 - w / 2} y={BASE - (n + 1) * H} width={w} height={H} rx="3" fill="url(#pla)" stroke="#B8801A" strokeWidth=".8" className={pair ? 'couche-g' : 'couche-d'} style={{ transformOrigin: pair ? `${200 - w / 2}px 0` : `${200 + w / 2}px 0` }} />
        )}
        {/* portique et tête d'impression */}
        <g style={{ transform: `translateY(${yBuse - 274}px)`, transition: 'transform .4s ease' }}>
          <rect x="64" y="236" width="272" height="10" rx="3" fill="#3a3a37" />
          <g key={`b${n}`} className={enCours ? (pair ? 'buse-g' : 'buse-d') : ''} style={{ '--w': `${w}px` }}>
            <g transform={`translate(${enCours ? 200 - w / 2 : 200} 0)`}>
              <rect x="-22" y="222" width="44" height="40" rx="7" fill="#1A2430" />
              <rect x="-14" y="230" width="28" height="6" rx="3" fill="#F8BE3D" />
              <path d="M-8 262 h16 l-5 12 h-6 z" fill="#5F5F5A" />
              {etape >= 1 && etape <= 2 && <circle cx="0" cy="278" r="3.5" fill="#FF8A3D" className="lueur" />}
            </g>
          </g>
        </g>
        {/* contrôle qualité */}
        {etape === 3 && (
          <g className="apparait">
            <circle cx="292" cy="150" r="24" fill="#1F7A4D" />
            <path d="M281 150 l8 8 l15 -16" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </svg>
      <figcaption className="verre relative -mt-2 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-extrabold text-olive">Étape {etape + 1} sur 4 · {ETAPES[etape][0]}</p>
          <p className="whitespace-nowrap text-xs font-bold text-gris">{etape === 2 ? `Couche ${couches + 1} / ${N}` : etape === 3 ? 'Prêt' : ''}</p>
        </div>
        <p className="mt-1 min-h-[44px] text-[15px]" aria-live="off">{ETAPES[etape][1]}</p>
        <ol className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
          {ETAPES.map((e, i) => <li key={e[0]} className={`h-1.5 rounded-full ${i <= etape ? 'bg-ambre' : 'bg-pierre'}`} />)}
        </ol>
      </figcaption>
    </figure>
  )
}

/* Carrousel d'objets décoratifs : défilement natif, boutons et flèches du clavier, pause au survol */
export function CarrouselDeco() {
  const { aller } = useApp()
  const piste = useRef(null)
  const [pause, setPause] = useState(false)
  const deco = PRODUITS.filter((p) => ['deco', 'evenements', 'bureau', 'education'].includes(p.cat))
  const photos = REALISATIONS.slice(1, 6)
  const items = []
  deco.forEach((p, i) => { items.push({ type: 'p', p }); if (photos[i]) items.push({ type: 'r', r: photos[i] }) })
  const defiler = (sens) => {
    const el = piste.current
    if (!el) return
    const pas = el.firstElementChild?.getBoundingClientRect().width + 16 || 260
    const fin = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8
    if (sens > 0 && fin) el.scrollTo({ left: 0, behavior: 'smooth' })
    else el.scrollBy({ left: sens * pas, behavior: 'smooth' })
  }
  useEffect(() => {
    if (reduit() || pause) return
    const id = setInterval(() => defiler(1), 3200)
    return () => clearInterval(id)
  }, [pause])
  return (
    <section className="nuit overflow-hidden py-14 text-creme" aria-roledescription="carrousel" aria-label="Objets décoratifs">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-ambre">Déco et cadeaux</p><h2 className="mt-1 text-2xl font-extrabold md:text-3xl">Des objets qui ont du caractère</h2></div>
          <div className="flex flex-none gap-2">
            <button type="button" onClick={() => defiler(-1)} className="grid h-11 w-11 place-items-center rounded-full border border-white/30 hover:bg-white/10" aria-label="Objet précédent"><Icone nom="fleche" className="rotate-180" /></button>
            <button type="button" onClick={() => defiler(1)} className="grid h-11 w-11 place-items-center rounded-full bg-ambre text-encre hover:bg-[#f0ae1f]" aria-label="Objet suivant"><Icone nom="fleche" /></button>
          </div>
        </div>
        <ul ref={piste} tabIndex={0} aria-label="Faites défiler avec les flèches"
          onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); defiler(1) } if (e.key === 'ArrowLeft') { e.preventDefault(); defiler(-1) } }}
          onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)} onFocus={() => setPause(true)} onBlur={() => setPause(false)} onTouchStart={() => setPause(true)}
          className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 md:scroll-px-0 overflow-x-auto scroll-smooth px-4 pb-3 [scrollbar-width:none] md:mx-0 md:px-0">
          {items.map((it, i) => (
            <li key={i} className="w-[230px] flex-none snap-start sm:w-[260px]">
              {it.type === 'p' ? (
                <article className="givre flex h-full flex-col overflow-hidden rounded-3xl border border-white/15 bg-white/[.07] text-creme backdrop-blur-xl">
                  <a href={`#/produit/${it.p.id}`} className={`relative block aspect-[4/3] overflow-hidden bg-gradient-to-b from-white/[.14] to-transparent ${it.p.images?.[0] || it.p.photo ? 'cadre-photo' : ''}`}>
                    {it.p.images?.[0] || it.p.photo
                      ? <img src={it.p.images?.[0] || it.p.photo} alt={it.p.nom} loading="lazy" onLoad={imageChargee} onError={imageChargee} className="img-fondu absolute inset-0 h-full w-full object-cover" />
                      : <Visuel produit={it.p} texte={it.p.texteMax ? (it.p.texteMax <= 2 ? '7' : 'Awa') : ''} className="absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)]" />}
                  </a>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="line-clamp-2 min-h-[2.6em] font-sans text-[17px] font-extrabold leading-[1.3]">{it.p.nom}</h3>
                    <p className="mt-0.5 text-sm text-[#C3CEDA]">dès <span className="whitespace-nowrap font-bold text-ambre">{fcfa(prixDepart(it.p))}</span></p>
                    {it.p.forme
                      ? <button type="button" onClick={() => aller(`studio/${it.p.id}`)} className="btn-primaire mt-auto !min-h-[40px] text-sm">Personnaliser</button>
                      : <a href={`#/produit/${it.p.id}`} className="btn-primaire mt-auto !min-h-[40px] text-sm">Voir l’objet</a>}
                  </div>
                </article>
              ) : (
                <figure className="givre relative h-full min-h-[320px] overflow-hidden rounded-3xl">
                  <img src={it.r.src} alt={it.r.titre} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-10"><p className="text-xs font-bold text-ambre">Imprimé à Dakar</p><p className="font-bold">{it.r.titre}</p></figcaption>
                </figure>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* Démo « vidéo » : photo de l'imprimante en mouvement lent, étapes sous-titrées, lecture et pause */
const SCENES = [
  ['Votre modèle arrive à l’atelier', 'Fichier vérifié, couleur PLA+ choisie, plateau préparé.'],
  ['La buse chauffe à 210 °C', 'Le fil de PLA+ fond et sort par une buse de 0,4 mm.'],
  ['Couche après couche', 'L’objet monte de 0,2 mm à chaque passage, sans moule.'],
  ['Contrôle puis livraison', 'Finitions vérifiées, photo envoyée, livraison à Dakar ou en région.'],
]
export function DemoAtelier() {
  const fixe = reduit()
  const [i, setI] = useState(0)
  const [lecture, setLecture] = useState(!fixe)
  useEffect(() => {
    if (!lecture) return
    const id = setInterval(() => setI((v) => (v + 1) % SCENES.length), 3600)
    return () => clearInterval(id)
  }, [lecture])
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 md:px-8" aria-labelledby="demo-titre">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><p className="surtitre mb-1">Dans l’atelier</p><h2 id="demo-titre" className="text-2xl font-extrabold md:text-3xl">Comment votre objet prend forme</h2></div>
        <a href="#/realisations" className="whitespace-nowrap text-sm font-bold text-olive underline underline-offset-4">Voir nos réalisations</a>
      </div>
      <figure className="givre relative overflow-hidden rounded-[2rem] bg-nuit shadow-verre">
        <div className="relative aspect-[4/5] sm:aspect-[16/9]">
          <img src="photos/vase-spirale.jpg" alt="Imprimante 3D en train de fabriquer de petits objets colorés" className={`absolute inset-0 h-full w-full object-cover ${lecture ? 'kenburns' : ''}`} style={{ animationPlayState: lecture ? 'running' : 'paused' }} />
          <div className="absolute inset-0 bg-gradient-to-t from-nuit via-nuit/30 to-transparent" aria-hidden="true" />
          <button type="button" onClick={() => setLecture(!lecture)} aria-label={lecture ? 'Mettre la démo en pause' : 'Lire la démo'}
            className="absolute right-4 top-4 grid h-12 w-12 place-items-center rounded-full border border-white/40 bg-white/20 text-white backdrop-blur-md hover:bg-white/30">
            {lecture ? <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
              : <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>}
          </button>
          <figcaption className="absolute inset-x-0 bottom-0 p-5 text-creme md:p-8" aria-live="polite">
            <p className="text-sm font-extrabold text-ambre">Étape {i + 1} sur {SCENES.length}</p>
            <p className="mt-1 font-titre text-2xl font-extrabold leading-tight md:text-4xl">{SCENES[i][0]}</p>
            <p className="mt-1 max-w-xl text-[15px] text-[#C3CEDA] md:text-base">{SCENES[i][1]}</p>
            <div className="mt-4 grid grid-cols-4 gap-1.5">
              {SCENES.map((s, k) => (
                <button key={k} type="button" onClick={() => { setI(k); setLecture(false) }} aria-label={`Aller à l’étape ${k + 1} : ${s[0]}`} className="group py-2">
                  <span className="block h-1.5 overflow-hidden rounded-full bg-white/25"><span className={`block h-full rounded-full bg-ambre ${k < i ? 'w-full' : k === i ? (lecture ? 'barre-demo' : 'w-full') : 'w-0'}`} key={`${k}-${i}-${lecture}`} /></span>
                </button>
              ))}
            </div>
          </figcaption>
        </div>
      </figure>
    </section>
  )
}
