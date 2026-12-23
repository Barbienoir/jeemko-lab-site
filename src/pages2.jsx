import { produitDe } from './packs.js'
import { useEffect, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { PRODUITS, COULEURS, POLICES, TAILLES, ZONES, zoneValide, LIMITES, MINIMUM_COMMANDE, arrondi, fcfa, prixUnitaire, profil, devis } from './data.js'
import { BoutonRecu, QrSuivi, LienSuivi, estRetrait } from './suivi.jsx'
import { Icone, Visuel, TitrePage, Conteneur, Pastille, TimelineCommande } from './ui.jsx'

/* ---------- Visionneuse 3D légère (CSS 3D, glisser pour tourner) ---------- */
export function Visionneuse({ produit, couleur, texte, police, logo, angle, setAngle }) {
  const zone = useRef(null)
  const glisse = useRef(null)
  const [support3d] = useState(() => typeof CSS !== 'undefined' && CSS.supports && CSS.supports('transform-style', 'preserve-3d'))
  const [auto, setAuto] = useState(false)
  useEffect(() => {
    if (!auto) return
    const t = setInterval(() => setAngle((a) => ({ ...a, y: a.y + 2 })), 30)
    return () => clearInterval(t)
  }, [auto, setAngle])
  const bas = (e) => { glisse.current = { x: e.clientX, y: e.clientY, a: angle }; zone.current?.setPointerCapture?.(e.pointerId); setAuto(false) }
  const bouge = (e) => {
    if (!glisse.current) return
    const d = glisse.current
    setAngle({ x: Math.max(-40, Math.min(40, d.a.x - (e.clientY - d.y) * 0.4)), y: d.a.y + (e.clientX - d.x) * 0.6 })
  }
  const haut = () => { glisse.current = null }
  const couches = produit.photo ? 1 : 7
  return (
    <div className="carte relative overflow-hidden points">
      <div ref={zone} onPointerDown={bas} onPointerMove={bouge} onPointerUp={haut} onPointerCancel={haut}
        className="relative aspect-square w-full cursor-grab touch-none select-none active:cursor-grabbing" style={{ perspective: '900px' }}
        role="img" aria-label={`Aperçu 3D de ${produit.nom}${texte ? ' avec le texte ' + texte : ''}. Glissez pour faire tourner.`}>
        <div className="absolute inset-[12%]" style={support3d ? { transformStyle: 'preserve-3d', transform: `rotateX(${angle.x}deg) rotateY(${angle.y}deg)`, transition: glisse.current ? 'none' : 'transform .35s ease-out' } : {}}>
          {Array.from({ length: support3d ? couches : 1 }).map((_, i) => (
            <div key={i} className="absolute inset-0" style={{ transform: support3d ? `translateZ(${(i - couches / 2) * 2.2}px)` : undefined, filter: i < couches - 1 ? `brightness(${0.72 + i * 0.03})` : 'drop-shadow(0 14px 18px rgba(0,0,0,.18))', backfaceVisibility: 'visible' }}>
              <Visuel produit={produit} couleur={couleur} texte={i === couches - 1 ? texte : ''} police={police} logo={i === couches - 1 ? logo : null} className="h-full w-full" />
            </div>
          ))}
        </div>
        <span className="absolute left-3 top-3"><Pastille ton="noir"><Icone nom="rotation" taille={14} /> {support3d ? '360° · glissez' : 'Aperçu 2D'}</Pastille></span>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-pierre bg-white p-2.5">
        {[['Face', 0], ['Profil', 90], ['Dos', 180]].map(([t, y]) => (<button key={t} type="button" onClick={() => { setAuto(false); setAngle({ x: 0, y }) }} className={`puce ${((angle.y % 360) + 360) % 360 === y && angle.x === 0 ? 'puce-on' : ''}`}>{t}</button>))}
        <button type="button" aria-pressed={auto} onClick={() => setAuto(!auto)} className={`puce ml-auto ${auto ? 'puce-on' : ''}`}><Icone nom="rotation" taille={16} /> Tourner</button>
      </div>
    </div>
  )
}

/* Estimation depuis un fichier .STL : volume → grammes → heures, avec le profil d'impression de la catégorie */
export function analyserStl(buffer, cat) {
  const dv = new DataView(buffer)
  let vol = 0
  const tri = (a, b, c) => { vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6 }
  const n = buffer.byteLength > 84 ? dv.getUint32(80, true) : 0
  if (n > 0 && 84 + n * 50 === buffer.byteLength) {
    for (let i = 0; i < n; i++) {
      const o = 84 + i * 50 + 12
      const v = (k) => [dv.getFloat32(o + k * 12, true), dv.getFloat32(o + k * 12 + 4, true), dv.getFloat32(o + k * 12 + 8, true)]
      tri(v(0), v(1), v(2))
    }
  } else {
    const txt = new TextDecoder().decode(buffer)
    const pts = [...txt.matchAll(/vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/g)].map((m) => [+m[1], +m[2], +m[3]])
    for (let i = 0; i + 2 < pts.length; i += 3) tri(pts[i], pts[i + 1], pts[i + 2])
  }
  const cm3 = Math.abs(vol) / 1000
  const { remplissage, gParHeure } = profil(cat)
  const g = Math.max(3, cm3 * 1.24 * remplissage) // densité PLA × remplissage du profil
  const h = Math.max(0.3, g / gParHeure)
  return { cm3, g, h }
}

export function Studio() {
  const { route, aller, ajouterAuPanier } = useApp()
  const p = PRODUITS.find((x) => x.id === route.id) || PRODUITS[0]
  const [couleur, setCouleur] = useState('ambre')
  const [texte, setTexte] = useState('')
  const [police, setPolice] = useState('grotesque')
  const [taille, setTaille] = useState('M')
  const [relief, setRelief] = useState('relief')
  const [logo, setLogo] = useState(null)
  const [stl, setStl] = useState(null)
  const [erreur, setErreur] = useState('')
  const [qte, setQte] = useState(1)
  const [angle, setAngle] = useState({ x: -12, y: -24 })
  const [ajoute, setAjoute] = useState(false)
  useEffect(() => { setTexte(''); setLogo(null); setStl(null); setErreur(''); setAjoute(false) }, [p.id])

  const unitaire = stl ? devis({ g: stl.g, h: stl.h, cat: p.cat }).total : prixUnitaire(p, { taille, texte: !!texte, logo: !!logo })
  const total = unitaire * qte

  const lireLogo = (f) => {
    setErreur('')
    if (!f) return
    if (!/\.(png|jpe?g|svg)$/i.test(f.name)) return setErreur('Logo refusé : formats acceptés PNG, JPG ou SVG.')
    if (f.size > LIMITES.logoMo * 1024 * 1024) return setErreur(`Logo trop lourd : ${LIMITES.logoMo} Mo au maximum.`)
    const r = new FileReader(); r.onload = () => setLogo(r.result); r.readAsDataURL(f)
  }
  const lireStl = (f) => {
    setErreur('')
    if (!f) return
    if (!/\.stl$/i.test(f.name)) return setErreur('Fichier refusé : seul le format .STL est accepté.')
    if (f.size > LIMITES.stlMo * 1024 * 1024) return setErreur('trop-lourd')
    const r = new FileReader(); r.onload = () => { try { setStl({ nom: f.name, ...analyserStl(r.result, p.cat) }) } catch { setErreur('Fichier illisible. Vérifiez l’export .STL.') } }; r.readAsArrayBuffer(f)
  }
  const ajouter = () => {
    ajouterAuPanier({ id: p.id, couleur, texte, police, taille, relief, logo, qte, stl: stl ? { nom: stl.nom, g: stl.g, h: stl.h } : null, prix: unitaire })
    setAjoute(true)
  }
  const tailleOk = p.tailles !== false && !p.prixFixe
  return (
    <Conteneur className="py-6 pb-28 md:pb-10">
      <TitrePage surtitre="Studio 3D" titre={`Personnalisez : ${p.nom.toLowerCase()}`}>Voyez votre objet en 3D, le prix se met à jour à chaque choix.</TitrePage>
      <div className="grid gap-6 lg:grid-cols-[210px_1fr_380px]">
        <nav aria-label="Choisir un modèle" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {PRODUITS.filter((x) => !x.photo).map((x) => (
            <a key={x.id} href={`#/studio/${x.id}`} aria-current={x.id === p.id ? 'true' : undefined} className={`carte flex flex-none items-center gap-2 p-2 pr-3 text-sm font-bold ${x.id === p.id ? '!border-encre border-2' : ''}`}>
              <span className="h-10 w-10 flex-none"><Visuel produit={x} className="h-full w-full" /></span><span className="whitespace-nowrap lg:whitespace-normal">{x.nom}</span>
            </a>
          ))}
        </nav>
        <div><Visionneuse produit={p} couleur={couleur} texte={stl ? '' : texte} police={police} logo={logo} angle={angle} setAngle={setAngle} />
          {stl && <p className="mt-3 rounded-xl bg-citron p-3 text-sm"><b>Fichier {stl.nom}</b> : environ {stl.cm3.toFixed(1)} cm³, {Math.round(stl.g)} g, {Math.round(stl.h * 60)} min d'impression. <b>Prix estimé</b>, confirmé par l'atelier avant l'acompte.</p>}
        </div>
        <section aria-label="Options de personnalisation" className="space-y-5">
          {p.texteMax > 0 && !stl && (
            <div>
              <label htmlFor="texte" className="etiquette">Texte ou prénom</label>
              <div className="relative"><input id="texte" value={texte} maxLength={p.texteMax} onChange={(e) => setTexte(e.target.value)} placeholder="Ex. Awa" className="champ pr-16" aria-describedby="texte-aide" />
                <span id="texte-aide" className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gris">{texte.length}/{p.texteMax}</span></div>
            </div>
          )}
          {p.texteMax > 0 && !stl && (
            <fieldset><legend className="etiquette">Police</legend><div className="flex flex-wrap gap-2">{POLICES.map((f) => (<button key={f.id} type="button" aria-pressed={police === f.id} onClick={() => setPolice(f.id)} className={`puce ${police === f.id ? 'puce-on' : ''}`} style={{ fontFamily: f.css }}>{f.nom}</button>))}</div></fieldset>
          )}
          {p.texteMax > 0 && !stl && (
            <fieldset><legend className="etiquette">Rendu du texte</legend><div className="flex gap-2">{[['relief', 'En relief'], ['grave', 'Gravé']].map(([v, t]) => (<button key={v} type="button" aria-pressed={relief === v} onClick={() => setRelief(v)} className={`puce ${relief === v ? 'puce-on' : ''}`}>{t}</button>))}</div></fieldset>
          )}
          <fieldset>
            <legend className="etiquette">Couleur PLA+ : {COULEURS.find((c) => c.id === couleur).nom}</legend>
            <div className="flex flex-wrap gap-2.5">{COULEURS.map((c) => (<button key={c.id} type="button" disabled={c.rupture} aria-pressed={couleur === c.id} aria-label={`${c.nom}${c.rupture ? ', indisponible' : ''}`} onClick={() => setCouleur(c.id)} className={`h-11 w-11 rounded-full border-2 ${couleur === c.id ? 'border-encre ring-2 ring-encre ring-offset-2 ring-offset-creme' : 'border-pierre'} disabled:opacity-30`} style={{ background: c.hex }} />))}</div>
            <p className="mt-1.5 text-xs text-gris">Rouge momentanément indisponible.</p>
          </fieldset>
          {tailleOk && !stl && (
            <fieldset><legend className="etiquette">Taille</legend><div className="flex gap-2">{TAILLES.map((t) => (<button key={t.id} type="button" aria-pressed={taille === t.id} onClick={() => setTaille(t.id)} className={`puce min-w-[52px] justify-center ${taille === t.id ? 'puce-on' : ''}`}>{t.nom}</button>))}</div></fieldset>
          )}
          <div className="grid grid-cols-2 gap-2">
            <label className="btn-contour cursor-pointer !text-sm"><Icone nom="envoi" taille={18} /> Logo<input type="file" accept=".png,.jpg,.jpeg,.svg" className="sr-only" onChange={(e) => lireLogo(e.target.files[0])} /></label>
            <label className="btn-contour cursor-pointer !text-sm"><Icone nom="fichier" taille={18} /> Fichier .STL<input type="file" accept=".stl" className="sr-only" onChange={(e) => lireStl(e.target.files[0])} /></label>
          </div>
          <p className="text-xs text-gris">{`Logo PNG, JPG ou SVG jusqu'à ${LIMITES.logoMo} Mo · fichier .STL jusqu'à ${LIMITES.stlMo} Mo.`}</p>
          {logo && <button type="button" onClick={() => setLogo(null)} className="text-sm font-bold text-olive underline">Retirer le logo</button>}
          {stl && <button type="button" onClick={() => setStl(null)} className="text-sm font-bold text-olive underline">Revenir au modèle {p.nom}</button>}
          {erreur && (
            <p role="alert" className="rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm font-semibold text-alerte">
              {erreur === 'trop-lourd' ? <>{`Fichier de plus de ${LIMITES.stlMo} Mo : nous le traitons en `}<a href="#/pro" className="underline">demande sur mesure</a>, sans rien perdre.</> : erreur}
            </p>
          )}
          <div className="carte hidden p-4 md:block">
            <div className="flex items-center justify-between"><span className="font-bold">Quantité</span><Compteur v={qte} set={setQte} /></div>
            <div className="mt-4 flex items-end justify-between"><div><p className="text-sm text-gris">{stl ? 'Prix estimé' : 'Prix'}</p><p className="text-3xl font-extrabold" aria-live="polite">{fcfa(total)}</p></div><p className="text-right text-sm font-semibold">Fabriqué en {p.delai}<br /><span className="text-gris">Acompte {fcfa(total / 2)}</span></p></div>
            <button type="button" onClick={ajouter} className="btn-primaire mt-4 w-full text-base"><Icone nom="panier" /> Ajouter au panier</button>
          </div>
        </section>
      </div>
      <div className="fixed inset-x-0 bottom-16 z-30 flex items-center gap-3 border-t border-pierre bg-white px-4 py-3 md:hidden">
        <div className="flex-1"><p className="text-xl font-extrabold leading-none" aria-live="polite">{fcfa(total)}</p><p className="text-xs font-semibold text-gris">{stl ? 'estimation · ' : ''}{p.delai} · acompte {fcfa(total / 2)}</p></div>
        <Compteur v={qte} set={setQte} />
        <button type="button" onClick={ajouter} className="btn-primaire">Ajouter</button>
      </div>
      {ajoute && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/30 sm:place-items-center" onClick={() => setAjoute(false)}>
          <div role="dialog" aria-modal="true" aria-label="Ajouté au panier" onClick={(e) => e.stopPropagation()} className="w-full rounded-t-3xl bg-creme p-6 sm:max-w-sm sm:rounded-3xl">
            <div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" /></span><p className="font-titre text-2xl font-extrabold">Ajouté au panier</p></div>
            <p className="mt-2 text-gris">{p.nom}{texte ? ` « ${texte} »` : ''} · {fcfa(total)}</p>
            <div className="mt-5 grid gap-2"><button type="button" onClick={() => aller('panier')} className="btn-primaire">Voir le panier</button><button type="button" onClick={() => setAjoute(false)} className="btn-contour">Personnaliser un autre objet</button></div>
          </div>
        </div>
      )}
    </Conteneur>
  )
}

export function Compteur({ v, set, min = 1 }) {
  return (
    <div className="flex items-center rounded-xl border border-[#C3CFDA] bg-white">
      <button type="button" onClick={() => set(Math.max(min, v - 1))} className="grid h-11 w-11 place-items-center" aria-label="Diminuer la quantité"><Icone nom="moins" taille={18} /></button>
      <span className="w-6 text-center font-extrabold" aria-live="polite">{v}</span>
      <button type="button" onClick={() => set(v + 1)} className="grid h-11 w-11 place-items-center" aria-label="Augmenter la quantité"><Icone nom="plus" taille={18} /></button>
    </div>
  )
}

// Une ligne de panier est un objet du catalogue ou un pack (l.pack) : le pack se présente comme un objet à prix fixe
const produitLigne = (l) => (l.pack
  ? { id: l.id, nom: l.pack.nom, photo: l.pack.image, tailles: false, prixFixe: l.prix, delai: l.pack.delai, g: l.pack.objets.reduce((s, o) => s + (produitDe(o.produit)?.g || 0) * o.qte, 0), h: l.pack.objets.reduce((s, o) => s + (produitDe(o.produit)?.h || 0) * o.qte, 0) }
  : PRODUITS.find((x) => x.id === l.id))
const detailPack = (l) => l.pack.objets.map((o) => `${o.nom}${o.qte > 1 ? ` × ${o.qte}` : ''} (${o.couleur}${o.couleurTexte ? ` / ${o.couleurTexte}` : ''})${o.texte ? ` « ${o.texte} »${o.finition === 'grave' ? ' gravé' : ''}` : ''}`).join(' ; ') + (l.pack.options?.length ? ` ; options : ${l.pack.options.join(', ')}` : '')
const prixLigne = (l) => (l.prix ?? prixUnitaire(produitLigne(l), l)) * l.qte

/* Moyens de paiement de l'acompte, avec leur logo */
export const MOYENS = {
  wave: { nom: 'Wave', logo: 'paiement/wave.png', couleur: '#1DC8F2', detail: 'Validation dans l’application' },
  om: { nom: 'Orange Money', logo: 'paiement/orange-money.png', couleur: '#FF6600', detail: '#144# ou application' },
  carte: { nom: 'Carte bancaire', logo: 'paiement/carte.jpg', couleur: '#1F5FBF', detail: 'Visa, Mastercard · 3-D Secure' },
}
export const LogoPaiement = ({ id, taille = 'h-10 w-10' }) => <span className={`grid ${taille} flex-none place-items-center overflow-hidden rounded-xl border border-pierre bg-white`}><img src={MOYENS[id].logo} alt="" className="h-full w-full object-contain" /></span>

/* ---------- Panier ---------- */
export function Panier() {
  const { panier, setPanier, aller, notifier, route } = useApp()
  const [supprime, setSupprime] = useState(null)
  const ajoute = route.query.get('ajout') === '1' && panier.length ? panier[panier.length - 1] : null
  const sous = panier.reduce((s, l) => s + prixLigne(l), 0)
  const maj = (cle, qte) => setPanier((p) => p.map((l) => (l.cle === cle ? { ...l, qte: Math.max(1, qte) } : l)))
  const nomLigne = (l) => (l.stl ? `Fichier ${l.stl.nom}` : produitLigne(l)?.nom || 'Objet')
  // Suppression avec possibilité d'annuler (la ligne revient à sa place)
  const retirer = (l) => {
    const i = panier.findIndex((y) => y.cle === l.cle)
    setPanier((x) => x.filter((y) => y.cle !== l.cle))
    setSupprime(nomLigne(l))
    notifier(`${nomLigne(l)} a été retiré du panier`, { libelle: 'Annuler', fn: () => { setPanier((x) => { const c = [...x]; c.splice(Math.min(i, c.length), 0, l); return c }); setSupprime(null) } })
  }
  if (!panier.length) return (
    <Conteneur className="max-w-3xl py-10">
      <TitrePage surtitre="Votre création" titre="Votre panier est vide" />
      {supprime && <p role="status" className="carte mb-4 flex flex-wrap items-center justify-between gap-3 p-4 text-[15px]"><span><b>{supprime}</b> a été retiré de votre panier.</span><button type="button" onClick={() => setSupprime(null)} className="text-sm font-bold text-gris underline">Masquer</button></p>}
      <div className="givre overflow-hidden rounded-[2rem] p-8 text-center md:p-12">
        <div className="mx-auto flex w-fit -space-x-6">{['pc-prenoms-3d', 'support-vague', 'vase-spirale'].map((f, k) => (<img key={f} src={`photos/${f}.jpg`} alt="" className={`h-24 w-24 rounded-3xl border-4 border-white object-cover shadow-verre md:h-28 md:w-28 ${k === 1 ? '-translate-y-3' : ''}`} />))}</div>
        <h2 className="mt-6 text-3xl font-extrabold md:text-4xl">Une création vous attend.</h2>
        <p className="mx-auto mt-2 max-w-md text-gris">Découvrez les créations Jeemko Lab et personnalisez votre prochain objet. Porte-clés dès {fcfa(1500)}.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2"><a href="#/catalogue" className="btn-primaire">Découvrir les créations</a><a href="#/studio/porte-cles" className="btn-contour">Personnaliser un objet</a></div>
      </div>
    </Conteneur>
  )
  const nb = panier.reduce((n, l) => n + l.qte, 0)
  return (
    <PageAchat etape={0} titre="Vérifiez votre panier" retour="#/univers/tous" recap={<Recapitulatif nb={nb} sous={sous} />}>
      {ajoute && <p role="status" className="mb-3 flex items-center gap-2 rounded-xl bg-valide px-4 py-2.5 text-sm font-bold text-white"><Icone nom="ok" taille={18} /> Objet ajouté : {nomLigne(ajoute)}{ajoute.texte ? ` « ${ajoute.texte} »` : ''}</p>}
      <ul className="space-y-3 pb-4">
        {panier.map((l) => {
          const p = produitLigne(l)
          return (
            <li key={l.cle} className="carte flex gap-3 p-3">
              <div className="h-20 w-20 flex-none overflow-hidden rounded-xl bg-[#EEF3F7] sm:h-24 sm:w-24"><Visuel produit={p} couleur={l.couleur} texte={l.texte} police={l.police} logo={l.logo} className="h-full w-full" /></div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex justify-between gap-2"><h2 className="font-sans text-[15px] font-extrabold leading-snug">{l.stl ? `Fichier ${l.stl.nom}` : p.nom}{l.texte ? ` « ${l.texte} »` : ''}</h2>
                  <button type="button" onClick={() => retirer(l)} className="-mr-1.5 -mt-1.5 grid h-11 w-11 flex-none place-items-center rounded-full text-gris hover:bg-pierre" aria-label="Retirer du panier"><Icone nom="poubelle" taille={18} /></button></div>
                <p className="text-[13px] text-gris">{COULEURS.find((c) => c.id === l.couleur)?.nom}{!p.prixFixe && p.tailles !== false ? ` · taille ${l.taille}` : ''}{l.texte ? ` · ${l.relief === 'grave' ? 'gravé' : 'relief'}` : ''}{l.logo ? ' · logo' : ''}</p>
                {l.stl && <Pastille ton="ambre">Prix estimé, confirmé par l'atelier</Pastille>}
                {l.pack && <p className="line-clamp-3 text-xs text-gris">{detailPack(l)}</p>}
                {l.pack?.remise > 0 && <span><Pastille ton="vert">Remise pack incluse : −{fcfa(l.pack.remise)}</Pastille></span>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1"><Compteur v={l.qte} set={(v) => maj(l.cle, v)} /><b className="whitespace-nowrap">{fcfa(prixLigne(l))}</b></div>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="barre-achat space-y-2.5">
        {sous < MINIMUM_COMMANDE && <p role="status" className="rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm"><b>Minimum de commande : {fcfa(MINIMUM_COMMANDE)}</b> (hors livraison). Ajoutez encore {fcfa(MINIMUM_COMMANDE - sous)}, par exemple un deuxième objet.</p>}
        <p className="carte flex items-center justify-between gap-3 px-4 py-3 text-[15px] lg:hidden"><span>{`Sous-total (${nb} article${nb > 1 ? 's' : ''})`}</span><b className="whitespace-nowrap">{fcfa(sous)}</b></p>
        <button type="button" onClick={() => aller('commande')} disabled={sous < MINIMUM_COMMANDE} className="btn-primaire w-full text-base">Continuer vers la livraison <Icone nom="fleche" /></button>
      </div>
    </PageAchat>
  )
}

/* ---------- Gabarit des étapes d'achat : une étape par écran, bouton toujours visible ---------- */
function PageAchat({ etape, direct, liens, titre, retour, recap, recapMobile = false, children }) {
  return (
    <Conteneur className="flex min-h-[calc(100dvh-4rem)] max-w-5xl flex-col pb-16 pt-4 lg:min-h-0 lg:py-10">
      <div className="flex items-start gap-1">
        {retour && <a href={retour} aria-label="Étape précédente" className="-ml-2 grid h-9 w-9 flex-none place-items-center rounded-full hover:bg-pierre/60"><Icone nom="retour" taille={20} /></a>}
        <div className="min-w-0 flex-1"><TimelineCommande etape={etape} direct={direct} liens={liens} /></div>
      </div>
      <h1 className="mb-3 text-[22px] font-extrabold leading-tight md:text-3xl lg:mb-5">{titre}</h1>
      <div className={`flex flex-1 flex-col ${recap ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8' : ''}`}>
        {recap && <div className={`${recapMobile ? 'mb-4' : 'hidden'} lg:sticky lg:top-24 lg:order-2 lg:mb-0 lg:block`}>{recap}</div>}
        <div className="flex min-w-0 flex-1 flex-col lg:order-1">{children}</div>
      </div>
    </Conteneur>
  )
}

/* Récapitulatif sur fond nuit. Sans « zone », la livraison n'est pas encore choisie (étape Panier). */
function Recapitulatif({ nb, sous, zone }) {
  const total = sous + (zone?.frais || 0), acompte = arrondi(total / 2)
  const retrait = zone?.id === 'atelier'
  return (
    <section aria-labelledby="recap" className="nuit rounded-2xl p-4 text-[15px] text-creme md:p-5">
      <h2 id="recap" className="mb-2 font-sans text-[15px] font-extrabold">Récapitulatif de la commande</h2>
      <dl className="space-y-1.5">
        <div className="flex justify-between gap-3 text-[#C3CEDA]"><dt>{`Articles (${nb})`}</dt><dd className="whitespace-nowrap">{fcfa(sous)}</dd></div>
        <div className="flex justify-between gap-3 text-[#C3CEDA]"><dt>{retrait ? 'Retrait' : 'Livraison'}</dt><dd className="text-right">{!zone ? 'à l’étape suivante' : zone.frais ? fcfa(zone.frais) : 'Gratuit'}</dd></div>
        {zone ? (
          <>
            <div className="flex justify-between gap-3 border-t border-white/15 pt-2 font-bold"><dt>Total</dt><dd className="whitespace-nowrap">{fcfa(total)}</dd></div>
            <div className="flex items-baseline justify-between gap-3 text-lg font-extrabold"><dt>Acompte (50 %)</dt><dd className="whitespace-nowrap text-ambre">{fcfa(acompte)}</dd></div>
            <div className="flex justify-between gap-3 text-sm text-[#C3CEDA]"><dt>{retrait ? 'Solde au retrait' : 'Solde à la livraison'}</dt><dd className="whitespace-nowrap">{fcfa(total - acompte)}</dd></div>
          </>
        ) : <div className="flex justify-between gap-3 border-t border-white/15 pt-2 text-lg font-extrabold"><dt>Sous-total</dt><dd className="whitespace-nowrap text-ambre">{fcfa(sous)}</dd></div>}
      </dl>
    </section>
  )
}

/* ---------- Commande : livraison puis acompte ---------- */
// Coordonnées saisies : gardées en mémoire si le client revient au panier, effacées une fois la commande passée
let brouillon = null
function erreursLivraison(f, zone) {
  const x = {}
  if (f.nom.trim().length < 2) x.nom = 'Indiquez votre nom complet.'
  if (!/^(7[05678])\d{7}$/.test(f.tel.replace(/\D/g, '').replace(/^221/, ''))) x.tel = 'Numéro sénégalais à 9 chiffres, par exemple 77 123 45 67.'
  if (zone !== 'atelier' && f.adresse.trim().length < 4) x.adresse = 'Indiquez un quartier, une rue ou un repère.'
  return x
}
export function Commande() {
  const { panier: lePanier, setPanier, achatDirect, setAchatDirect, route, commandes, setCommandes, aller, utilisateur, majCompte, signaler, retenirTel, setModaleCompte } = useApp()
  // « Commander » depuis la fiche produit : seul cet objet est commandé, le panier n'est pas touché
  const direct = route.query.get('direct') === '1' && !!achatDirect?.length
  const panier = direct ? achatDirect : lePanier
  const [zone, setZone] = useState(() => zoneValide(utilisateur?.zone || localStorage.getItem('jeemko.zone') || (utilisateur && utilisateur.region !== 'Dakar' ? 'reg' : 'dk1')))
  const [f, setF] = useState(() => brouillon || { nom: utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : '', tel: utilisateur?.tel || '', adresse: [utilisateur?.quartier, utilisateur?.repere].filter(Boolean).join(', ') })
  useEffect(() => { brouillon = f }, [f])
  useEffect(() => { try { localStorage.setItem('jeemko.zone', zone) } catch { /* rien */ } }, [zone])
  // L'étape est dans l'adresse : le bouton « retour » du téléphone recule d'une étape.
  // Sans coordonnées valides, on revient toujours à la livraison.
  const adresseEtape = (n) => `commande?${direct ? 'direct=1&' : ''}etape=${n}`
  const setEtape = (n) => aller(adresseEtape(n))
  const etape = Object.keys(erreursLivraison(f, zone)).length ? 1 : Math.min(3, Math.max(1, +route.query.get('etape') || 1))
  const [err, setErr] = useState({})
  // Connexion facultative pendant la commande : les coordonnées du compte remplissent les champs vides
  useEffect(() => {
    if (!utilisateur) return
    setF((x) => ({ nom: x.nom || `${utilisateur.prenom} ${utilisateur.nom}`, tel: x.tel || utilisateur.tel, adresse: x.adresse || [utilisateur.quartier, utilisateur.repere].filter(Boolean).join(', ') }))
    if (utilisateur.zone) setZone(utilisateur.zone)
  }, [utilisateur])
  const adresseConnue = !!(utilisateur && (utilisateur.quartier || utilisateur.zone === 'atelier'))
  const [edition, setEdition] = useState(false)
  const [garder, setGarder] = useState(true)
  const [canal, setCanal] = useState(() => localStorage.getItem('jeemko.canal') || 'whatsapp') // lien de suivi par WhatsApp ou SMS
  const [mode, setMode] = useState(MOYENS[utilisateur?.paiement] ? utilisateur.paiement : 'wave')
  const [echec, setEchec] = useState(false)
  const [simulerEchec, setSimulerEchec] = useState(false)
  const [encours, setEncours] = useState(false)
  const [reussi, setReussi] = useState(false)
  const sous = panier.reduce((s, l) => s + prixLigne(l), 0)
  const zoneChoisie = ZONES.find((z) => z.id === zone) || ZONES[0]
  const fraisZ = zoneChoisie.frais
  const total = sous + fraisZ
  const acompte = arrondi(total / 2)
  const majQte = (qte) => setAchatDirect((l) => l.map((x) => ({ ...x, qte: Math.max(1, qte) })))
  if (!panier.length) return <Conteneur className="py-10"><p className="text-lg">Votre panier est vide. <a href="#/catalogue" className="font-bold underline">Voir le catalogue</a></p></Conteneur>
  const valider = (e) => {
    e.preventDefault()
    const x = erreursLivraison(f, zone)
    setErr(x)
    if (Object.keys(x).length) { setEdition(true); setTimeout(() => document.getElementById(Object.keys(x)[0])?.focus(), 0); return }
    if (utilisateur && edition && garder) { const [quartier, ...rep] = f.adresse.split(','); majCompte({ zone, quartier: quartier.trim(), repere: rep.join(',').trim() }) }
    setEdition(false); setEtape(2)
  }
  // Étape 3 : la demande part chez l'opérateur, le client valide sur son téléphone
  const payer = () => { setEchec(false); setReussi(false); setEtape(3) }
  const confirmerPaiement = () => {
    setEncours(true); setEchec(false)
    setTimeout(() => {
      setEncours(false)
      if (simulerEchec) { setEchec(true); setSimulerEchec(false); setEtape(2); return }
      setReussi(true)
      setTimeout(() => finaliser(), 1400)
    }, 1300)
  }
  const finaliser = () => {
    const max = Math.max(1041, ...commandes.map((c) => +c.code.split('-')[1]))
    const code = `JKL-${max + 1}`
    const lignes = panier.map((l) => { const p = produitLigne(l); return { nom: (l.stl ? `Fichier ${l.stl.nom}` : p.nom) + (l.texte ? ` « ${l.texte} »` : ''), couleur: COULEURS.find((c) => c.id === l.couleur)?.nom, qte: l.qte, prix: prixLigne(l) / l.qte, details: l.pack ? detailPack(l) : `${l.police || ''} ${l.relief || ''} ${l.taille || ''}`.trim(), g: l.stl ? l.stl.g : p.g, h: l.stl ? l.stl.h : p.h, ...(l.pack ? { pack: l.pack.id } : {}) } })
    setCommandes((c) => [{ code, nom: f.nom, tel: f.tel.replace(/\D/g, '').replace(/^221/, ''), adresse: f.adresse, lignes, total, acompte, zone: ZONES.find((z) => z.id === zone).nom, paiement: MOYENS[mode].nom, canal, statut: 0, date: new Date().toISOString() }, ...c])
    try { localStorage.setItem('jeemko.canal', canal) } catch { /* rien */ }
    const nom = f.nom.trim(), moyen = MOYENS[mode].nom
    signaler(
      { pour: 'client', tel: f.tel, type: 'paiement', titre: 'Acompte reçu', texte: `Commande ${code} confirmée : ${fcfa(acompte)} payés via ${moyen}.`, code },
      { pour: 'atelier', type: 'paiement', titre: 'Paiement reçu', texte: `${fcfa(acompte)} via ${moyen} · ${code}`, lien: `admin/commandes?code=${code}` },
      { pour: 'atelier', type: 'commande', titre: lignes.some((l) => /^Fichier /.test(l.nom)) ? 'Fichier client à vérifier' : 'Nouvelle commande', texte: `${code} · ${nom} · ${fcfa(total)}`, lien: `admin/commandes?code=${code}` },
    )
    retenirTel(f.tel)
    brouillon = null
    if (direct) setAchatDirect(null)
    else setPanier([])
    aller(`confirmation/${code}`)
  }
  const nb = panier.reduce((n, l) => n + l.qte, 0)
  const liens = [direct ? `#/produit/${panier[0].id}` : '#/panier', `#/${adresseEtape(1)}`]
  const choix = (on) => `flex cursor-pointer items-center gap-3 rounded-xl border-2 px-3.5 py-2 transition ${on ? 'border-encre bg-white' : 'border-transparent bg-white shadow-[0_0_0_1px_#E1E7ED] hover:border-[#C3CFDA] dark:shadow-[0_0_0_1px_#243246]'}`
  return (
    <PageAchat etape={etape === 1 ? 1 : reussi ? 3 : 2} direct={direct} liens={etape === 3 ? [] : liens} retour={reussi || encours ? null : etape === 1 ? liens[0] : `#/${adresseEtape(etape - 1)}`}
      titre={etape === 1 ? 'Comment souhaitez-vous recevoir votre commande ?' : etape === 2 ? (echec ? 'Le paiement a échoué' : 'Choisissez votre paiement') : reussi ? 'Paiement réussi' : `Payer avec ${mode === 'carte' ? 'une carte bancaire' : MOYENS[mode].nom}`}
      recap={<Recapitulatif nb={nb} sous={sous} zone={zoneChoisie} />} recapMobile={etape === 2}>
      {direct && etape === 1 && (() => {
        const l = panier[0], p = produitLigne(l)
        return (
          <section aria-label="Votre objet" className="carte mb-3 flex items-center gap-3 p-2.5">
            <div className="h-14 w-14 flex-none overflow-hidden rounded-xl bg-[#EEF3F7]"><Visuel produit={p} couleur={l.couleur} className="h-full w-full" /></div>
            <div className="min-w-0 flex-1"><b className="block truncate text-[15px]">{p.nom}</b><span className="text-sm text-gris">{COULEURS.find((c) => c.id === l.couleur)?.nom} · {fcfa(prixLigne(l))}</span></div>
            <Compteur v={l.qte} set={majQte} />
          </section>
        )
      })()}
      {etape === 1 ? (
        <form onSubmit={valider} noValidate className="flex flex-1 flex-col">
          <div className="space-y-3 pb-3">
          {adresseConnue && !edition ? (
            <section className="carte overflow-hidden" aria-labelledby="livrer-a">
              <div className="flex items-center justify-between gap-3 border-b border-pierre/70 bg-white/60 px-5 py-3.5">
                <h2 id="livrer-a" className="flex items-center gap-2 font-sans text-base font-extrabold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-ambre"><Icone nom="camion" taille={18} /></span>Livrer à</h2>
                <button type="button" onClick={() => setEdition(true)} className="text-sm font-bold text-olive underline">Modifier</button>
              </div>
              <dl className="grid gap-x-6 gap-y-3 p-5 text-[15px] sm:grid-cols-2">
                <div><dt className="text-xs font-bold uppercase tracking-wider text-gris">Destinataire</dt><dd className="font-bold">{f.nom}</dd></div>
                <div><dt className="text-xs font-bold uppercase tracking-wider text-gris">Téléphone</dt><dd className="font-bold">+221 {f.tel}</dd></div>
                <div><dt className="text-xs font-bold uppercase tracking-wider text-gris">Zone</dt><dd className="font-bold">{zoneChoisie.nom.split(' (')[0]} · {zoneChoisie.frais ? fcfa(zoneChoisie.frais) : 'Gratuit'}</dd></div>
                <div><dt className="text-xs font-bold uppercase tracking-wider text-gris">{zone === 'atelier' ? 'Retrait' : 'Adresse et repère'}</dt><dd className="font-bold">{zone === 'atelier' ? 'À l’atelier, Yeumbeul (Dakar)' : f.adresse}</dd></div>
              </dl>
              <p className="flex items-center gap-2 border-t border-pierre/70 px-5 py-3 text-sm text-gris"><Icone nom="ok" taille={16} className="text-valide" /> Adresse reprise de votre inscription.</p>
            </section>
          ) : (
            <>
              <fieldset className="min-w-0">
                <legend className="sr-only">Zone de livraison</legend>
                <div className="grid gap-2">{ZONES.map((z) => (
                  <label key={z.id} className={`${choix(zone === z.id)} min-h-[48px] !py-1.5`}>
                    <input type="radio" name="zone" value={z.id} checked={zone === z.id} onChange={() => setZone(z.id)} className="h-5 w-5 flex-none accent-encre" />
                    <span className="min-w-0 flex-1"><b className="block text-[15px] leading-tight">{z.nom.split(' (')[0]}</b>{z.nom.includes('(') && <span className="block truncate text-xs text-gris">{z.nom.split(' (')[1].replace(')', '')}</span>}</span>
                    <b className="whitespace-nowrap text-sm">{z.frais ? fcfa(z.frais) : 'Gratuit'}</b>
                  </label>))}</div>
              </fieldset>
              <fieldset className="min-w-0">
                <legend className="mb-2 font-titre text-lg font-extrabold md:text-xl">{zone === 'atelier' ? 'Vos coordonnées' : 'Où pouvons-nous vous livrer ?'}</legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                {[['nom', 'Nom complet', 'Awa Diop', 'text', 'name'], ['tel', 'Téléphone (pour le suivi)', '77 123 45 67', 'tel', 'tel'], ['adresse', zone === 'atelier' ? 'Remarque (facultatif)' : 'Adresse ou repères', 'Mermoz, près de la pharmacie', 'text', 'street-address']].map(([k, t, ph, type, ac]) => (
                  <div key={k} className={k === 'adresse' ? 'sm:col-span-2' : ''}><label htmlFor={k} className="mb-0.5 block text-[13px] font-bold">{t}</label>
                    <div className="flex items-center gap-2">{k === 'tel' && <span className="grid h-[46px] place-items-center rounded-xl border border-[#C3CFDA] bg-pierre px-3 font-bold">+221</span>}
                      <input id={k} type={type} autoComplete={ac} inputMode={k === 'tel' ? 'numeric' : undefined} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder={ph} aria-invalid={!!err[k]} aria-describedby={err[k] ? `${k}-err` : undefined} className={`champ ${err[k] ? '!border-alerte' : ''}`} /></div>
                    {err[k] && <p id={`${k}-err`} className="mt-1 flex items-center gap-1 text-sm font-semibold text-alerte"><Icone nom="croix" taille={16} className="flex-none" /> {err[k]}</p>}
                  </div>
                ))}
                </div>
                {utilisateur && <label className="mt-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={garder} onChange={(e) => setGarder(e.target.checked)} className="h-5 w-5 accent-encre" /> Enregistrer cette adresse dans mon profil</label>}
              </fieldset>
            </>
          )}
          <fieldset className="min-w-0">
            <legend className="sr-only">Recevoir mon lien de suivi par</legend>
            <div className="flex flex-wrap items-center gap-x-4"><span className="text-[13px] font-bold" aria-hidden="true">Lien de suivi par</span>{[['whatsapp', 'WhatsApp'], ['sms', 'SMS']].map(([v, t]) => (
              <label key={v} className="flex min-h-[44px] cursor-pointer items-center gap-2 text-[15px] font-semibold">
                <input type="radio" name="canal" value={v} checked={canal === v} onChange={() => setCanal(v)} className="h-5 w-5 flex-none accent-encre" />{t}
              </label>))}</div>
          </fieldset>
          {!utilisateur && <p className="flex flex-wrap gap-x-4 text-sm text-gris"><span>Déjà client ? <button type="button" onClick={() => setModaleCompte({})} className="min-h-[32px] font-bold text-olive underline">Se connecter</button></span>{!f.nom && !f.tel && <button type="button" onClick={() => { setF({ nom: 'Awa Diop', tel: '77 123 45 67', adresse: 'Mermoz, près de la pharmacie' }); setZone('dk1'); setErr({}) }} className="min-h-[32px] font-bold text-olive underline">Démo : remplir avec un client fictif</button>}</p>}
          </div>
          <div className="barre-achat space-y-2.5">
          {sous < MINIMUM_COMMANDE && <p role="status" className="rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm"><b>Minimum de commande : {fcfa(MINIMUM_COMMANDE)}</b> (hors livraison). {direct ? <button type="button" onClick={() => majQte(panier[0].qte + 1)} className="font-bold underline">Ajouter un exemplaire</button> : <a href="#/panier" className="font-bold underline">Compléter le panier</a>}</p>}
          <button type="submit" disabled={sous < MINIMUM_COMMANDE} className="btn-primaire w-full text-base">Continuer vers le paiement <Icone nom="fleche" /></button>
          </div>
        </form>
      ) : etape === 3 ? (
        <AttentePaiement mode={mode} acompte={acompte} tel={f.tel} encours={encours} reussi={reussi} confirmer={confirmerPaiement} changer={() => { setEtape(2); setEncours(false) }} />
      ) : (
        <>
          <div className="space-y-3 pb-4">
          {echec && (
            <div role="alert" className="rounded-2xl border-2 border-alerte bg-[#FBEBEB] p-4">
              <p className="font-extrabold text-alerte">Le paiement n'a pas abouti.</p>
              <p className="mt-1 text-sm">Votre commande est gardée. Réessayez ou choisissez un autre moyen de paiement.</p>
              <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={payer} className="btn-noir !min-h-[40px] text-sm">Réessayer</button><button type="button" onClick={() => { setMode(mode === 'wave' ? 'om' : 'wave'); setEchec(false) }} className="btn-contour !min-h-[40px] text-sm">Payer avec {mode === 'wave' ? 'Orange Money' : 'Wave'}</button></div>
            </div>
          )}
          <fieldset><legend className="sr-only">Payer l'acompte avec</legend>
            <div className="grid gap-2">
              {Object.entries(MOYENS).map(([v, m]) => (
                <label key={v} className={`${choix(mode === v)} min-h-[60px] ${mode === v ? '!border-ambre !bg-citron' : ''}`}>
                  <input type="radio" name="mode" checked={mode === v} onChange={() => setMode(v)} className="h-5 w-5 flex-none accent-encre" />
                  <LogoPaiement id={v} taille="h-9 w-9" />
                  <span className="min-w-0"><b className="block text-[15px] leading-tight">{`Payer avec ${v === 'carte' ? 'une carte bancaire' : m.nom}`}</b><span className="block truncate text-xs text-gris">{m.detail}</span></span>
                </label>))}
            </div>
          </fieldset>
          <p className="text-center text-[13px] text-gris">{zone === 'atelier' ? 'Solde au retrait : espèces, Wave ou Orange Money.' : 'Solde à la livraison : espèces, Wave ou Orange Money.'} <span>Sans acompte, rappel WhatsApp à 12 h et annulation à 24 h.</span></p>
          <label className="flex min-h-[32px] items-center justify-center gap-2 text-xs text-gris"><input type="checkbox" checked={simulerEchec} onChange={(e) => setSimulerEchec(e.target.checked)} className="accent-encre" /> Démo : simuler un échec</label>
          </div>
          <div className="barre-achat"><button type="button" onClick={payer} className="btn-primaire w-full text-base">{`Payer l’acompte (${fcfa(acompte)})`} <Icone nom="ok" taille={20} /></button></div>
        </>
      )}
    </PageAchat>
  )
}

/* Carte bancaire : saisie et contrôle du numéro, de l'expiration et du CVV.
   Prototype : rien n'est envoyé ni enregistré, les valeurs restent dans ce composant. */
const chiffres = (v) => v.replace(/\D/g, '')
export const formaterNumeroCarte = (v) => chiffres(v).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
export const formaterExpiration = (v, avant = '') => {
  let d = chiffres(v).slice(0, 4)
  if (d.length === 1 && +d > 1) d = '0' + d // « 5 » devient « 05 »
  // Effacement du « / » : on retire aussi le chiffre qui le précède
  if (avant.endsWith('/') && v.length < avant.length) return d.slice(0, 1)
  return d.length >= 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}
const luhn = (n) => [...n].reverse().reduce((s, c, i) => { let x = +c; if (i % 2) { x *= 2; if (x > 9) x -= 9 } return s + x }, 0) % 10 === 0
export const reseauCarte = (n) => (/^4/.test(n) ? 'Visa' : /^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(n) ? 'Mastercard' : '')
export function erreursCarte({ titulaire = '', numero, expiration, cvv }, maintenant = new Date()) {
  const e = {}
  const t = titulaire.trim()
  if (!t) e.titulaire = 'Saisissez le prénom et le nom du titulaire, comme sur la carte.'
  else if (t.split(/\s+/).length < 2) e.titulaire = 'Indiquez le prénom et le nom du titulaire.'
  else if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' .-]+$/.test(t)) e.titulaire = 'Le nom ne doit contenir que des lettres, espaces, tirets ou apostrophes.'
  const n = chiffres(numero)
  if (!n) e.numero = 'Saisissez le numéro de votre carte.'
  else if (n.length < 16) e.numero = 'Le numéro doit contenir 16 chiffres.'
  else if (!luhn(n)) e.numero = 'Ce numéro de carte n’est pas valide. Vérifiez les chiffres.'
  const m = expiration.match(/^(\d{2})\/(\d{2})$/)
  if (!expiration) e.expiration = 'Indiquez la date d’expiration.'
  else if (!m) e.expiration = 'Format attendu : MM/AA, par exemple 08/28.'
  else if (+m[1] < 1 || +m[1] > 12) e.expiration = 'Le mois doit être compris entre 01 et 12.'
  else if (2000 + +m[2] < maintenant.getFullYear() || (2000 + +m[2] === maintenant.getFullYear() && +m[1] < maintenant.getMonth() + 1)) e.expiration = 'Cette carte est expirée.'
  const c = chiffres(cvv)
  if (!c) e.cvv = 'Saisissez le code de sécurité (CVV).'
  else if (c.length !== 3) e.cvv = 'Le CVV contient 3 chiffres, au dos de la carte.'
  return e
}

function FormulaireCarte({ acompte, encours, confirmer }) {
  const [v, setV] = useState({ titulaire: '', numero: '', expiration: '', cvv: '' })
  const [vu, setVu] = useState({}) // champs quittés au moins une fois
  const [tente, setTente] = useState(false)
  const toutes = erreursCarte(v)
  const err = Object.fromEntries(Object.entries(toutes).filter(([k]) => tente || vu[k]))
  const reseau = reseauCarte(chiffres(v.numero))
  const refs = { titulaire: useRef(null), numero: useRef(null), expiration: useRef(null), cvv: useRef(null) }
  const envoyer = (e) => {
    e.preventDefault(); setTente(true)
    const premier = ['titulaire', 'numero', 'expiration', 'cvv'].find((k) => toutes[k])
    if (premier) { refs[premier].current?.focus(); return }
    confirmer()
  }
  const champ = (k, label, props, suffixe) => (
    <div className={k === 'numero' || k === 'titulaire' ? 'col-span-2' : ''}>
      <label htmlFor={`carte-${k}`} className="etiquette">{label}</label>
      <div className="relative">
        <input ref={refs[k]} id={`carte-${k}`} name={`carte-${k}`} inputMode={k === 'titulaire' ? 'text' : 'numeric'} value={v[k]} onBlur={() => setVu((x) => ({ ...x, [k]: true }))} aria-invalid={!!err[k]} aria-describedby={err[k] ? `carte-${k}-err` : undefined} disabled={encours} className={`champ font-bold ${k === 'titulaire' ? 'uppercase' : 'tracking-wider'} ${suffixe ? 'pr-28' : ''} ${err[k] ? '!border-alerte' : ''}`} {...props} />
        {suffixe}
      </div>
      {err[k] && <p id={`carte-${k}-err`} className="mt-1.5 flex items-start gap-1 text-sm font-semibold text-alerte"><Icone nom="croix" taille={16} className="mt-0.5 flex-none" /> {err[k]}</p>}
    </div>
  )
  return (
    <form onSubmit={envoyer} noValidate className="space-y-5">
      <div className="carte overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 text-white" style={{ background: MOYENS.carte.couleur }}>
          <LogoPaiement id="carte" taille="h-12 w-12" />
          <div><p className="text-xs font-bold uppercase tracking-wider opacity-90">Acompte · {fcfa(acompte)}</p><p className="font-titre text-xl font-extrabold">Payer par carte bancaire</p></div>
        </div>
        <fieldset className="grid grid-cols-2 gap-4 p-5">
          <legend className="sr-only">Informations de la carte</legend>
          {champ('titulaire', 'Prénom et nom du titulaire', { type: 'text', autoComplete: 'cc-name', autoCapitalize: 'characters', placeholder: 'MOUSSA DIOP', maxLength: 26, onChange: (e) => setV({ ...v, titulaire: e.target.value.toUpperCase() }) })}
          {champ('numero', 'Numéro de carte', { type: 'text', autoComplete: 'cc-number', placeholder: '1234 5678 9012 3456', maxLength: 19, onChange: (e) => setV({ ...v, numero: formaterNumeroCarte(e.target.value) }) },
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-extrabold uppercase tracking-wider text-gris" aria-live="polite">{reseau}</span>)}
          {champ('expiration', 'Expiration (MM/AA)', { type: 'text', autoComplete: 'cc-exp', placeholder: 'MM/AA', maxLength: 5, onChange: (e) => setV({ ...v, expiration: formaterExpiration(e.target.value, v.expiration) }) })}
          {champ('cvv', 'CVV', { type: 'password', autoComplete: 'cc-csc', placeholder: '123', maxLength: 3, onChange: (e) => setV({ ...v, cvv: chiffres(e.target.value).slice(0, 3) }) })}
          <p className="col-span-2 -mt-1 text-xs text-gris">Le CVV correspond aux 3 chiffres au dos de votre carte. Visa et Mastercard acceptées.</p>
        </fieldset>
        <p className="flex items-center gap-2 border-t border-pierre px-5 py-3 text-sm text-gris"><Icone nom="bouclier" taille={16} /> Une confirmation 3-D Secure de votre banque pourra être demandée.</p>
      </div>
      <p role="note" className="rounded-xl border-2 border-ambre bg-[#FFF6E5] p-3 text-sm"><b className="uppercase tracking-wider">Paiement par carte non activé</b> · Prototype : aucun débit n’est effectué. Les numéros saisis servent seulement à tester le formulaire, ils ne sont ni envoyés ni enregistrés. Carte de test : 4242 4242 4242 4242.</p>
      <div className="barre-achat !mt-0"><button type="submit" disabled={encours} className="btn-primaire w-full text-base">{encours ? 'Vérification du paiement…' : `Payer ${fcfa(acompte)} par carte (simulation)`}</button></div>
    </form>
  )
}

/* Paiement en attente : validation sur le téléphone, puis réussite */
function AttentePaiement({ mode, acompte, tel, encours, reussi, confirmer, changer }) {
  const wave = mode === 'wave', carte = mode === 'carte'
  const couleur = MOYENS[mode].couleur
  if (reussi) return (
    <div role="status" className="givre rounded-[2rem] p-8 text-center">
      <span className="apparait-doux mx-auto grid h-20 w-20 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={40} /></span>
      <p className="mt-4 text-2xl font-extrabold">Acompte de {fcfa(acompte)} reçu</p>
      <p className="mt-1 text-gris">Paiement {MOYENS[mode].nom} confirmé. Préparation de votre reçu…</p>
    </div>
  )
  if (carte) return (
    <div className="space-y-3">
      <FormulaireCarte acompte={acompte} encours={encours} confirmer={confirmer} />
      <button type="button" onClick={changer} disabled={encours} className="btn-contour w-full">Changer de moyen de paiement</button>
    </div>
  )
  const etapes = carte
    ? ['Vous êtes redirigé vers la page de paiement sécurisée de la banque.', `Saisissez votre carte pour ${fcfa(acompte)} : Jeemko Lab ne voit jamais vos numéros.`, 'Confirmez avec le code reçu de votre banque (3-D Secure).']
    : wave
    ? ['Ouvrez l’application Wave sur votre téléphone.', `Une demande de ${fcfa(acompte)} de « Jeemko Lab » vous attend.`, 'Validez avec votre code secret Wave.']
    : ['Composez #144# ou ouvrez l’application Orange Money.', `Choisissez « Paiement marchand » puis confirmez ${fcfa(acompte)}.`, 'Validez avec votre code secret Orange Money.']
  return (
    <div className="space-y-3">
      <div className="carte overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 text-white" style={{ background: couleur }}>
          <LogoPaiement id={mode} taille="h-12 w-12" />
          <div><p className="text-xs font-bold uppercase tracking-wider opacity-90">En attente · {MOYENS[mode].nom}</p><p className="font-titre text-xl font-extrabold">{carte ? 'Paiement sécurisé par carte' : 'Validez sur votre téléphone'}</p></div>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
          <ol className="space-y-3">{etapes.map((t, i) => (<li key={t} className="flex gap-3 text-[15px]"><span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-citron text-sm font-extrabold">{i + 1}</span><span>{t}</span></li>))}</ol>
          <div className="mx-auto hidden h-36 w-44 sm:grid place-items-center rounded-3xl border-2 border-dashed p-3 text-center" style={{ borderColor: couleur }}>
            <div><p className="text-xs font-semibold text-gris">Montant</p><p className="font-titre text-2xl font-extrabold">{fcfa(acompte)}</p><p className="mt-1 text-xs text-gris">{carte ? '3-D Secure' : `+221 ${tel || '•• ••• •• ••'}`}</p></div>
          </div>
        </div>
        <p className="flex items-center gap-2 border-t border-pierre px-5 py-3 text-sm text-gris"><span className="h-2.5 w-2.5 animate-pulse rounded-full" style={{ background: couleur }} aria-hidden="true" /> Demande envoyée. Elle reste valable 10 minutes.</p>
      </div>
      <button type="button" onClick={changer} disabled={encours} className="btn-contour w-full">Changer de moyen de paiement</button>
      <p className="rounded-xl border border-pierre bg-white/60 p-3 text-xs text-gris"><b className="uppercase tracking-wider">Simulation</b> · Prototype : aucun paiement réel, aucun service Wave, Orange Money ou bancaire connecté, aucune donnée de carte demandée.</p>
      <div className="barre-achat !mt-0"><button type="button" onClick={confirmer} disabled={encours} className="btn-primaire w-full text-base">{encours ? 'Vérification du paiement…' : carte ? 'Simuler la validation 3-D Secure' : 'J’ai validé le paiement'}</button></div>
    </div>
  )
}

export function Confirmation() {
  const { route, commandes, utilisateur, setModaleCompte } = useApp()
  const c = commandes.find((x) => x.code === route.id)
  if (!c) return <Conteneur className="py-10"><p>Commande introuvable. <a href="#/suivi" className="font-bold underline">Suivre une commande</a></p></Conteneur>
  const retrait = estRetrait(c)
  return (
    <Conteneur className="max-w-xl py-10 text-center">
      <div className="text-left"><TimelineCommande etape={3} /></div>
      <span className="coche-pop mx-auto grid h-20 w-20 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={40} /></span>
      <h1 className="mt-5 text-4xl font-extrabold">Commande reçue !</h1>
      <p className="mt-2 text-lg text-gris">Acompte de {fcfa(c.acompte)} reçu par {c.paiement}. Nous lançons la fabrication.</p>
      <div className="carte mt-6 overflow-hidden text-left">
        <div className="flex items-center gap-4 p-5">
          <QrSuivi code={c.code} taille={96} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-gris">Votre reçu</p>
            <p className="font-titre text-2xl font-extrabold leading-tight">Commande {c.code}</p>
            <p className="text-sm text-gris">{c.lignes.length} objet{c.lignes.length > 1 ? 's' : ''} · total {fcfa(c.total)}</p>
          </div>
        </div>
        <dl className="space-y-1.5 border-t border-pierre/70 px-5 py-4 text-[15px]">
          <div className="flex justify-between"><dt>Acompte payé</dt><dd className="font-bold text-valide">{fcfa(c.acompte)}</dd></div>
          <div className="flex justify-between"><dt>{retrait ? 'Retrait' : 'Livraison'}</dt><dd className="font-bold">{retrait ? 'Atelier, Yeumbeul' : c.zone.split(' (')[0]}</dd></div>
          <div className="flex justify-between"><dt>{retrait ? 'Reste à payer au retrait' : 'Solde à la livraison'}</dt><dd className="font-bold">{fcfa(c.total - c.acompte)}</dd></div>
        </dl>
        <div className="space-y-3 bg-creme p-5">
          <BoutonRecu commande={c} className="btn-primaire w-full text-base" />
          <p className="text-sm text-gris">{retrait ? 'Pour récupérer votre commande à l’atelier, montrez le QR code du reçu (sur le téléphone ou imprimé).' : 'À la livraison, montrez le QR code du reçu au livreur.'} Rien à retenir.</p>
        </div>
      </div>
      <div className="mt-4"><LienSuivi commande={c} /></div>
      {utilisateur ? (
        <p className="mt-6 text-sm text-gris">Retrouvez toutes vos commandes dans <a href="#/profil" className="font-bold text-olive underline">votre profil</a>.</p>
      ) : (
        <section className="carte mt-6 flex flex-col items-center gap-3 p-5 text-left sm:flex-row sm:gap-4" aria-labelledby="compte-apres">
          <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-ambre text-[#0E1621]"><Icone nom="profil" /></span>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h2 id="compte-apres" className="font-extrabold">Créer un compte ? C’est facultatif.</h2>
            <p className="text-sm text-gris">Retrouvez cette commande, vos favoris et vos adresses à la prochaine visite.</p>
          </div>
          <button type="button" onClick={() => { const [prenom, ...nom] = c.nom.split(' '); setModaleCompte({ initial: { prenom, nom: nom.join(' '), tel: c.tel, quartier: c.adresse || '', zone: ZONES.find((z) => z.nom.startsWith(c.zone))?.id || 'dk1' } }) }} className="btn-contour flex-none !min-h-[44px] text-sm">Créer mon compte</button>
        </section>
      )}
    </Conteneur>
  )
}

/* ---------- Entreprises et écoles : lot et sur mesure ---------- */
export function Pro() {
  const { devis, setDevis, signaler, retenirTel } = useApp()
  const [type, setType] = useState('lot')
  const [f, setF] = useState({ orga: '', contact: '', tel: '', quantite: '20', objet: 'Support de téléphone', usage: '', dimensions: '', delai: '2 semaines' })
  const [envoye, setEnvoye] = useState(null)
  const [err, setErr] = useState('')
  const envoyer = (e) => {
    e.preventDefault()
    if (!f.orga || !f.contact || f.tel.replace(/\D/g, '').length < 9) { setErr('Renseignez l’organisation, le contact et un téléphone valide.'); return }
    const code = `DEV-${String(devis.length + 1).padStart(3, '0')}`
    setDevis((d) => [{ code, type, ...f, date: new Date().toISOString(), statut: 'Reçue' }, ...d]); setEnvoye(code); setErr('')
    signaler({ pour: 'atelier', type: 'devis', titre: type === 'lot' ? 'Nouvelle demande de devis' : 'Nouvelle demande sur mesure', texte: `${code} · ${f.orga} · ${type === 'lot' ? `${f.quantite} × ${f.objet}` : f.usage || f.contact}`, lien: 'admin/devis' },
      { pour: 'client', tel: f.tel, type: 'devis', titre: 'Demande de devis reçue', texte: `${code} : réponse sous 24 h.` })
    retenirTel(f.tel)
  }
  if (envoye) return (
    <Conteneur className="max-w-xl py-12 text-center">
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={40} /></span>
      <h1 className="mt-5 text-4xl font-extrabold">Demande envoyée</h1>
      <p className="mt-2 text-lg text-gris">Référence <b className="text-encre">{envoye}</b>. Vous recevez votre devis sous 24 h par WhatsApp ou e-mail. Un acompte de 50 % lance la fabrication.</p>
      <a href="#/" className="btn-primaire mt-6">Retour à l'accueil</a>
    </Conteneur>
  )
  const champ = (k, t, props = {}) => (<div><label htmlFor={k} className="etiquette">{t}</label><input id={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="champ" {...props} /></div>)
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Entreprises, écoles, événements" titre="Commande en lot ou sur mesure">Devis sous 24 h, interlocuteur dédié, facture. Acompte de 50 % à la validation du devis.</TitrePage>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <form onSubmit={envoyer} className="carte space-y-5 p-5 md:p-7">
          <fieldset><legend className="etiquette">Votre besoin</legend><div className="flex flex-wrap gap-2">{[['lot', 'Commande en lot'], ['mesure', 'Objet sur mesure'], ['education', 'Support pédagogique']].map(([v, t]) => (<button key={v} type="button" aria-pressed={type === v} onClick={() => setType(v)} className={`puce ${type === v ? 'puce-on' : ''}`}>{t}</button>))}</div></fieldset>
          <div className="grid gap-4 sm:grid-cols-2">{champ('orga', 'Organisation', { placeholder: 'Start-up, école, crèche…' })}{champ('contact', 'Nom du contact', { autoComplete: 'name' })}{champ('tel', 'Téléphone', { type: 'tel', placeholder: '77 123 45 67' })}{champ('quantite', 'Quantité', { inputMode: 'numeric' })}</div>
          {type === 'lot' ? champ('objet', 'Objet souhaité', { placeholder: 'Support de téléphone, porte-clés…' }) : champ('usage', 'Usage et description', { placeholder: 'À quoi servira l’objet ? Pour qui ?' })}
          <div className="grid gap-4 sm:grid-cols-2">{champ('dimensions', 'Dimensions (si connues)', { placeholder: 'Ex. 10 × 6 cm' })}{champ('delai', 'Délai souhaité')}</div>
          <div><span className="etiquette">Logo, liste de noms ou référence visuelle</span><label className="btn-contour w-full cursor-pointer"><Icone nom="envoi" /> Joindre un fichier (PNG, JPG, SVG, STL, liste)<input type="file" className="sr-only" /></label></div>
          {type === 'education' && <p className="rounded-xl bg-citron p-3 text-sm">Objets pour enfants : sans petites pièces détachables, bords arrondis, finitions vérifiées avant livraison.</p>}
          {err && <p role="alert" className="font-semibold text-alerte">{err}</p>}
          <button type="submit" className="btn-primaire w-full text-base">Envoyer ma demande de devis</button>
        </form>
        <aside className="space-y-3">
          {[['portefeuille', 'Prix dégressifs', 'Plus la série est grande, plus le prix unitaire baisse.'], ['bouclier', 'Qualité contrôlée', 'Chaque pièce est vérifiée avant livraison.'], ['fichier', 'Devis et facture', 'Document clair pour votre comptabilité.'], ['ecole', 'Déjà en classe', 'Chiffres, lettres, formes et Braille déjà imprimés pour des écoles.']].map(([i, t, d]) => (
            <div key={t} className="carte flex gap-3 p-4"><span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-citron"><Icone nom={i} /></span><div><b>{t}</b><p className="text-sm text-gris">{d}</p></div></div>
          ))}
        </aside>
      </div>
    </Conteneur>
  )
}

