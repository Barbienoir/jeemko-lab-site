import { useEffect, useState } from 'react'
import { useApp, telPropre } from './store.jsx'
import { PRODUITS, AVIS_EXEMPLES, TEMOIGNAGES, AFFICHER_EXEMPLES, moyenneNotes, noteAffichee } from './data.js'
import { Icone, Pastille, Conteneur } from './ui.jsx'

/* ======================================================================
   Avis clients (fiches produit) et témoignages (accueil, Réalisations).
   Un avis vient d'une commande livrée : code JKL + téléphone, puis relecture
   par l'atelier avant publication. Le contenu d'exemple est toujours signalé.
   ====================================================================== */

const dateLongue = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const initiales = (nom = '') => nom.replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/).slice(0, 2).map((m) => m[0]?.toUpperCase()).join('') || '?'
const nomPublic = (prenom = '', nom = '') => `${prenom.trim()}${nom.trim() ? ` ${nom.trim()[0].toUpperCase()}.` : ''}`

/* Avis visibles d'un produit : les vrais avis publiés, sinon les exemples signalés */
function useAvisProduit(id) {
  const { avis } = useApp()
  const vrais = avis.filter((a) => a.produit === id && a.statut === 'publie')
  if (vrais.length || !AFFICHER_EXEMPLES) return { liste: vrais, exemples: false }
  return { liste: AVIS_EXEMPLES.filter((a) => a.produit === id), exemples: true }
}

/* Atome · Rating : étoiles en lecture seule (demi-étoile arrondie à l'entier le plus proche) */
export function Etoiles({ note, taille = 18, className = '' }) {
  const pleines = Math.round(note)
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={`Note : ${noteAffichee(note)} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Icone key={i} nom="etoile" taille={taille} plein={i <= pleines} className={i <= pleines ? 'text-ambre' : 'text-pierre'} />)}
    </span>
  )
}

/* Atome · Rating Input : 5 boutons radio, utilisables au clavier */
function SaisieNote({ valeur, changer }) {
  const [survol, setSurvol] = useState(0)
  const LIBELLES = ['Décevant', 'Moyen', 'Bien', 'Très bien', 'Excellent']
  const vue = survol || valeur
  return (
    <fieldset>
      <legend className="etiquette">Votre note</legend>
      <div className="flex items-center gap-1" onMouseLeave={() => setSurvol(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <label key={i} className="cursor-pointer rounded-lg p-0.5 focus-within:ring-2 focus-within:ring-encre" onMouseEnter={() => setSurvol(i)}>
            <input type="radio" name="note" value={i} checked={valeur === i} onChange={() => changer(i)} className="sr-only" />
            <span className="sr-only">{`${i} sur 5 · ${LIBELLES[i - 1]}`}</span>
            <Icone nom="etoile" taille={34} plein={i <= vue} className={`transition-transform duration-150 ${i <= vue ? 'scale-105 text-ambre' : 'text-pierre'}`} />
          </label>
        ))}
        <span className="ml-2 text-sm font-bold text-gris" aria-hidden="true">{vue ? LIBELLES[vue - 1] : ''}</span>
      </div>
    </fieldset>
  )
}

/* Atome · Avatar à initiales (UI kit : cercle ambre, texte encre) */
function Avatar({ nom, taille = 40 }) {
  return <span className="grid flex-none place-items-center rounded-full bg-ambre font-extrabold text-[#0E1621]" style={{ width: taille, height: taille, fontSize: taille * 0.36 }} aria-hidden="true">{initiales(nom)}</span>
}

const PastilleExemple = () => <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-gris/60 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-gris">Exemple</span>

/* Molécule · Review Card */
export function CarteAvis({ a }) {
  return (
    <article className="carte p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Avatar nom={a.prenom} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">{a.prenom}{a.exemple ? <PastilleExemple /> : <Pastille ton="vert"><Icone nom="ok" taille={12} /> Achat vérifié</Pastille>}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-gris"><Etoiles note={a.note} taille={15} /><time dateTime={a.date}>{dateLongue(a.date)}</time></p>
        </div>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed">{a.texte}</p>
    </article>
  )
}

/* Molécule · Rating Summary : moyenne, nombre d'avis, répartition par note */
function ResumeNotes({ liste }) {
  const m = moyenneNotes(liste)
  return (
    <div className="carte flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-6">
      <div className="text-center sm:w-36 sm:flex-none">
        <p className="font-titre text-5xl font-extrabold leading-none">{noteAffichee(m)}</p>
        <Etoiles note={m} className="mt-2" />
        <p className="mt-1 text-sm font-semibold text-gris">{`${liste.length} avis`}</p>
      </div>
      <ul className="flex-1 space-y-1.5" aria-label="Répartition des notes">
        {[5, 4, 3, 2, 1].map((n) => {
          const k = liste.filter((a) => a.note === n).length
          return (
            <li key={n} className="flex items-center gap-2 text-sm">
              <span className="w-8 flex-none font-bold">{n} <span aria-hidden="true">★</span><span className="sr-only">étoiles</span></span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-pierre" aria-hidden="true"><span className="block h-full rounded-full bg-ambre" style={{ width: `${liste.length ? (k / liste.length) * 100 : 0}%` }} /></span>
              <span className="w-6 flex-none text-right font-semibold text-gris">{k}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* Résumé compact sous le titre de la fiche : renvoie vers l'onglet Avis */
export function NoteProduit({ id, ouvrir }) {
  const { liste, exemples } = useAvisProduit(id)
  if (!liste.length) return null
  return (
    <button type="button" onClick={ouvrir} className="mt-2 inline-flex items-center gap-2 rounded-lg text-sm font-bold hover:underline">
      <Etoiles note={moyenneNotes(liste)} taille={17} />
      <span>{noteAffichee(moyenneNotes(liste))}</span>
      <span className="text-gris">{`(${liste.length} avis${exemples ? ' d’exemple' : ''})`}</span>
    </button>
  )
}

/* Organisme · onglet « Avis clients » de la fiche produit */
export function AvisProduit({ p, formulaireOuvert = false }) {
  const { liste, exemples } = useAvisProduit(p.id)
  const [form, setForm] = useState(formulaireOuvert)
  return (
    <div className="space-y-4">
      {exemples && <p className="rounded-xl border border-dashed border-gris/50 p-3 text-sm text-gris"><b className="text-encre">Avis d’exemple.</b> Ces avis illustrent la maquette : ils ne viennent pas de vrais clients et seront remplacés par les premiers avis vérifiés.</p>}
      {liste.length ? <ResumeNotes liste={liste} /> : <p className="text-gris">Pas encore d’avis sur cet objet. Les avis sont publiés après une commande livrée, avec achat vérifié.</p>}
      {form ? <FormulaireAvis p={p} fermer={() => setForm(false)} /> : (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setForm(true)} className="btn-contour"><Icone nom="etoile" taille={18} /> Donner mon avis</button>
          <span className="text-sm text-gris">Réservé aux commandes livrées.</span>
        </div>
      )}
      {liste.length > 0 && <div className="grid gap-3">{liste.map((a) => <CarteAvis key={a.id} a={a} />)}</div>}
    </div>
  )
}

/* Organisme · Review Form : vérifie la commande, puis envoie l'avis en relecture */
function FormulaireAvis({ p, fermer }) {
  const { commandes, avis, setAvis, signaler } = useApp()
  const [v, setV] = useState({ code: '', tel: '', note: 0, texte: '', prenom: '', nom: '' })
  const [err, setErr] = useState('')
  const [envoye, setEnvoye] = useState(false)
  const maj = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const envoyer = (e) => {
    e.preventDefault()
    const code = v.code.trim().toUpperCase()
    const c = commandes.find((x) => x.code.toUpperCase() === code)
    if (!c || c.tel !== telPropre(v.tel)) return setErr('Aucune commande ne correspond. Vérifiez le code (format JKL-0000) et le téléphone utilisé.')
    if (c.statut !== 4) return setErr('Vous pourrez donner votre avis dès que la commande sera livrée.')
    if (!c.lignes.some((l) => l.nom.startsWith(p.nom))) return setErr('Cet objet ne fait pas partie de cette commande.')
    if (avis.some((a) => a.code === c.code && a.produit === p.id)) return setErr('Vous avez déjà donné votre avis sur cet objet pour cette commande.')
    if (!v.note) return setErr('Choisissez une note de 1 à 5 étoiles.')
    if (v.texte.trim().length < 10) return setErr('Écrivez quelques mots sur votre objet (10 caractères au moins).')
    if (!v.prenom.trim()) return setErr('Indiquez votre prénom.')
    const a = { id: 'av' + Date.now().toString(36), produit: p.id, note: v.note, texte: v.texte.trim().slice(0, 600), prenom: nomPublic(v.prenom, v.nom), code: c.code, tel: c.tel, date: new Date().toISOString(), statut: 'attente' }
    setAvis((l) => [a, ...l])
    signaler({ pour: 'atelier', type: 'avis', titre: 'Nouvel avis à relire', texte: `${a.note}/5 · ${p.nom} · ${c.code}`, lien: 'admin/avis' })
    setErr(''); setEnvoye(true)
  }
  if (envoye) return (
    <div className="carte flex items-start gap-3 p-5" role="status">
      <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-valide text-white"><Icone nom="ok" /></span>
      <div><p className="font-bold">Merci pour votre avis !</p><p className="text-[15px] text-gris">L’atelier le relit et le publie sous 48 h.</p><button type="button" onClick={fermer} className="mt-2 text-sm font-bold underline">Fermer</button></div>
    </div>
  )
  return (
    <form onSubmit={envoyer} noValidate className="carte space-y-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div><h3 className="font-sans text-lg font-extrabold">Donner mon avis</h3><p className="text-sm text-gris">Pour vérifier l’achat, indiquez le code de suivi et le téléphone de la commande.</p></div>
        <button type="button" onClick={fermer} className="grid h-10 w-10 flex-none place-items-center rounded-full hover:bg-pierre" aria-label="Fermer"><Icone nom="croix" taille={20} /></button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="av-code" className="etiquette">Code de suivi</label><input id="av-code" value={v.code} onChange={maj('code')} placeholder="JKL-1042" className="champ uppercase" /></div>
        <div><label htmlFor="av-tel" className="etiquette">Téléphone</label><input id="av-tel" type="tel" inputMode="numeric" value={v.tel} onChange={maj('tel')} placeholder="77 123 45 67" className="champ" /></div>
      </div>
      <SaisieNote valeur={v.note} changer={(note) => setV({ ...v, note })} />
      <div><label htmlFor="av-texte" className="etiquette">Votre avis</label><textarea id="av-texte" value={v.texte} onChange={maj('texte')} rows={4} maxLength={600} placeholder="Qualité, couleur, délai, livraison…" className="champ py-3" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="av-prenom" className="etiquette">Prénom</label><input id="av-prenom" value={v.prenom} onChange={maj('prenom')} autoComplete="given-name" className="champ" /></div>
        <div><label htmlFor="av-nom" className="etiquette">Nom <span className="font-semibold text-gris">(seule l’initiale est affichée)</span></label><input id="av-nom" value={v.nom} onChange={maj('nom')} autoComplete="family-name" className="champ" /></div>
      </div>
      {err && <p role="alert" className="rounded-xl border border-alerte bg-[#FBEBEB] p-3 text-sm font-semibold text-alerte">{err}</p>}
      <div className="flex flex-wrap items-center gap-3"><button type="submit" className="btn-primaire">Envoyer mon avis</button><span className="text-sm text-gris">Publié après relecture par l’atelier.</span></div>
      <p className="text-sm text-gris">Pour la démo : commande <b>JKL-1041</b>, téléphone <b>77 111 22 33</b>, sur le support de téléphone.</p>
    </form>
  )
}

/* Témoignages visibles : les avis mis en avant par l'atelier et les vrais témoignages de data.js,
   sinon les exemples signalés */
function useTemoignages() {
  const { avis } = useApp()
  const vitrine = avis.filter((a) => a.statut === 'publie' && a.vitrine).map((a) => ({
    id: a.id, citation: a.texte, nom: a.prenom, note: a.note, produit: a.produit, verifie: true,
    role: `A commandé : ${PRODUITS.find((p) => p.id === a.produit)?.nom || 'un objet'}`,
  }))
  const vrais = [...vitrine, ...TEMOIGNAGES.filter((t) => !t.exemple)]
  if (vrais.length || !AFFICHER_EXEMPLES) return { liste: vrais.slice(0, 6), exemples: false }
  return { liste: TEMOIGNAGES.filter((t) => t.exemple), exemples: true }
}

/* Organisme · Testimonials (« Avis client ») : titre manuscrit, note dans une pastille blanche,
   carte blanche centrée avec grands guillemets ambre et nom du client dans une étiquette ambre.
   Un témoignage à la fois, flèches et points ; défilement automatique coupé au survol,
   au focus et quand l'appareil demande moins d'animations. */
export function Temoignages({ titre = 'Avis client', className = '' }) {
  const { liste, exemples } = useTemoignages()
  const [i, setI] = useState(0)
  const [pause, setPause] = useState(false)
  const n = liste.length
  useEffect(() => {
    if (n < 2 || pause || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setI((x) => (x + 1) % n), 7000)
    return () => clearInterval(id)
  }, [n, pause])
  if (!n) return null
  const t = liste[i % n]
  const aller = (d) => setI((x) => (x + d + n) % n)
  return (
    <section aria-labelledby="titre-temoignages" aria-roledescription="carrousel" className={`relative overflow-hidden pb-6 pt-14 md:pb-8 md:pt-20 ${className}`}>
      <div className="points absolute inset-0 opacity-50" aria-hidden="true" />
      <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-ambre/30 blur-3xl" aria-hidden="true" />
      <Conteneur className="relative flex flex-col items-center text-center">
        <h2 id="titre-temoignages" className="font-manuscrite text-[56px] font-bold leading-none tracking-normal text-encre md:text-[76px]">{titre}</h2>
        <div className="-mt-1 grid h-12 min-w-[220px] place-items-center rounded-2xl bg-white px-6 shadow-verre md:min-w-[260px]">
          {t.note ? <Etoiles note={t.note} taille={30} /> : <span className="text-sm font-bold text-gris">Clients de l’atelier</span>}
        </div>
        {exemples && <p className="mt-3 text-sm text-gris"><b className="text-encre">Témoignages d’exemple</b> pour la maquette.</p>}
        <div className="relative mt-10 w-full max-w-2xl" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)} onFocus={() => setPause(true)} onBlur={() => setPause(false)}>
          <figure key={t.id} aria-roledescription="diapositive" aria-label={`${(i % n) + 1} sur ${n}`} className="apparait-doux relative rounded-3xl bg-white px-8 pb-14 pt-12 shadow-verre sm:px-20 sm:pt-12">
            <span className="absolute left-4 top-1 font-titre text-[88px] font-extrabold leading-none text-ambre sm:left-6 sm:text-[110px]" aria-hidden="true">“</span>
            <blockquote className="relative text-[18px] font-semibold leading-relaxed text-encre sm:text-[21px]">{t.citation}</blockquote>
            {t.role && <p className="relative mt-4 text-sm font-semibold text-gris">{t.role}</p>}
            {t.exemple && <span className="relative mt-3 inline-block"><PastilleExemple /></span>}
            <span className="absolute -bottom-6 right-4 font-titre text-[88px] font-extrabold leading-none text-ambre sm:right-6 sm:text-[110px]" aria-hidden="true">”</span>
            <figcaption className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ambre px-6 py-2.5 text-[15px] font-extrabold uppercase tracking-[0.2em] text-[#0E1621] shadow-lueur">{t.nom}</figcaption>
          </figure>
        </div>
        {n > 1 && (
          <div className="mt-12 flex items-center gap-4">
            <button type="button" onClick={() => aller(-1)} aria-label="Témoignage précédent" className="grid h-11 w-11 place-items-center rounded-full border border-white/90 bg-white/70 shadow-verre backdrop-blur hover:bg-white"><Icone nom="retour" taille={20} /></button>
            <div className="flex gap-1.5">{liste.map((x, k) => (<button key={x.id} type="button" onClick={() => setI(k)} aria-label={`Témoignage ${k + 1} : ${x.nom}`} aria-current={k === i % n ? 'true' : undefined} className="grid h-6 w-6 place-items-center"><span className={`block h-2 rounded-full transition-all ${k === i % n ? 'w-6 bg-ambre' : 'w-2 bg-gris/40'}`} /></button>))}</div>
            <button type="button" onClick={() => aller(1)} aria-label="Témoignage suivant" className="grid h-11 w-11 place-items-center rounded-full border border-white/90 bg-white/70 shadow-verre backdrop-blur hover:bg-white"><Icone nom="fleche" taille={20} /></button>
          </div>
        )}
      </Conteneur>
    </section>
  )
}
