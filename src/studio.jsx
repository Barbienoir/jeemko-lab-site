import { useEffect, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { PRODUITS, COULEURS, TAILLES, LIMITES, fcfa, prixUnitaire, devis, calculAcompte, partAcompte, cheminDevis } from './data.js'
import { Icone, Conteneur, Visuel } from './ui.jsx'
import { Visionneuse, Compteur } from './pages2.jsx'
import { Scene3D, MODELES_3D, svgVersContours, lireStl, caracteresOk } from './moteur3d.js'
import { analyserFichierStl } from './lib/stl.js'
import { sauverCreation, retrouverCreation } from './creations.js'
import { BoutonDictee, CreationSauvee } from './packs.jsx'
import { compterMots } from './packs.js'
import { prendreStlEnAttente } from './parcours.jsx'

// Les 5 couleurs proposées dans le parcours (les autres restent possibles sur demande)
const CINQ = ['ambre', 'noir', 'blanc', 'bleu', 'rouge']
const POLICES_3D = [['bric', 'Bricolage', 'grotesque', '"Bricolage Grotesque"'], ['manr', 'Manrope', 'ronde', 'Manrope']]
const hex = (id) => (COULEURS.find((c) => c.id === id) || COULEURS[0]).hex
const nomCouleur = (id) => (COULEURS.find((c) => c.id === id) || COULEURS[0]).nom
const disponible = (id) => (COULEURS.find((c) => c.id === id && !c.rupture) || COULEURS.find((c) => !c.rupture) || COULEURS[0]).id
// Motifs prêts à poser, en plus du logo du client
const MOTIFS = [
  ['Logo Jeemko', null] /* contours lus dans logo-mark.svg */,
  ['Cœur', 'M32 57 C10 40 4 28 6 18 C8 8 22 4 32 18 C42 4 56 8 58 18 C60 28 54 40 32 57 Z'],
  ['Étoile', 'M32 4 L40 24 L61 25 L44 38 L50 59 L32 47 L14 59 L20 38 L3 25 L24 24 Z'],
]
const PARTIES = { corps: 'Corps de la pièce', texte: 'Texte en relief', logo: 'Logo en relief' }
const ECHELLE = { S: 0.85, M: 1, L: 1.18 }

function Pastilles({ valeur, choisir, petit = false, liste = COULEURS }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {liste.map((c) => (
        <button key={c.id} type="button" disabled={c.rupture} aria-pressed={valeur === c.id} aria-label={`${c.nom}${c.rupture ? ', épuisé' : ''}`} title={c.nom} onClick={() => choisir(c.id)}
          className={`${petit ? 'h-10 w-10' : 'h-12 w-12'} rounded-full border border-white shadow-[inset_0_-3px_6px_rgba(0,0,0,.15),0_2px_6px_rgba(30,60,90,.2)] transition disabled:cursor-not-allowed disabled:opacity-30 ${valeur === c.id ? 'ring-[3px] ring-encre ring-offset-2 ring-offset-white' : 'hover:scale-105'}`}
          style={{ background: c.hex }} />
      ))}
    </div>
  )
}

/* Vidéo de démonstration : une version par écran, aux mêmes seuils que la mise en page (md et lg).
   Pour en changer, remplacer public/video/studio-demo-<version>.mp4 et son image .jpg */
const FORMATS_DEMO = { mobile: 'aspect-[390/488]', tablette: 'aspect-[4/3]', ordinateur: 'aspect-video' }
const formatDemo = () => (window.matchMedia('(min-width: 1024px)').matches ? 'ordinateur' : window.matchMedia('(min-width: 768px)').matches ? 'tablette' : 'mobile')
function VideoDemo() {
  const video = useRef(null)
  const [lancee, setLancee] = useState(false)
  const [format, setFormat] = useState(formatDemo)
  // Fenêtre redimensionnée ou téléphone tourné : on change de version, sauf pendant la lecture
  useEffect(() => {
    if (lancee) return
    const suivre = () => setFormat(formatDemo())
    suivre()
    window.addEventListener('resize', suivre)
    return () => window.removeEventListener('resize', suivre)
  }, [lancee])
  const fichier = `video/studio-demo-${format}`
  const lire = () => { setLancee(true); video.current.play().catch(() => {}); video.current.focus() }
  return (
    <figure className={`relative mb-4 overflow-hidden rounded-2xl bg-[#0F1621] ${FORMATS_DEMO[format]}`}>
      <video ref={video} src={`${fichier}.mp4`} poster={`${fichier}.jpg`} preload="none" playsInline muted controls={lancee} tabIndex={lancee ? 0 : -1} onEnded={() => { setLancee(false); video.current.load() }} aria-label="Vidéo : personnaliser un objet en 5 étapes" className="h-full w-full object-contain" />
      {!lancee && (
        <button type="button" onClick={lire} className="group absolute inset-0 flex flex-col text-left focus-visible:outline-offset-[-4px]">
          <span className="grid flex-1 place-items-center"><span className="grid h-14 w-14 place-items-center rounded-full bg-ambre text-[#0F1621] shadow-lg transition group-hover:scale-105"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z" /></svg></span></span>
          <span className="flex items-center justify-between gap-2 bg-[#0F1621] px-3.5 py-2.5 text-sm font-bold text-white"><span>Voir la démo</span><span className="font-semibold text-white/80">0:21</span></span>
        </button>
      )}
    </figure>
  )
}

/* Carte d'état de l'import : chargement, réussite ou refus expliqué */
const ETATS_IMPORT = {
  chargement: { titre: 'Analyse du fichier…', texte: 'Lecture des triangles, des dimensions et du volume.', ton: 'border-ambre bg-citron/60' },
  ok: { titre: 'Import réussi', texte: 'Votre modèle s’affiche dans l’aperçu. Le prix est estimé, puis confirmé par l’atelier.', ton: 'border-valide bg-[#E3F5EA]' },
  format: { titre: 'Format non accepté', texte: 'Seuls les fichiers .STL sont acceptés. Exportez votre modèle en STL depuis votre logiciel (Tinkercad, Fusion, Blender…).', ton: 'border-alerte bg-[#FBEBEB]' },
  lourd: { titre: 'Fichier trop lourd', get texte() { return `Au-delà de ${LIMITES.stlMo} Mo, nous traitons le fichier en demande sur mesure.` }, ton: 'border-alerte bg-[#FBEBEB]', lien: ['#/sur-mesure', 'Envoyer en demande sur mesure'] },
  illisible: { titre: 'Fichier illisible', texte: 'Le fichier semble abîmé ou incomplet. Réexportez-le en STL binaire ou ASCII, puis réessayez.', ton: 'border-alerte bg-[#FBEBEB]' },
}
function EtatImport({ imp, fermer }) {
  const e = ETATS_IMPORT[imp.etat]
  const mo = imp.taille < 1024 * 1024 ? `${Math.max(1, Math.round(imp.taille / 1024))} Ko` : `${(imp.taille / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
  return (
    <div role={imp.etat === 'chargement' || imp.etat === 'ok' ? 'status' : 'alert'} className={`rounded-2xl border p-3.5 text-sm ${e.ton}`}>
      <div className="flex items-start gap-2.5">
        {imp.etat === 'chargement'
          ? <span className="mt-0.5 h-5 w-5 flex-none animate-spin rounded-full border-[3px] border-encre/20 border-t-encre" aria-hidden="true" />
          : <Icone nom={imp.etat === 'ok' ? 'ok' : 'croix'} taille={20} className={`mt-0.5 flex-none ${imp.etat === 'ok' ? 'text-valide' : 'text-alerte'}`} />}
        <div className="min-w-0 flex-1">
          <p className="font-extrabold">{e.titre}</p>
          <p className="truncate text-xs text-gris">{imp.nom} · {mo}</p>
          <p className="mt-1">{e.texte}</p>
          {imp.etat === 'chargement' && <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white"><span className="barre-demarrage block h-full rounded-full bg-encre" /></span>}
          {e.lien && <a href={e.lien[0]} className="mt-2 inline-block font-bold underline">{e.lien[1]}</a>}
        </div>
        {imp.etat !== 'chargement' && <button type="button" onClick={fermer} aria-label="Fermer" className="grid h-8 w-8 flex-none place-items-center rounded-full hover:bg-white/70"><Icone nom="croix" taille={16} /></button>}
      </div>
    </div>
  )
}

/* Fichier STL : le prix est une estimation. L'atelier le confirme par un devis AVANT tout acompte (FAQ et maquettes 36 à 36b). */
function EnvoiStl({ stl, couleur, qte, estimation, bloque }) {
  const { utilisateur, devis, setDevis, signaler, retenirTel, aller } = useApp()
  const [nom, setNom] = useState(utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : '')
  const [tel, setTel] = useState(utilisateur?.tel || '')
  const [err, setErr] = useState('')
  const envoyer = (e) => {
    e.preventDefault()
    if (!nom.trim() || tel.replace(/\D/g, '').length < 9) return setErr('Indiquez votre nom et un téléphone à 9 chiffres pour recevoir la réponse.')
    const code = `JKL-SM-${String(devis.length + 101).padStart(3, '0')}`
    setDevis((d) => [{ code, type: 'mesure', orga: 'Particulier', contact: nom.trim(), tel, usage: `Fichier ${stl.nom}`, details: `${couleur} · quantité ${qte} · ${stl.dims.map((x) => Math.round(x)).join(' × ')} mm · estimation ${fcfa(estimation)}`, quantite: qte, couleur, dimensions: `${stl.dims.map((x) => Math.round(x)).join(' × ')} mm`, budget: '', fichier: stl.nom, g: stl.g, h: stl.h, date: new Date().toISOString(), statut: 'Reçue' }, ...d])
    signaler({ pour: 'atelier', type: 'devis', titre: 'Fichier STL à vérifier', texte: `${code} · ${nom.trim()} · ${stl.nom}`, lien: `admin/devis?code=${code}` },
      { pour: 'client', tel, type: 'devis', titre: 'Demande reçue', texte: `${code} : réponse sous 24 h.`, chemin: cheminDevis(code) })
    retenirTel(tel)
    aller(cheminDevis(code))
  }
  return (
    <form onSubmit={envoyer} noValidate className="space-y-3">
      <p className="rounded-xl bg-creme p-3 text-sm"><b className="block">Rien à payer maintenant</b><span className="text-gris">L’atelier vérifie votre fichier et confirme le prix sous 24 h. Vous versez l’acompte seulement si vous acceptez.</span></p>
      <div><label htmlFor="stl-nom" className="etiquette">Nom complet</label><input id="stl-nom" autoComplete="name" value={nom} onChange={(e) => setNom(e.target.value)} className="champ" /></div>
      <div><label htmlFor="stl-tel" className="etiquette">Téléphone ou WhatsApp</label><input id="stl-tel" type="tel" inputMode="tel" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="77 123 45 67" className="champ" /></div>
      {err && <p role="alert" className="text-sm font-bold text-alerte">{err}</p>}
      <button type="submit" disabled={bloque} className="btn-primaire w-full text-base">Envoyer à l’atelier</button>
    </form>
  )
}

export function Studio() {
  const { route, aller, ajouterAuPanier, commanderDirect, utilisateur } = useApp()
  const modeStl = route.id === 'stl'
  const p = PRODUITS.find((x) => x.id === route.id) || PRODUITS.find((x) => x.id === 'support-tel')
  const modele3d = modeStl ? null : MODELES_3D[p.id]
  const [etape, setEtape] = useState(+route.query.get('etape') || 0)
  const [avance, setAvance] = useState(false) // mode avancé : toutes les couleurs, texte et logo d'une autre couleur
  const [corps, setCorps] = useState(() => disponible('ambre'))
  const [couleurTexte, setCouleurTexte] = useState(() => disponible('noir'))
  const [identique, setIdentique] = useState(false)
  const [texte, setTexte] = useState(modeStl ? '' : p.id === 'chiffre' ? '7' : p.texteMax ? 'AWA' : '')
  const [police, setPolice] = useState('bric')
  const [taille, setTaille] = useState('S')
  const [logo, setLogo] = useState(null) // { nom, contours } ou { nom, image }
  const [stl, setStl] = useState(null) // { nom, geo, tri, etanche, problemes, g, h }
  const [msg, setMsg] = useState('')
  const [vue, setVue] = useState('recentrer')
  const [imp, setImp] = useState(null) // état de l'import STL : chargement, ok, format, lourd, illisible
  const [qte, setQte] = useState(1)
  const [partie, setPartie] = useState(null)
  const [, setMesure] = useState(null)
  const [sans3d, setSans3d] = useState(false)
  const [angle, setAngle] = useState({ x: -12, y: -24 })
  const etapeUrl = route.query.get('etape')
  useEffect(() => { if (etapeUrl) setEtape(+etapeUrl || 0) }, [etapeUrl]) // eslint-disable-line react-hooks/exhaustive-deps
  const hote = useRef(null)
  const scene = useRef(null)

  const avec3d = !sans3d && (modele3d || stl)
  const tailleOk = p.tailles !== false && !p.prixFixe && !stl
  const teinteTexte = identique ? corps : couleurTexte

  // Création et destruction de la scène
  useEffect(() => {
    if (!avec3d) { scene.current?.detruire(); scene.current = null; return }
    if (!hote.current || scene.current) return
    try { scene.current = new Scene3D(hote.current, { surClic: (x) => setPartie(x) }) } catch { setSans3d(true) }
  }, [avec3d])
  useEffect(() => () => { scene.current?.detruire(); scene.current = null }, [])

  // Reconstruction à chaque choix
  useEffect(() => {
    const s = scene.current; if (!s) return
    s.couleurs(hex(corps), hex(teinteTexte))
  }, [corps, teinteTexte, avec3d])
  useEffect(() => {
    const s = scene.current; if (!s) return
    try {
      // Message long (jusqu'à 100 mots) : l'aperçu 3D montre le début, la pièce porte le message complet
      const texte3d = p.motsMax ? texte.split(/\s+/).slice(0, 5).join(' ') : texte
      const m = s.construire({ modele: stl ? 'stl' : modele3d, texte: stl ? '' : texte3d, police, logo: stl ? null : logo, stl: stl?.geo, echelle: tailleOk ? ECHELLE[taille] : 1 })
      setMesure(m)
    } catch (e) { setMsg(`Le modèle n’a pas pu être construit : ${e.message}`) }
  }, [texte, police, logo, stl, taille, modele3d, avec3d, tailleOk, p.motsMax])
  useEffect(() => { scene.current?.recentrer() }, [stl, modele3d, avec3d])

  // Prix et chiffres affichés
  // Fichier STL : (matière + temps machine) × coefficient. Catalogue : prix validé.
  const detail = stl ? devis({ g: stl.g, h: stl.h }) : null
  const unitaire = detail ? detail.total : prixUnitaire(p, { taille: tailleOk ? taille : 'M', texte: !!texte, logo: !!logo })
  const total = unitaire * qte
  const estimatif = !!stl
  const bloque = stl?.statut === 'refuse'

  const saisirTexte = (v) => {
    const brut = v.toUpperCase()
    let bons = [...brut].filter(caracteresOk).join('').slice(0, p.motsMax ? 900 : p.texteMax || 12)
    if (p.motsMax && compterMots(bons) > p.motsMax) bons = bons.split(/\s+/).slice(0, p.motsMax).join(' ')
    setMsg([...brut].some((c) => !caracteresOk(c)) ? 'Caractère non pris en charge ignoré. Lettres, chiffres et accents courants.' : '')
    setTexte(bons)
  }
  const chargerLogo = async (fichier) => {
    setMsg(''); if (!fichier) return
    if (!/\.(png|jpe?g|svg)$/i.test(fichier.name)) return setMsg('Logo refusé : formats acceptés PNG, JPG ou SVG.')
    if (fichier.size > LIMITES.logoMo * 1024 * 1024) return setMsg(`Logo trop lourd : ${LIMITES.logoMo} Mo au maximum.`)
    try {
      if (/\.svg$/i.test(fichier.name)) setLogo({ nom: fichier.name, contours: svgVersContours(await fichier.text()) })
      else { const r = new FileReader(); r.onload = () => setLogo({ nom: fichier.name, image: r.result }); r.readAsDataURL(fichier) }
    } catch (e) { setMsg(e.message) }
  }
  const choisirMotif = async (nom, d) => { setMsg(''); try { setLogo({ nom, contours: svgVersContours(d ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="${d}"/></svg>` : await (await fetch('logo-mark.svg')).text()) }) } catch (e) { setMsg(e.message) } }
  const chargerStl = async (fichier) => {
    setMsg(''); if (!fichier) return
    const nom = fichier.name, taille = fichier.size
    if (!/\.stl$/i.test(nom)) return setImp({ etat: 'format', nom, taille })
    if (taille > LIMITES.stlMo * 1024 * 1024) return setImp({ etat: 'lourd', nom, taille })
    setImp({ etat: 'chargement', nom, taille })
    try {
      const buf = await fichier.arrayBuffer()
      const info = lireStl(buf) // géométrie three.js pour l'aperçu
      // Analyse et validation : par le serveur si configuré (fait foi), sinon sur l'appareil
      const r = await analyserFichierStl(fichier, p.cat)
      setStl({ nom, geo: info.geo, tri: r.analyse.triangles, etanche: r.analyse.etanche, problemes: r.validation.problemes.map((x) => x.texte), statut: r.validation.statut, dims: r.analyse.dims, volume: r.analyse.volumeCm3, g: r.estimation.g, h: r.estimation.h, source: r.source, idServeur: r.id })
      setImp({ etat: 'ok', nom, taille })
    } catch (e) { setImp({ etat: 'illisible', nom, taille, detail: e.message }) }
  }
  // Fichier choisi sur la page Demande : analysé dès l'ouverture du Studio
  useEffect(() => { if (modeStl) { const f = prendreStlEnAttente(); if (f) chargerStl(f) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const ligne = () => ({ id: p.id, couleur: corps, couleurTexte: teinteTexte, texte, police: police === 'bric' ? 'grotesque' : 'ronde', taille: tailleOk ? taille : 'M', relief: 'relief', logo: logo?.image || (logo ? 'svg' : null), ...(logo ? (MOTIFS.some(([nom]) => nom === logo.nom) ? { motif: logo.nom } : { logoNom: logo.nom }) : {}), qte, stl: stl ? { nom: stl.nom, g: stl.g, h: stl.h } : null, prix: unitaire })
  const valider = () => commanderDirect(ligne())
  // Créations sauvegardées : code JMK, reprise via #/studio/<objet>?creation=JMK-…
  const [sauvee, setSauvee] = useState(null)
  const sauver = async () => {
    try {
      const c = await sauverCreation({ type: stl ? 'stl' : 'objet', titre: stl ? stl.nom : `${p.nom}${texte ? ` « ${texte.slice(0, 30)} »` : ''}`, ref: p.id, prix: total, statut: stl ? (stl.statut === 'ok' ? 'prete' : 'a-verifier') : 'prete', tel: utilisateur?.tel, etat: { corps, couleurTexte, identique, texte, police, taille, qte, stl: stl ? { nom: stl.nom, g: stl.g, h: stl.h, statut: stl.statut, problemes: stl.problemes } : null } })
      setSauvee(c)
    } catch (e) { setMsg(`Sauvegarde impossible : ${e.message}`) }
  }
  const codeCreation = route.query.get('creation')
  useEffect(() => {
    if (!codeCreation) return
    retrouverCreation(codeCreation).then((c) => {
      const e = c.etat || {}
      if (e.corps) setCorps(e.corps); if (e.couleurTexte) setCouleurTexte(e.couleurTexte); setIdentique(!!e.identique)
      if (typeof e.texte === 'string') setTexte(e.texte); if (e.police) setPolice(e.police); if (e.taille) setTaille(e.taille); if (e.qte) setQte(e.qte)
      setEtape(1); setMsg(`Création ${c.code} reprise.${e.stl ? ' Réimportez le fichier STL pour le voir en 3D.' : ''}`)
    }).catch((err) => setMsg(err.message))
  }, [codeCreation])
  const ajouter = () => { ajouterAuPanier(ligne()) }

  // Étapes du parcours : une seule chose à faire par écran
  const etapes = modeStl
    ? [['fichier', 'Fichier'], ['couleur', 'Couleur'], ['prix', 'Prix']]
    : [['modele', 'Modèle'], ...(p.couleurChoix !== false ? [['couleur', 'Couleur']] : []), ...(p.texteMax > 0 ? [['texte', 'Texte']] : []), ...(p.logoClient !== false ? [['logo', 'Logo']] : []), ['prix', 'Validation']]
  const prixTexte = modeStl && !stl ? '—' : fcfa(total)
  const n = Math.min(etape, etapes.length - 1)
  const [cle] = etapes[n]
  const derniere = n === etapes.length - 1
  const suivantOk = !(cle === 'fichier' && !stl)
  const couleursCourtes = avance ? COULEURS : COULEURS.filter((c) => CINQ.includes(c.id))
  const allerA = (id) => setEtape(etapes.findIndex(([x]) => x === id))
  const modeles = PRODUITS.filter((x) => x.forme || x.id === p.id)
  const choix = [
    ['Objet', modeStl ? 'Votre fichier 3D' : p.nom],
    ['Couleur', <span key="c" className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ background: hex(corps) }} />{nomCouleur(corps)}</span>],
    ...(!stl && p.texteMax > 0 ? [['Texte', texte || 'Aucun']] : []),
    ...(!stl ? (p.logoClient !== false ? [['Logo', logo ? logo.nom : 'Aucun']] : []) : [['Fichier', stl?.nom || '—']]),
    ['Dimensions', stl ? `${stl.dims.map((x) => Math.round(x)).join(' × ')} mm` : p.dims],
  ]

  const panneaux = {
    modele: (
      <>
        <VideoDemo />
        <ul className="grid max-h-[380px] grid-cols-2 gap-2 overflow-y-auto pr-1">
          {modeles.map((x) => (
            <li key={x.id}>
              <button type="button" aria-pressed={x.id === p.id} onClick={() => (x.id === p.id ? setEtape(1) : aller(`studio/${x.id}?etape=1`))} className={`flex h-full w-full flex-col overflow-hidden rounded-xl border-2 text-left ${x.id === p.id ? 'border-encre' : 'border-[#E1E7ED] hover:border-[#C3CFDA]'}`}>
                <span className="block aspect-[4/3] w-full bg-[#EEF3F7]">{x.images?.[0] || x.photo ? <img src={x.images?.[0] || x.photo} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Visuel produit={x} className="mx-auto h-full" />}</span>
                <span className="p-2 text-sm font-bold leading-tight">{x.nom}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    ),
    fichier: (
      <div className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#C3CFDA] p-6 text-center hover:border-encre">
          <Icone nom="fichier" taille={28} /><b>{stl ? 'Changer de fichier' : 'Importer un fichier .STL'}</b><span className="text-sm text-gris">Jusqu’à {LIMITES.stlMo} Mo</span>
          <input type="file" accept=".stl,model/stl" className="sr-only" onChange={(e) => { chargerStl(e.target.files[0]); e.target.value = '' }} />
        </label>
        {imp && <EtatImport imp={imp} fermer={() => setImp(null)} />}
        {stl && (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-creme p-3"><dt className="text-gris">Dimensions</dt><dd className="font-bold">{stl.dims.map((x) => Math.round(x)).join(' × ')} mm</dd></div>
            <div className="rounded-xl bg-creme p-3"><dt className="text-gris">État</dt><dd className={`font-bold ${stl.statut === 'ok' ? 'text-valide' : stl.statut === 'refuse' ? 'text-alerte' : 'text-olive'}`}>{stl.statut === 'ok' ? 'Imprimable' : stl.statut === 'refuse' ? 'Non imprimable' : 'À réparer'}</dd></div>
          </dl>
        )}
      </div>
    ),
    couleur: (
      <div className="space-y-6">
        <div><p className="etiquette">Couleur de l’objet · {nomCouleur(corps)}</p><Pastilles valeur={corps} choisir={setCorps} liste={couleursCourtes} /></div>
        {!avance && <p className="text-sm text-gris">Le mode avancé ouvre toutes les couleurs et une couleur de texte à part.</p>}
        {avance && !stl && (texte || logo) && <div><p className="etiquette">Couleur du texte et du logo · {nomCouleur(teinteTexte)}</p><Pastilles valeur={teinteTexte} choisir={(c) => { setIdentique(false); setCouleurTexte(c) }} liste={couleursCourtes} /></div>}
      </div>
    ),
    texte: (
      <div className="space-y-6">
        <div>
          <div className="mb-1.5 flex items-end justify-between gap-2"><label htmlFor="texte3d" className="etiquette !mb-0">{p.motsMax ? `Votre message · ${p.motsMax} mots max.` : `Prénom ou texte · ${p.texteMax} caractères max.`}</label><BoutonDictee ajouter={(t) => saisirTexte(p.motsMax ? `${texte} ${t}`.trim() : t)} /></div>
          {p.motsMax
            ? <><textarea id="texte3d" rows={4} value={texte} onChange={(e) => saisirTexte(e.target.value)} className="champ !h-auto py-3 font-bold" placeholder="JOYEUX ANNIVERSAIRE AMINA" /><p className="mt-1 text-right text-sm text-gris">{compterMots(texte)} / {p.motsMax}</p></>
            : <div className="relative"><input id="texte3d" value={texte} onChange={(e) => saisirTexte(e.target.value)} className="champ pr-16 text-lg font-bold tracking-wide" placeholder="AWA" /><span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gris">{texte.length}/{p.texteMax}</span></div>}
        </div>
        <fieldset><legend className="etiquette">Style d’écriture</legend>
          <div className="grid grid-cols-2 gap-3">{POLICES_3D.map(([id, nom, , css]) => (<button key={id} type="button" aria-pressed={police === id} onClick={() => setPolice(id)} className={`min-h-[52px] rounded-xl border-2 px-3 text-lg font-bold ${police === id ? 'border-encre bg-white' : 'border-[#E1E7ED] bg-white'}`} style={{ fontFamily: css }}>{nom}</button>))}</div>
        </fieldset>
      </div>
    ),
    logo: (
      <div className="space-y-4">
        <p className="etiquette !mb-0">Logo ou motif</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-2">
          {MOTIFS.map(([nom, d]) => (
            <button key={nom} type="button" aria-label={nom} title={nom} aria-pressed={logo?.nom === nom} onClick={() => choisirMotif(nom, d)} className={`flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 text-sm font-bold ${logo?.nom === nom ? 'border-encre' : 'border-[#E1E7ED]'}`}>{d ? <svg width="38" height="38" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d={d} /></svg> : <img src="logo-mark.svg" alt="" className="h-11 w-11" />}</button>
          ))}
          <button type="button" aria-pressed={!logo} onClick={() => setLogo(null)} className={`flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 text-sm font-bold ${!logo ? 'border-encre' : 'border-[#E1E7ED]'}`}><Icone nom="croix" taille={26} /><span>Sans logo</span></button>
        </div>
        {logo && !MOTIFS.some(([nom]) => nom === logo.nom) ? (
          <div className="flex items-center gap-3 rounded-2xl border border-[#C3CFDA] p-2">
            <span className="grid h-16 w-16 flex-none place-items-center overflow-hidden rounded-xl bg-creme">{logo.image ? <img src={logo.image} alt="" className="h-full w-full object-contain" /> : <Icone nom="ok" className="text-valide" />}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-bold">{logo.nom}</span>
            <button type="button" onClick={() => setLogo(null)} className="px-2 text-sm font-bold text-olive underline">Retirer</button>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#C3CFDA] p-6 text-center hover:border-encre">
            <Icone nom="envoi" taille={28} /><b>Ajouter votre logo ou une photo</b><span className="text-sm text-gris">PNG, JPG ou SVG · {LIMITES.logoMo} Mo max.</span>
            <input type="file" accept=".svg,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => { chargerLogo(e.target.files[0]); e.target.value = '' }} />
          </label>
        )}
      </div>
    ),
    prix: (
      <div className="space-y-5">
        <div><h3 className="font-sans text-lg font-extrabold">Vérifiez avant fabrication</h3><p className="text-[15px] text-gris">Rien n’est imprimé sans votre accord.</p></div>
        <dl className="divide-y divide-pierre/70 rounded-2xl border border-[#E1E7ED]">
          {choix.map(([k, v]) => <div key={k} className="flex items-center justify-between gap-4 px-4 py-3 text-[15px]"><dt className="text-gris">{k}</dt><dd className="min-w-0 truncate text-right font-bold">{v}</dd></div>)}
        </dl>
        {!modeStl && <div className="flex flex-wrap gap-2">{[['couleur', 'Modifier la couleur'], ['texte', 'Modifier le texte'], ['logo', 'Modifier le logo']].filter(([id]) => etapes.some(([x]) => x === id)).map(([id, t]) => <button key={id} type="button" onClick={() => allerA(id)} className="puce !min-h-[44px]">{t}</button>)}</div>}
        {tailleOk && <fieldset><legend className="etiquette">Taille</legend><div className="flex gap-2">{TAILLES.map((t) => (<button key={t.id} type="button" aria-pressed={taille === t.id} onClick={() => setTaille(t.id)} className={`puce min-w-[56px] justify-center ${taille === t.id ? 'puce-on' : ''}`}>{t.nom}</button>))}</div></fieldset>}
        <div className="flex items-center justify-between"><span className="etiquette !mb-0">Quantité</span><Compteur v={qte} set={setQte} /></div>
        <div className="rounded-2xl bg-citron/70 p-4">
          <p className="text-sm font-bold text-olive">Prix estimé</p>
          <p key={total} className="valeur-maj font-titre text-4xl font-extrabold" aria-live="polite">{fcfa(total)}</p>
          {!stl && <p className="mt-1 text-sm"><span>{partAcompte() >= 100 ? `Fabrication en ${p.delai}` : `Acompte ${fcfa(calculAcompte(total))}, hors livraison · fabrication en ${p.delai}`}</span></p>}
        </div>
        {!stl && <p className="flex gap-2.5 text-sm"><Icone nom="horloge" taille={19} className="mt-0.5 flex-none text-olive" /><span><b className="block">Merci de patienter après la commande</b><span className="text-gris">L’atelier contrôle votre création, puis vous confirme le prix et le délai définitifs.</span></span></p>}
        <div className="grid gap-2">
          {stl ? <EnvoiStl stl={stl} couleur={nomCouleur(corps)} qte={qte} estimation={total} bloque={bloque} /> : (
            <><button type="button" onClick={valider} disabled={bloque} className="btn-primaire w-full text-base">Commander</button>
              <button type="button" onClick={ajouter} disabled={bloque} className="btn-contour w-full">Ajouter au panier</button></>
          )}
          <button type="button" onClick={sauver} className="py-1 text-sm font-bold text-olive underline underline-offset-4">Sauvegarder ma création</button>
        </div>
      </div>
    ),
  }

  return (
    <Conteneur className="py-5 pb-36 md:py-8 md:pb-12">
      <a href={modeStl ? '#/demande?mode=stl' : '#/catalogue'} className="mb-2 inline-flex items-center gap-1.5 text-sm font-bold text-gris hover:text-encre"><Icone nom="retour" taille={18} /> {modeStl ? 'Sur mesure' : 'Catalogue'}</a>
      <h1 className="text-[28px] font-extrabold leading-tight md:text-4xl">{modeStl ? 'Votre fichier 3D' : p.nom}</h1>
      {/* V3 : le choix du mode est visible dès l'arrivée, à toutes les étapes */}
      <div role="radiogroup" aria-label="Mode de personnalisation" className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-pierre/60 p-1 sm:inline-grid">
        {[[false, 'Guidé', 'L’essentiel, pas à pas'], [true, 'Avancé', 'Toutes les couleurs']].map(([v, t, d]) => (
          <button key={t} type="button" role="radio" aria-checked={avance === v} onClick={() => setAvance(v)} className={`min-h-[52px] rounded-xl px-4 py-1.5 text-left leading-tight ${avance === v ? 'bg-white shadow-sm' : 'text-gris'}`}><b className="block text-[15px]">{t}</b><span className="text-[13px]">{d}</span></button>
        ))}
      </div>

      {/* Pagination des étapes */}
      <ol className="mt-4 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${etapes.length}, minmax(0, 1fr))` }} aria-label="Étapes">
        {etapes.map(([id, t], i) => (
          <li key={id}>
            <button type="button" onClick={() => (i <= n || suivantOk) && setEtape(i)} aria-current={i === n ? 'step' : undefined} className="block w-full text-left">
              <span className={`block h-1.5 rounded-full ${i <= n ? 'bg-ambre' : 'bg-pierre'}`} />
              <span className={`mt-1.5 block truncate text-xs font-bold md:text-sm ${i === n ? 'text-encre' : 'text-gris'}`}><span className="hidden sm:inline">{i + 1}. </span><span>{t}</span></span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-[minmax(0,1fr)_340px] lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        {/* Aperçu */}
        <section aria-label="Aperçu" className="carte overflow-hidden p-2 md:self-start">
          {avec3d ? (
            <div ref={hote} className="relative h-[300px] overflow-hidden rounded-[1.25rem] bg-[#EEF2F6] sm:h-[420px] lg:h-[500px]">
              {['couleur', 'texte', 'logo'].includes(cle) && !partie && <p className="absolute left-3 top-3 z-10 rounded-full bg-[#0E1621] px-3 py-1.5 text-[13px] font-bold text-[#F1F5F9]" aria-live="polite">{`Vous modifiez : ${{ couleur: 'la couleur', texte: 'le texte', logo: 'le logo' }[cle]}`}</p>}
              {partie && (
                <div role="dialog" aria-label={PARTIES[partie]} className="verre absolute right-3 top-3 z-20 w-[min(280px,calc(100%-24px))] rounded-2xl p-4">
                  <div className="mb-3 flex items-center justify-between"><p className="font-bold">{PARTIES[partie]}</p><button type="button" onClick={() => setPartie(null)} aria-label="Fermer" className="grid h-9 w-9 place-items-center rounded-full hover:bg-pierre"><Icone nom="croix" taille={18} /></button></div>
                  {partie === 'corps' ? <Pastilles petit valeur={corps} choisir={setCorps} liste={couleursCourtes} /> : <Pastilles petit valeur={teinteTexte} choisir={(c) => { setIdentique(false); setCouleurTexte(c) }} liste={couleursCourtes} />}
                </div>
              )}
              <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5 px-3">
                {[['Face', 'face'], ['360°', 'pivoter'], ['Recentrer', 'recentrer']].map(([t, fn]) => (
                  <button key={t} type="button" aria-pressed={vue === fn} onClick={() => { scene.current?.[fn](); setVue(fn) }} className={`min-h-[40px] rounded-full px-4 text-sm font-bold ${vue === fn ? 'bg-encre text-creme' : 'border border-[#E1E7ED] bg-white'}`}>{t}</button>
                ))}
              </div>
            </div>
          ) : modeStl ? (
            <div className="grid h-[300px] place-items-center rounded-[1.25rem] bg-[#EEF2F6] text-gris sm:h-[420px]"><p className="px-6 text-center font-semibold">L’aperçu 3D s’affiche dès que le fichier est importé.</p></div>
          ) : (
            <div className="p-2"><Visionneuse produit={p} couleur={corps} texte={texte} police={police === 'bric' ? 'grotesque' : 'ronde'} logo={logo?.image} angle={angle} setAngle={setAngle} /></div>
          )}
          {/* Couleurs toujours à portée : changement instantané de l'aperçu */}
          {cle !== 'couleur' && cle !== 'modele' && p.couleurChoix !== false && <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-3">
            <span className="text-sm font-bold">{nomCouleur(corps)}</span>
            <Pastilles petit valeur={corps} choisir={setCorps} liste={couleursCourtes} />
          </div>}
        </section>

        {/* Étape en cours */}
        <section aria-label={`Étape ${n + 1} sur ${etapes.length}`} className="carte p-5 md:self-start md:p-6">
          <p className="text-sm font-bold text-gris">Étape {n + 1} sur {etapes.length}</p>
          <h2 className="mb-5 mt-0.5 font-sans text-2xl font-extrabold">{etapes[n][1]}</h2>
          <div key={cle} className="panneau-ouvre">{panneaux[cle]}</div>
          {msg && <p role="alert" className="mt-4 rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm font-semibold text-alerte">{msg}</p>}
          {!derniere && (
            <div className="mt-6 hidden gap-2 md:flex">
              {n > 0 && <button type="button" onClick={() => setEtape(n - 1)} className="btn-contour">Retour</button>}
              <button type="button" onClick={() => setEtape(n + 1)} disabled={!suivantOk} className="btn-noir flex-1">Suivant : {etapes[n + 1][1]} <Icone nom="fleche" taille={18} /></button>
            </div>
          )}
          {derniere && n > 0 && <button type="button" onClick={() => setEtape(n - 1)} className="mt-4 hidden text-sm font-bold text-gris underline md:inline">Retour</button>}
        </section>
        {sauvee && <CreationSauvee creation={sauvee} fermer={() => setSauvee(null)} />}
      </div>

      {/* Barre mobile : prix et étape suivante */}
      {!derniere && (
        <div className="fixed inset-x-0 bottom-16 z-30 flex items-center gap-3 border-t border-[#E1E7ED] bg-white px-4 py-3 md:hidden">
          {n > 0 && <button type="button" onClick={() => setEtape(n - 1)} className="btn-contour !px-3" aria-label="Étape précédente"><Icone nom="retour" taille={18} /></button>}
          <div className="min-w-0 flex-1"><p className="text-xs text-gris">{estimatif ? 'Prix estimé' : 'Prix'}</p><p key={total} className="valeur-maj text-xl font-extrabold leading-tight">{prixTexte}</p></div>
          <button type="button" onClick={() => setEtape(n + 1)} disabled={!suivantOk} className="btn-noir">Suivant <Icone nom="fleche" taille={18} /></button>
        </div>
      )}
    </Conteneur>
  )
}
