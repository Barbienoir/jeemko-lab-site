import { achatEnCours } from './layout.jsx'
import { useEffect, useRef, useState } from 'react'
import { useApp } from './store.jsx'
import { PRODUITS, COULEURS, fcfa, prixDepart } from './data.js'
import { Icone, IconeWhatsApp, lienWhatsApp, Visuel, Conteneur } from './ui.jsx'

/* Bouton flottant unique : WhatsApp, un humain de l'atelier */
export function BoutonWhatsApp() {
  const { route, panier } = useApp()
  if (route.page === 'assistant') return null
  const achat = achatEnCours({ route, panier }) // sur mobile, la bulle couvrirait le bouton de l'étape
  return (
    <a href={lienWhatsApp()} target="_blank" rel="noreferrer" aria-label="Écrire à l'atelier sur WhatsApp"
      className={`group fixed right-3 z-40 ${achat ? 'hidden lg:grid' : 'grid'} h-12 w-12 place-items-center rounded-full bg-[#25D366] ${route.page === 'studio' ? 'bottom-[150px]' : 'bottom-[76px]'} text-white shadow-[0_10px_24px_-8px_rgba(37,211,102,.8)] ring-2 ring-white/90 transition hover:scale-105 hover:bg-[#1ebe5a] lg:bottom-5 lg:right-5`}>
      <IconeWhatsApp taille={24} />
      <span className="pointer-events-none absolute right-14 hidden whitespace-nowrap rounded-full bg-encre px-3 py-1.5 text-xs font-bold text-creme opacity-0 shadow-lg transition group-hover:opacity-100 md:block">Écrire à l’atelier</span>
    </a>
  )
}

/* ---------- Compréhension du besoin (règles locales ; en production : un modèle d'IA) ---------- */
const MOTS = {
  occasion: [
    ['anniversaire', /anniv|birthday|b-day/], ['mariage', /mariage|mari[ée]s\b|fian[cç]|wedding|married|engage/], ['naissance', /naissance|b[ée]b[ée]|bapt[êe]me|ngente|birth|baby|christening|newborn/],
    ['entreprise', /entreprise|bureau|travail|s[ée]minaire|goodies|clients?\b|salon pro|boutique|logo|business|office|company|corporate|customers?|\bshop\b|\bstore\b|\bwork\b/],
    ['école', /[ée]cole|classe|[ée]l[èe]ves?|enseign|apprend|p[ée]dagog|braille|school|class|students?|pupils?|teach|learn/],
    ['fête', /tabaski|korit[ée]|no[ëe]l|f[êe]te|ramadan|saint-valentin|valentin|christmas|\beid\b|party|holiday/], ['déco', /d[ée]co|chambre|maison|[ée]tag[èe]re|vitrine|salon\b|bedroom|\bhome\b|shelf|living room|\broom\b/],
    ['cadeau', /cadeau|offrir|surprise|gift|present\b/],
  ],
  pour: [
    ['moi', /pour moi|\bmoi-m[êe]me|\bme faire plaisir|for me\b|myself|treat me/], ['un enfant', /fille|fils|enfant|gar[çc]on|neveu|ni[èe]ce|petit[e]? |b[ée]b[ée]|daughter|\bson\b|child|\bkids?\b|\bboy\b|\bgirl\b|nephew|baby/],
    ['un proche', /maman|m[èe]re|papa|p[èe]re|ami|copin|mari\b|femme|s[oœ]eur|fr[èe]re|coll[èe]gue|cousin|tante|oncle|grand|\bmom\b|\bmum\b|mother|\bdad\b|father|friend|husband|wife|sister|brother|colleague|\baunt|uncle/],
    ['une entreprise', /entreprise|[ée]quipe|employ[ée]s|clients|\bteam\b|employees|staff|customers/], ['une école', /[ée]cole|[ée]l[èe]ves|classe|school|students|class/],
  ],
}
const COUL = { jaune: 'ambre', noir: 'noir', blanc: 'blanc', gris: 'gris', bleu: 'bleu', yellow: 'ambre', black: 'noir', white: 'blanc', grey: 'gris', gray: 'gris', blue: 'bleu' }

export function extraire(texte, b) {
  const t = texte.toLowerCase()
  const n = { ...b }
  for (const champ of ['occasion', 'pour']) for (const [v, re] of MOTS[champ]) if (re.test(t) && !(champ === 'occasion' && v === 'cadeau' && n.occasion)) { n[champ] = v; break }
  if (n.occasion === 'entreprise' && !n.pour) n.pour = 'une entreprise'
  if (n.occasion === 'école' && !n.pour) n.pour = 'une école'
  const q = t.match(/(\d+)\s*(pi[èe]ces|exemplaires|personnes|invit[ée]s|[ée]l[èe]ves|employ[ée]s|unit[ée]s|clients|cadeaux|pieces|copies|people|guests|students|employees|units|customers|gifts|items)/)
  if (q) n.quantite = +q[1]
  const bud = t.replace(/\s/g, '').match(/(\d+(?:[.,]\d+)?)(k|000)?(f|fcfa|francs|cfa)/) || t.match(/budget\D{0,12}(\d[\d\s]*)/)
  if (bud) n.budget = Math.round(parseFloat(String(bud[1]).replace(/\s/g, '').replace(',', '.')) * (bud[2] === 'k' ? 1000 : bud[2] === '000' ? 1000 : 1))
  if (/pas cher|petit prix|petit budget|moins cher|cheap|low budget|inexpensive|not too expensive|affordable/.test(t)) n.budget = n.budget || 2500
  if (/pas de limite|peu importe le prix|sans limite|no limit|any price|whatever the price/.test(t)) n.budget = Infinity
  const nom = texte.match(/(?:pr[ée]nom|s'appelle|appel[ée]e?|nomm[ée]e?|[ée]crire|[ée]crit|mettre|name is|named|called|write)\s+(?:est\s+|c'est\s+|is\s+)?[«"]?\s*([A-ZÀ-Ý][\p{L}-]{1,14})/u)
    || texte.match(/(?:fille|fils|maman|m[èe]re|papa|p[èe]re|amie?|s[oœ]eur|fr[èe]re|mari|femme|neveu|ni[èe]ce|cousine?|daughter|son|mom|mum|mother|dad|father|friend|sister|brother|wife|husband|nephew|niece)\s+([A-ZÀ-Ý][\p{L}-]{1,14})/u)
  if (nom) n.texte = nom[1]
  if (/logo/.test(t)) n.texte = n.texte || 'votre logo'
  if (/pas de (texte|pr[ée]nom|nom)|sans (texte|pr[ée]nom)|no (text|name)|without (text|a name)/.test(t)) n.texte = 'aucun'
  for (const [mot, id] of Object.entries(COUL)) if (t.includes(mot)) n.couleur = id
  return n
}

const AFFINITES = {
  anniversaire: ['topper', 'chiffre', 'porte-cles', 'flexi', 'arche'], mariage: ['topper', 'arche', 'porte-cles', 'etiquette-bagage'],
  naissance: ['arche', 'chiffre', 'lettres', 'aimant'], entreprise: ['porte-cles', 'support-tel', 'support-pc', 'range-cables', 'pot'],
  'école': ['chiffres-aimantes', 'lettres', 'echecs', 'marque-page'], 'fête': ['porte-cles', 'aimant', 'support-tel', 'topper'],
  'déco': ['arche', 'chiffre', 'pot', 'flexi'], cadeau: ['porte-cles', 'support-tel', 'aimant', 'flexi'],
  'un enfant': ['flexi', 'chiffre', 'lettres', 'marque-page', 'aimant'], 'un proche': ['porte-cles', 'support-tel', 'aimant', 'etiquette-bagage'],
  moi: ['support-tel', 'support-pc', 'range-cables', 'pot'], 'une entreprise': ['porte-cles', 'support-tel', 'pot'], 'une école': ['chiffres-aimantes', 'lettres', 'echecs'],
}
function proposer(b, exclus = []) {
  const score = (p) => [b.occasion, b.pour].reduce((s, k) => s + (AFFINITES[k]?.includes(p.id) ? 3 - AFFINITES[k].indexOf(p.id) * 0.3 : 0), 0) + p.populaire / 200
  const dansBudget = PRODUITS.filter((p) => !exclus.includes(p.id) && (!b.budget || prixDepart(p) <= b.budget))
  const liste = (dansBudget.length ? dansBudget : [...PRODUITS].sort((a, c) => prixDepart(a) - prixDepart(c)).slice(0, 3)).sort((a, c) => score(c) - score(a)).slice(0, 3)
  return { liste, horsBudget: !dansBudget.length }
}

const QUESTIONS = [
  ['occasion', 'C’est pour quelle occasion ?', ['Un anniversaire', 'Un mariage', 'Une naissance', 'Pour le bureau', 'Pour l’école', 'Juste un cadeau']],
  ['pour', 'Et c’est pour qui ?', ['Pour moi', 'Pour un enfant', 'Pour un proche', 'Pour mon entreprise']],
  ['budget', 'Quel budget par objet ?', ['2 500 F maximum', '5 000 F maximum', '10 000 F maximum', 'Pas de limite']],
  ['texte', 'Un prénom, un mot ou un logo à mettre dessus ?', ['Pas de texte', 'Un logo']],
]
const PASSER = 'Je ne sais pas'
const LIBELLES = { occasion: 'Occasion', pour: 'Pour qui', budget: 'Budget', texte: 'Texte', couleur: 'Couleur', quantite: 'Quantité' }
const valeur = (k, v) => k === 'budget' ? (v === Infinity ? 'Pas de limite' : `${fcfa(v)} max.`) : k === 'couleur' ? COULEURS.find((c) => c.id === v)?.nom : k === 'texte' && v === 'aucun' ? 'Sans texte' : String(v)

const ACCUEIL = { de: 'bot', texte: 'Bonjour ! Racontez-moi votre idée comme elle vous vient, à l’écrit ou en vocal. Je vous pose quelques questions, puis je vous propose des objets.', exemples: ['Un cadeau pour l’anniversaire de ma fille Awa, pas trop cher', '50 porte-clés avec le logo de ma boutique', 'Une déco pour la chambre de mon fils', 'Je ne sais pas du tout quoi offrir'] }

export function PageAssistant() {
  const { aller } = useApp()
  const [msgs, setMsgs] = useState([ACCUEIL])
  const [besoin, setBesoin] = useState({})
  const [passes, setPasses] = useState([])
  const [deja, setDeja] = useState([])
  const [saisie, setSaisie] = useState('')
  const [enreg, setEnreg] = useState(null) // { mode, debut }
  const [duree, setDuree] = useState(0)
  const fin = useRef(null)
  const reco = useRef(null)
  const rec = useRef(null)
  useEffect(() => { fin.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [msgs])
  useEffect(() => {
    if (!enreg) return
    const id = setInterval(() => setDuree(Math.round((Date.now() - enreg.debut) / 1000)), 500)
    return () => clearInterval(id)
  }, [enreg])

  const suite = (b, sautes, exclus = []) => {
    const q = QUESTIONS.find(([k]) => b[k] === undefined && !sautes.includes(k))
    if (q) return { de: 'bot', texte: q[1], choix: [...q[2], PASSER], champ: q[0] }
    const { liste, horsBudget } = proposer(b, exclus)
    setDeja([...exclus, ...liste.map((p) => p.id)])
    const pourQui = b.pour ? ` ${b.pour === 'moi' ? 'pour vous' : `pour ${b.pour}`}` : ''
    const occ = b.occasion ? `, ${b.occasion === 'cadeau' ? 'en cadeau' : `occasion : ${b.occasion}`}` : ''
    return { de: 'bot', texte: horsBudget ? 'Rien n’entre tout à fait dans ce budget. Voici nos objets les plus abordables :' : `Voici mes propositions${pourQui}${occ}.`, propositions: liste, lot: (b.quantite || 0) >= 10 }
  }
  const repondre = (texte, champ) => {
    if (!texte.trim()) return
    const t = texte.trim()
    let b = besoin
    let sautes = passes
    if (t === 'Autre idée') {
      const r = suite(besoin, QUESTIONS.map(([k]) => k), deja)
      setMsgs((m) => [...m, { de: 'moi', texte: t }, r.propositions.length ? { ...r, texte: 'D’autres idées pour vous :' } : { de: 'bot', texte: 'J’ai fait le tour du catalogue pour ce besoin. L’atelier peut créer une pièce sur mesure.', liens: true }]); return
    }
    if (t === PASSER && champ) sautes = [...passes, champ]
    else if (/humain|whatsapp|quelqu'un|conseiller|human|someone|a person|advisor/i.test(t)) {
      setMsgs((m) => [...m, { de: 'moi', texte: t }, { de: 'bot', texte: 'Bien sûr. L’atelier vous répond sur WhatsApp, avec le résumé de votre besoin déjà écrit.', whatsapp: true }]); setSaisie(''); return
    } else if (/propos|directement|montre|suggest|show me|ideas/i.test(t) && Object.keys(besoin).length) sautes = QUESTIONS.map(([k]) => k)
    else {
      const map = { '2 500 F maximum': { budget: 2500 }, '5 000 F maximum': { budget: 5000 }, '10 000 F maximum': { budget: 10000 }, 'Pas de limite': { budget: Infinity }, 'Pas de texte': { texte: 'aucun' }, 'Un logo': { texte: 'votre logo' }, 'Pour moi': { pour: 'moi' }, 'Pour un enfant': { pour: 'un enfant' }, 'Pour un proche': { pour: 'un proche' }, 'Pour mon entreprise': { pour: 'une entreprise', occasion: besoin.occasion || 'entreprise' }, 'Juste un cadeau': { occasion: 'cadeau' }, 'Pour le bureau': { occasion: 'entreprise' }, 'Pour l’école': { occasion: 'école' } }
      b = { ...extraire(t, besoin), ...(map[t] || {}) }
      if (champ && b[champ] === undefined && !map[t]) b[champ] = champ === 'texte' ? t.split(/\s+/)[0] : t.toLowerCase()
      if (/ne sais pas du tout|aucune id[ée]e|no idea|don.t know/i.test(t)) sautes = [...passes]
    }
    setBesoin(b); setPasses(sautes)
    setMsgs((m) => [...m, { de: 'moi', texte: t }, suite(b, sautes)]); setSaisie('')
  }
  const dernier = [...msgs].reverse().find((m) => m.de === 'bot')
  const recommencer = () => { setMsgs([ACCUEIL]); setBesoin({}); setPasses([]); setDeja([]) }

  // Vocal : dictée (reconnaissance vocale) si le navigateur la propose, sinon note vocale enregistrée
  const vocal = async () => {
    if (enreg) { reco.current?.stop(); rec.current?.stop(); return }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SR) {
      try {
        const r = new SR(); r.lang = document.documentElement.lang === 'en' ? 'en-US' : 'fr-FR'; r.interimResults = true; r.continuous = false
        let final = ''
        r.onresult = (e) => { final = Array.from(e.results).map((x) => x[0].transcript).join(' '); setSaisie(final) }
        r.onend = () => { setEnreg(null); if (final.trim()) repondre(final, dernier?.champ) }
        r.onerror = () => { setEnreg(null); micIndispo() }
        reco.current = r; r.start(); setEnreg({ mode: 'dictee', debut: Date.now() }); setDuree(0); return
      } catch { /* on tente l'enregistrement */ }
    }
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(flux); const morceaux = []
      mr.ondataavailable = (e) => morceaux.push(e.data)
      mr.onstop = () => {
        flux.getTracks().forEach((x) => x.stop()); setEnreg(null)
        const url = URL.createObjectURL(new Blob(morceaux, { type: mr.mimeType }))
        setMsgs((m) => [...m, { de: 'moi', audio: url }, { de: 'bot', texte: 'Vocal bien reçu. Pour que je vous propose des objets tout de suite, dites-moi en quelques mots l’occasion et pour qui c’est. Vous pouvez aussi envoyer ce vocal à l’atelier sur WhatsApp.', whatsapp: true }])
      }
      rec.current = mr; mr.start(); setEnreg({ mode: 'note', debut: Date.now() }); setDuree(0)
    } catch { micIndispo() }
  }
  const micIndispo = () => setMsgs((m) => [...m, { de: 'bot', texte: 'Je n’ai pas accès au micro sur cet appareil. Autorisez le micro dans votre navigateur, écrivez votre idée ici, ou envoyez un vocal à l’atelier sur WhatsApp.', whatsapp: true }])

  const resume = Object.entries(besoin).filter(([k]) => LIBELLES[k]).map(([k, v]) => `${LIBELLES[k]} : ${valeur(k, v)}`).join(', ')
  const wa = lienWhatsApp(`Bonjour Jeemko Lab, j'ai besoin d'aide pour un objet.${resume ? ` ${resume}.` : ''}`)

  return (
    <Conteneur className="py-6 md:py-10">
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section aria-label="Discussion avec l'assistant" className="carte flex h-[calc(100vh-220px)] min-h-[520px] flex-col overflow-hidden md:h-[680px]">
          <header className="nuit flex items-center gap-3 px-4 py-3 text-creme">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-ambre text-encre shadow-lueur"><Icone nom="etincelle" /></span>
            <div className="flex-1"><h1 className="font-titre text-xl font-extrabold leading-none">Assistant Jeemko</h1><p className="mt-0.5 hidden text-xs text-[#C3CEDA] sm:block">Décrivez votre idée, même en vrac. Je vous aide à la préciser.</p></div>
            <button type="button" onClick={recommencer} className="rounded-lg px-2 py-2 text-xs font-bold text-[#C3CEDA] hover:bg-white/10 hover:text-creme">Recommencer</button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-white/30 to-glace/30 p-4" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.de === 'moi' ? 'flex justify-end' : ''}>
                <div className={`max-w-[92%] rounded-3xl px-4 py-3 text-[15px] ${m.de === 'moi' ? 'bg-encre text-creme' : 'verre'} ${m.propositions ? 'w-full max-w-full' : ''}`}>
                  {m.audio ? <audio controls src={m.audio} className="h-10 max-w-[240px]" aria-label="Votre note vocale" /> : <p>{m.texte}</p>}
                  {m.exemples && i === msgs.length - 1 && (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-xs font-bold text-gris">Par exemple :</p>
                      {m.exemples.map((x) => <button key={x} type="button" onClick={() => repondre(x)} className="block w-full rounded-xl bg-creme px-3 py-2 text-left text-sm font-semibold hover:bg-citron">« {x} »</button>)}
                    </div>
                  )}
                  {m.choix && i === msgs.length - 1 && <div className="mt-3 flex flex-wrap gap-2">{m.choix.map((x) => <button key={x} type="button" onClick={() => repondre(x, m.champ)} className={`puce ${x === PASSER ? 'text-gris' : ''}`}>{x}</button>)}</div>}
                  {m.propositions && (
                    <>
                      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
                        {m.propositions.map((p) => {
                          const texte = besoin.texte && besoin.texte !== 'aucun' && besoin.texte !== 'votre logo' && p.texteMax ? besoin.texte.slice(0, p.texteMax) : p.texteMax <= 2 && p.texteMax ? '7' : ''
                          return (
                            <li key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-pierre">
                              <a href={`#/produit/${p.id}`} className="grid aspect-[4/3] place-items-center bg-creme p-3"><Visuel produit={p} couleur={besoin.couleur || 'ambre'} texte={texte} className="h-full w-full" /></a>
                              <div className="flex flex-1 flex-col p-3">
                                <p className="font-extrabold leading-tight">{p.nom}</p>
                                <p className="text-sm text-gris">dès <span className="whitespace-nowrap font-bold text-encre">{fcfa(prixDepart(p))}</span> · {p.delai}</p>
                                {p.forme
                                  ? <button type="button" onClick={() => aller(`studio/${p.id}`)} className="btn-primaire mt-3 !min-h-[40px] text-sm">Personnaliser</button>
                                  : <a href={`#/produit/${p.id}`} className="btn-primaire mt-3 !min-h-[40px] text-sm">Commander</a>}
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                      {m.lot && <p className="mt-3 text-sm">Pour {besoin.quantite} pièces, un devis en lot vous donne un meilleur prix. <a href="#/pro" className="font-bold text-olive underline">Demander un devis</a></p>}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => repondre('Autre idée')} className="puce">Autre idée</button>
                        <a href="#/pro" className="puce">Rien ne va : du sur mesure</a>
                      </div>
                    </>
                  )}
                  {m.liens && <a href="#/pro" className="btn-primaire mt-2 !min-h-[40px] px-3 text-sm">Demander du sur mesure</a>}
                  {m.whatsapp && <a href={wa} target="_blank" rel="noreferrer" className="btn mt-2 !min-h-[40px] bg-[#25D366] px-3 text-sm text-[#0E1621] hover:bg-[#1ebe5a]"><IconeWhatsApp taille={18} /> Continuer sur WhatsApp</a>}
                </div>
              </div>
            ))}
            <div ref={fin} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); repondre(saisie, dernier?.champ) }} className="flex items-center gap-2 border-t border-white/80 bg-white/70 p-3">
            <button type="button" onClick={vocal} aria-pressed={!!enreg} aria-label={enreg ? 'Arrêter le vocal' : 'Parler au lieu d’écrire'}
              className={`grid h-12 w-12 flex-none place-items-center rounded-full ${enreg ? 'animate-pulse bg-alerte text-white' : 'bg-citron text-encre hover:bg-ambre'}`}>
              <Icone nom={enreg ? 'stop' : 'micro'} plein={!!enreg} />
            </button>
            <label htmlFor="besoin" className="sr-only">Votre message</label>
            {enreg
              ? <p className="flex-1 text-[15px] font-bold text-alerte" role="status">{enreg.mode === 'dictee' ? 'Je vous écoute…' : 'Enregistrement…'} {duree} s {saisie && <span className="font-normal text-encre">« {saisie} »</span>}</p>
              : <input id="besoin" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Écrivez ou touchez le micro…" className="champ !min-h-[48px] flex-1" />}
            <button type="submit" className="btn-primaire h-12 !px-4" aria-label="Envoyer" disabled={!!enreg}><Icone nom="fleche" /></button>
          </form>
        </section>

        <aside className="space-y-4">
          <div className="carte p-5">
            <h2 className="font-sans text-base font-extrabold">Ce que j’ai compris</h2>
            {Object.keys(LIBELLES).some((k) => besoin[k] !== undefined) ? (
              <dl className="mt-3 space-y-2 text-[15px]">
                {Object.entries(LIBELLES).filter(([k]) => besoin[k] !== undefined).map(([k, l]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-pierre pb-2"><dt className="text-gris">{l}</dt><dd className="text-right font-bold">{valeur(k, besoin[k])}</dd></div>
                ))}
              </dl>
            ) : <p className="mt-2 text-[15px] text-gris">Rien encore. Votre besoin se remplit ici au fil de la discussion.</p>}
          </div>
          <div className="carte p-5">
            <h2 className="font-sans text-base font-extrabold">Je peux vous aider à</h2>
            <ul className="mt-2 space-y-1.5 text-[15px] text-gris">
              <li>• Préciser une idée floue, question par question</li>
              <li>• Parler au lieu d’écrire, avec le micro</li>
              <li>• Recevoir 3 propositions adaptées à votre budget</li>
            </ul>
          </div>
          <a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-3xl border border-white/80 bg-[#E7F8EE]/80 p-4 shadow-verre hover:bg-[#d5f2e1]">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[#25D366] text-white"><IconeWhatsApp taille={20} /></span>
            <span><span className="block font-extrabold text-[#0F5132]">Préférez un humain ?</span><span className="text-sm text-gris">L’atelier reçoit le résumé de votre besoin sur WhatsApp.</span></span>
          </a>
        </aside>
      </div>
    </Conteneur>
  )
}
