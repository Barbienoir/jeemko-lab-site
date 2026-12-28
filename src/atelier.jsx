/* ======================================================================
   Espace atelier · V1 améliorée
   43 · Packs et collections (prix calculé, remise, période saisonnière, objets du pack)
        Créations sauvegardées des clients (codes JMK)
   Sans serveur : données de l'appareil. Avec VITE_API_URL : données du serveur Jeemko.
   ====================================================================== */
import { useEffect, useState } from 'react'
import { useApp } from './store.jsx'
import { Icone } from './ui.jsx'
import { TOUS_PRODUITS, fcfa, SAISONS, saisonActive } from './data.js'
import { COLLECTIONS, PACKS_ORIGINE, tousLesPacks, prixPack, nomObjet, prixObjet, produitDe } from './packs.js'
import { API, toutesLesCreations } from './creations.js'

const jeton = () => { try { return localStorage.getItem('jeemko.jeton') || '' } catch { return '' } }
async function appelAtelier(chemin, options = {}) {
  const r = await fetch(API + chemin, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jeton()}`, ...(options.headers || {}) } })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur || `Erreur ${r.status}`)
  return r.json()
}
// Les réglages de l'atelier sont aussi envoyés au serveur : le prix d'un pack y fait foi à la commande
export const synchroServeur = (config) => (API ? appelAtelier('/api/config', { method: 'PUT', body: JSON.stringify(config) }) : Promise.resolve())

function JetonServeur() {
  const [v, setV] = useState(jeton)
  if (!API) return null
  return (
    <label className="flex items-center gap-2 text-xs font-semibold text-gris">Jeton serveur
      <input type="password" value={v} onChange={(e) => { setV(e.target.value); localStorage.setItem('jeemko.jeton', e.target.value) }} className="champ !min-h-[34px] !w-40 text-xs" placeholder="ATELIER_TOKEN" />
    </label>
  )
}
const TON_COLL = { noel: 'bg-[#FBEBEB] text-alerte', deco: 'bg-pierre text-encre', bureau: 'bg-glace text-encre', cadeaux: 'bg-citron text-olive' }
const nomColl = (id) => COLLECTIONS.find((c) => c.id === id)?.nom || id

/* ====================== 43 · Packs et collections ====================== */
export function AtelierPacks() {
  const { config, majConfig, notifier } = useApp()
  const liste = tousLesPacks(config)
  const [coll, setColl] = useState('tous')
  const [selId, setSelId] = useState(liste[0]?.id)
  const [ed, setEd] = useState(null)
  const sel = liste.find((p) => p.id === selId)
  useEffect(() => { if (sel) setEd(structuredClone(sel)) }, [selId]) // eslint-disable-line react-hooks/exhaustive-deps
  const visibles = liste.filter((p) => coll === 'tous' || p.collection === coll)
  const origine = PACKS_ORIGINE.some((p) => p.id === ed?.id)
  const enregistrer = () => {
    const champs = { nom: ed.nom, collection: ed.collection, saison: COLLECTIONS.find((c) => c.id === ed.collection)?.saison || (ed.collection === 'cadeaux' ? ed.saison : undefined), remise: +ed.remise || 0, remiseMontant: +ed.remiseMontant || 0, statut: ed.statut, surDevis: !!ed.surDevis, objets: ed.objets.map((o) => ({ ...o, qte: Math.max(1, +o.qte || 1), prix: o.prix === '' || o.prix == null ? undefined : +o.prix })) }
    if (!champs.remiseMontant) delete champs.remiseMontant
    majConfig((c) => {
      const n = origine ? { ...c, packs: { ...(c.packs || {}), [ed.id]: champs } } : { ...c, packsAjouts: [...(c.packsAjouts || []).filter((x) => x.id !== ed.id), { ...ed, ...champs }] }
      synchroServeur(n).catch((e) => notifier(`Serveur non mis à jour : ${e.message}`))
      return n
    })
    notifier('Pack enregistré')
  }
  const nouveau = () => {
    const id = 'pack-' + Date.now().toString(36)
    const p = { id, nom: 'Nouveau pack', collection: 'bureau', type: 'bureau', surtitre: 'Pack', desc: 'À décrire', puces: [], images: ['packs/bureau-noir.jpg'], remise: 0.1, delai: '72 h', statut: 'brouillon', objets: [{ produit: 'porte-cles', qte: 1, texte: 'prenom', max: 10 }] }
    majConfig((c) => ({ ...c, packsAjouts: [...(c.packsAjouts || []), p] })); setSelId(id); setEd(p)
  }
  const reinitialiser = () => { majConfig((c) => { const pk = { ...(c.packs || {}) }; delete pk[ed.id]; const n = { ...c, packs: pk }; synchroServeur(n).catch(() => {}); return n }); setEd(structuredClone(PACKS_ORIGINE.find((p) => p.id === ed.id))); notifier('Pack remis à l’original') }
  const majObjet = (i, champ, v) => setEd((e) => ({ ...e, objets: e.objets.map((o, k) => (k === i ? { ...o, [champ]: v } : o)) }))
  const [ajout, setAjout] = useState('')
  const r = ed ? prixPack({ ...ed, remise: +ed.remise || 0, remiseMontant: +ed.remiseMontant || 0, objets: ed.objets.map((o) => ({ ...o, qte: +o.qte || 1, prix: o.prix === '' || o.prix == null ? undefined : +o.prix })) }, { options: [] }) : null
  const mode = config.saisons?.noel || 'auto'
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="max-w-2xl text-sm text-gris">Le prix du pack est calculé depuis ses objets et la remise, jamais saisi à la main.</p>
        <button type="button" onClick={nouveau} className="btn-primaire"><Icone nom="plus" taille={18} /> Nouveau pack</button>
      </div>
      <section className="carte mb-5 flex flex-wrap items-center gap-3 p-4 text-sm">
        <span className="font-bold">Collection Noël (saisonnière)</span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${saisonActive('noel', config) ? 'bg-[#E3F5EA] text-valide' : 'bg-pierre text-gris'}`}>{saisonActive('noel', config) ? 'Visible sur le site' : 'Masquée'}</span>
        <label className="ml-auto flex items-center gap-2"><span className="text-gris">Affichage</span>
          <select value={mode} onChange={(e) => majConfig((c) => { const n = { ...c, saisons: { ...(c.saisons || {}), noel: e.target.value } }; synchroServeur(n).catch(() => {}); return n })} className="champ !min-h-[38px] !w-auto">
            <option value="auto">Automatique ({SAISONS.noel.periode})</option><option value="on">Toujours visible</option><option value="off">Masquée</option>
          </select></label>
      </section>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {[['tous', 'Tous'], ...COLLECTIONS.map((c) => [c.id, c.nom + (c.saison ? ' (saisonnière)' : '')])].map(([id, t]) => <button key={id} type="button" aria-pressed={coll === id} onClick={() => setColl(id)} className={`puce whitespace-nowrap ${coll === id ? 'puce-on' : ''}`}>{t} · {id === 'tous' ? liste.length : liste.filter((p) => p.collection === id).length}</button>)}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="carte overflow-x-auto p-2">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="text-left text-xs text-gris"><th className="p-2.5 font-semibold">Pack</th><th className="p-2.5 font-semibold">Collection</th><th className="p-2.5 font-semibold">Objets</th><th className="p-2.5 font-semibold">Prix</th><th className="p-2.5 font-semibold">Statut</th></tr></thead>
            <tbody>
              {visibles.map((p) => {
                const x = prixPack(p, { options: [] })
                return (
                  <tr key={p.id} onClick={() => setSelId(p.id)} className={`cursor-pointer ${selId === p.id ? 'bg-citron/80' : 'hover:bg-citron/50'}`}>
                    <td className="rounded-l-xl p-2.5"><span className="flex items-center gap-2.5"><img src={p.images?.[0]} alt="" className="h-8 w-8 rounded-lg object-cover" /><button type="button" className="text-left font-bold">{p.nom}</button></span></td>
                    <td className="p-2.5"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${TON_COLL[p.collection] || 'bg-pierre'}`}>{nomColl(p.collection)}</span></td>
                    <td className="p-2.5">{x.nbObjets}</td>
                    <td className="p-2.5 font-bold">{p.surDevis ? 'Sur devis' : fcfa(x.apres)}</td>
                    <td className="rounded-r-xl p-2.5"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${(p.statut || 'publie') === 'publie' ? 'bg-[#E3F5EA] text-valide' : 'bg-pierre text-gris'}`}>{(p.statut || 'publie') === 'publie' ? 'Publié' : 'Brouillon'}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {ed && (
          <aside className="carte h-fit space-y-3.5 p-5 xl:sticky xl:top-6">
            <p className="surtitre">Modifier le pack</p>
            <input value={ed.nom} onChange={(e) => setEd({ ...ed, nom: e.target.value })} className="champ text-lg font-extrabold" aria-label="Nom du pack" />
            <div className="grid grid-cols-2 gap-3">
              <label><span className="etiquette">Collection</span><select value={ed.collection} onChange={(e) => setEd({ ...ed, collection: e.target.value })} className="champ">{COLLECTIONS.map((c) => <option key={c.id} value={c.id}>{c.nom}{c.saison ? ' (saisonnière)' : ''}</option>)}</select></label>
              <label><span className="etiquette">Statut</span><select value={ed.statut || 'publie'} onChange={(e) => setEd({ ...ed, statut: e.target.value })} className="champ"><option value="publie">Publié</option><option value="brouillon">Brouillon</option></select></label>
            </div>
            {(ed.saison || COLLECTIONS.find((c) => c.id === ed.collection)?.saison) && <p className="rounded-xl bg-white/70 p-2.5 text-sm"><span className="text-gris">Période d’affichage · </span><b>{SAISONS.noel.periode.replace(' – ', ' → ')}</b></p>}
            <div className="grid grid-cols-2 gap-3">
              <label><span className="etiquette">Remise pack (%)</span><input type="number" min="0" max="50" value={Math.round((+ed.remise || 0) * 100)} onChange={(e) => setEd({ ...ed, remise: (+e.target.value || 0) / 100, remiseMontant: 0 })} className="champ" /></label>
              <label><span className="etiquette">ou montant (FCFA)</span><input type="number" min="0" step="100" value={ed.remiseMontant || ''} onChange={(e) => setEd({ ...ed, remiseMontant: +e.target.value || 0 })} className="champ" placeholder="—" /></label>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!ed.surDevis} onChange={(e) => setEd({ ...ed, surDevis: e.target.checked })} className="h-5 w-5 accent-encre" />Sur devis (pas de prix affiché)</label>
            <div>
              <p className="etiquette">Objets du pack</p>
              <ul className="space-y-2">
                {ed.objets.map((o, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/80 p-2 text-sm">
                    <span className="w-full font-semibold leading-tight">{nomObjet(o)}</span>
                    <label className="flex items-center gap-1 text-xs">×<input type="number" min="1" value={o.qte} onChange={(e) => majObjet(i, 'qte', e.target.value)} className="w-12 rounded-lg border border-pierre px-1.5 py-1" aria-label="Quantité" /></label>
                    <label className="flex items-center gap-1 text-xs"><input type="number" min="0" step="100" value={o.prix ?? ''} placeholder={String(prixObjet({ produit: o.produit }))} onChange={(e) => majObjet(i, 'prix', e.target.value)} className="w-20 rounded-lg border border-pierre px-1.5 py-1" aria-label="Prix unitaire dans le pack" />F</label>
                    <button type="button" onClick={() => majObjet(i, "option", !o.option)} className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${o.option ? 'bg-glace' : 'bg-citron text-olive'}`}>{o.option ? 'Option' : 'Obligatoire'}</button>
                    <button type="button" onClick={() => setEd({ ...ed, objets: ed.objets.filter((_, k) => k !== i) })} aria-label={`Retirer ${nomObjet(o)}`} title="Retirer du pack" className="pas pas-retirer !h-8 !w-8"><Icone nom="poubelle" taille={15} /></button>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex gap-2">
                <select value={ajout} onChange={(e) => setAjout(e.target.value)} className="champ !min-h-[38px] text-sm"><option value="">Ajouter un objet du catalogue…</option>{TOUS_PRODUITS.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}</select>
                <button type="button" disabled={!ajout} onClick={() => { const p = produitDe(ajout); setEd({ ...ed, objets: [...ed.objets, { produit: ajout, qte: 1, texte: p?.texteMax ? 'prenom' : null, max: p?.texteMax || 0 }] }); setAjout('') }} className="btn-ajouter flex-none" title={ajout ? 'Ajouter cet objet au pack' : 'Choisissez d’abord un objet'}><Icone nom="plus" taille={16} /> Ajouter</button>
              </div>
            </div>
            <p className="text-xs text-gris">Personnalisation autorisée : couleur par objet, prénom ou message selon l’objet, finition relief ou gravure.</p>
            {r && !ed.surDevis && <div className="flex items-center justify-between border-t border-pierre pt-3"><span className="text-sm text-gris">Prix calculé (remise incluse)<br /><span className="text-xs">{fcfa(r.somme)} − {fcfa(r.remise)}</span></span><b className="text-xl">{fcfa(r.apres)}</b></div>}
            <div className="grid grid-cols-2 gap-2"><a href={`#/pack/${ed.id}`} target="_blank" rel="noreferrer" className="btn-contour text-sm">Aperçu client</a><button type="button" onClick={enregistrer} className="btn-primaire text-sm">Enregistrer</button></div>
            {origine && config.packs?.[ed.id] && <button type="button" onClick={reinitialiser} className="text-sm font-bold text-olive underline">Remettre le pack d’origine</button>}
          </aside>
        )}
      </div>
    </>
  )
}

/* ====================== Créations sauvegardées ====================== */
export function AtelierCreations() {
  const [liste, setListe] = useState(null)
  useEffect(() => { toutesLesCreations(jeton()).then(setListe) }, [])
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="max-w-2xl text-sm text-gris"><span>Packs et objets personnalisés gardés par les clients pendant 90 jours.</span> <span>{API ? 'Source : serveur.' : 'Chaque client garde ses créations sur son téléphone : seules celles de cet appareil s’affichent.'}</span></p><JetonServeur /></div>
      {liste === null ? <p className="text-gris">Chargement…</p> : liste.length === 0 ? <p className="rounded-2xl border border-dashed border-pierre p-6 text-center text-gris">Aucune création sauvegardée.</p> : (
        <div className="carte overflow-x-auto p-2">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="text-left text-xs text-gris"><th className="p-2.5">Code</th><th className="p-2.5">Création</th><th className="p-2.5">Client</th><th className="p-2.5">Prix</th><th className="p-2.5">Statut</th><th className="p-2.5">Date</th><th className="p-2.5" /></tr></thead>
            <tbody>{liste.map((c) => (
              <tr key={c.code} className="border-t border-pierre/70">
                <td className="p-2.5 font-mono text-xs" data-sans-traduction>{c.code}</td><td className="p-2.5 font-bold">{c.titre}</td><td className="p-2.5">{c.tel || '—'}</td><td className="p-2.5">{c.prix ? fcfa(c.prix) : '—'}</td>
                <td className="p-2.5">{{ 'a-completer': 'À compléter', prete: 'Prête', 'a-verifier': 'À vérifier', verifiee: 'Vérifiée' }[c.statut] || c.statut}</td>
                <td className="p-2.5">{new Date(c.maj || c.date).toLocaleDateString('fr-FR')}</td>
                <td className="p-2.5"><a href={`#/${c.type === 'pack' ? 'composer' : 'studio'}/${c.ref}?creation=${c.code}`} target="_blank" rel="noreferrer" className="font-bold text-olive underline">Ouvrir</a></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  )
}
