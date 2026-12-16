/* ======================================================================
   Pages Packs (maquette V1 améliorée)
   30 · Packs personnalisables          #/packs
   32 · Sélection Noël                  #/noel
   33 · Fiche pack                      #/pack/<id>
   31 / 34 · Configurateur de pack      #/composer/<id>   (aperçu 3D three.js réel)
   40 · Mes créations                   #/creations
   ====================================================================== */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { Icone, Conteneur, Pastille, ImageCarte } from './ui.jsx'
import { COULEURS, PRODUITS, CATEGORIES, fcfa, prixDepart, SAISONS, LIMITES } from './data.js'
import { Scene3D, MODELES_3D, caracteresOk } from './moteur3d.js'
import {
  COLLECTIONS, TYPES, FILTRES_NOEL, AMBIANCES, OPTIONS, packsVisibles, packDe, prixPack, prixDepartPack, pourcentRemise,
  produitDe, prixObjet, nomObjet, exemplaires, verifierTexte, compterMots, saisonActive, nbParCollection, piecesAjoutables, MAX_AJOUT,
} from './packs.js'
import { sauverCreation, retrouverCreation, mesCreations, supprimerCreation, API, DUREE_JOURS } from './creations.js'

const hexDe = (id) => (COULEURS.find((c) => c.id === id) || COULEURS[0]).hex
const nomCouleur = (id) => (COULEURS.find((c) => c.id === id) || {}).nom || id
const photoDe = (o) => { const p = produitDe(o.produit); return p?.images?.[0] || p?.photo }
const POLICES_3D = [['bric', 'Bricolage', '"Bricolage Grotesque"'], ['manr', 'Manrope', 'Manrope']]

function Fil({ items }) {
  return (
    <nav aria-label="Fil d’Ariane" className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-olive">
      {items.map(([t, h], i) => (
        <span key={t} className="flex items-center gap-1.5">{i > 0 && <span aria-hidden="true">›</span>}{h ? <a href={h} className="hover:underline">{t}</a> : <span aria-current="page">{t}</span>}</span>
      ))}
    </nav>
  )
}

/* ---------- Prix d'un pack (carte, fiche) ---------- */
function PrixPack({ p, grand = false }) {
  if (p.surDevis) return <p className="flex items-baseline gap-2"><b className={grand ? 'text-3xl' : 'text-lg'}>Sur devis</b><span className="text-sm text-gris">· réponse sous 24 h</span></p>
  const r = prixDepartPack(p), pct = pourcentRemise(p)
  return (
    <p className="flex flex-wrap items-center gap-2">
      <b className={`whitespace-nowrap font-extrabold ${grand ? 'text-3xl md:text-4xl' : 'text-lg'}`}>{grand || p.objets.some((o) => o.option) ? 'dès ' : ''}{fcfa(r.apres)}</b>
      {r.remise > 0 && <s className="text-sm text-gris">{r.somme.toLocaleString('fr-FR').replace(/\s/g, ' ')}</s>}
      {r.remise > 0 && <span className="rounded-full bg-[#E3F2EA] px-2 py-0.5 text-xs font-bold text-valide">{pct ? `−${pct} %${grand ? ' pack' : ''}` : `−${fcfa(r.remise)}`}</span>}
    </p>
  )
}

// Toutes les cartes de pack ont le même gabarit (image 4:3 entière, textes bornés) :
// la grille (auto-rows-fr) leur donne la même largeur et la même hauteur.
export function CartePack({ p }) {
  const [a] = p.images || []
  return (
    <article className="carte group flex h-full flex-col overflow-hidden p-2 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-20px_rgba(30,60,90,.35)]">
      <a href={`#/pack/${p.id}`} className="block overflow-hidden rounded-2xl">
        <ImageCarte src={a} alt={p.nom}>
          {p.etiquette && <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold ${p.saison ? 'bg-alerte text-white' : 'bg-citron text-[#0E1621]'}`}>{p.etiquette}</span>}
        </ImageCarte>
      </a>
      <div className="flex flex-1 flex-col gap-2 px-2 pb-2 pt-4">
        <p className="truncate text-[11px] font-extrabold uppercase tracking-wider text-olive">{p.surtitre}</p>
        <h3 className="line-clamp-2 min-h-[2.5em] font-sans text-[19px] font-bold leading-tight"><a href={`#/pack/${p.id}`} className="hover:underline">{p.nom}</a></h3>
        <p className="line-clamp-2 min-h-[2.75em] text-sm leading-snug text-gris" title={p.desc}>{p.desc}</p>
        <div className="flex h-[26px] flex-wrap gap-1.5 overflow-hidden">{(p.puces || []).map((t) => <span key={t} className="whitespace-nowrap rounded-full bg-[#EEF3F7] px-2.5 py-1 text-xs font-semibold text-encre/80">{t}</span>)}</div>
        <div className="mt-auto pt-1"><PrixPack p={p} /></div>
        {p.surDevis
          ? <a href={`#/pro?pack=${p.id}`} className="btn-contour w-full !min-h-[46px] text-[15px]">Demander un devis</a>
          : <a href={`#/composer/${p.id}`} className="btn-primaire w-full !min-h-[46px] text-[15px]">Composer ce pack</a>}
      </div>
    </article>
  )
}

const ETAPES_PACK = [
  ['Choisissez un pack', 'Bureau, cadeau, étudiant, kit éducatif… ou la sélection de saison.'],
  ['Personnalisez chaque objet', 'Couleur PLA+, texte en relief ou gravé, prénom, logo.'],
  ['Vérifiez l’aperçu et le prix', 'Le total se met à jour à chaque changement, remise pack incluse.'],
  ['Validez, on fabrique', 'Aperçu envoyé avant impression, puis suivi par WhatsApp ou SMS.'],
]
function CommentCaMarche({ etapes = ETAPES_PACK, titre = 'Comment ça marche' }) {
  return (
    <section className="mt-14">
      <h2 className="mb-5 text-2xl font-extrabold md:text-3xl">{titre}</h2>
      <ol className={`grid gap-4 sm:grid-cols-2 ${etapes.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {etapes.map(([t, d], i) => (
          <li key={t} className="carte p-5"><span className="grid h-8 w-8 place-items-center rounded-full bg-ambre text-sm font-extrabold text-[#0E1621]">{i + 1}</span><p className="mt-3 font-bold">{t}</p><p className="mt-1 text-sm text-gris">{d}</p></li>
        ))}
      </ol>
    </section>
  )
}

/* ====================== 30 · Packs personnalisables ====================== */
export function Packs() {
  const { config, route } = useApp()
  const tous = packsVisibles(config)
  const noel = saisonActive('noel', config)
  const [collection, setCollection] = useState(route.query.get('collection') || 'toutes')
  const [type, setType] = useState('tous')
  const [tri, setTri] = useState('pertinence')
  const filtre = collection !== 'toutes' || type !== 'tous'
  const trier = (l) => {
    const c = [...l]
    if (tri === 'prix') c.sort((x, y) => (x.surDevis ? 1e9 : prixDepartPack(x).apres) - (y.surDevis ? 1e9 : prixDepartPack(y).apres))
    if (tri === 'objets') c.sort((x, y) => prixDepartPack(y).nbObjets - prixDepartPack(x).nbObjets)
    if (tri === 'delai') c.sort((x, y) => parseInt(x.delai) - parseInt(y.delai))
    if (tri === 'prenoms') c.sort((x, y) => +y.objets.some((o) => o.texte === 'prenom') - +x.objets.some((o) => o.texte === 'prenom'))
    return c
  }
  const liste = trier(tous.filter((p) => (collection === 'toutes' || p.collection === collection) && (type === 'tous' || p.type === type)))
  const principaux = trier(tous.filter((p) => ['bureau', 'cadeaux'].includes(p.collection) && !p.saison).concat(tous.filter((p) => p.id === 'decoration')))
  const deco = tous.filter((p) => p.collection === 'deco' && p.id !== 'decoration')
  const packsNoel = tous.filter((p) => p.collection === 'noel')
  return (
    <Conteneur className="py-8 md:py-10">
      <header className="mb-8">
        <p className="surtitre mb-2">Packs personnalisables</p>
        <h1 className="max-w-3xl text-[32px] font-extrabold leading-[1.05] tracking-tight md:text-[44px]">Composez votre pack, on imprime tout d’un coup</h1>
        <p className="mt-3 max-w-[720px] text-[17px] text-gris md:text-lg">Des ensembles prêts à personnaliser : choisissez les objets, les couleurs PLA+, vos textes et votre logo. Le prix se met à jour en temps réel.</p>
      </header>

      {noel && (
        <section aria-label="Sélection de saison Noël" className="nuit mb-10 grid overflow-hidden rounded-[28px] text-white md:grid-cols-[1fr_540px]">
          <div className="flex flex-col justify-center gap-3.5 p-7 md:p-10">
            <span className="w-fit rounded-full bg-ambre px-3 py-1.5 text-xs font-bold text-[#0E1621]">Sélection de saison · {SAISONS.noel.periode}</span>
            <h2 className="text-[28px] font-extrabold leading-tight md:text-[34px]">Noël s’imprime chez Jeemko Lab</h2>
            <p className="text-[#C9D3DC]">Boules au prénom, couronne en relief, crèche, pack cadeau… Commandez avant le {SAISONS.noel.dateLimite} pour être livré avant Noël.</p>
            <div className="flex flex-wrap items-center gap-3"><a href="#/noel" className="btn-primaire">Voir la sélection Noël</a><span className="rounded-full border border-gris px-3.5 py-2 text-[13px] font-semibold">Emballage cadeau disponible</span></div>
          </div>
          <div className="grid h-56 grid-cols-3 gap-1.5 md:h-auto">{['noel-boules-prenoms', 'noel-village', 'noel-couronne'].map((f) => <img key={f} src={`packs/${f}.jpg`} alt="" className="h-full w-full object-cover" />)}</div>
        </section>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Collections" className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:rounded-full md:border md:border-pierre md:bg-white md:p-1 md:px-1">
          {[['toutes', 'Toutes les collections'], ...COLLECTIONS.filter((c) => !c.saison || noel).map((c) => [c.id, c.nom])].map(([id, t]) => (
            <button key={id} type="button" role="tab" aria-selected={collection === id} onClick={() => { setCollection(id); setType('tous') }} className={`flex flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-bold ${collection === id ? 'bg-nuit text-white' : 'hover:bg-pierre'}`}>
              {id === 'noel' && <span className="h-2 w-2 rounded-full bg-alerte" aria-hidden="true" />}{t}
              {id !== 'toutes' && <span className="opacity-60">· {nbParCollection(tous, id)}</span>}
              {id === 'noel' && <span className="rounded-full bg-[#F6EBC8] px-1.5 text-[10px] text-alerte">saison</span>}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold"><span className="text-gris">Trier par</span>
          <select value={tri} onChange={(e) => setTri(e.target.value)} className="champ !min-h-[36px] !w-auto rounded-full !py-1 text-xs font-semibold">
            <option value="pertinence">Pertinence</option><option value="prix">Prix</option><option value="objets">Nombre d’objets</option><option value="delai">Délai</option><option value="prenoms">Personnalisation (prénoms)</option>
          </select></label>
      </div>
      <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
        {[['tous', 'Tous les packs'], ...TYPES.filter(([id]) => tous.some((p) => p.type === id && (collection === 'toutes' || p.collection === collection)))].map(([id, t]) => (
          <button key={id} type="button" aria-pressed={type === id} onClick={() => setType(id)} className={`puce flex-none whitespace-nowrap ${type === id ? 'puce-on' : ''}`}>{t}</button>
        ))}
      </div>

      {filtre ? (
        liste.length ? <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3">{liste.map((p) => <CartePack key={p.id} p={p} />)}</div>
          : <p className="carte p-6 text-center text-gris">Aucun pack dans ce filtre pour le moment. <button type="button" onClick={() => { setCollection('toutes'); setType('tous') }} className="font-bold text-olive underline">Voir tous les packs</button></p>
      ) : (
        <>
          <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3">{principaux.map((p) => <CartePack key={p.id} p={p} />)}</div>
          {deco.length > 0 && (
            <section className="mt-14">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2"><div><p className="surtitre">Collection</p><h2 className="text-2xl font-extrabold md:text-3xl">Décoration & Événements</h2></div><p className="text-[13px] text-gris">{deco.length} packs · maison, anniversaire, mariage, événements</p></div>
              <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3">{deco.map((p) => <CartePack key={p.id} p={p} />)}</div>
            </section>
          )}
          {noel && packsNoel.length > 0 && (
            <section className="mt-14 -mx-4 rounded-[28px] bg-citron/70 px-4 py-5 md:-mx-8 md:p-8">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-alerte">Collection saisonnière · {SAISONS.noel.periode}</p><h2 className="text-2xl font-extrabold md:text-3xl">Les {packsNoel.length} packs de Noël</h2></div><a href="#/noel" className="btn-primaire !min-h-[42px] text-sm">Voir la collection Noël →</a></div>
              <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3">{packsNoel.slice(0, 3).map((p) => <CartePack key={p.id} p={p} />)}</div>
            </section>
          )}
        </>
      )}
      <CommentCaMarche />
      <p className="mt-8 rounded-2xl bg-citron/70 p-4 text-sm"><b>Bon à savoir · </b>Les messages longs (jusqu’à 100 mots) sont imprimés sur la carte message ou sur les grandes surfaces (organiseur, plaque). Sur un petit objet, 3 à 5 mots restent lisibles : le configurateur vous prévient.</p>
    </Conteneur>
  )
}

/* ====================== 32 · Sélection Noël ====================== */
const FILTRES_IDEES = [['tout', 'Toute la sélection'], ['deco', 'Décorations'], ['prenom', 'Au prénom'], ['enfants', 'Pour les enfants'], ['petit', 'Moins de 5 000 FCFA'], ['packs', 'Packs']]
export function Noel() {
  const { config, aller } = useApp()
  const actif = saisonActive('noel', config)
  const packs = packsVisibles(config).filter((p) => p.collection === 'noel')
  const [sous, setSous] = useState('tous')
  const [idee, setIdee] = useState('tout')
  const promo = packDe('cadeau-noel', config)
  const [emballage, setEmballage] = useState(true)
  const idees = PRODUITS.filter((p) => p.saison === 'noel' && ['boule-noel', 'couronne-noel', 'village-noel', 'creche-noel', 'bonhomme-pain-epice', 'vase-rouge'].includes(p.id))
    .filter((p) => idee === 'tout' || idee === 'packs' || (idee === 'deco' && p.cat === 'deco') || (idee === 'prenom' && p.texteMax > 0) || (idee === 'enfants' && p.cat === 'education') || (idee === 'petit' && prixDepart(p) < 5000))
  if (!actif) return (
    <Conteneur className="max-w-2xl py-16 text-center">
      <p className="surtitre">Collection saisonnière</p>
      <h1 className="mt-2 text-4xl font-extrabold">La collection Noël revient le 1er décembre</h1>
      <p className="mt-3 text-gris">Boules au prénom, couronnes, crèches et packs cadeaux sont disponibles du {SAISONS.noel.periode}. En attendant, découvrez tous nos packs.</p>
      <a href="#/packs" className="btn-primaire mt-6">Voir les packs</a>
    </Conteneur>
  )
  const r = promo && prixPack(promo, { options: emballage ? ['emballage'] : [] })
  return (
    <Conteneur className="py-8">
      <section className="nuit grid overflow-hidden rounded-[28px] text-white md:grid-cols-2">
        <div className="flex flex-col justify-center gap-4 p-7 md:p-12">
          <span className="w-fit rounded-full bg-ambre px-3 py-1.5 text-xs font-bold text-[#0E1621]">Sélection de saison · {SAISONS.noel.periode}</span>
          <h1 className="text-4xl font-extrabold leading-[1.05] md:text-5xl">Noël chez Jeemko Lab</h1>
          <p className="text-[#C9D3DC]">Des décorations et des cadeaux imprimés en 3D à Dakar, personnalisés au prénom ou avec votre message.</p>
          <p className="flex w-fit items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-3 py-2"><b className="text-xl text-ambre">18 déc.</b><span className="text-xs">Dernier jour pour commander et être livré avant Noël à Dakar</span></p>
          <div className="flex flex-col gap-2 sm:w-fit"><a href="#/pack/cadeau-noel" className="btn-primaire">Composer un pack cadeau</a><a href="#idees" className="btn rounded-xl border border-white/30 text-white hover:bg-white/10">Voir les idées cadeaux</a></div>
        </div>
        <img src="packs/noel-village.jpg" alt="Village de Noël imprimé en 3D, blanc" className="h-64 w-full object-cover md:h-full" />
      </section>

      <div className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
        {FILTRES_IDEES.map(([id, t]) => <button key={id} type="button" aria-pressed={idee === id} onClick={() => { setIdee(id); if (id === 'packs') document.getElementById('packs-noel')?.scrollIntoView({ behavior: 'smooth' }); else if (id !== 'tout') document.getElementById('idees')?.scrollIntoView({ behavior: 'smooth' }) }} className={`puce flex-none whitespace-nowrap ${idee === id ? 'puce-on' : ''}`}>{t}</button>)}
      </div>

      <section id="packs-noel" className="mt-10 scroll-mt-28">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-alerte">Packs personnalisables</p><h2 className="text-2xl font-extrabold md:text-3xl">Les packs de Noël</h2></div><p className="max-w-sm text-[13px] text-gris">Chaque objet se personnalise séparément : couleur PLA+, prénom, message. Aperçu 3D avant commande.</p></div>
        <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {[['tous', `Tous les packs · ${packs.length}`], ...FILTRES_NOEL].map(([id, t]) => <button key={id} type="button" aria-pressed={sous === id} onClick={() => setSous(id)} className={`puce flex-none whitespace-nowrap ${sous === id ? 'puce-on' : ''}`}>{t}</button>)}
        </div>
        <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3">{packs.filter((p) => sous === 'tous' || (p.noel || []).includes(sous)).map((p) => <CartePack key={p.id} p={p} />)}</div>
        <p className="carte mt-5 flex flex-wrap items-center justify-between gap-3 p-4 text-sm"><span><b className="block text-xs uppercase tracking-wider text-olive">Après les fêtes</b>Maison moderne, Anniversaire, Mariage, Événements : toute l’année dans la collection Décoration & Événements.</span><a href="#/packs?collection=deco" className="btn-contour !min-h-[38px] text-sm">Voir la collection</a></p>
      </section>

      <section id="idees" className="mt-12 scroll-mt-28">
        <div className="mb-4 flex items-end justify-between"><h2 className="text-2xl font-extrabold md:text-3xl">Idées cadeaux de Noël</h2><span className="text-[13px] text-gris">{idees.length} objets</span></div>
        <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {idees.map((p) => (
            <article key={p.id} className="carte flex h-full flex-col overflow-hidden p-2">
              <a href={`#/produit/${p.id}`} className="block overflow-hidden rounded-2xl"><ImageCarte src={p.photo || p.images?.[0]} alt={p.nom}>{p.badge && <span className="absolute left-2.5 top-2.5 rounded-full bg-citron px-2.5 py-1 text-[11px] font-bold">{p.badge}</span>}</ImageCarte></a>
              <div className="flex flex-1 flex-col gap-1 p-2.5"><h3 className="line-clamp-2 min-h-[2.75em] font-sans text-[15px] font-bold leading-snug md:text-base">{p.nom}</h3><p className="font-extrabold">dès {fcfa(prixDepart(p))}</p><p className="text-xs text-gris">Fabriqué en {p.delai}</p>
                <button type="button" onClick={() => aller(MODELES_3D[p.id] ? `studio/${p.id}` : `produit/${p.id}`)} className="btn-primaire mt-auto !min-h-[42px] text-sm">Personnaliser</button></div>
            </article>
          ))}
        </div>
      </section>

      {promo && (
        <section className="mt-12 grid gap-6 rounded-[28px] bg-citron/80 p-5 md:grid-cols-[300px_1fr] md:p-8">
          <div className="grid h-56 grid-cols-2 gap-1.5 overflow-hidden rounded-2xl md:h-auto"><img src="packs/noel-boules-prenoms.jpg" alt="" className="row-span-2 h-full w-full object-cover" /><img src="packs/noel-couronne.jpg" alt="" className="h-full w-full object-cover" /><img src="packs/noel-bonhomme-pain-epice.jpg" alt="" className="h-full w-full object-cover" /></div>
          <div className="flex flex-col gap-3">
            <p className="surtitre">Pack cadeau Noël</p>
            <h2 className="text-2xl font-extrabold leading-tight md:text-3xl">{promo.desc}</h2>
            <p className="text-sm text-gris">{promo.long}</p>
            <p className="flex flex-wrap items-center gap-2"><b className="text-3xl font-extrabold">{fcfa(r.total)}</b><s className="text-sm text-gris">{fcfa(r.somme + r.totalOptions)}</s><span className="rounded-full bg-[#E3F2EA] px-2 py-0.5 text-xs font-bold text-valide">−{fcfa(r.remise)}</span></p>
            <label className="flex items-center justify-between gap-3 rounded-xl bg-white/80 p-3 text-sm font-semibold"><span className="flex items-center gap-2"><input type="checkbox" checked={emballage} onChange={(e) => setEmballage(e.target.checked)} className="h-5 w-5 accent-encre" />{OPTIONS.emballage.nom}</span><span>+ {fcfa(OPTIONS.emballage.prix)}</span></label>
            <a href={`#/composer/cadeau-noel${emballage ? '' : '?emballage=0'}`} className="btn-primaire w-fit">Composer ce pack</a>
          </div>
        </section>
      )}
    </Conteneur>
  )
}

/* ====================== 33 · Fiche pack ====================== */
export function FichePack() {
  const { route, config, ajouterAuPanier, utilisateur, aller } = useApp()
  const p = packDe(route.id, config)
  const [img, setImg] = useState(0)
  const [ambiance, setAmbiance] = useState(AMBIANCES[0].id)
  const [sauvee, setSauvee] = useState(null)
  if (!p || (p.saison && !saisonActive(p.saison, config))) return (
    <Conteneur className="py-16 text-center"><h1 className="text-3xl font-extrabold">Ce pack n’est pas disponible</h1><p className="mt-2 text-gris">Il fait peut-être partie d’une collection saisonnière.</p><a href="#/packs" className="btn-primaire mt-6">Voir les packs</a></Conteneur>
  )
  const r = prixDepartPack(p)
  const coll = COLLECTIONS.find((c) => c.id === p.collection)
  const autres = packsVisibles(config).filter((x) => x.collection === p.collection && x.id !== p.id).slice(0, 3)
  const etatParDefaut = () => etatInitial(p, { ambiance: p.ambiances ? ambiance : null })
  const telQuel = () => { const e = etatParDefaut(); ajouterAuPanier(lignePanier(p, e)) }
  const sauver = async () => { const e = etatParDefaut(); setSauvee(await sauverCreation({ type: 'pack', titre: p.nom, ref: p.id, etat: e, prix: prixPack(p, e).total, statut: manquants(p, e).length ? 'a-completer' : 'prete', tel: utilisateur?.tel })) }
  return (
    <Conteneur className="py-8">
      <Fil items={[['Packs', '#/packs'], ...(p.collection === 'noel' ? [['Collection Noël', '#/noel']] : [[coll?.nom || 'Collection', `#/packs?collection=${p.collection}`]]), [p.nom]]} />
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="relative aspect-[4/3.5] overflow-hidden rounded-3xl bg-pierre">
            <img src={p.images[img]} alt={p.nom} className="h-full w-full object-cover" />
            {p.saison && <span className="absolute left-3 top-3 rounded-full bg-alerte px-3 py-1.5 text-xs font-bold text-white">Collection {SAISONS[p.saison].nom} · {SAISONS[p.saison].periode}</span>}
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2.5">
            {p.images.slice(0, 3).map((x, i) => <button key={x} type="button" onClick={() => setImg(i)} aria-pressed={img === i} aria-label={`Photo ${i + 1}`} className={`aspect-square overflow-hidden rounded-2xl border-[3px] ${img === i ? 'border-ambre' : 'border-transparent'}`}><img src={x} alt="" className="h-full w-full object-cover" /></button>)}
            <button type="button" onClick={() => aller(`composer/${p.id}${p.ambiances ? `?ambiance=${ambiance}` : ''}`)} className="grid aspect-square place-items-center rounded-2xl bg-nuit text-xs font-bold text-white"><span className="flex flex-col items-center gap-1"><Icone nom="cube" taille={22} className="text-ambre" />Aperçu 3D</span></button>
          </div>
          <p className="mt-2 text-xs text-gris">Photos de pièces imprimées à l’atelier. L’aperçu 3D de votre version personnalisée s’affiche dans le configurateur.{p.provisoire ? ' Photo provisoire.' : ''}</p>
        </div>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-olive">{p.surtitre}</p>
          <h1 className="mt-1 text-4xl font-extrabold leading-tight md:text-[44px]">{p.nom}</h1>
          {p.note && <p className="mt-2 flex items-center gap-1 text-sm text-gris"><span className="text-ambre" aria-hidden="true">★★★★★</span> {p.note.toLocaleString('fr-FR')} · {p.avis} avis</p>}
          <p className="mt-3 text-[17px] text-gris">{p.long || p.desc}</p>
          <div className="mt-4"><PrixPack p={p} grand /></div>
          <section className="carte mt-5 p-4">
            <div className="mb-2 flex items-center justify-between"><h2 className="font-sans text-base font-bold">Ce pack contient</h2><span className="text-xs text-gris">{r.nbObjets} objets · tous personnalisables</span></div>
            <ul className="divide-y divide-pierre">
              {p.objets.map((o, i) => (
                <li key={i} className="flex items-center gap-3 py-3">
                  <ImageCarte src={photoDe(o)} ratio="aspect-square" className="h-12 w-12 flex-none rounded-xl" />
                  <div className="min-w-0 flex-1"><p className="font-bold leading-tight">{nomObjet(o)}{o.option ? ' (option)' : ''}</p><p className="mt-0.5 text-[13px] font-medium text-gris">{o.detail || (o.texte === 'prenom' ? `Prénom ou texte · ${o.max} caractères` : o.texte === 'message' ? `Message · ${o.max} mots max.` : o.texte === 'initiale' ? 'Initiale en option' : 'Couleur au choix')}</p></div>
                  <b className="text-sm">× {o.qte}</b>
                </li>
              ))}
            </ul>
          </section>
          {p.catalogue && <CompleterKit p={p} />}
          {p.ambiances && (
            <fieldset className="mt-4"><legend className="mb-2 text-sm font-bold">Ambiance de départ (modifiable objet par objet)</legend>
              <div className="flex flex-wrap gap-2">
                {AMBIANCES.map((a) => <button key={a.id} type="button" aria-pressed={ambiance === a.id} onClick={() => setAmbiance(a.id)} className={`puce ${ambiance === a.id ? '!border-2 !border-ambre' : ''}`}><span className="flex" aria-hidden="true"><span className="h-3.5 w-3.5 rounded-full border border-white" style={{ background: hexDe(a.corps) }} /><span className="-ml-1 h-3.5 w-3.5 rounded-full border border-white" style={{ background: hexDe(a.texte) }} /></span>{a.nom}</button>)}
                <button type="button" onClick={() => aller(`composer/${p.id}`)} className="puce">Je choisis tout</button>
              </div>
            </fieldset>
          )}
          {p.saison && <p className="mt-4 flex gap-2 rounded-2xl bg-citron/80 p-3.5 text-sm"><Icone nom="horloge" taille={18} className="flex-none text-alerte" />Commandez avant le {SAISONS[p.saison].dateLimite} pour être livré avant Noël à Dakar.{(p.options || []).includes('emballage') ? ` Emballage cadeau en option (+${fcfa(OPTIONS.emballage.prix)}).` : ''}</p>}
          {p.surDevis ? (
            <a href={`#/pro?pack=${p.id}`} className="btn-primaire mt-5 w-full">Demander un devis</a>
          ) : (
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <a href={`#/composer/${p.id}${p.ambiances ? `?ambiance=${ambiance}` : ''}`} className="btn-primaire">Personnaliser ce pack</a>
              <button type="button" onClick={telQuel} className="btn-contour">Ajouter tel quel · {fcfa(prixPack(p, etatParDefaut()).total)}</button>
            </div>
          )}
          <button type="button" onClick={sauver} className="mt-3 flex items-center gap-2 text-sm font-bold text-olive underline underline-offset-4"><Icone nom="copie" taille={16} /> Sauvegarder ce pack pour plus tard</button>
        </div>
      </div>
      <CommentCaMarche titre="Comment se personnalise ce pack" etapes={[
        ['Chaque objet séparément', 'Couleur PLA+, prénom ou initiale, relief ou gravure, objet par objet.'],
        ['Aperçu 3D avant commande', 'Tournez et zoomez sur chaque objet pour vérifier le prénom et les couleurs.'],
        ['Validation par l’atelier', `Contrôle de lisibilité et d’imprimabilité, puis fabrication en ${p.delai}.`],
      ]} />
      {autres.length > 0 && (
        <section className="mt-12"><h2 className="mb-5 text-2xl font-extrabold md:text-3xl">{p.collection === 'noel' ? 'Complétez votre Noël' : 'Dans la même collection'}</h2>
          <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3">{autres.map((x) => <CartePack key={x.id} p={x} />)}</div></section>
      )}
      {sauvee && <CreationSauvee creation={sauvee} fermer={() => setSauvee(null)} />}
    </Conteneur>
  )
}

/* ---------- État d'un pack personnalisé ---------- */
export function etatInitial(p, { ambiance = null, emballage = null } = {}) {
  const a = AMBIANCES.find((x) => x.id === ambiance)
  const corpsDefaut = a ? a.corps : p.collection === 'bureau' ? 'noir' : 'ambre'
  const texteDefaut = a ? a.texte : corpsDefaut === 'noir' ? 'blanc' : 'noir'
  const ex = {}
  exemplaires(p).forEach((e) => {
    ex[e.cle] = { couleur: corpsDefaut, couleurTexte: texteDefaut, texte: (e.objet.exemples || [])[e.k] ?? '', police: 'bric', finition: 'relief' }
  })
  const options = emballage === false ? [] : emballage === true ? ['emballage'] : (p.optionsCochees || [])
  return { qtes: {}, coches: {}, options, ex, memeCouleur: !!p.memeCouleur, ajouts: [] }
}
const exDe = (etat, cle) => etat.ex[cle] || { couleur: 'ambre', couleurTexte: 'noir', texte: '', police: 'bric', finition: 'relief' }
// Exemplaires obligatoires sans texte (une boule sans prénom, un marque-place vide…)
export const manquants = (p, etat) => exemplaires(p, etat).filter((e) => e.objet.parUnite && e.objet.texte === 'prenom' && !exDe(etat, e.cle).texte.trim())
const trop = (p, etat) => exemplaires(p, etat).filter((e) => verifierTexte(e.objet, exDe(etat, e.cle).texte))

export function lignePanier(p, etat) {
  const r = prixPack(p, etat)
  const objets = exemplaires(p, etat).map((e) => { const x = exDe(etat, e.cle); return { nom: e.nom, produit: e.objet.produit, qte: e.qte, couleur: nomCouleur(x.couleur), couleurTexte: e.objet.texte ? nomCouleur(x.couleurTexte) : null, texte: x.texte, finition: x.finition, unitaire: prixObjet(e.objet) } })
  return {
    id: `pack:${p.id}`, pack: { id: p.id, nom: p.nom, image: p.images[0], objets, options: r.options.map((o) => o.nom), remise: r.remise, delai: p.delai },
    couleur: exDe(etat, exemplaires(p, etat)[0]?.cle).couleur, texte: '', qte: 1, prix: r.total, taille: 'M', police: 'grotesque', relief: 'relief', logo: null, stl: null,
  }
}

/* ---------- Aperçu 3D réel (three.js) d'un objet ---------- */
export function Apercu3D({ produit, ex, photo, legende }) {
  const hote = useRef(null), scene = useRef(null)
  const [sans3d, setSans3d] = useState(false)
  const [mesure, setMesure] = useState(null)
  const [plein, setPlein] = useState(false)
  const modele = MODELES_3D[produit]
  useEffect(() => {
    if (!modele || sans3d || !hote.current || scene.current) return
    try { scene.current = new Scene3D(hote.current, {}) } catch { setSans3d(true) }
  }, [modele, sans3d])
  useEffect(() => () => { scene.current?.detruire(); scene.current = null }, [])
  useEffect(() => { if (!modele && scene.current) { scene.current.detruire(); scene.current = null } }, [modele])
  const texte3d = (ex.texte || '').split(/\s+/).slice(0, 5).join(' ').toUpperCase().split('').filter(caracteresOk).join('')
  useEffect(() => {
    const s = scene.current; if (!s) return
    s.couleurs(hexDe(ex.couleur), hexDe(ex.couleurTexte))
    try { setMesure(s.construire({ modele, texte: ex.finition === 'grave' ? '' : texte3d, police: ex.police })); s.recentrer() } catch { /* modèle non constructible */ }
  }, [modele, texte3d, ex.couleur, ex.couleurTexte, ex.police, ex.finition, sans3d])
  const outils = [['Tourner', 'rotation', 'pivoter'], ['Face', 'oeil', 'face'], ['Profil', 'cube', 'profil'], ['Dessus', 'grille', 'dessus'], ['Recentrer', 'recherche', 'recentrer']]
  const zoom = (k) => { const s = scene.current; if (!s) return; s.orbite.rayon = Math.min(900, Math.max(80, s.orbite.rayon * k)); s.aRendre = true }
  return (
    <div className={plein ? 'fixed inset-0 z-[80] flex flex-col bg-[#EEF3F7] p-3' : ''}>
      <div className={`carte points relative overflow-hidden ${plein ? 'flex-1' : 'aspect-[4/3]'}`}>
        {modele && !sans3d ? <div ref={hote} className="absolute inset-0" role="img" aria-label={`Aperçu 3D : ${legende}. Glissez pour tourner, molette pour zoomer.`} />
          : <img src={photo} alt={legende} className="absolute inset-0 h-full w-full object-cover" />}
        <span className="absolute left-3 top-3 z-10"><Pastille>{modele && !sans3d ? <><Icone nom="rotation" taille={14} /> 3D · glissez pour tourner</> : 'Photo de la pièce'}</Pastille></span>
        {mesure && modele && !sans3d && <span className="verre absolute right-3 top-3 z-10 rounded-xl px-3 py-2 text-[11px] leading-tight"><b className="block">Dimensions & matière</b>{mesure.dims.map((x) => Math.round(x)).join(' × ')} mm<br /><span className="text-gris">{Math.max(1, Math.round(mesure.grammes))} g · {Math.max(5, Math.round(mesure.heures * 60 / 5) * 5)} min · estimation</span></span>}
        {modele && !sans3d && (
          <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1 overflow-x-auto px-2 [scrollbar-width:none]">
            {outils.map(([t, i, fn]) => <button key={t} type="button" onClick={() => scene.current?.[fn]()} className="verre flex min-h-[44px] flex-none flex-col items-center justify-center rounded-xl px-2.5 text-[10px] font-bold hover:bg-white"><Icone nom={i} taille={15} />{t}</button>)}
            <button type="button" onClick={() => zoom(0.85)} className="verre flex min-h-[44px] flex-none flex-col items-center justify-center rounded-xl px-2.5 text-[10px] font-bold hover:bg-white" aria-label="Zoom avant"><Icone nom="plus" taille={15} />Zoom</button>
            <button type="button" onClick={() => zoom(1.18)} className="verre flex min-h-[44px] flex-none flex-col items-center justify-center rounded-xl px-2.5 text-[10px] font-bold hover:bg-white" aria-label="Zoom arrière"><Icone nom="moins" taille={15} />Zoom</button>
            <button type="button" onClick={() => { setPlein(!plein); setTimeout(() => scene.current?.redim(), 50) }} className="verre flex min-h-[44px] flex-none flex-col items-center justify-center rounded-xl px-2.5 text-[10px] font-bold hover:bg-white"><Icone nom={plein ? 'croix' : 'grille'} taille={15} />{plein ? 'Fermer' : 'Plein écran'}</button>
          </div>
        )}
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-gris"><Icone nom="cube" taille={14} />{legende}{modele && !sans3d ? ' · tournez, zoomez ou recentrez.' : ' · l’atelier vous envoie une photo avant fabrication.'}</p>
    </div>
  )
}

/* ---------- Dictée vocale (Web Speech API, navigateur) ---------- */
export function BoutonDictee({ ajouter, petit = false }) {
  const [actif, setActif] = useState(false)
  const [msg, setMsg] = useState('')
  const reco = useRef(null)
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  const lancer = () => {
    if (!SR) { setMsg('Dictée indisponible sur ce navigateur (essayez Chrome ou Safari).'); return }
    if (actif) { reco.current?.stop(); return }
    const r = new SR(); reco.current = r
    r.lang = document.documentElement.lang === 'en' ? 'en-US' : 'fr-FR'; r.interimResults = false; r.continuous = false
    r.onresult = (e) => { const t = [...e.results].map((x) => x[0].transcript).join(' ').trim(); if (t) ajouter(t) }
    r.onerror = (e) => setMsg(e.error === 'not-allowed' ? 'Autorisez le micro dans votre navigateur.' : 'Je n’ai pas compris, réessayez.')
    r.onend = () => setActif(false)
    setMsg(''); setActif(true); r.start()
  }
  useEffect(() => () => reco.current?.abort?.(), [])
  return (
    <span className="inline-flex flex-col items-end">
      <button type="button" onClick={lancer} aria-pressed={actif} aria-label={actif ? 'Arrêter la dictée' : 'Dicter le texte'} title={actif ? 'Arrêter la dictée' : 'Dicter le texte'}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 font-bold ${petit ? 'min-h-[32px] text-xs' : 'min-h-[36px] text-sm'} ${actif ? 'animate-pulse border-alerte bg-alerte text-white' : 'border-pierre bg-white hover:border-encre'}`}>
        <Icone nom={actif ? 'stop' : 'micro'} taille={15} plein={actif} />{actif ? 'J’écoute…' : 'Dicter'}
      </button>
      {msg && <span role="status" className="mt-1 text-[11px] text-alerte">{msg}</span>}
    </span>
  )
}

/* ---------- Fenêtre « Création sauvegardée » ---------- */
export function CreationSauvee({ creation, fermer }) {
  const [copie, setCopie] = useState(false)
  const copier = () => { navigator.clipboard?.writeText(creation.code); setCopie(true) }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titre-sauvee" className="fixed inset-0 z-[90] grid place-items-center bg-nuit/50 p-4" onClick={fermer}>
      <div className="w-full max-w-[420px] rounded-3xl bg-white p-6 text-encre shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-[#E3F5EA] text-valide"><Icone nom="ok" /></span>
        <h2 id="titre-sauvee" className="mt-3 text-2xl font-extrabold">Création sauvegardée</h2>
        <p className="mt-1 text-sm text-gris">Gardez ce code : il permet de reprendre votre création pendant {DUREE_JOURS} jours{API ? ', sur n’importe quel appareil' : ' sur cet appareil'}.</p>
        <p className="mt-4 flex items-center justify-between rounded-2xl bg-citron px-4 py-3"><b className="font-mono text-xl tracking-wider" data-sans-traduction>{creation.code}</b><button type="button" onClick={copier} className="flex items-center gap-1 text-sm font-bold"><Icone nom="copie" taille={16} />{copie ? 'Copié' : 'Copier'}</button></p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2"><a href="#/creations" className="btn-contour" onClick={fermer}>Mes créations</a><button type="button" onClick={fermer} className="btn-primaire">Continuer</button></div>
      </div>
    </div>
  )
}

/* ---------- Pièces du catalogue à ajouter à un pack (Kit éducatif) ---------- */
// Compteur − / + partagé. États visibles : actif (encre, survol ambre), désactivé (grisé, curseur interdit).
// Quand min = 0 et qu'il reste 1 pièce, « − » devient « Retirer » (corbeille rouge).
export function Quantite({ n, maj, nom, large = false, min = 0, max = MAX_AJOUT }) {
  const retire = min === 0 && n <= 1
  const bas = n <= min, haut = n >= max
  return (
    <span className={`compteur ${large ? 'w-full justify-between' : ''}`}>
      <button type="button" onClick={() => maj(n - 1)} disabled={bas} className={`pas ${retire ? 'pas-retirer' : ''}`}
        aria-label={retire ? `Retirer ${nom}` : `Moins de ${nom}`} title={bas ? `Minimum : ${min}` : retire ? 'Retirer' : 'Moins'}>
        {retire ? <Icone nom="poubelle" taille={16} /> : <Icone nom="moins" taille={16} />}</button>
      <b className="min-w-[1.75rem] text-center text-sm tabular-nums" aria-live="polite">{n}</b>
      <button type="button" onClick={() => maj(n + 1)} disabled={haut} className="pas" aria-label={`Plus de ${nom}`} title={haut ? `Maximum : ${max}` : 'Plus'}><Icone nom="plus" taille={16} /></button>
    </span>
  )
}
const sansAccent = (t = '') => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function ChoixPieces({ p, qteDe, maj }) {
  const [filtre, setFiltre] = useState(p.catalogue.categories?.[0] || 'tout')
  const [q, setQ] = useState('')
  const [tout, setTout] = useState(false)
  const toutes = piecesAjoutables(p)
  const sugg = p.catalogue.suggestions || []
  const rang = (x) => { const k = sugg.indexOf(x.id); return k < 0 ? 99 : k }
  const cats = CATEGORIES.filter((c) => toutes.some((x) => x.cat === c.id))
  const liste = toutes.filter((x) => (filtre === 'tout' || x.cat === filtre) && (!q.trim() || sansAccent(`${x.nom} ${x.desc}`).includes(sansAccent(q.trim()))))
    .sort((a, b) => rang(a) - rang(b) || (b.populaire || 0) - (a.populaire || 0))
  const visibles = tout || q.trim() ? liste : liste.slice(0, 6)
  return (
    <section className="carte p-4 md:p-5" aria-labelledby="t-pieces">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h2 id="t-pieces" className="flex items-center gap-2 font-sans text-lg font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-ambre text-xs text-encre">+</span>Ajoutez des pièces du catalogue</h2>
          <p className="mt-1 text-sm text-gris">Au prix catalogue, avec la remise du kit{pourcentRemise(p) ? ` (−${pourcentRemise(p)} %)` : ''}. Le total se met à jour à chaque pièce.</p></div>
        <label className="relative w-full sm:w-56"><span className="sr-only">Chercher une pièce</span><Icone nom="recherche" taille={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gris" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher : carte, dino…" className="champ !min-h-[40px] pl-9 text-sm" /></label>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Catégorie">
        {[...cats.map((c) => [c.id, c.nom]), ['tout', 'Tout le catalogue']].map(([id, t]) => <button key={id} type="button" aria-pressed={filtre === id} onClick={() => setFiltre(id)} className={`puce flex-none ${filtre === id ? 'puce-on' : ''}`}>{t}</button>)}
      </div>
      {visibles.length === 0 ? <p className="mt-4 text-sm text-gris">Aucune pièce ne correspond. Essayez « Tout le catalogue ».</p> : (
        <ul className="mt-4 grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3">
          {visibles.map((x) => { const n = qteDe(x.id), u = prixDepart(x)
            return (
              <li key={x.id} className={`flex h-full flex-col overflow-hidden rounded-2xl border-2 bg-white transition ${n ? 'border-ambre' : 'border-pierre'}`}>
                <ImageCarte src={x.images?.[0] || x.photo}>
                  {n > 0 && <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-encre px-2 py-0.5 text-xs font-bold text-creme"><Icone nom="ok" taille={12} /> Dans le kit × {n}</span>}
                  {x.badge && !n && <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#0E1621]">{x.badge}</span>}</ImageCarte>
                <div className="flex flex-1 flex-col gap-1 p-2.5">
                  <p className="line-clamp-2 min-h-[2.5em] text-sm font-bold leading-tight">{x.nom}</p>
                  <p className="truncate text-xs font-medium text-gris">{x.dims}</p>
                  <div className="mt-auto space-y-2 pt-2"><b className="block whitespace-nowrap text-sm">{fcfa(u)}</b>
                    {n ? <Quantite large n={n} maj={(v) => maj(x.id, v)} nom={x.nom} />
                      : <button type="button" onClick={() => maj(x.id, 1)} className="btn-ajouter w-full" aria-label={`Ajouter ${x.nom} au kit`}><Icone nom="plus" taille={14} /> Ajouter</button>}
                  </div>
                </div>
              </li>
            ) })}
        </ul>
      )}
      {!q.trim() && liste.length > 6 && <button type="button" onClick={() => setTout(!tout)} className="mt-3 text-sm font-bold text-olive underline underline-offset-4">{tout ? 'Voir moins' : `Voir les ${liste.length} pièces`}</button>}
    </section>
  )
}
// Fiche du Kit éducatif : aperçu des pièces qu'on peut ajouter dans le configurateur
function CompleterKit({ p }) {
  const sugg = (p.catalogue.suggestions || []).map(produitDe).filter(Boolean).slice(0, 6)
  const n = piecesAjoutables(p).length
  return (
    <section className="mt-4 rounded-3xl border-2 border-dashed border-ambre bg-citron/40 p-4">
      <h2 className="font-sans text-base font-bold">Complétez votre kit avec le catalogue</h2>
      <p className="mt-1 text-sm text-gris">{n} pièces à ajouter, avec quantité. Le total du kit se recalcule en direct.</p>
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {sugg.map((x) => <li key={x.id}><a href={`#/composer/${p.id}`} className="block" title={`${x.nom} · ${fcfa(prixDepart(x))}`}><ImageCarte src={x.images?.[0] || x.photo} alt={x.nom} ratio="aspect-square" className="w-full rounded-xl" /><span className="mt-1 block truncate text-[11px] font-semibold">{x.nom}</span></a></li>)}
      </ul>
      <a href={`#/composer/${p.id}`} className="btn-contour mt-3 w-full sm:w-auto"><Icone nom="plus" taille={16} /> Ajouter des pièces</a>
    </section>
  )
}

/* ====================== 31 / 34 · Configurateur de pack ====================== */
export function Composer() {
  const { route, config, ajouterAuPanier, utilisateur, notifier } = useApp()
  const p = packDe(route.id, config)
  const amb = route.query.get('ambiance'), code = route.query.get('creation'), emb = route.query.get('emballage')
  const [etat, setEtat] = useState(() => (p ? etatInitial(p, { ambiance: amb, emballage: emb === '0' ? false : null }) : null))
  const [sel, setSel] = useState(null)
  const [onglet, setOnglet] = useState('couleur')
  const [sauvee, setSauvee] = useState(null)
  const [info, setInfo] = useState('')
  const [codeRepris, setCodeRepris] = useState(null)
  useEffect(() => {
    if (!code || !p) return
    retrouverCreation(code).then((c) => { if (c.etat?.ex) { setEtat(c.etat); setCodeRepris(c.code); setInfo(`Création ${c.code} reprise.`) } }).catch((e) => setInfo(e.message))
  }, [code]) // eslint-disable-line react-hooks/exhaustive-deps
  const liste = useMemo(() => (p && etat ? exemplaires(p, etat) : []), [p, etat])
  if (!p || !etat) return <Conteneur className="py-16 text-center"><h1 className="text-3xl font-extrabold">Pack introuvable</h1><a href="#/packs" className="btn-primaire mt-6">Voir les packs</a></Conteneur>
  if (p.surDevis) return <Conteneur className="py-16 text-center"><h1 className="text-3xl font-extrabold">{p.nom} : sur devis</h1><p className="mt-2 text-gris">Ce pack se prépare avec l’atelier selon vos quantités.</p><a href={`#/pro?pack=${p.id}`} className="btn-primaire mt-6">Demander un devis</a></Conteneur>
  const courant = liste.find((e) => e.cle === sel) || liste[0]
  const x = exDe(etat, courant?.cle)
  const r = prixPack(p, etat)
  const aCompleter = manquants(p, etat), illisibles = trop(p, etat)
  const bloque = aCompleter.length > 0 || illisibles.length > 0
  const majEx = (cle, champ, v) => setEtat((e) => {
    const ex = { ...e.ex }
    const cibles = e.memeCouleur && (champ === 'couleur' || champ === 'couleurTexte') ? Object.keys(ex) : [cle]
    cibles.forEach((k) => { ex[k] = { ...exDe(e, k), [champ]: v } })
    return { ...e, ex }
  })
  const majQte = (i, n) => setEtat((e) => {
    const o = p.objets[i], ex = { ...e.ex }
    if (o.parUnite) for (let k = 0; k < n; k++) { const c = `${i}-${k}`; if (!ex[c]) ex[c] = { ...exDe(e, `${i}-0`), texte: '' } }
    return { ...e, qtes: { ...e.qtes, [i]: Math.max(1, Math.min(o.parUnite ? 20 : 50, n)) }, ex }
  })
  const cocher = (i, v) => setEtat((e) => { const ex = { ...e.ex }; if (v && !ex[`${i}-0`]) ex[`${i}-0`] = { ...exDe(e, Object.keys(ex)[0]), texte: '' }; return { ...e, coches: { ...e.coches, [i]: v }, ex } })
  const ajouts = etat.ajouts || []
  const qteAjout = (id) => ajouts.find((a) => a.produit === id)?.qte || 0
  // Ajouter, changer la quantité ou retirer (n = 0) une pièce du catalogue
  const majAjout = (id, n) => setEtat((e) => {
    const l = e.ajouts || [], ex = { ...e.ex }, cle = `a:${id}-0`
    const q = Math.max(0, Math.min(MAX_AJOUT, n))
    if (q && !ex[cle]) ex[cle] = { ...exDe(e, Object.keys(ex)[0]), texte: '' }
    const ajoutsMaj = q === 0 ? l.filter((a) => a.produit !== id) : l.some((a) => a.produit === id) ? l.map((a) => (a.produit === id ? { ...a, qte: q } : a)) : [...l, { produit: id, qte: q }]
    return { ...e, ajouts: ajoutsMaj, ex }
  })
  const option = (id, v) => setEtat((e) => ({ ...e, options: v ? [...new Set([...(e.options || []), id])] : (e.options || []).filter((o) => o !== id) }))
  const iCourant = liste.findIndex((e) => e.cle === courant?.cle)
  const suivant = () => { const n = liste[(iCourant + 1) % liste.length]; setSel(n.cle); setOnglet(n.objet.texte ? 'texte' : 'couleur') }
  const ajouter = () => { ajouterAuPanier(lignePanier(p, etat)) }
  const sauver = async () => {
    try { setSauvee(await sauverCreation({ code: codeRepris || undefined, type: 'pack', titre: p.nom + (liste.find((e) => exDe(etat, e.cle).texte)?.objet ? ` · ${exDe(etat, liste.find((e) => exDe(etat, e.cle).texte).cle).texte.slice(0, 24)}` : ''), ref: p.id, etat, prix: r.total, statut: bloque ? 'a-completer' : 'prete', tel: utilisateur?.tel })) } catch (e) { notifier(`Sauvegarde impossible : ${e.message}`) }
  }
  const o = courant.objet, prod = produitDe(o.produit)
  const limite = o.texte === 'message' ? `${compterMots(x.texte)} / ${o.max} mots` : o.texte ? `${x.texte.length} / ${o.max} caractères` : ''
  const alerte = verifierTexte(o, x.texte)
  const etapeActive = bloque ? 2 : 3
  return (
    <Conteneur className="py-8 pb-28 md:pb-10">
      <Fil items={[['Packs', '#/packs'], ...(p.collection === 'noel' ? [['Collection Noël', '#/noel']] : []), [p.nom, `#/pack/${p.id}`], ['Personnaliser']]} />
      <h1 className="text-[32px] font-extrabold leading-[1.05] tracking-tight md:text-[44px]">{p.collection === 'noel' ? 'Personnalisez chaque objet de votre pack' : p.nom}</h1>
      <p className="mt-3 max-w-2xl text-[17px] text-gris">{p.collection === 'noel' ? 'Sélectionnez un objet, changez sa couleur, son prénom ou sa finition et vérifiez-le en 3D. Le total se met à jour à chaque modification.' : `${r.nbObjets} objets imprimés ensemble, aux couleurs assorties. Le total se met à jour à chaque choix.`}</p>
      <ol className="mt-5 flex flex-wrap gap-2" aria-label="Étapes">
        {['Objets', 'Personnalisation', 'Aperçu & validation'].map((t, i) => (
          <li key={t} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-bold ${i + 1 === etapeActive ? 'border-nuit bg-nuit text-white' : 'border-pierre bg-white'}`}>
            <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${i + 1 < etapeActive ? 'bg-ambre text-[#0E1621]' : i + 1 === etapeActive ? 'bg-ambre text-[#0E1621]' : 'bg-pierre'}`}>{i + 1 < etapeActive ? '✓' : i + 1}</span>{t}
          </li>
        ))}
      </ol>
      {info && <p role="status" className="mt-4 rounded-xl bg-citron/80 p-3 text-sm font-semibold">{info}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-5">
          {/* 1 · Objets du pack */}
          <section className="carte p-4 md:p-5" aria-labelledby="t-objets">
            <div className="mb-3 flex items-center justify-between gap-2"><h2 id="t-objets" className="flex items-center gap-2 font-sans text-lg font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-encre text-xs text-creme">1</span>Objets du pack</h2>
              <span className={`text-xs font-bold ${aCompleter.length ? 'text-alerte' : 'text-gris'}`}>{r.nbObjets} objets{aCompleter.length ? ` · ${aCompleter.length} à compléter` : ''}</span></div>
            <ul className="divide-y divide-pierre">
              {p.objets.map((ob, i) => {
                const actif = etat.coches[i] ?? !ob.option, qte = etat.qtes[i] ?? ob.qte
                return (
                  <li key={i} className={`flex flex-wrap items-center gap-3 py-3 ${actif ? '' : 'rounded-2xl border-2 border-dashed border-pierre px-2'}`}>
                    <ImageCarte src={photoDe(ob)} ratio="aspect-square" className={`h-12 w-12 flex-none rounded-xl ${actif ? '' : 'grayscale'}`} />
                    <div className="min-w-[10rem] flex-1"><p className="flex flex-wrap items-center gap-1.5 font-bold leading-tight">{nomObjet(ob)}
                      {ob.option ? <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${actif ? 'bg-citron text-encre' : 'bg-pierre text-gris'}`}>{actif ? 'Option ajoutée' : 'Option'}</span> : <span className="inclus" title="Objet inclus dans le pack"><Icone nom="ok" taille={12} />Inclus</span>}</p>
                      <p className="mt-0.5 text-[13px] font-medium text-gris">{ob.option && !actif ? `+ ${fcfa(prixObjet(ob))} si vous l’ajoutez` : `${fcfa(prixObjet(ob))} l’unité · ${ob.texte ? (ob.parUnite ? 'un texte par pièce' : 'texte : oui') : 'sans texte'}`}</p></div>
                    {actif && <span className="ml-auto flex items-center gap-3"><b className="whitespace-nowrap text-sm">{fcfa(prixObjet(ob) * qte)}</b>
                      <Quantite n={qte} min={1} max={ob.parUnite ? 20 : 50} maj={(v) => majQte(i, v)} nom={nomObjet(ob)} />
                      {ob.option && <button type="button" onClick={() => cocher(i, false)} className="btn-retirer" aria-label={`Retirer ${nomObjet(ob)} du pack`}><Icone nom="poubelle" taille={15} /> Retirer</button>}</span>}
                    {ob.option && !actif && <button type="button" onClick={() => cocher(i, true)} className="btn-ajouter ml-auto" aria-label={`Ajouter ${nomObjet(ob)} au pack`}><Icone nom="plus" taille={15} /> Ajouter</button>}
                  </li>
                )
              })}
            </ul>
            {ajouts.length > 0 && (
              <>
                <p className="mt-2 border-t border-pierre pt-3 text-xs font-extrabold uppercase tracking-wider text-olive">Pièces ajoutées du catalogue</p>
                <ul className="divide-y divide-pierre">
                  {ajouts.map((a) => { const pr = produitDe(a.produit); if (!pr) return null; const u = prixDepart(pr)
                    return (
                      <li key={a.produit} className="flex flex-wrap items-center gap-3 py-3">
                        <ImageCarte src={pr.images?.[0] || pr.photo} ratio="aspect-square" className="h-12 w-12 flex-none rounded-xl" />
                        <div className="min-w-[10rem] flex-1"><p className="font-bold leading-tight">{pr.nom}</p><p className="mt-0.5 text-[13px] font-medium text-gris">{fcfa(u)} l’unité · {pr.dims}</p></div>
                        <span className="ml-auto flex items-center gap-3"><b key={u * a.qte} className="valeur-maj whitespace-nowrap text-sm">{fcfa(u * a.qte)}</b>
                          <Quantite n={a.qte} maj={(n) => majAjout(a.produit, n)} nom={pr.nom} />
                          <button type="button" onClick={() => majAjout(a.produit, 0)} className="btn-retirer" aria-label={`Retirer ${pr.nom} du kit`}><Icone nom="poubelle" taille={15} /> Retirer</button></span>
                      </li>
                    ) })}
                </ul>
              </>
            )}
          </section>

          {p.catalogue && <ChoixPieces p={p} qteDe={qteAjout} maj={majAjout} />}

          {/* Exemplaires à personnaliser */}
          <section aria-label="Objets à personnaliser" className="flex flex-wrap gap-2">
            {liste.map((e) => {
              const ex = exDe(etat, e.cle), manque = aCompleter.some((m) => m.cle === e.cle), ko = illisibles.some((m) => m.cle === e.cle)
              return (
                <button key={e.cle} type="button" onClick={() => { setSel(e.cle); setOnglet(e.objet.texte ? 'texte' : 'couleur') }} aria-pressed={e.cle === courant.cle}
                  className={`flex items-center gap-2 rounded-2xl border bg-white py-1.5 pl-1.5 pr-3 text-[13px] font-bold ${e.cle === courant.cle ? 'border-ambre bg-citron/60 ring-2 ring-ambre' : manque || ko ? 'border-alerte text-alerte' : 'border-pierre'}`}>
                  <span className="h-8 w-8 flex-none rounded-lg border-2" style={{ background: hexDe(ex.couleur), borderColor: hexDe(ex.couleurTexte) }} aria-hidden="true" />
                  {e.nom}{e.qte > 1 ? ` × ${e.qte}` : ''}{e.objet.parUnite && e.objet.texte ? ` · ${ex.texte || 'à compléter'}` : ''}
                  {manque || ko ? <span aria-label="à corriger">⚠</span> : <Icone nom="ok" taille={14} className="text-valide" />}
                </button>
              )
            })}
          </section>

          <Apercu3D produit={o.produit} ex={x} photo={photoDe(o)} legende={`Aperçu de ${courant.nom}${x.texte ? ` « ${x.texte.slice(0, 30)} »` : ''}`} />

          {/* Édition de l'objet sélectionné */}
          <section className="carte p-4 md:p-5" aria-labelledby="t-objet">
            <div className="flex items-center gap-3">
              <img src={photoDe(o)} alt="" className="h-12 w-12 rounded-xl object-cover" />
              <div className="flex-1"><p className="text-[11px] font-extrabold uppercase tracking-wider text-olive">Objet {iCourant + 1} sur {liste.length}</p><h2 id="t-objet" className="font-sans text-lg font-bold">{courant.nom}{prod?.dims ? ` · ${prod.dims}` : ''}</h2></div>
            </div>
            <div role="tablist" className="mt-4 grid grid-cols-3 rounded-full bg-[#EEF3F7] p-1 text-sm font-bold">
              {[['couleur', 'Couleur'], ['texte', 'Texte'], ['finition', 'Finition']].map(([id, t]) => <button key={id} type="button" role="tab" aria-selected={onglet === id} onClick={() => setOnglet(id)} className={`rounded-full py-2 ${onglet === id ? 'bg-white shadow' : 'text-gris'}`}>{t}</button>)}
            </div>
            <div className="mt-4">
              {onglet === 'couleur' && (
                <div className="space-y-4">
                  <label className="flex items-center justify-between gap-2 text-sm font-semibold"><span>Même couleur pour tout le pack</span>
                    <button type="button" role="switch" aria-checked={etat.memeCouleur} onClick={() => setEtat((e) => ({ ...e, memeCouleur: !e.memeCouleur }))} className={`relative h-6 w-10 rounded-full transition ${etat.memeCouleur ? 'bg-valide' : 'bg-pierre'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${etat.memeCouleur ? 'left-[18px]' : 'left-0.5'}`} /></button></label>
                  {[['couleur', 'Corps de la pièce'], ...(o.texte ? [['couleurTexte', 'Texte et liseré']] : [])].map(([champ, t]) => (
                    <div key={champ}><p className="etiquette">{t} : {nomCouleur(x[champ])}</p>
                      <div className="flex flex-wrap gap-2">{COULEURS.map((c) => <button key={c.id} type="button" disabled={c.rupture} onClick={() => majEx(courant.cle, champ, c.id)} aria-pressed={x[champ] === c.id} className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold disabled:opacity-30 ${x[champ] === c.id ? 'border-ambre bg-citron/70 ring-1 ring-ambre' : 'border-pierre bg-white'}`}><span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: c.hex }} />{c.nom}</button>)}</div></div>
                  ))}
                  {p.ambiances && <div className="flex flex-wrap gap-2 border-t border-pierre pt-3"><span className="w-full text-xs font-bold text-gris">Appliquer une ambiance à tout le pack</span>{AMBIANCES.map((a) => <button key={a.id} type="button" onClick={() => setEtat((e) => ({ ...e, ex: Object.fromEntries(Object.entries(e.ex).map(([k, v]) => [k, { ...v, couleur: a.corps, couleurTexte: a.texte }])) }))} className="puce !min-h-[32px] text-xs">{a.nom}</button>)}</div>}
                </div>
              )}
              {onglet === 'texte' && (o.texte ? (
                <div className="space-y-3">
                  <div className="flex items-end justify-between gap-2"><label htmlFor="texte-objet" className="etiquette !mb-0">{o.texte === 'message' ? 'Votre texte' : o.texte === 'initiale' ? 'Initiale ou chiffre' : 'Prénom ou texte'}</label>
                    <span className="flex items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${alerte ? 'bg-[#FBEBEB] text-alerte' : 'bg-[#E3F5EA] text-valide'}`}>{limite}</span><BoutonDictee petit ajouter={(t) => majEx(courant.cle, 'texte', o.texte === 'message' ? `${x.texte} ${t}`.trim() : t.slice(0, o.max))} /></span></div>
                  {o.texte === 'message'
                    ? <textarea id="texte-objet" rows={3} value={x.texte} onChange={(e) => majEx(courant.cle, 'texte', e.target.value.slice(0, 900))} className="champ !h-auto py-2.5" placeholder="Votre message" />
                    : <input id="texte-objet" value={x.texte} maxLength={o.max + 5} onChange={(e) => majEx(courant.cle, 'texte', e.target.value)} className="champ font-bold" placeholder={o.texte === 'initiale' ? 'M' : 'Mame Diarra'} />}
                  <p className="text-xs text-gris">{o.texte === 'message' ? `Jusqu’à 100 mots sur les grandes surfaces · ${o.max} mots maximum sur cet objet.` : `${o.max} caractères maximum, hauteur de lettre adaptée à la pièce.`}</p>
                  {alerte && <p role="alert" className="rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm text-alerte">{alerte}</p>}
                  <fieldset><legend className="etiquette">Police</legend><div className="flex gap-2">{POLICES_3D.map(([id, nom, css]) => <button key={id} type="button" aria-pressed={x.police === id} onClick={() => majEx(courant.cle, 'police', id)} className={`puce ${x.police === id ? 'puce-on' : ''}`} style={{ fontFamily: css }}>{nom}</button>)}</div></fieldset>
                </div>
              ) : <p className="text-sm text-gris">Cet objet ne porte pas de texte. Choisissez sa couleur dans l’onglet Couleur.</p>)}
              {onglet === 'finition' && (
                <fieldset className="space-y-2"><legend className="sr-only">Finition</legend>
                  {[['relief', 'Relief', 'Le texte ressort de la pièce'], ['grave', 'Gravure', 'Le texte est creusé dans la pièce']].map(([id, t, d]) => (
                    <label key={id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3.5 ${x.finition === id ? 'border-encre bg-citron/60' : 'border-pierre bg-white'}`}><input type="radio" name="finition" checked={x.finition === id} onChange={() => majEx(courant.cle, 'finition', id)} className="h-5 w-5 accent-encre" /><span><b className="block">{t}</b><span className="text-sm text-gris">{d}</span></span></label>
                  ))}
                  <p className="text-xs text-gris">Relief : 1,2 mm. Gravure : 0,8 mm de profondeur. Texte et logo inclus dans le prix.</p>
                </fieldset>
              )}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-pierre pt-3"><p className="text-sm"><span className="block text-xs text-gris">Cet objet</span><b>{fcfa(prixObjet(o))} × {courant.qte}</b></p><button type="button" onClick={suivant} className="btn-primaire !min-h-[42px] text-sm">Objet suivant →</button></div>
          </section>
        </div>

        {/* Récapitulatif */}
        <aside aria-label="Récapitulatif" className="h-fit space-y-3 lg:sticky lg:top-28">
          <div className="rounded-3xl bg-nuit p-5 text-white">
            <h2 className="font-sans text-lg font-bold">Récapitulatif</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {r.lignes.filter((l) => l.actif).map((l) => <div key={l.i} className="flex justify-between gap-3 text-[#C9D3DC]"><dt>{l.ajout ? '+ ' : ''}{l.nom.split(' · ')[0]} × {l.qte}</dt><dd className="whitespace-nowrap font-bold text-white">{fcfa(l.total)}</dd></div>)}
              <div className="flex justify-between text-[#C9D3DC]"><dt>{p.objets.some((ob) => ob.texte === 'prenom') ? 'Prénoms et textes' : 'Texte en relief'}</dt><dd className="font-bold text-white">Inclus</dd></div>
              {r.remise > 0 && <div className="flex justify-between text-[#C9D3DC]"><dt>Remise pack{pourcentRemise(p) ? ` (−${pourcentRemise(p)} %)` : ''}</dt><dd className="font-bold text-[#7BD69E]">− {fcfa(r.remise)}</dd></div>}
              {(p.options || []).map((id) => <div key={id} className="flex items-center justify-between gap-2 text-[#C9D3DC]"><dt><label className="flex items-center gap-2"><input type="checkbox" checked={(etat.options || []).includes(id)} onChange={(e) => option(id, e.target.checked)} className="h-4 w-4 accent-ambre" />{OPTIONS[id].nom.split(' + ')[0]}</label></dt><dd className="font-bold text-white">{(etat.options || []).includes(id) ? fcfa(OPTIONS[id].prix) : '—'}</dd></div>)}
            </dl>
            <div className="mt-4 flex items-end justify-between border-t border-white/15 pt-3"><span className="font-bold">Total</span><b key={r.total} className="valeur-maj text-3xl font-extrabold text-ambre">{fcfa(r.total)}</b></div>
            <p className="mt-1 text-xs text-[#9FAEBD]">Fabriqué en {p.delai} · aperçu envoyé avant impression · livraison à Dakar</p>
            {aCompleter.length > 0 && <p className="mt-3 rounded-xl border border-ambre/60 bg-ambre/10 p-2.5 text-xs text-ambre">⚠ Ajoutez un prénom sur {aCompleter.map((e) => e.nom.toLowerCase()).join(', ')} pour continuer.</p>}
            {illisibles.length > 0 && <p className="mt-3 rounded-xl border border-[#F2A7A2] bg-alerte/20 p-2.5 text-xs text-[#FFD9D6]">⚠ Texte trop long sur {illisibles.map((e) => e.nom.toLowerCase()).join(', ')}.</p>}
            <button type="button" onClick={ajouter} disabled={bloque} className="btn-primaire mt-4 w-full"><Icone nom="panier" taille={18} /> Ajouter le pack au panier</button>
            <a href={`#/assistant?q=${encodeURIComponent(`Conseil pour le ${p.nom}`)}`} className="btn mt-2 w-full rounded-xl border border-white/25 text-white hover:bg-white/10">Demander conseil à l’assistant</a>
            <button type="button" onClick={sauver} className="btn mt-2 w-full rounded-xl border border-white/25 text-white hover:bg-white/10"><Icone nom="copie" taille={16} /> Sauvegarder ma création · code JMK</button>
          </div>
          {p.saison && <p className="rounded-2xl bg-citron/80 p-3.5 text-sm font-semibold">Commande avant le {SAISONS[p.saison].dateLimite} = livraison avant Noël à Dakar.</p>}
          <p className="px-1 text-xs text-gris">Logo : PNG ou SVG jusqu’à {LIMITES.logoMo} Mo, à joindre dans le Studio 3D ou à envoyer à l’atelier sur WhatsApp après la commande.</p>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-16 z-30 flex items-center gap-3 border-t border-white/80 bg-white/85 px-4 py-3 backdrop-blur-xl md:hidden">
        <div className="flex-1"><p className="text-xs font-semibold text-gris">{p.nom}</p><p key={r.total} className="valeur-maj text-2xl font-extrabold leading-none">{fcfa(r.total)}</p></div>
        <button type="button" onClick={ajouter} disabled={bloque} className="btn-primaire px-4 text-sm">Ajouter au panier</button>
      </div>
      {sauvee && <CreationSauvee creation={sauvee} fermer={() => setSauvee(null)} />}
    </Conteneur>
  )
}

/* ====================== 40 · Mes créations ====================== */
const STATUTS_CREATION = { 'a-completer': ['À compléter', 'bg-citron text-olive'], prete: ['Prête à commander', 'bg-[#E3F5EA] text-valide'], 'a-verifier': ['À vérifier par l’atelier', 'bg-glace text-encre'], verifiee: ['Vérifiée par l’atelier', 'bg-[#E3F5EA] text-valide'] }
export function MesCreations() {
  const { utilisateur, aller } = useApp()
  const [liste, setListe] = useState(null)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const charger = () => mesCreations(utilisateur?.tel).then(setListe)
  useEffect(() => { charger() }, [utilisateur?.tel]) // eslint-disable-line react-hooks/exhaustive-deps
  const lien = (c) => (c.type === 'pack' ? `composer/${c.ref}?creation=${c.code}` : `studio/${c.ref}?creation=${c.code}`)
  const retrouver = async (e) => { e.preventDefault(); setErr(''); try { const c = await retrouverCreation(code); aller(lien(c)) } catch (x) { setErr(x.message) } }
  return (
    <Conteneur className="max-w-4xl py-8">
      <Fil items={[['Mon compte', utilisateur ? '#/profil' : '#/connexion'], ['Mes créations']]} />
      <h1 className="text-[32px] font-extrabold leading-[1.05] md:text-[44px]">Mes créations sauvegardées</h1>
      <p className="mt-3 max-w-2xl text-[17px] text-gris">Reprenez une création là où vous l’avez laissée, partagez-la ou commandez-la. Les créations sont gardées {DUREE_JOURS} jours.</p>
      <form onSubmit={retrouver} className="carte mt-6 flex flex-wrap items-end gap-3 p-4">
        <label className="min-w-[220px] flex-1"><span className="etiquette">Retrouver une création avec son code</span><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="JMK-7F3K-29QA" className="champ font-mono tracking-wider" /></label>
        <button type="submit" className="btn-primaire">Retrouver</button>
        {err && <p role="alert" className="w-full text-sm font-semibold text-alerte">{err}</p>}
      </form>
      {liste === null ? <p className="mt-6 text-gris">Chargement…</p> : liste.length === 0 ? (
        <div className="carte mt-6 p-8 text-center"><p className="font-bold">Aucune création sauvegardée sur cet appareil.</p><p className="mt-1 text-sm text-gris">Dans un pack ou le Studio 3D, touchez « Sauvegarder ma création » pour obtenir un code.</p><div className="mt-4 flex flex-wrap justify-center gap-2"><a href="#/packs" className="btn-primaire">Composer un pack</a><a href="#/studio" className="btn-contour">Ouvrir le Studio 3D</a></div></div>
      ) : (
        <ul className="mt-6 space-y-3">
          {liste.map((c) => {
            const [t, ton] = STATUTS_CREATION[c.statut] || STATUTS_CREATION.prete
            const image = c.type === 'pack' ? packDe(c.ref)?.images?.[0] : produitDe(c.ref)?.images?.[0] || produitDe(c.ref)?.photo
            return (
              <li key={c.code} className="carte flex flex-wrap items-center gap-4 p-3">
                <div className="h-16 w-16 flex-none overflow-hidden rounded-2xl bg-pierre">{image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center"><Icone nom="fichier" /></span>}</div>
                <div className="min-w-0 flex-1"><p className="truncate font-bold">{c.titre}</p><p className="text-xs text-gris"><span className="font-mono" data-sans-traduction>{c.code}</span> · {new Date(c.maj || c.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}{c.prix ? ` · ${fcfa(c.prix)}` : ''}</p></div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ton}`}>{t}</span>
                <div className="flex gap-2"><a href={`#/${lien(c)}`} className="btn-primaire !min-h-[40px] text-sm">Reprendre</a>
                  <button type="button" onClick={async () => { await supprimerCreation(c.code); charger() }} className="grid h-10 w-10 place-items-center rounded-full hover:bg-pierre" aria-label={`Supprimer ${c.titre}`}><Icone nom="poubelle" taille={18} /></button></div>
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-6 rounded-2xl bg-citron/70 p-4 text-sm">{API ? 'Vos créations sont enregistrées sur le serveur Jeemko Lab : le code marche sur tous vos appareils.' : 'Sans compte, une création est retrouvable uniquement avec son code, sur cet appareil.'}{!utilisateur && <> <a href="#/connexion" className="font-bold underline">Connectez-vous</a> pour les garder toutes ici.</>}</p>
    </Conteneur>
  )
}
