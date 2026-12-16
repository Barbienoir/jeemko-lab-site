import { useEffect, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { PRODUITS, COULEURS, TAILLES, LIMITES, fcfa, prixUnitaire, devis } from './data.js'
import { Icone, Visuel, Conteneur } from './ui.jsx'
import { Visionneuse, analyserStl, Compteur } from './pages2.jsx'
import { Scene3D, MODELES_3D, svgVersContours, lireStl, caracteresOk } from './moteur3d.js'

const ETAPES = ['Modèle', 'Couleur', 'Texte ou prénom', 'Logo ou motif', 'Fichier STL']
const DERNIERE = 3 // parcours de démo : Modèle → Couleur → Texte → Logo, puis commande (le STL reste accessible par son onglet)
const POLICES_3D = [['bric', 'Bricolage', 'grotesque', '"Bricolage Grotesque"'], ['manr', 'Manrope', 'ronde', 'Manrope']]
const hex = (id) => (COULEURS.find((c) => c.id === id) || COULEURS[0]).hex
const nomCouleur = (id) => (COULEURS.find((c) => c.id === id) || COULEURS[0]).nom
const PARTIES = { corps: 'Corps de la pièce', texte: 'Texte en relief', logo: 'Logo en relief' }
const ECHELLE = { S: 0.85, M: 1, L: 1.18 }

function Pastilles({ valeur, choisir, petit = false }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {COULEURS.map((c) => (
        <button key={c.id} type="button" disabled={c.rupture} aria-pressed={valeur === c.id} aria-label={`${c.nom}${c.rupture ? ', épuisé' : ''}`} title={c.nom} onClick={() => choisir(c.id)}
          className={`${petit ? 'h-10 w-10' : 'h-12 w-12'} rounded-full border border-white shadow-[inset_0_-3px_6px_rgba(0,0,0,.15),0_2px_6px_rgba(30,60,90,.2)] transition disabled:cursor-not-allowed disabled:opacity-30 ${valeur === c.id ? 'ring-[3px] ring-encre ring-offset-2 ring-offset-white' : 'hover:scale-105'}`}
          style={{ background: c.hex }} />
      ))}
    </div>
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

export function Studio() {
  const { route, aller, ajouterAuPanier } = useApp()
  const p = PRODUITS.find((x) => x.id === route.id) || PRODUITS.find((x) => x.id === 'support-tel')
  const modele3d = MODELES_3D[p.id]
  const [etape, setEtape] = useState(0)
  const [corps, setCorps] = useState('ambre')
  const [couleurTexte, setCouleurTexte] = useState('noir')
  const [identique, setIdentique] = useState(false)
  const [texte, setTexte] = useState(p.id === 'chiffre' ? '7' : p.texteMax ? 'AWA' : '')
  const [police, setPolice] = useState('bric')
  const [taille, setTaille] = useState('S')
  const [logo, setLogo] = useState(null) // { nom, contours } ou { nom, image }
  const [stl, setStl] = useState(null) // { nom, geo, tri, etanche, problemes, g, h }
  const [msg, setMsg] = useState('')
  const [vue, setVue] = useState('recentrer')
  const [imp, setImp] = useState(null) // état de l'import STL : chargement, ok, format, lourd, illisible
  const [qte, setQte] = useState(1)
  const [partie, setPartie] = useState(null)
  const [mesure, setMesure] = useState(null)
  const [sans3d, setSans3d] = useState(false)
  const [angle, setAngle] = useState({ x: -12, y: -24 })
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
      const m = s.construire({ modele: stl ? 'stl' : modele3d, texte: stl ? '' : texte, police, logo: stl ? null : logo, stl: stl?.geo, echelle: tailleOk ? ECHELLE[taille] : 1 })
      setMesure(m)
    } catch (e) { setMsg(`Le modèle n’a pas pu être construit : ${e.message}`) }
  }, [texte, police, logo, stl, taille, modele3d, avec3d, tailleOk])
  useEffect(() => { scene.current?.recentrer() }, [stl, modele3d, avec3d])

  // Prix et chiffres affichés
  const f = (TAILLES.find((t) => t.id === taille) || TAILLES[1]).facteur
  // Fichier STL : devis détaillé (Matière + Temps machine + Options + Marge). Catalogue : prix validé.
  const detail = stl ? devis({ g: stl.g, h: stl.h, cat: p.cat }) : null
  const unitaire = detail ? detail.total : prixUnitaire(p, { taille: tailleOk ? taille : 'M', texte: !!texte, logo: !!logo })
  const total = unitaire * qte
  const grammes = stl ? stl.g : p.g * (tailleOk ? f : 1)
  const heures = stl ? stl.h : p.h * (tailleOk ? f : 1)
  const duree = `${Math.floor(heures)} h ${String(Math.round((heures % 1) * 60 / 5) * 5).padStart(2, '0')}`
  const estimatif = !!stl
  const bloque = stl?.problemes.some((x) => x.startsWith('Dépasse') || x.startsWith('Fichier vide'))

  const saisirTexte = (v) => {
    const brut = v.toUpperCase()
    const bons = [...brut].filter(caracteresOk).join('').slice(0, p.texteMax || 12)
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
  const chargerStl = async (fichier) => {
    setMsg(''); if (!fichier) return
    const nom = fichier.name, taille = fichier.size
    if (!/\.stl$/i.test(nom)) return setImp({ etat: 'format', nom, taille })
    if (taille > LIMITES.stlMo * 1024 * 1024) return setImp({ etat: 'lourd', nom, taille })
    setImp({ etat: 'chargement', nom, taille })
    try {
      const buf = await fichier.arrayBuffer()
      await new Promise((r) => setTimeout(r, 700)) // laisse voir l'analyse
      const info = lireStl(buf); const est = analyserStl(buf, p.cat)
      setStl({ nom, ...info, g: est.g, h: est.h })
      setImp({ etat: 'ok', nom, taille })
    } catch (e) { setImp({ etat: 'illisible', nom, taille, detail: e.message }) }
  }
  const ligne = () => ({ id: p.id, couleur: corps, couleurTexte: teinteTexte, texte, police: police === 'bric' ? 'grotesque' : 'ronde', taille: tailleOk ? taille : 'M', relief: 'relief', logo: logo?.image || (logo ? 'svg' : null), qte, stl: stl ? { nom: stl.nom, g: stl.g, h: stl.h } : null, prix: unitaire })
  const valider = () => { ajouterAuPanier(ligne()); aller('commande') }
  const ajouter = () => { ajouterAuPanier(ligne()) }

  const resume = [
    ['Couleur', `${nomCouleur(corps)}${(texte || logo) && !stl && !identique ? ` · texte ${nomCouleur(teinteTexte).toLowerCase()}` : ''}`],
    ['Texte', stl ? 'Sans objet' : texte || 'Aucun'],
    ['Logo', stl ? 'Sans objet' : logo ? logo.nom : 'Aucun'],
    ['Dimensions', mesure ? mesure.dims.map((x) => Math.round(x)).join(' × ') + ' mm' : p.dims],
    ['Poids estimé', `${Math.round(grammes)} g`],
    ['Temps d’impression estimé', duree],
  ]

  const panneau = [
    // 1 · Modèle : un seul modèle en démo, que l'on suit de A à Z jusqu'au suivi de commande
    <div key="m" className="space-y-3">
      <p className="text-xs font-extrabold uppercase tracking-wider text-gris">Modèle de la démo</p>
      <div aria-current="true" className="flex items-center gap-2.5 rounded-2xl border border-encre bg-white p-2 text-sm shadow-verre">
        <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-gradient-to-br from-white to-glace/70 p-1"><Visuel produit={p} className="h-full w-full" /></span>
        <span className="min-w-0 flex-1"><span className="block font-bold leading-tight">{p.nom}</span><span className="text-xs text-gris">{modele3d ? 'Aperçu 3D' : 'Aperçu simple'} · dès {fcfa(prixUnitaire(p, { taille: 'S' }))}</span></span>
        <Icone nom="ok" taille={20} className="mr-1 flex-none text-valide" />
      </div>
      <ol className="space-y-1.5 rounded-2xl bg-citron/60 p-3 text-[13px] font-semibold">
        {['Choisir la couleur', 'Écrire le prénom', 'Ajouter un logo (facultatif)', 'Valider : coordonnées et paiement simulé', 'Recevoir le reçu (QR code) et le lien de suivi'].map((t, i) => <li key={t} className="flex gap-2"><span className="grid h-5 w-5 flex-none place-items-center rounded-full bg-encre text-[11px] text-ambre">{i + 1}</span>{t}</li>)}
      </ol>
      <a href="#/catalogue" className="inline-block text-sm font-bold text-olive underline underline-offset-4">Personnaliser un autre objet du catalogue</a>
    </div>,
    // 2 · Couleur
    <div key="c" className="space-y-4">
      <div><p className="etiquette">Corps de la pièce : {nomCouleur(corps)}</p><Pastilles valeur={corps} choisir={setCorps} /></div>
      {!stl && (texte || logo) && (
        <div>
          <label className="mb-2 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={identique} onChange={(e) => setIdentique(e.target.checked)} className="h-5 w-5 accent-encre" /> Texte de la même couleur</label>
          {!identique && <><p className="etiquette">Texte et logo : {nomCouleur(couleurTexte)}</p><Pastilles valeur={couleurTexte} choisir={setCouleurTexte} /></>}
        </div>
      )}
      {tailleOk && <fieldset><legend className="etiquette">Taille</legend><div className="flex gap-2">{TAILLES.map((t) => (<button key={t.id} type="button" aria-pressed={taille === t.id} onClick={() => setTaille(t.id)} className={`puce min-w-[52px] justify-center ${taille === t.id ? 'puce-on' : ''}`}>{t.nom}</button>))}</div></fieldset>}
      <p className="text-xs text-gris">PLA+ en stock. Rouge momentanément épuisé.</p>
    </div>,
    // 3 · Texte
    p.texteMax > 0 && !stl ? (
      <div key="t" className="space-y-4">
        <div>
          <label htmlFor="texte3d" className="etiquette">Votre texte ({p.texteMax} caractères)</label>
          <div className="relative"><input id="texte3d" value={texte} onChange={(e) => saisirTexte(e.target.value)} className="champ pr-16 font-bold tracking-wide" placeholder="AWA" aria-describedby="texte3d-aide" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gris">{texte.length}/{p.texteMax}</span></div>
        </div>
        <fieldset><legend className="etiquette">Police</legend>
          <div className="grid grid-cols-2 gap-2">{POLICES_3D.map(([id, nom, , css]) => (<button key={id} type="button" aria-pressed={police === id} onClick={() => setPolice(id)} className={`rounded-xl border px-3 py-3 text-left font-bold ${police === id ? 'border-encre bg-white ring-1 ring-encre' : 'border-white/80 bg-white/60'}`} style={{ fontFamily: css }}>{nom}</button>))}</div>
        </fieldset>
        <p id="texte3d-aide" className="text-xs text-gris">Lettres, chiffres et accents courants. Laissez vide pour retirer le texte.</p>
      </div>
    ) : <p key="t" className="text-[15px] text-gris">{stl ? 'Le texte ne s’ajoute pas sur un fichier importé.' : 'Ce modèle ne porte pas de texte.'}</p>,
    // 4 · Logo
    !stl ? (
      <div key="l" className="space-y-3">
        <label className="btn-contour w-full cursor-pointer"><Icone nom="envoi" taille={18} /> {logo ? 'Changer le logo' : 'Importer un logo'}<input type="file" accept=".svg,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => { chargerLogo(e.target.files[0]); e.target.value = '' }} /></label>
        {logo && <div className="flex items-center justify-between rounded-xl bg-white/70 p-3 text-sm"><span className="truncate font-bold">{logo.nom}</span><button type="button" onClick={() => setLogo(null)} className="font-bold text-olive underline">Retirer</button></div>}
        <p className="text-xs text-gris">{`SVG en une couleur : converti en relief de 1,8 mm. PNG ou JPG jusqu’à ${LIMITES.logoMo} Mo : aperçu à plat, l’atelier le vectorise avant impression.`}</p>
      </div>
    ) : <p key="l" className="text-[15px] text-gris">Le logo ne s’ajoute pas sur un fichier importé.</p>,
    // 5 · STL
    <div key="s" className="space-y-3">
      <label className="btn-contour w-full cursor-pointer"><Icone nom="fichier" taille={18} /> {stl ? 'Changer de fichier' : 'Importer un fichier .STL'}<input type="file" accept=".stl,model/stl" className="sr-only" onChange={(e) => { chargerStl(e.target.files[0]); e.target.value = '' }} /></label>
      {imp && <EtatImport imp={imp} fermer={() => setImp(null)} />}
      {stl && (
        <div className="space-y-2 rounded-xl bg-white/70 p-3 text-sm">
          <p className="font-bold">{stl.nom}</p>
          <p className="text-gris">{stl.tri.toLocaleString('fr-FR')} triangles · étanche : {stl.etanche}</p>
          {stl.problemes.length ? stl.problemes.map((x) => <p key={x} className="font-semibold text-alerte">{x}</p>) : <p className="font-semibold text-valide">Fichier conforme</p>}
          <button type="button" onClick={() => { setStl(null); setImp(null) }} className="font-bold text-olive underline">Revenir au modèle {p.nom.toLowerCase()}</button>
        </div>
      )}
      <p className="text-xs text-gris">{`Plateau maximal ${LIMITES.plateau}, fichier jusqu’à ${LIMITES.stlMo} Mo. Le prix est estimé, puis confirmé par l’atelier avant l’acompte.`}</p>
    </div>,
  ]

  return (
    <Conteneur className="py-6 pb-32 md:pb-10">
      <p className="surtitre mb-2">Studio de personnalisation 3D</p>
      <h1 className="text-[34px] font-extrabold leading-[1.02] md:text-5xl">Cliquez sur l’objet, <mark className="rounded-xl bg-ambre px-2 text-encre [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">changez ce que vous voulez.</mark></h1>
      <p className="mt-3 text-gris">Couleur, texte, logo : touchez la partie à modifier directement dans l’aperçu.</p>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[260px_minmax(0,1fr)_300px]">
        {/* Étapes */}
        <section aria-label="Étapes de personnalisation" className="carte order-2 p-3 lg:order-1 lg:self-start">
          <div role="tablist" aria-label="Étapes" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:flex-col lg:overflow-visible">
            {ETAPES.map((t, i) => (
              <button key={t} role="tab" type="button" aria-selected={etape === i} onClick={() => setEtape(i)}
                className={`flex min-h-[44px] flex-none items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-left text-sm font-bold transition ${etape === i ? 'bg-encre text-creme shadow-[0_8px_18px_-10px_rgba(14,22,33,.8)]' : 'border border-white/80 bg-white/60 hover:bg-white'}`}>
                <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${etape === i ? 'bg-ambre text-encre' : 'bg-pierre'}`}>{i + 1}</span>{t}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="mt-4 px-1 pb-1">{panneau[etape]}</div>
          <div className="mt-4 flex gap-2 border-t border-pierre/70 px-1 pt-3">
            {etape > 0 && <button type="button" onClick={() => setEtape(etape - 1)} className="btn-contour !min-h-[44px] flex-none !px-3 text-sm" aria-label="Étape précédente"><Icone nom="retour" taille={18} /></button>}
            {etape < DERNIERE
              ? <button type="button" onClick={() => setEtape(etape + 1)} className="btn-noir !min-h-[44px] flex-1 text-sm">Suivant : {ETAPES[etape + 1]} <Icone nom="fleche" taille={18} /></button>
              : <button type="button" onClick={valider} disabled={bloque} className="btn-primaire !min-h-[44px] flex-1 text-sm">Valider et commander <Icone nom="fleche" taille={18} /></button>}
          </div>
          {msg && (
            <p role="alert" className="mx-1 mt-3 rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm font-semibold text-alerte">
              {msg === 'trop-lourd' ? <>{`Fichier de plus de ${LIMITES.stlMo} Mo : nous le traitons en `}<a href="#/pro" className="underline">demande sur mesure</a>.</> : msg}
            </p>
          )}
        </section>

        {/* Aperçu 3D */}
        <section aria-label="Aperçu 3D" className="carte order-1 overflow-hidden p-2 lg:order-2">
          {avec3d ? (
            <div ref={hote} className="relative h-[360px] overflow-hidden rounded-[1.25rem] bg-gradient-to-b from-white to-[#E4EDF4] sm:h-[460px] lg:h-[540px]">
              <span className="absolute left-3 top-3 z-10 rounded-full bg-[#E3F5EA] px-3 py-1 text-xs font-bold text-valide">Qualité PLA+ 0,2 mm</span>
              {partie && (
                <div role="dialog" aria-label={PARTIES[partie]} className="verre absolute right-3 top-3 z-20 w-[min(300px,calc(100%-24px))] rounded-3xl p-4">
                  <div className="mb-3 flex items-center justify-between"><p className="font-titre text-lg font-extrabold">{PARTIES[partie]}</p><button type="button" onClick={() => setPartie(null)} aria-label="Fermer" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white"><Icone nom="croix" taille={18} /></button></div>
                  {partie === 'corps' ? <Pastilles petit valeur={corps} choisir={setCorps} /> : <Pastilles petit valeur={teinteTexte} choisir={(c) => { setIdentique(false); setCouleurTexte(c) }} />}
                  {partie === 'texte' && <button type="button" onClick={() => { setEtape(2); setPartie(null) }} className="mt-3 text-sm font-bold text-olive underline">Modifier le texte</button>}
                </div>
              )}
              <div className="absolute inset-x-0 bottom-3 z-10 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] sm:justify-center">
                {[['Face', 'face'], ['Dos', 'dos'], ['Profil', 'profil'], ['360°', 'pivoter'], ['Dessus', 'dessus'], ['Recentrer', 'recentrer']].map(([t, fn]) => (
                  <button key={t} type="button" aria-pressed={vue === fn} onClick={() => { scene.current?.[fn](); setVue(fn) }} className={`min-h-[40px] flex-none rounded-2xl px-3 text-sm font-bold transition ${vue === fn ? 'bg-encre text-creme' : 'verre hover:bg-white'}`}>{t}</button>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-2"><Visionneuse produit={p} couleur={corps} texte={texte} police={police === 'bric' ? 'grotesque' : 'ronde'} logo={logo?.image} angle={angle} setAngle={setAngle} /></div>
          )}
          <p className="px-3 pb-2 pt-3 text-sm text-gris">{avec3d ? 'Cliquez sur une partie de l’objet pour la modifier. Glissez pour tourner, molette ou deux doigts pour zoomer.' : sans3d ? 'Votre appareil n’affiche pas la 3D : voici un aperçu simplifié.' : 'Aperçu simplifié pour ce modèle. L’atelier vous envoie une photo avant fabrication.'}</p>
        </section>

        {/* Récapitulatif */}
        <aside aria-label="Récapitulatif" className="carte order-3 hidden p-5 md:block lg:self-start">
          <h2 className="font-titre text-2xl font-extrabold leading-tight">{stl ? stl.nom : p.nom}</h2>
          <span className="mt-1 inline-block rounded-full bg-citron px-2.5 py-0.5 text-xs font-bold">{stl ? 'Fichier importé' : 'Personnalisable'}</span>
          <dl className="mt-4 space-y-2.5 text-sm">
            {resume.map(([k, v]) => (<div key={k} className="flex justify-between gap-3 border-b border-pierre/70 pb-2.5"><dt className="text-gris">{k}</dt><dd className="max-w-[60%] truncate text-right font-bold">{v}</dd></div>))}
          </dl>
          <div className="mt-4 flex items-center justify-between"><span className="text-sm font-bold">Quantité</span><Compteur v={qte} set={setQte} /></div>
          <div className="mt-4">
            <p className="text-xs font-semibold text-gris">{estimatif ? 'Prix estimatif · confirmé par l’atelier' : 'Prix'}</p>
            <p key={total} className="valeur-maj text-3xl font-extrabold" aria-live="polite">{fcfa(total)}</p>
            <p className="text-sm text-gris">Acompte {fcfa(total / 2)} · fabriqué en {p.delai}</p>
            {detail && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-bold text-olive">Détail du devis (1 pièce)</summary>
                <dl className="mt-2 space-y-1">
                  {[['Matière (' + Math.round(grammes) + ' g)', detail.matiere], ['Temps machine (' + duree + ')', detail.machine], ['Options (incluses)', detail.options], ['Marge atelier', detail.marge]].map(([k, v]) => (<div key={k} className="flex justify-between gap-3"><dt className="text-gris">{k}</dt><dd className="font-bold">{fcfa(v)}</dd></div>))}
                </dl>
                <p className="mt-1 text-xs text-gris">Estimation arrondie au 500 FCFA supérieur, confirmée par l’atelier avant l’acompte.</p>
              </details>
            )}
          </div>
          <button type="button" onClick={valider} disabled={bloque} className="btn-primaire mt-4 w-full flex-col !gap-0 py-2 text-[15px] uppercase leading-tight">Valider et commander<span className="text-sm normal-case">{fcfa(total)}</span></button>
          <button type="button" onClick={ajouter} disabled={bloque} className="btn-contour mt-2 w-full text-sm">Ajouter au panier et continuer</button>
          <p className="mt-3 text-center text-xs text-gris">Wave · Orange Money · solde à la livraison</p>
        </aside>
      </div>

      {/* Barre mobile */}
      <div className="fixed inset-x-0 bottom-16 z-30 flex items-center gap-3 border-t border-white/80 bg-white/80 px-4 py-3 backdrop-blur-xl md:hidden">
        <div className="flex-1"><p className="text-xs font-semibold text-gris">{estimatif ? 'Prix estimatif' : 'Prix'}{qte > 1 ? ` · ${qte} pièces` : ''}</p><p key={total} className="valeur-maj text-2xl font-extrabold leading-none" aria-live="polite">{fcfa(total)}</p></div>
        <button type="button" onClick={valider} disabled={bloque} className="btn-primaire flex-col !gap-0 px-4 py-1.5 text-sm uppercase leading-tight">Valider et commander<span className="text-xs normal-case">{fcfa(total)}</span></button>
      </div>
    </Conteneur>
  )
}
