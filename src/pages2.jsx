import { produitDe } from './packs.js'
import { useEffect, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { PRODUITS, COULEURS, ZONES, zoneValide, MINIMUM_COMMANDE, PAIEMENT, partAcompte, calculAcompte, fcfa, prixUnitaire, cheminDevis } from './data.js'
import { BoutonRecu, QrSuivi, LienSuivi, Montants, estRetrait } from './suivi.jsx'
import { DessinCommande } from './fil.jsx'
import { Icone, IconeWhatsApp, Visuel, TitrePage, Conteneur, Pastille, TimelineCommande } from './ui.jsx'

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

// Options choisies, écrites de la même façon au panier et au récapitulatif
const optionsLigne = (l, p) => [COULEURS.find((c) => c.id === l.couleur)?.nom, !p.prixFixe && p.tailles !== false && l.taille && !l.stl ? `taille ${l.taille}` : '', l.texte ? `« ${l.texte} » ${l.relief === 'grave' ? 'gravé' : 'en relief'}` : '', l.logo ? 'logo' : ''].filter(Boolean).join(' · ')
// Couleur devenue indisponible depuis l'ajout au panier : à changer avant de commander
const couleurEpuisee = (l) => !l.pack && COULEURS.find((c) => c.id === l.couleur)?.rupture

/* Moyens de paiement de l'acompte, avec leur logo */
export const MOYENS = {
  wave: { nom: 'Wave', logo: 'paiement/wave.png', couleur: '#1DC8F2', detail: 'Validation dans l’application' },
  om: { nom: 'Orange Money', logo: 'paiement/orange-money.png', couleur: '#FF6600', detail: '#144# ou application' },
}
// Seuls les moyens activés par l'atelier sont proposés
const moyensActifs = () => Object.keys(MOYENS).filter((id) => PAIEMENT[id])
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
      <TitrePage surtitre="Votre création" titre="Votre panier est vide">Ajoutez un objet du catalogue ou créez le vôtre dans le Studio 3D.</TitrePage>
      {supprime && <p role="status" className="carte mb-4 flex flex-wrap items-center justify-between gap-3 p-4 text-[15px]"><span><b>{supprime}</b> a été retiré de votre panier.</span><button type="button" onClick={() => setSupprime(null)} className="text-sm font-bold text-gris underline">Masquer</button></p>}
      <div className="givre overflow-hidden rounded-[2rem] p-8 text-center md:p-12">
        <div className="mx-auto flex w-fit -space-x-6">{['pc-prenoms-3d', 'support-vague', 'vase-spirale'].map((f, k) => (<img key={f} src={`photos/${f}.jpg`} alt="" className={`h-24 w-24 rounded-3xl border-4 border-white object-cover shadow-verre md:h-28 md:w-28 ${k === 1 ? '-translate-y-3' : ''}`} />))}</div>
        <div className="mt-6 flex flex-wrap justify-center gap-2"><a href="#/catalogue" className="btn-primaire">Voir le catalogue</a><a href="#/studio/support-tel" className="btn-contour">Ouvrir le Studio 3D</a></div>
      </div>
    </Conteneur>
  )
  const nb = panier.reduce((n, l) => n + l.qte, 0)
  return (
    <PageAchat etape={0} titre="Vérifiez votre panier" retour="#/catalogue" recap={<Recapitulatif nb={nb} sous={sous} />}>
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
                <p className="text-[13px] text-gris">{optionsLigne(l, p)}</p>
                {couleurEpuisee(l) && (
                  <div className="my-1 rounded-xl border border-alerte bg-[#FBEBEB] p-2.5 text-sm"><p className="font-bold text-alerte">{`${COULEURS.find((c) => c.id === l.couleur).nom} n’est plus disponible. Choisissez une autre couleur :`}</p>
                    <div className="mt-2 flex flex-wrap gap-2">{COULEURS.filter((c) => !c.rupture).map((c) => <button key={c.id} type="button" onClick={() => setPanier((x) => x.map((y) => (y.cle === l.cle ? { ...y, couleur: c.id } : y)))} aria-label={c.nom} title={c.nom} className="h-9 w-9 rounded-full border border-black/20" style={{ background: c.hex }} />)}</div></div>
                )}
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
        <button type="button" onClick={() => aller('commande')} disabled={sous < MINIMUM_COMMANDE || panier.some(couleurEpuisee)} className="btn-primaire w-full text-base">Continuer vers la livraison <Icone nom="fleche" /></button>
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
function Recapitulatif({ nb, sous, zone, lignes = [] }) {
  const total = sous + (zone?.frais || 0), acompte = calculAcompte(total)
  const retrait = zone?.id === 'atelier'
  return (
    <section aria-labelledby="recap" className="nuit rounded-2xl p-4 text-[15px] text-creme md:p-5">
      <h2 id="recap" className="mb-2 font-sans text-[15px] font-extrabold">Récapitulatif de la commande</h2>
      {lignes.length > 0 && (
        <ul className="mb-3 space-y-2 border-b border-white/15 pb-3 text-sm">{lignes.map((l) => { const p = produitLigne(l); return (
          <li key={l.cle} className="flex justify-between gap-3"><span className="min-w-0"><b className="block">{`${l.qte} × ${l.stl ? `Fichier ${l.stl.nom}` : p.nom}`}</b><span className="block text-[#C3CEDA]">{optionsLigne(l, p)}</span></span><span className="whitespace-nowrap">{fcfa(prixLigne(l))}</span></li>) })}</ul>
      )}
      <dl className="space-y-1.5">
        <div className="flex justify-between gap-3 text-[#C3CEDA]"><dt>{`Articles (${nb})`}</dt><dd className="whitespace-nowrap">{fcfa(sous)}</dd></div>
        <div className="flex justify-between gap-3 text-[#C3CEDA]"><dt>{retrait ? 'Retrait' : 'Livraison'}</dt><dd className="text-right">{!zone ? 'à l’étape suivante' : zone.frais ? fcfa(zone.frais) : 'Gratuit'}</dd></div>
        {zone ? (
          <>
            <div className="flex justify-between gap-3 border-t border-white/15 pt-2 font-bold"><dt>Total</dt><dd className="whitespace-nowrap">{fcfa(total)}</dd></div>
            <div className="flex items-baseline justify-between gap-3 text-lg font-extrabold"><dt>{`Acompte à payer (${partAcompte()} %)`}</dt><dd className="whitespace-nowrap text-ambre">{fcfa(acompte)}</dd></div>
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
  if (!/^(7[05678])\d{7}$/.test(f.tel.replace(/\D/g, '').replace(/^221/, ''))) x.tel = f.tel.replace(/\D/g, '').replace(/^221/, '').length < 9 ? 'Numéro incomplet : 9 chiffres après +221.' : 'Numéro sénégalais à 9 chiffres, par exemple 77 123 45 67.'
  if (zone !== 'atelier' && f.adresse.trim().length < 4) x.adresse = 'Indiquez une adresse ou un repère.'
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
  const [mode, setMode] = useState(moyensActifs().includes(utilisateur?.paiement) ? utilisateur.paiement : moyensActifs()[0] || 'wave')
  const [echec, setEchec] = useState('') // '', 'refus' (paiement non abouti) ou 'delai' (24 h dépassées)
  const [simuler, setSimuler] = useState('')
  const [encours, setEncours] = useState(false)
  const [reussi, setReussi] = useState(false)
  const sous = panier.reduce((s, l) => s + prixLigne(l), 0)
  const zoneChoisie = ZONES.find((z) => z.id === zone) || ZONES[0]
  const fraisZ = zoneChoisie.frais
  const total = sous + fraisZ
  const acompte = calculAcompte(total)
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
  const payer = () => { setEchec(''); setReussi(false); setEtape(3) }
  const confirmerPaiement = () => {
    setEncours(true); setEchec('')
    setTimeout(() => {
      setEncours(false)
      if (simuler) { setEchec(simuler); setSimuler(''); setEtape(2); return }
      setReussi(true)
      setTimeout(() => finaliser(), 1400)
    }, 1300)
  }
  const finaliser = () => {
    const max = Math.max(1041, ...commandes.map((c) => +c.code.split('-')[1]))
    const code = `JKL-${max + 1}`, maintenant = new Date().toISOString()
    const lignes = panier.map((l) => { const p = produitLigne(l); return { nom: (l.stl ? `Fichier ${l.stl.nom}` : p.nom) + (l.texte ? ` « ${l.texte} »` : ''), couleur: COULEURS.find((c) => c.id === l.couleur)?.nom, qte: l.qte, prix: prixLigne(l) / l.qte, ...(l.stl ? { fichier: l.stl.nom } : l.logo && !l.motif ? { fichier: l.logoNom || 'Logo du client', ...(/^data:/.test(l.logo) && l.logo.length < 400000 ? { apercu: l.logo } : {}) } : {}), details: l.pack ? detailPack(l) : [l.police, l.relief, l.taille, l.motif && `motif ${l.motif}`].filter(Boolean).join(' · '), delai: l.stl ? '72 h' : p.delai, g: l.stl ? l.stl.g : p.g, h: l.stl ? l.stl.h : p.h, ...(l.pack ? { pack: l.pack.id } : {}) } })
    setCommandes((c) => [{ code, nom: f.nom, tel: f.tel.replace(/\D/g, '').replace(/^221/, ''), adresse: zone === 'atelier' ? '' : f.adresse, lignes, total, acompte, zone: ZONES.find((z) => z.id === zone).nom, paiement: MOYENS[mode].nom, canal, statut: 0, etatPaiement: 'a-verifier', journal: [{ date: maintenant, par: 'client', quoi: `Acompte de ${fcfa(acompte)} envoyé par ${MOYENS[mode].nom}` }], historique: [{ statut: 0, date: maintenant }], date: maintenant }, ...c])
    try { localStorage.setItem('jeemko.canal', canal) } catch { /* rien */ }
    const nom = f.nom.trim(), moyen = MOYENS[mode].nom
    signaler(
      { pour: 'client', tel: f.tel, type: 'commande', titre: 'Commande reçue', texte: `${code} : l’atelier vérifie votre acompte de ${fcfa(acompte)}.`, code },
      { pour: 'atelier', type: 'paiement', titre: 'Acompte à vérifier', texte: `${fcfa(acompte)} via ${moyen} · ${code}`, lien: `admin/commandes?code=${code}` },
      { pour: 'atelier', type: 'commande', titre: lignes.some((l) => /^Fichier /.test(l.nom)) ? 'Fichier client à vérifier' : 'Nouvelle commande', texte: `${code} · ${nom} · ${fcfa(total)}`, lien: `admin/commandes?code=${code}` },
    )
    retenirTel(f.tel)
    brouillon = null
    if (direct) setAchatDirect(null)
    else setPanier([])
    aller(`confirmation/${code}`)
  }
  const nb = panier.reduce((n, l) => n + l.qte, 0)
  const liens = [direct ? (panier[0].stl ? '#/studio/stl' : `#/produit/${panier[0].id}`) : '#/panier', `#/${adresseEtape(1)}`]
  const choix = (on) => `flex cursor-pointer items-center gap-3 rounded-xl border-2 px-3.5 py-2 transition ${on ? 'border-encre bg-white' : 'border-transparent bg-white shadow-[0_0_0_1px_#E1E7ED] hover:border-[#C3CFDA] dark:shadow-[0_0_0_1px_#243246]'}`
  return (
    <PageAchat etape={etape === 1 ? 1 : reussi ? 3 : 2} direct={direct} liens={etape === 3 ? [] : liens} retour={reussi || encours ? null : etape === 1 ? liens[0] : `#/${adresseEtape(etape - 1)}`}
      titre={etape === 1 ? 'Comment souhaitez-vous recevoir votre commande ?' : etape === 2 ? (echec === 'delai' ? 'Le délai de paiement est dépassé' : echec ? 'Le paiement n’a pas abouti' : 'Choisissez votre paiement') : reussi ? 'Acompte envoyé' : 'Validez le paiement sur votre téléphone'}
      recap={<Recapitulatif nb={nb} sous={sous} zone={zoneChoisie} lignes={panier} />} recapMobile={etape === 2}>
      {direct && etape === 1 && (() => {
        const l = panier[0], p = produitLigne(l)
        return (
          <section aria-label="Votre objet" className="carte mb-3 flex items-center gap-3 p-2.5">
            <div className="h-14 w-14 flex-none overflow-hidden rounded-xl bg-[#EEF3F7]"><Visuel produit={p} couleur={l.couleur} texte={l.texte} className="h-full w-full" /></div>
            <div className="min-w-0 flex-1"><b className="block truncate text-[15px]">{l.stl ? `Fichier ${l.stl.nom}` : p.nom}{l.texte ? ` « ${l.texte} »` : ''}</b><span className="text-sm text-gris">{COULEURS.find((c) => c.id === l.couleur)?.nom} · {fcfa(prixLigne(l))}</span></div>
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
                    <input type="radio" name="zone" value={z.id} checked={zone === z.id} onChange={() => { setZone(z.id); setErr({}) }} className="h-5 w-5 flex-none accent-encre" />
                    <span className="min-w-0 flex-1"><b className="block text-[15px] leading-tight">{z.nom.split(' (')[0]}</b>{z.nom.includes('(') && <span className="block truncate text-xs text-gris">{z.nom.split(' (')[1].replace(')', '')}</span>}</span>
                    <b className="whitespace-nowrap text-sm">{z.frais ? fcfa(z.frais) : 'Gratuit'}</b>
                  </label>))}</div>
              </fieldset>
              <fieldset className="min-w-0">
                <legend className="mb-2 font-titre text-lg font-extrabold md:text-xl">{zone === 'atelier' ? 'Vos coordonnées' : 'Où pouvons-nous vous livrer ?'}</legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                {[['nom', 'Nom complet', 'Awa Diop', 'text', 'name'], ['tel', 'Téléphone (pour le suivi)', '77 123 45 67', 'tel', 'tel'], ...(zone === 'atelier' ? [] : [['adresse', 'Adresse ou repères', 'Mermoz, près de la pharmacie', 'text', 'street-address']])].map(([k, t, ph, type, ac]) => (
                  <div key={k} className={k === 'adresse' ? 'sm:col-span-2' : ''}><label htmlFor={k} className="mb-0.5 block text-[13px] font-bold">{t}</label>
                    <div className="flex items-center gap-2">{k === 'tel' && <span className="grid h-[46px] place-items-center rounded-xl border border-[#C3CFDA] bg-pierre px-3 font-bold">+221</span>}
                      <input id={k} type={type} autoComplete={ac} inputMode={k === 'tel' ? 'numeric' : undefined} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); if (err[k]) setErr((x) => Object.fromEntries(Object.entries(x).filter(([y]) => y !== k))) }} placeholder={ph} aria-invalid={!!err[k]} aria-describedby={err[k] ? `${k}-err` : undefined} className={`champ ${err[k] ? '!border-alerte' : ''}`} /></div>
                    {err[k] && <p id={`${k}-err`} className="mt-1 flex items-center gap-1 text-sm font-semibold text-alerte"><Icone nom="croix" taille={16} className="flex-none" /> {err[k]}</p>}
                  </div>
                ))}
                </div>
                {utilisateur && <label className="mt-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={garder} onChange={(e) => setGarder(e.target.checked)} className="h-5 w-5 accent-encre" /> Enregistrer cette adresse dans mon profil</label>}
              </fieldset>
            </>
          )}
          <fieldset className="min-w-0">
            <legend className="mb-2 text-[13px] font-bold">Recevoir mon lien de suivi par</legend>
            <div className="grid grid-cols-2 gap-2">{[['whatsapp', 'WhatsApp'], ['sms', 'SMS']].map(([v, t]) => (
              <label key={v} className={`${choix(canal === v)} min-h-[48px]`}>
                <input type="radio" name="canal" value={v} checked={canal === v} onChange={() => setCanal(v)} className="h-5 w-5 flex-none accent-encre" />
                {v === 'sms' ? <Icone nom="bulle" taille={19} className="flex-none" /> : <span className="flex-none text-[#1FA855]"><IconeWhatsApp taille={19} /></span>}<b className="text-[15px]">{t}</b>
              </label>))}</div>
          </fieldset>
          {!utilisateur && <p className="flex flex-wrap gap-x-4 text-sm text-gris"><span>Déjà client ? <button type="button" onClick={() => setModaleCompte({})} className="min-h-[32px] font-bold text-olive underline">Se connecter</button></span>{!f.nom && !f.tel && <button type="button" onClick={() => { setF({ nom: 'Awa Diop', tel: '77 123 45 67', adresse: 'Mermoz, près de la pharmacie' }); setZone('dk1'); setErr({}) }} className="min-h-[32px] font-bold text-olive underline">Démo : remplir avec un client fictif</button>}</p>}
          </div>
          <div className="barre-achat space-y-2.5">
          {Object.keys(err).length > 0 && <p role="alert" className="rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm font-semibold text-alerte">{Object.keys(err).length > 1 ? `Complétez les ${Object.keys(err).length} champs signalés pour continuer.` : 'Complétez le champ signalé pour continuer.'}</p>}
          {sous < MINIMUM_COMMANDE && <p role="status" className="rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm"><b>Minimum de commande : {fcfa(MINIMUM_COMMANDE)}</b> (hors livraison). {direct ? <button type="button" onClick={() => majQte(panier[0].qte + 1)} className="font-bold underline">Ajouter un exemplaire</button> : <a href="#/panier" className="font-bold underline">Compléter le panier</a>}</p>}
          <button type="submit" disabled={sous < MINIMUM_COMMANDE} className="btn-primaire w-full text-base">Continuer vers le paiement <Icone nom="fleche" /></button>
          </div>
        </form>
      ) : etape === 3 ? (
        <AttentePaiement mode={mode} acompte={acompte} tel={f.tel} encours={encours} reussi={reussi} confirmer={confirmerPaiement} changer={() => { setEtape(2); setEncours(false) }} />
      ) : echec ? (
        <div role="alert" className="carte flex flex-col items-center p-6 text-center md:p-10">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-[#FBEBEB] text-alerte"><Icone nom={echec === 'delai' ? 'horloge' : 'croix'} taille={30} /></span>
          <p className="mt-4 max-w-md text-[17px]">{echec === 'delai' ? 'L’acompte n’a pas été payé dans les 24 h. La fabrication n’est pas lancée, mais votre panier est conservé.' : 'Vérifiez votre solde, puis réessayez. Votre panier est conservé.'}</p>
          <div className="mt-6 grid w-full max-w-md gap-2 sm:grid-cols-2">
            <button type="button" onClick={payer} className="btn-primaire">{echec === 'delai' ? 'Reprendre le paiement' : 'Réessayer'}</button>
            {echec === 'delai' ? <a href={liens[0]} className="btn-contour">{direct ? 'Voir mon objet' : 'Voir mon panier'}</a> : <button type="button" onClick={() => setEchec('')} className="btn-contour">Changer de moyen de paiement</button>}
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-3 pb-4">
          <fieldset><legend className="sr-only">Payer l'acompte avec</legend>
            <div className="grid gap-2">
              {moyensActifs().map((v) => (
                <label key={v} className={`${choix(mode === v)} min-h-[60px] ${mode === v ? '!border-ambre !bg-citron' : ''}`}>
                  <input type="radio" name="mode" checked={mode === v} onChange={() => setMode(v)} className="h-5 w-5 flex-none accent-encre" />
                  <LogoPaiement id={v} taille="h-9 w-9" />
                  <span className="min-w-0"><b className="block text-[15px] leading-tight">{`Payer avec ${MOYENS[v].nom}`}</b><span className="block truncate text-xs text-gris">{MOYENS[v].detail}</span></span>
                </label>))}
              <div aria-disabled="true" className={`${choix(false)} min-h-[60px] !cursor-not-allowed`}>
                <span className="h-5 w-5 flex-none rounded-full border-2 border-pierre" aria-hidden="true" />
                <span className="grid h-9 w-9 flex-none place-items-center overflow-hidden rounded-xl border border-pierre bg-white opacity-60"><img src="paiement/carte.jpg" alt="" className="h-full w-full object-contain" /></span>
                <span className="min-w-0 flex-1 text-gris"><b className="block text-[15px] leading-tight">Payer par carte bancaire</b><span className="block text-xs">Pas encore disponible</span></span>
                <Pastille>À venir</Pastille>
              </div>
            </div>
          </fieldset>
          {!moyensActifs().length && <p role="alert" className="rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm font-semibold text-alerte">Aucun moyen de paiement n’est disponible pour le moment. Écrivez à l’atelier sur WhatsApp.</p>}
          {PAIEMENT.solde && <p className="text-center text-[13px] text-gris">{zone === 'atelier' ? 'Solde à régler au retrait : espèces, Wave ou Orange Money.' : 'Solde à régler à la livraison : espèces, Wave ou Orange Money.'}</p>}
          <label className="flex flex-wrap items-center justify-center gap-2 text-xs text-gris"><span>Démo : résultat du paiement</span>
            <select value={simuler} onChange={(e) => setSimuler(e.target.value)} className="h-9 rounded-lg border border-[#C3CFDA] bg-white px-2 text-encre"><option value="">Réussi</option><option value="refus">Non abouti</option><option value="delai">Délai dépassé</option></select>
          </label>
          </div>
          <div className="barre-achat"><button type="button" onClick={payer} disabled={!moyensActifs().includes(mode)} className="btn-primaire w-full text-base"><span>{partAcompte() >= 100 ? 'Payer la commande' : 'Payer l’acompte'}</span><span>{fcfa(acompte)}</span></button></div>
        </>
      )}
    </PageAchat>
  )
}

/* Paiement en attente : validation sur le téléphone, puis réussite */
export function AttentePaiement({ mode, acompte, tel, encours, reussi, confirmer, changer }) {
  const couleur = MOYENS[mode].couleur
  if (reussi) return (
    <div role="status" className="carte p-8 text-center">
      <span className="apparait-doux mx-auto grid h-20 w-20 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={40} /></span>
      <p className="mt-4 text-2xl font-extrabold">{`Acompte de ${fcfa(acompte)} envoyé`}</p>
      <p className="mt-1 text-gris">L’atelier le vérifie, puis valide votre commande.</p>
    </div>
  )
  return (
    <div className="space-y-3">
      <div className="carte flex flex-col items-center p-6 text-center md:p-10">
        <LogoPaiement id={mode} taille="h-16 w-16" />
        <p className="mt-4 font-titre text-3xl font-extrabold">{fcfa(acompte)}</p>
        {tel && <p className="mt-1 text-sm font-semibold text-gris">+221 {tel}</p>}
        <p className="mt-3 max-w-md text-[17px]">Ouvrez Wave ou Orange Money, puis confirmez l’acompte. Cette page se met à jour toute seule.</p>
        <p role="status" className="mt-5 flex items-center gap-2 text-sm font-bold"><span className="h-2.5 w-2.5 animate-pulse rounded-full" style={{ background: couleur }} aria-hidden="true" /> <span>{encours ? 'Vérification du paiement…' : 'En attente de votre confirmation'}</span></p>
      </div>
      <p className="rounded-xl border border-pierre bg-white/60 p-3 text-xs text-gris"><b className="uppercase tracking-wider">Simulation</b> · <span>Prototype : aucun paiement réel, aucun service Wave ou Orange Money connecté.</span></p>
      <div className="barre-achat grid gap-2">
        <button type="button" onClick={confirmer} disabled={encours} className="btn-primaire w-full text-base">Démo : confirmer sur le téléphone</button>
        <button type="button" onClick={changer} disabled={encours} className="btn-contour w-full">Annuler le paiement</button>
      </div>
    </div>
  )
}

export function Confirmation() {
  const { route, commandes, utilisateur, setModaleCompte } = useApp()
  const c = commandes.find((x) => x.code === route.id)
  if (!c) return <Conteneur className="py-10"><p>Commande introuvable. <a href="#/suivi" className="font-bold underline">Suivre une commande</a></p></Conteneur>
  const retrait = estRetrait(c)
  return (
    <Conteneur className="max-w-5xl py-8 md:py-10">
      <TimelineCommande etape={4} />
      <div className="mx-auto max-w-2xl text-center">
        <DessinCommande c={c} className="mx-auto h-36 text-gris" />
        <h1 className="mt-3 text-[32px] font-extrabold leading-tight md:text-5xl">{`Merci ${c.nom.split(' ')[0]}, votre commande est bien reçue !`}</h1>
        <p className="mt-3 text-lg text-gris">L’atelier vérifie votre acompte et votre personnalisation. Vous êtes prévenu dès que la fabrication commence.</p>
      </div>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <section className="carte overflow-hidden" aria-labelledby="titre-recu">
            <div className="flex items-center gap-4 p-5">
              <QrSuivi code={c.code} taille={96} />
              <div className="min-w-0 flex-1"><p className="text-sm font-bold text-gris">Votre reçu</p><h2 id="titre-recu" className="text-2xl font-extrabold leading-tight">Commande {c.code}</h2></div>
            </div>
            <div className="px-5 pb-4"><Montants c={c} /></div>
            <div className="space-y-3 border-t border-pierre/70 p-5">
              <BoutonRecu commande={c} texte="Télécharger mon reçu" className="btn-primaire w-full text-base" />
              <p className="text-sm text-gris">{retrait ? 'Pour récupérer votre commande à l’atelier, montrez le QR code du reçu (sur le téléphone ou imprimé).' : 'À la livraison, montrez le QR code du reçu au livreur.'}</p>
            </div>
          </section>
          <section className="carte flex flex-wrap items-center gap-4 p-5" aria-labelledby="compte-apres">
            <h2 id="compte-apres" className="min-w-[200px] flex-1 font-sans text-base font-extrabold">Retrouvez vos commandes au même endroit.</h2>
            {utilisateur
              ? <a href="#/profil?onglet=commandes" className="btn-contour text-sm">Mes commandes</a>
              : <button type="button" onClick={() => { const [prenom, ...nom] = c.nom.split(' '); setModaleCompte({ initial: { prenom, nom: nom.join(' '), tel: c.tel, quartier: c.adresse || '', zone: ZONES.find((z) => z.nom.startsWith(c.zone))?.id || 'dk1' } }) }} className="btn-contour text-sm">Créer mon compte</button>}
          </section>
        </div>
        <LienSuivi commande={c} />
      </div>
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
  const [fichier, setFichier] = useState(null) // { nom, apercu }
  const joindre = (x) => {
    if (!x) return
    if (!/^image\//.test(x.type) || x.size > 280 * 1024) return setFichier({ nom: x.name })
    const r = new FileReader(); r.onload = () => setFichier({ nom: x.name, apercu: r.result }); r.readAsDataURL(x)
  }
  const envoyer = (e) => {
    e.preventDefault()
    if (!f.orga.trim() || !f.contact.trim() || f.tel.replace(/\D/g, '').length < 9) { setErr('Renseignez l’organisation, le contact et un téléphone valide.'); return }
    const code = `DEV-${String(devis.length + 1).padStart(3, '0')}`
    setDevis((d) => [{ code, type, ...f, ...(fichier ? { fichier: fichier.nom, apercu: fichier.apercu } : {}), date: new Date().toISOString(), statut: 'Reçue' }, ...d]); setEnvoye(code); setErr('')
    signaler({ pour: 'atelier', type: 'devis', titre: type === 'lot' ? 'Nouvelle demande de devis' : 'Nouvelle demande sur mesure', texte: `${code} · ${f.orga} · ${type === 'lot' ? `${f.quantite} × ${f.objet}` : f.usage || f.contact}`, lien: 'admin/devis' },
      { pour: 'client', tel: f.tel, type: 'devis', titre: 'Demande de devis reçue', texte: `${code} : réponse sous 24 h.`, chemin: cheminDevis(code) })
    retenirTel(f.tel)
  }
  if (envoye) return (
    <Conteneur className="max-w-xl py-12 text-center">
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={40} /></span>
      <h1 className="mt-5 text-4xl font-extrabold">Demande envoyée</h1>
      <p className="mt-2 text-lg text-gris">Référence <b className="text-encre">{envoye}</b>. Vous recevez votre devis sous 24 h par WhatsApp. Un acompte de 50 % lance la fabrication.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2"><a href={`#/${cheminDevis(envoye)}`} className="btn-primaire">Suivre ma demande</a><a href="#/" className="btn-contour">Retour à l’accueil</a></div>
    </Conteneur>
  )
  const champ = (k, t, props = {}) => (<div><label htmlFor={k} className="etiquette">{t}</label><input id={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="champ" {...props} /></div>)
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Entreprises, écoles, événements" titre="Des objets à votre image.">Devis sous 24 h, interlocuteur dédié, facture. Acompte de 50 % à la validation du devis.</TitrePage>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <form onSubmit={envoyer} className="carte space-y-5 p-5 md:p-7">
          <fieldset><legend className="etiquette">Votre besoin</legend><div className="flex flex-wrap gap-2">{[['lot', 'Commandes en quantité'], ['mesure', 'Objets personnalisés'], ['education', 'Supports pédagogiques']].map(([v, t]) => (<button key={v} type="button" aria-pressed={type === v} onClick={() => setType(v)} className={`puce ${type === v ? 'puce-on' : ''}`}>{t}</button>))}</div></fieldset>
          <div className="grid gap-4 sm:grid-cols-2">{champ('orga', 'Organisation', { placeholder: 'Start-up, école, crèche…' })}{champ('contact', 'Nom du contact', { autoComplete: 'name' })}{champ('tel', 'Téléphone', { type: 'tel', placeholder: '77 123 45 67' })}{champ('quantite', 'Quantité', { inputMode: 'numeric' })}</div>
          {type === 'lot' ? champ('objet', 'Objet souhaité', { placeholder: 'Support de téléphone, porte-clés…' }) : champ('usage', 'Usage et description', { placeholder: 'À quoi servira l’objet ? Pour qui ?' })}
          <div className="grid gap-4 sm:grid-cols-2">{champ('dimensions', 'Dimensions (si connues)', { placeholder: 'Ex. 10 × 6 cm' })}{champ('delai', 'Délai souhaité')}</div>
          <div><span className="etiquette">Logo, liste de noms ou référence visuelle</span><label className="btn-contour w-full min-w-0 cursor-pointer"><Icone nom="envoi" className="flex-none" /> <span className="min-w-0 break-words">{fichier ? fichier.nom : 'Joindre un fichier (PNG, JPG, SVG, STL, liste)'}</span><input type="file" className="sr-only" onChange={(e) => joindre(e.target.files[0])} /></label></div>
          {type === 'education' && <p className="rounded-xl bg-citron p-3 text-sm">Objets pour enfants : sans petites pièces détachables, bords arrondis, finitions vérifiées avant livraison.</p>}
          {err && <p role="alert" className="font-semibold text-alerte">{err}</p>}
          <button type="submit" className="btn-primaire w-full text-base">Demander un devis</button>
        </form>
        <aside className="space-y-3">
          {[['portefeuille', 'Tarifs adaptés aux quantités', 'Plus la série est grande, plus le prix unitaire baisse.'], ['bouclier', 'Qualité contrôlée', 'Chaque pièce est vérifiée avant livraison.'], ['fichier', 'Devis et facture', 'Document clair pour votre comptabilité.'], ['ecole', 'Déjà en classe', 'Chiffres, lettres, formes et Braille déjà imprimés pour des écoles.']].map(([i, t, d]) => (
            <div key={t} className="carte flex gap-3 p-4"><span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-citron"><Icone nom={i} /></span><div><b>{t}</b><p className="text-sm text-gris">{d}</p></div></div>
          ))}
        </aside>
      </div>
    </Conteneur>
  )
}

