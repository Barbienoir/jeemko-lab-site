/* Espace atelier · Catalogue : produits, packs, avis clients et couleurs */
import { useState } from 'react'
import { useApp } from './store.jsx'
import { Icone, Visuel } from './ui.jsx'
import { AtelierPacks } from './atelier.jsx'
import { analyserStl } from './lib/stl.js'
import { TOUS_PRODUITS, CATEGORIES, COULEURS, LIMITES, couleursEpuisees, devis, fcfa, prixDepart } from './data.js'
import { IA, EnTeteSection, Onglets, Bloc, Vide, Pagination, Menu, Champ, Interrupteur, Fenetre, Confirmation, Puce, RappelModifie, useGarde, dateCourte, heures } from './admin-ui.jsx'

const DELAIS = ['24 h', '48 h', '72 h', '1 semaine']
const PAR_PAGE = 9
const ONGLETS = [['produits', 'Produits', '#/admin/catalogue'], ['packs', 'Packs', '#/admin/catalogue?onglet=packs'], ['avis', 'Avis clients', '#/admin/catalogue?onglet=avis'], ['couleurs', 'Couleurs', '#/admin/catalogue?onglet=couleurs']]
const TITRES = {
  produits: ['Catalogue et modèles 3D', 'Prix de base, délais, limites de texte et visibilité sur le site.'],
  packs: ['Packs et collections', 'Composez les packs et choisissez la période des collections saisonnières.'],
  avis: ['Avis clients', 'Un avis apparaît sur le site seulement quand vous le publiez.'],
  couleurs: ['Couleurs proposées', 'Une couleur épuisée reste visible sur le site, mais le client ne peut pas la choisir.'],
}

export function Catalogue() {
  const { route } = useApp()
  const id = route.query.get('produit')
  const onglet = TITRES[route.query.get('onglet')] ? route.query.get('onglet') : 'produits'
  const produit = id && id !== 'nouveau' ? TOUS_PRODUITS.find((x) => x.id === id) : null
  if (id === 'nouveau') return <FicheProduit key="nouveau" nouveau />
  if (produit) return <FicheProduit key={produit.id} produit={produit} />
  return (
    <>
      <EnTeteSection surtitre="Catalogue" titre={TITRES[onglet][0]} texte={TITRES[onglet][1]}>
        {onglet === 'produits' && <a href="#/admin/catalogue?produit=nouveau" className="btn-primaire"><Icone nom="plus" taille={18} /> Ajouter un modèle 3D</a>}
      </EnTeteSection>
      <Onglets etiquette="Catalogue" actif={onglet} items={ONGLETS} />
      {onglet === 'produits' ? <Produits /> : onglet === 'packs' ? <AtelierPacks /> : onglet === 'avis' ? <AvisClients /> : <Couleurs />}
    </>
  )
}

function Produits() {
  const [cat, setCat] = useState('tous')
  const [page, setPage] = useState(0)
  const liste = TOUS_PRODUITS.filter((p) => cat === 'tous' || (cat === 'petit' ? prixDepart(p) <= 2500 : p.cat === cat))
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE)), pg = Math.min(page, pages - 1)
  return (
    <>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {[['tous', 'Tous'], ...CATEGORIES.map((c) => [c.id, c.nom]), ['petit', '≤ 2 500 FCFA']].map(([id, t]) => (<button key={id} type="button" onClick={() => { setCat(id); setPage(0) }} aria-pressed={cat === id} className={`puce !min-h-[44px] whitespace-nowrap ${cat === id ? 'puce-on' : ''}`}>{t}{id === 'tous' && <span className="opacity-70">({TOUS_PRODUITS.length})</span>}</button>))}
      </div>
      {liste.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {liste.slice(pg * PAR_PAGE, (pg + 1) * PAR_PAGE).map((p) => {
            const img = p.images?.[0] || p.photo
            return (
              <li key={p.id} className="carte carte-survol relative flex min-w-0 gap-4 p-4">
                <div className="relative h-24 w-24 flex-none overflow-hidden rounded-2xl bg-[#EEF3F7]">{img ? <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Visuel produit={p} className="absolute inset-0 m-auto h-[80%] w-[80%]" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center justify-between gap-2 text-xs font-bold text-gris"><span className="truncate">{CATEGORIES.find((c) => c.id === p.cat)?.nom}</span>{p.actif === false && <span className="rounded-full bg-pierre px-2 py-0.5 text-encre">Masqué</span>}</p>
                  <h2 className="truncate font-extrabold">{p.nom}</h2>
                  <p className="text-sm"><span className="text-gris">Base :</span> <b>{fcfa(prixDepart(p))}</b> · <span className="text-gris">{p.delai}</span></p>
                  <p className="text-xs text-gris">{p.texteMax ? <><span>Texte</span> {p.texteMax} <span>caractères max.</span></> : 'Sans texte'}</p>
                  <a href={`#/admin/catalogue?produit=${p.id}`} aria-label={`Modifier ${p.nom}`} className="mt-1 inline-flex min-h-[36px] items-center gap-1.5 text-sm font-bold after:absolute after:inset-0"><IA nom="crayon" taille={16} /> Modifier</a>
                </div>
              </li>
            )
          })}
        </ul>
      ) : <Vide icone="cube" titre="Aucun produit ici">Choisissez une autre catégorie ou ajoutez un modèle.</Vide>}
      <Pagination page={pg} pages={pages} setPage={setPage} />
    </>
  )
}

/* ---------------------------------------------------------------- Fiche produit */
/* Photo importée : réduite à 640 px pour tenir dans le stockage de l'appareil */
const reduirePhoto = (f) => new Promise((ok, ko) => {
  const url = URL.createObjectURL(f), img = new Image()
  img.onload = () => {
    const k = Math.min(1, 640 / Math.max(img.width, img.height)), cv = document.createElement('canvas')
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k)
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
    URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', 0.82))
  }
  img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('image')) }
  img.src = url
})
const LienFichier = ({ accept, libelle, choisir, className = 'min-h-[40px] text-sm font-bold text-olive hover:underline' }) => (
  <label className={`inline-flex cursor-pointer items-center focus-within:underline ${className}`}>{libelle}<input type="file" accept={accept} className="sr-only" onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) choisir(f) }} /></label>
)
const VIDE = { nom: '', cat: 'accessoires', prix: '', delai: '', texteMax: 0, logoClient: false, couleurChoix: true, images: [], g: '', h: '', dims: '', desc: '', badge: '', actif: true, tailles: false, modele: '' }
const versForm = (p) => ({
  nom: p.nom, cat: p.cat, prix: String(p.prixFixe || p.prix || prixDepart(p)), delai: p.delai, texteMax: p.texteMax || 0, logoClient: p.logoClient ?? !!p.forme, couleurChoix: p.couleurChoix !== false,
  images: p.images?.length ? p.images : p.photo ? [p.photo] : [], g: String(p.g), h: String(p.h), dims: p.dims || '', desc: p.desc || '', badge: p.badge || '', actif: p.actif !== false, tailles: p.tailles !== false && !p.prixFixe, modele: p.modele || '',
})

function FicheProduit({ produit, nouveau = false }) {
  const { config, majConfig, notifier } = useApp()
  const [depart, setDepart] = useState(() => (nouveau ? VIDE : versForm(produit)))
  const [f, setF] = useState(depart)
  const [vue, setVue] = useState(null) // photo ou analyse STL affichée
  const [stl, setStl] = useState(null)
  const [err, setErr] = useState('')
  const [suppr, setSuppr] = useState(false)
  const modifie = JSON.stringify(f) !== JSON.stringify(depart)
  const { fenetre, liberer } = useGarde(modifie)
  const ch = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const complet = f.nom.trim() && +f.prix > 0 && f.delai
  const ajoute = !nouveau && (config.ajouts || []).some((p) => p.id === produit.id)
  const photo = async (fichier, i) => { try { const src = await reduirePhoto(fichier); setErr(''); setF((x) => ({ ...x, images: i === undefined ? [...x.images, src] : x.images.map((y, k) => (k === i ? src : y)) })) } catch { setErr('Photo illisible. Choisissez une image JPG, PNG ou WebP.') } }
  const lireStl = async (fichier) => {
    if (!/\.stl$/i.test(fichier.name)) return setErr('Choisissez un fichier au format STL.')
    if (fichier.size > LIMITES.stlMo * 1024 * 1024) return setErr(`Fichier trop lourd : ${LIMITES.stlMo} Mo au maximum.`)
    try {
      const { analyse, validation, estimation } = analyserStl(await fichier.arrayBuffer(), { cat: f.cat, octets: fichier.size })
      setErr(''); setStl({ nom: fichier.name, analyse, validation, estimation })
      setF((x) => ({ ...x, modele: fichier.name, g: String(Math.round(estimation.g)), h: String(Math.round(estimation.h * 10) / 10), dims: `${analyse.dims.map((d) => (d / 10).toLocaleString('fr-FR', { maximumFractionDigits: 1 })).join(' × ')} cm` }))
    } catch { setErr('Fichier STL illisible. Exportez-le à nouveau, puis réessayez.') }
  }
  const enregistrer = (e) => {
    e.preventDefault()
    if (!complet) return
    const prix = +f.prix
    const val = { nom: f.nom.trim(), cat: f.cat, delai: f.delai, texteMax: +f.texteMax || 0, logoClient: f.logoClient, couleurChoix: f.couleurChoix, images: f.images, g: +f.g || 1, h: +f.h || 0.1, dims: f.dims.trim(), desc: f.desc.trim(), badge: f.badge.trim(), actif: f.actif, modele: f.modele, ...(produit?.prixFixe ? { prixFixe: prix } : { prix }) }
    if (produit?.photo) val.photo = f.images[0]
    if (nouveau) {
      const id = 'm' + Date.now().toString(36)
      majConfig((c) => ({ ...c, ajouts: [...(c.ajouts || []), { id, ...val, tailles: false, populaire: 30, ...(val.texteMax || val.logoClient ? { forme: 'etiquette' } : {}) }] }))
      liberer(); notifier('Produit ajouté'); window.location.hash = '/admin/catalogue'
      return
    }
    majConfig((c) => (ajoute ? { ...c, ajouts: c.ajouts.map((x) => (x.id === produit.id ? { ...x, ...val } : x)) } : { ...c, produits: { ...(c.produits || {}), [produit.id]: val } }))
    setDepart(f); notifier('Produit enregistré')
  }
  const supprimer = () => {
    majConfig((c) => (ajoute ? { ...c, ajouts: c.ajouts.filter((x) => x.id !== produit.id) } : { ...c, produits: { ...(c.produits || {}), [produit.id]: { ...(c.produits?.[produit.id] || {}), supprime: true } } }))
    liberer(); notifier('Produit supprimé'); window.location.hash = '/admin/catalogue'
  }
  const original = () => { majConfig((c) => { const pr = { ...(c.produits || {}) }; delete pr[produit.id]; return { ...c, produits: pr } }); const v = versForm(TOUS_PRODUITS.find((p) => p.id === produit.id)); setDepart(v); setF(v); notifier('Produit remis à l’original') }
  const nomPhoto = (src, i) => (src.startsWith('data:') ? `Photo ${i + 1}` : src.split('/').pop())
  return (
    <form onSubmit={enregistrer} noValidate>
      <EnTeteSection retour={['#/admin/catalogue', 'Tous les produits']} titre={nouveau ? f.nom.trim() || 'Nouveau modèle' : produit.nom} texte={nouveau ? 'Indiquez au moins le nom, le prix et le délai.' : 'Modifier le produit'}>
        <button type="submit" disabled={!complet || (!nouveau && !modifie)} className="btn-primaire">{nouveau ? 'Ajouter le modèle' : 'Enregistrer'}</button>
      </EnTeteSection>
      <RappelModifie modifie={modifie} />
      {err && <p role="alert" className="mb-4 rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm font-semibold text-alerte">{err}</p>}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Bloc titre="Informations">
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ label="Nom du produit" className="sm:col-span-2">{(id) => <input id={id} value={f.nom} onChange={(e) => ch('nom', e.target.value)} className="champ" />}</Champ>
              <Champ label="Catégorie" className="sm:col-span-2">{(id) => <Menu id={id} etiquette="Catégorie" valeur={f.cat} changer={(v) => ch('cat', v)} options={CATEGORIES.map((c) => [c.id, c.nom])} />}</Champ>
              <Champ label="Prix (FCFA)" aide={f.tailles ? 'Prix de la taille S. Les tailles M et L suivent.' : ''}>{(id) => <input id={id} type="number" min="0" step="500" inputMode="numeric" value={f.prix} onChange={(e) => ch('prix', e.target.value)} className="champ" />}</Champ>
              <Champ label="Délai de fabrication">{(id) => <Menu id={id} etiquette="Délai de fabrication" valeur={f.delai} changer={(v) => ch('delai', v)} options={[...(f.delai ? [] : [['', 'À choisir']]), ...new Set([...(f.delai ? [f.delai] : []), ...DELAIS])].map((x) => (Array.isArray(x) ? x : [x, x]))} />}</Champ>
              <Champ label="Description" className="sm:col-span-2">{(id) => <textarea id={id} rows={3} value={f.desc} onChange={(e) => ch('desc', e.target.value)} className="champ py-2.5" />}</Champ>
              <Champ label="Étiquette sur la carte (facultatif)" className="sm:col-span-2">{(id) => <input id={id} value={f.badge} maxLength={24} onChange={(e) => ch('badge', e.target.value)} placeholder="Nouveau" className="champ" />}</Champ>
            </div>
          </Bloc>
          <Bloc titre="Photos">
            <ul className="space-y-2">
              {f.images.map((src, i) => (
                <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-creme p-2 pr-3">
                  <img src={src} alt="" className="h-11 w-11 rounded-lg object-cover" /><span className="min-w-0 flex-1 truncate text-sm font-bold" data-sans-traduction>{nomPhoto(src, i)}</span>
                  <button type="button" onClick={() => setVue({ photo: src })} className="min-h-[40px] text-sm font-bold text-olive hover:underline">Aperçu</button>
                  <LienFichier accept="image/*" libelle="Remplacer" choisir={(x) => photo(x, i)} />
                  <button type="button" onClick={() => ch('images', f.images.filter((_, k) => k !== i))} aria-label="Retirer la photo" className="grid h-10 w-8 place-items-center text-gris hover:text-alerte"><Icone nom="poubelle" taille={17} /></button>
                </li>
              ))}
            </ul>
            <LienFichier accept="image/*" libelle="Ajouter une photo" choisir={(x) => photo(x)} className={`btn-contour w-full ${f.images.length ? 'mt-3' : ''}`} />
          </Bloc>
        </div>
        <div className="space-y-5">
          <Bloc titre="Personnalisation">
            <div className="space-y-3">
              <Interrupteur titre="Texte du client" aide={f.texteMax ? `Texte ${f.texteMax} caractères max.` : 'Sans texte'} actif={f.texteMax > 0} changer={(v) => ch('texteMax', v ? depart.texteMax || 10 : 0)} />
              {f.texteMax > 0 && <Champ label="Longueur du texte (caractères)">{(id) => <input id={id} type="number" min="1" max="900" value={f.texteMax} onChange={(e) => ch('texteMax', Math.max(1, Math.min(900, +e.target.value)))} className="champ" />}</Champ>}
              <Interrupteur titre="Logo du client" actif={f.logoClient} changer={(v) => ch('logoClient', v)} />
              <Interrupteur titre="Couleur au choix" actif={f.couleurChoix} changer={(v) => ch('couleurChoix', v)} />
            </div>
          </Bloc>
          <Bloc titre="Modèle 3D et fabrication">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-creme p-3">
              <div className="min-w-0 flex-1 basis-40"><p className="text-xs text-gris">Fichier 3D (STL)</p><p className="break-all text-sm font-bold">{f.modele || 'Aucun fichier'}</p></div>
              {stl && <button type="button" onClick={() => setVue({ stl })} className="min-h-[40px] text-sm font-bold text-olive hover:underline">Aperçu</button>}
              <LienFichier accept=".stl" libelle={f.modele ? 'Remplacer' : 'Choisir un fichier'} choisir={lireStl} />
            </div>
            <p className="mt-2 text-xs text-gris">Le fichier remplit le poids, la durée et les dimensions. Dans ce prototype, seul son nom est enregistré.</p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Champ label="Poids de matière (g)">{(id) => <input id={id} type="number" min="0" inputMode="decimal" value={f.g} onChange={(e) => ch('g', e.target.value)} className="champ" />}</Champ>
              <Champ label="Durée de fabrication (h)">{(id) => <input id={id} type="number" min="0" step="0.1" inputMode="decimal" value={f.h} onChange={(e) => ch('h', e.target.value)} className="champ" />}</Champ>
              <Champ label="Dimensions" className="col-span-2">{(id) => <input id={id} value={f.dims} onChange={(e) => ch('dims', e.target.value)} className="champ" />}</Champ>
            </div>
          </Bloc>
          <section className="carte p-5 sm:p-6"><Interrupteur titre="Publié sur le site" aide="Désactivez pour masquer ce produit sans le supprimer." actif={f.actif} changer={(v) => ch('actif', v)} /></section>
        </div>
      </div>
      {!nouveau && (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" onClick={() => setSuppr(true)} className="btn w-full border border-alerte text-alerte hover:bg-[#FBEBEB] sm:w-auto">Supprimer le produit</button>
          {!ajoute && config.produits?.[produit.id] && <button type="button" onClick={original} className="min-h-[44px] text-sm font-bold text-gris underline">Revenir à l’original</button>}
        </div>
      )}
      {vue?.photo && <Fenetre titre="Aperçu de la photo" fermer={() => setVue(null)}><img src={vue.photo} alt="" className="mx-auto max-h-[60vh] rounded-xl object-contain" /></Fenetre>}
      {vue?.stl && (
        <Fenetre titre="Aperçu du modèle 3D" texte={vue.stl.nom} fermer={() => setVue(null)}>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[['Dimensions', `${vue.stl.analyse.dims.map((x) => Math.round(x)).join(' × ')} mm`], ['Volume', `${vue.stl.analyse.volumeCm3.toFixed(1)} cm³`], ['Estimation', `${Math.round(vue.stl.estimation.g)} g · ${heures(vue.stl.estimation.h)}`], ['Prix sur mesure', fcfa(devis(vue.stl.estimation).total)]].map(([t, v]) => <div key={t} className="rounded-xl bg-creme p-3"><dt className="text-gris">{t}</dt><dd className="font-bold">{v}</dd></div>)}
          </dl>
          <p className={`mt-3 text-sm font-bold ${vue.stl.validation.statut === 'ok' ? 'text-valide' : 'text-alerte'}`}>{vue.stl.validation.statut === 'ok' ? 'Imprimable tel quel' : vue.stl.validation.statut === 'refuse' ? 'Non imprimable' : 'Imprimable après réparation'}</p>
          {vue.stl.validation.problemes.map((p) => <p key={p.texte} className="mt-1 text-sm text-gris">{p.texte}</p>)}
        </Fenetre>
      )}
      {suppr && <Confirmation danger titre="Supprimer ce produit ?" texte="Il disparaît du site et du catalogue. Les commandes déjà passées ne changent pas." action="Supprimer" fermer={() => setSuppr(false)} valider={supprimer} />}
      {fenetre}
    </form>
  )
}

/* ---------------------------------------------------------------- Couleurs */
function Couleurs() {
  const { config, majConfig, notifier } = useApp()
  const epuisees = couleursEpuisees(config)
  const basculer = (c, dispo) => { majConfig((x) => ({ ...x, epuisees: dispo ? couleursEpuisees(x).filter((i) => i !== c.id) : [...couleursEpuisees(x), c.id] })); notifier(dispo ? 'Couleur disponible' : 'Couleur épuisée') }
  return (
    <section className="carte grid gap-x-10 gap-y-2 p-5 sm:p-6 md:grid-cols-2">
      {COULEURS.map((c) => <Interrupteur key={c.id} avant={<Puce hex={c.hex} taille={24} />} titre={c.nom} etat={epuisees.includes(c.id) ? 'Épuisée' : 'Disponible'} actif={!epuisees.includes(c.id)} changer={(v) => basculer(c, v)} />)}
    </section>
  )
}

/* ---------------------------------------------------------------- Avis clients
   « Masquer » garde l'avis privé (hors sujet, insultant, faux) : il n'est jamais affiché sur le site. */
const ONGLETS_AVIS = [['attente', 'À relire'], ['publie', 'En ligne'], ['refuse', 'Masqués']]
function AvisClients() {
  const { avis, setAvis, notifier, signaler } = useApp()
  const [onglet, setOnglet] = useState('attente')
  const [page, setPage] = useState(0)
  const liste = avis.filter((a) => a.statut === onglet)
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE)), pg = Math.min(page, pages - 1)
  const maj = (id, m) => setAvis((l) => l.map((a) => (a.id === id ? { ...a, ...m } : a)))
  const publier = (a) => {
    maj(a.id, { statut: 'publie' })
    signaler({ pour: 'client', tel: a.tel, type: 'info', titre: 'Votre avis est en ligne', texte: 'Merci ! Il aide les prochains clients à choisir.', lien: `produit/${a.produit}` })
    notifier('Avis publié')
  }
  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        {ONGLETS_AVIS.map(([id, t]) => { const n = avis.filter((a) => a.statut === id).length; return <button key={id} type="button" onClick={() => { setOnglet(id); setPage(0) }} aria-pressed={onglet === id} className={`puce !min-h-[44px] ${onglet === id ? 'puce-on' : ''}`}>{t}{n > 0 && <span className="opacity-70">({n})</span>}</button> })}
      </div>
      {liste.length ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {liste.slice(pg * PAR_PAGE, (pg + 1) * PAR_PAGE).map((a) => (
            <li key={a.id} className="carte flex flex-col p-5">
              <div className="flex items-center justify-between gap-2"><span role="img" className="text-ambre" aria-label={`${a.note} sur 5`}>{'★'.repeat(a.note)}<span className="text-pierre">{'★'.repeat(5 - a.note)}</span></span><span className="text-xs text-gris">{dateCourte(a.date)}</span></div>
              <p className="mt-2 line-clamp-4 flex-1 text-[15px]">« {a.texte} »</p>
              <p className="mt-2 text-sm"><b>{a.prenom}</b> <span className="text-gris">· {TOUS_PRODUITS.find((x) => x.id === a.produit)?.nom || a.produit}</span></p>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-pierre pt-3">
                {a.statut !== 'publie' && <button type="button" onClick={() => publier(a)} className="btn-primaire !px-3 text-sm"><Icone nom="ok" taille={16} /> Publier</button>}
                {a.statut === 'publie' && <button type="button" aria-pressed={!!a.vitrine} onClick={() => { maj(a.id, { vitrine: !a.vitrine }); notifier(!a.vitrine ? 'Avis affiché sur l’accueil' : 'Avis retiré de l’accueil') }} className={`puce !min-h-[44px] ${a.vitrine ? 'puce-on' : ''}`}><Icone nom="etoile" taille={16} /> {a.vitrine ? 'Sur l’accueil' : 'Mettre sur l’accueil'}</button>}
                {a.statut !== 'refuse' && <button type="button" onClick={() => { maj(a.id, { statut: 'refuse', vitrine: false }); notifier('Avis masqué : il n’apparaît pas sur le site') }} className="btn-contour ml-auto !px-3 text-sm">Masquer</button>}
              </div>
            </li>
          ))}
        </ul>
      ) : <Vide icone="etoile" titre={onglet === 'attente' ? 'Aucun avis à relire' : 'Aucun avis ici'} />}
      <Pagination page={pg} pages={pages} setPage={setPage} />
    </>
  )
}
