/* V3 · Page client d'une demande ou d'un devis (#/devis/<jeton>).
   Le client suit l'étude, lit le prix et le délai, puis accepte ou refuse. Accepter crée la commande ;
   refuser clôt la demande. Un devis refusé ne peut pas devenir une commande. */
import { useEffect, useState } from 'react'
import { useApp } from './store.jsx'
import { ETAPES_DEVIS, ZONES, jetonSuivi, cheminSuivi, etapeDevis, devisRefuse, objetDevis, calculAcompte, partAcompte, fcfa, LIMITES } from './data.js'
import { commandeDepuisDevis } from './etapes.js'
import { Icone, Conteneur, TitrePage, lienWhatsApp, IconeWhatsApp } from './ui.jsx'

const MESSAGES = [
  ['L’atelier a bien reçu votre demande', 'Nous la lisons et vous répondons sous 24 h.'],
  ['Votre demande est à l’étude', 'Nous regardons la forme, la taille et le fichier avant de fixer le prix.'],
  ['Votre prix est presque prêt', 'L’atelier relit le devis avant de vous l’envoyer.'],
]
export function DevisClient() {
  const { route, devis, setDevis, commandes, setCommandes, signaler, notifier, aller, retenirTel } = useApp()
  const d = devis.find((x) => jetonSuivi(x.code) === route.id)
  const [zone, setZone] = useState(ZONES[0]?.id)
  const [adresse, setAdresse] = useState('')
  const [err, setErr] = useState('')
  const [refus, setRefus] = useState(false)
  const [raison, setRaison] = useState('')
  useEffect(() => { if (d) retenirTel(d.tel) }, [d?.code]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return (
    <Conteneur className="max-w-xl py-12 text-center"><h1 className="text-3xl font-extrabold">Ce lien de devis n’est plus valide</h1><p className="mt-2 text-gris">Vérifiez le message reçu, ou retrouvez votre demande avec votre numéro.</p><a href="#/suivi" className="btn-primaire mt-6">Retrouver ma demande</a></Conteneur>
  )
  const etape = etapeDevis(d), refuse = devisRefuse(d), pret = etape === 3 && !refuse
  const z = ZONES.find((x) => x.id === zone) || ZONES[0], total = (d.prix || 0) + z.frais, acompte = calculAcompte(total)
  const accepter = (e) => {
    e.preventDefault()
    if (z.id !== 'atelier' && adresse.trim().length < 4) { setErr('Indiquez une adresse ou un repère.'); document.getElementById('dv-adresse')?.focus(); return }
    const c = commandeDepuisDevis(d, { zone: z, adresse: z.id === 'atelier' ? '' : adresse.trim(), commandes }), date = c.date
    setCommandes((l) => [c, ...l])
    setDevis((l) => l.map((x) => (x.code === d.code ? { ...x, statut: ETAPES_DEVIS[5], commande: c.code, accepteLe: date, accepteVia: 'site', historique: [...(x.historique || []).filter((h) => h.etape < 4), { etape: 4, date }, { etape: 5, date }] } : x)))
    signaler({ pour: 'atelier', type: 'devis', titre: 'Devis accepté', texte: `${d.code} · ${d.contact} · commande ${c.code}, acompte attendu`, lien: `admin/commandes?code=${c.code}` })
    notifier('Devis accepté'); aller(cheminSuivi(c.code))
  }
  const refuser = () => {
    setDevis((l) => l.map((x) => (x.code === d.code ? { ...x, statut: 'Refusée', etapeAvantRefus: 3, refusePar: 'client', raisonRefus: raison.trim(), refuseLe: new Date().toISOString() } : x)))
    signaler({ pour: 'atelier', type: 'devis', titre: 'Devis refusé par le client', texte: `${d.code} · ${d.contact}${raison.trim() ? ` · ${raison.trim()}` : ''}`, lien: `admin/devis?code=${d.code}` })
    notifier('Réponse envoyée à l’atelier')
  }
  const question = lienWhatsApp(`Bonjour, une question sur mon devis ${d.code}`)
  const [titre, texte] = refuse ? (d.refusePar === 'client' ? ['Vous avez refusé ce devis', 'Aucune commande n’est créée. Vous pouvez nous écrire si vous changez d’avis.'] : ['Nous ne pouvons pas fabriquer cet objet', 'Écrivez-nous pour trouver une autre solution.'])
    : pret ? ['Votre devis est prêt', 'Lisez le prix et le délai, choisissez comment recevoir la commande, puis répondez.']
      : etape === 5 ? ['Devis accepté', 'Votre commande est créée.'] : etape === 4 ? ['Devis accepté', 'L’atelier prépare votre commande.'] : MESSAGES[etape]
  return (
    <Conteneur className="max-w-4xl py-8">
      <TitrePage surtitre={`Demande ${d.code}`} titre={titre}>{texte}</TitrePage>
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_320px]">
        <section className="carte p-5 md:p-6 md:order-2" aria-labelledby="dv-demande">
          <h2 id="dv-demande" className="font-sans text-lg font-extrabold">Votre demande</h2>
          <p className="mt-2 break-words text-[15px]">{objetDevis(d)}</p>
          {d.details && <p className="mt-1 text-sm text-gris">{d.details}</p>}
          {d.type === 'lot' && d.usage && <p className="mt-1 text-sm text-gris">{d.usage}</p>}
          {d.apercu && <img src={d.apercu} alt="Fichier joint à la demande" className="mt-3 max-h-48 rounded-xl object-contain" />}
          {d.fichier && <p className="mt-2 break-all text-sm"><span className="text-gris">Fichier :</span> <b>{d.fichier}</b></p>}
          {etape < 3 && !refuse && (
            <ol className="mt-4 space-y-2 border-t border-pierre pt-4 text-[15px]">{['Demande reçue', 'Étude', 'Devis'].map((t, i) => <li key={t} aria-current={i === etape ? 'step' : undefined} className={`flex items-center gap-2 ${i > etape ? 'text-gris' : 'font-bold'}`}><span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-extrabold ${i < etape ? 'bg-encre text-creme' : i === etape ? 'border-[3px] border-fil' : 'border-2 border-[#C3CFDA]'}`}>{i < etape ? <Icone nom="ok" taille={14} /> : i + 1}</span>{t}</li>)}</ol>
          )}
          <a href={question} target="_blank" rel="noreferrer" className="btn-contour mt-4 w-full text-sm"><IconeWhatsApp /> Poser une question</a>
        </section>

        <div className="md:order-1">
          {(etape >= 3 || refuse) && d.prix > 0 && (
            <section className="carte p-5 md:p-6" aria-label="Le prix">
              <p className="text-sm font-bold text-gris">Prix de fabrication</p>
              <p className="font-titre text-4xl font-extrabold">{fcfa(d.prix)}</p>
              {d.type === 'lot' && +d.quantite > 1 && <p className="text-[15px] text-gris">{`${d.quantite} pièces, soit ${fcfa(d.prix / d.quantite)} l’unité`}</p>}
              <p className="mt-2 flex items-center gap-2 text-[15px] font-bold"><Icone nom="horloge" taille={19} /> <span>{`Fabrication en ${d.delaiProd} après l’acompte`}</span></p>
            </section>
          )}
          {pret && !refus && (
            <form onSubmit={accepter} noValidate className="carte mt-5 p-5 md:p-6">
              <fieldset><legend className="mb-2 font-sans text-lg font-extrabold">Comment recevoir votre commande ?</legend>
                <div className="grid gap-2">{ZONES.map((x) => (
                  <label key={x.id} className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border-2 px-3.5 ${zone === x.id ? 'border-encre' : 'border-[#E1E7ED]'}`}>
                    <input type="radio" name="dv-zone" checked={zone === x.id} onChange={() => { setZone(x.id); setErr('') }} className="h-5 w-5 flex-none accent-encre" /><span className="min-w-0 flex-1 font-bold">{x.nom.split(' (')[0]}</span><b className="whitespace-nowrap text-sm">{x.frais ? fcfa(x.frais) : 'Gratuit'}</b>
                  </label>))}</div>
              </fieldset>
              {z.id !== 'atelier' && <div className="mt-3"><label htmlFor="dv-adresse" className="etiquette">Adresse ou repères</label><input id="dv-adresse" value={adresse} onChange={(e) => { setAdresse(e.target.value); setErr('') }} aria-invalid={!!err} aria-describedby={err ? 'dv-err' : undefined} className={`champ ${err ? '!border-alerte' : ''}`} placeholder="Mermoz, près de la pharmacie" />{err && <p id="dv-err" role="alert" className="mt-1 text-sm font-semibold text-alerte">{err}</p>}</div>}
              <dl className="mt-4 space-y-1.5 border-t border-pierre pt-3 text-[15px]">
                <div className="flex justify-between"><dt className="text-gris">{z.id === 'atelier' ? 'Retrait' : 'Livraison'}</dt><dd className="font-bold">{z.frais ? fcfa(z.frais) : 'Gratuit'}</dd></div>
                <div className="flex justify-between"><dt className="font-bold">Total</dt><dd className="font-extrabold">{fcfa(total)}</dd></div>
                <div className="flex justify-between text-lg"><dt className="font-bold">{`Acompte (${partAcompte()} %)`}</dt><dd className="font-extrabold">{fcfa(acompte)}</dd></div>
                {total > acompte && <div className="flex justify-between"><dt className="text-gris">{z.id === 'atelier' ? 'Solde au retrait' : 'Solde à la livraison'}</dt><dd className="font-bold">{fcfa(total - acompte)}</dd></div>}
              </dl>
              <button type="submit" className="btn-primaire mt-4 w-full text-base">Accepter et passer à l’acompte</button>
              <button type="button" onClick={() => setRefus(true)} className="btn-contour mt-2 w-full">Refuser ce devis</button>
            </form>
          )}
          {pret && refus && (
            <section className="carte mt-5 p-5 md:p-6">
              <h2 className="font-sans text-lg font-extrabold">Refuser ce devis ?</h2>
              <p className="mt-1 text-[15px] text-gris">Aucune commande ne sera créée et rien ne vous sera demandé.</p>
              <label htmlFor="dv-raison" className="etiquette mt-3">Une raison ? (facultatif)</label>
              <textarea id="dv-raison" rows={2} maxLength={300} value={raison} onChange={(e) => setRaison(e.target.value)} className="champ py-3" placeholder="Prix, délai, autre idée…" />
              <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={refuser} className="btn-noir">Confirmer le refus</button><button type="button" onClick={() => setRefus(false)} className="btn-contour">Revenir au devis</button></div>
            </section>
          )}
          {etape === 5 && !refuse && d.commande && <a href={`#/${cheminSuivi(d.commande)}`} className="btn-primaire mt-5 w-full text-base">{`Suivre la commande ${d.commande}`}</a>}
          {refuse && <a href="#/demande" className="btn-primaire mt-5 w-full text-base">Faire une autre demande</a>}
          {etape < 3 && !refuse && <section className="carte p-5 md:p-6"><p className="text-[15px]">Rien à payer pour l’instant. Vous recevrez une notification ici et un message WhatsApp dès que le prix est prêt.</p>{!d.fichier && <p className="mt-2 text-sm text-gris">{`Vous avez un fichier 3D ? Envoyez-le en .STL, jusqu’à ${LIMITES.stlMo} Mo, sur WhatsApp.`}</p>}</section>}
        </div>
      </div>
    </Conteneur>
  )
}

/* Adresse inconnue : on le dit et on propose les trois entrées utiles */
export function Introuvable() {
  return (
    <Conteneur className="max-w-xl py-14 text-center">
      <p className="font-titre text-7xl font-extrabold">404</p>
      <h1 className="mt-2 text-3xl font-extrabold">Cette page n’existe pas</h1>
      <p className="mt-2 text-gris">Le lien est peut-être incomplet. Voici où aller.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2"><a href="#/" className="btn-primaire">Accueil</a><a href="#/catalogue" className="btn-contour">Catalogue</a><a href="#/suivi" className="btn-contour">Suivre ma commande</a></div>
    </Conteneur>
  )
}
