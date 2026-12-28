/* Espace atelier · Demandes et devis : de la demande reçue à la commande créée, en 6 étapes */
import { useRef, useState } from 'react'
import { useApp, telPropre } from './store.jsx'
import { AtelierCreations } from './atelier.jsx'
import { ETAPES_DEVIS, TAUX, devis as chiffrer, etapeDevis, devisRefuse, devisATraiter, objetDevis, calculAcompte, partAcompte, fcfa } from './data.js'
import { IA, EnTeteSection, Onglets, Bloc, Ligne, Vide, Parcours, Pagination, Menu, Champ, Confirmation, FichierClient, Etat, dateCourte, dateEtape, telAffiche, waClient, heures } from './admin-ui.jsx'

const PAR_PAGE = 6
const DELAIS = ['24 h', '48 h', '72 h', '1 semaine', '2 semaines', '3 semaines']
const TON_ETAPE = ['bg-ambre text-[#0E1621]', 'bg-citron text-olive', 'bg-citron text-olive', 'bg-glace text-encre', 'bg-[#E3F5EA] text-valide', 'bg-valide text-white']
const EtatDevis = ({ d }) => (devisRefuse(d) ? <Etat ton="bg-[#FBEBEB] text-alerte">Demande refusée</Etat> : <Etat ton={TON_ETAPE[etapeDevis(d)]}>{ETAPES_DEVIS[etapeDevis(d)]}</Etat>)
const TypeDevis = ({ d }) => <Etat ton={d.type === 'lot' ? 'bg-encre text-creme' : 'bg-citron text-olive'}>{d.type === 'lot' ? 'Lot B2B' : 'Sur mesure'}</Etat>

export function Demandes() {
  const { devis, route } = useApp()
  const code = route.query.get('code')
  const onglet = route.query.get('onglet') === 'creations' ? 'creations' : 'devis'
  const [filtre, setFiltre] = useState('tous')
  const [page, setPage] = useState(0)
  const d = code && devis.find((x) => x.code === code)
  if (d) return <FicheDevis key={d.code} d={d} />
  const liste = devis.filter((x) => filtre === 'tous' || x.type === filtre || (filtre === 'ouverts' && devisATraiter(x)))
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE)), pg = Math.min(page, pages - 1)
  return (
    <>
      <EnTeteSection surtitre="Devis" titre="Devis B2B et demandes sur mesure" texte="Chiffrez les commandes en lot et les projets de modélisation, puis transformez-les en commandes." />
      <Onglets etiquette="Demandes et devis" actif={onglet} items={[['devis', 'Demandes et devis', '#/admin/devis'], ['creations', 'Créations sauvegardées', '#/admin/devis?onglet=creations']]} />
      {onglet === 'creations' ? <AtelierCreations /> : (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            {[['tous', 'Tous'], ['ouverts', 'À traiter'], ['lot', 'Lots B2B'], ['mesure', 'Sur mesure']].map(([id, t]) => (<button key={id} type="button" onClick={() => { setFiltre(id); setPage(0) }} aria-pressed={filtre === id} className={`puce !min-h-[44px] ${filtre === id ? 'puce-on' : ''}`}>{t}</button>))}
          </div>
          {liste.length ? (
            <ul className="grid gap-4 lg:grid-cols-2">
              {liste.slice(pg * PAR_PAGE, (pg + 1) * PAR_PAGE).map((x) => (
                <li key={x.code} className="carte ligne-survol relative p-5">
                  <div className="flex flex-wrap items-center gap-2"><TypeDevis d={x} /><EtatDevis d={x} /><span className="text-xs font-semibold text-gris sm:ml-auto">{x.code} · {dateCourte(x.date)}</span></div>
                  <h2 className="mt-3 line-clamp-2 break-words text-lg font-extrabold leading-snug">{objetDevis(x)}</h2>
                  <p className="mt-0.5 truncate text-sm text-gris">{x.contact}{x.orga && x.orga !== 'Particulier' ? `, ${x.orga}` : ''}</p>
                  <a href={`#/admin/devis?code=${x.code}`} className="mt-1 inline-flex min-h-[36px] items-center gap-1.5 text-sm font-bold text-olive after:absolute after:inset-0">Voir le détail <IA nom="fleche" taille={16} /></a>
                </li>
              ))}
            </ul>
          ) : <Vide icone="devis" titre="Aucune demande ici">Les demandes envoyées depuis le site arrivent dans cette liste.</Vide>}
          <Pagination page={pg} pages={pages} setPage={setPage} />
        </>
      )}
    </>
  )
}

/* Aide au calcul : (matière + temps machine) × coefficient + ajustement, pour toute la quantité */
function Calculateur({ quantite, appliquer }) {
  const [f, setF] = useState({ g: '', h: '', ajust: String(TAUX.ajustement) })
  const g = +f.g, h = +f.h
  const r = g > 0 && h > 0 ? chiffrer({ g, h }) : null
  const total = r ? Math.max(0, r.total * quantite + (+f.ajust || 0)) : 0
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <details className="mt-4 rounded-xl bg-creme p-3.5">
      <summary className="min-h-[28px] cursor-pointer text-sm font-bold">Calculer le prix</summary>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Champ label="Poids par pièce (g)">{(id) => <input id={id} type="number" min="0" inputMode="decimal" value={f.g} onChange={ch('g')} className="champ" />}</Champ>
        <Champ label="Durée par pièce (h)">{(id) => <input id={id} type="number" min="0" step="0.1" inputMode="decimal" value={f.h} onChange={ch('h')} className="champ" />}</Champ>
        <Champ label="Ajustement (FCFA)" className="col-span-2">{(id) => <input id={id} type="number" step="500" value={f.ajust} onChange={ch('ajust')} className="champ" />}</Champ>
      </div>
      {r && <p className="mt-3 text-sm"><span className="text-gris">{`(${fcfa(r.matiere)} + ${fcfa(r.machine)}) × ${r.coef}${quantite > 1 ? ` × ${quantite}` : ''}`}</span> = <b>{fcfa(total)}</b></p>}
      <button type="button" disabled={!total} onClick={() => appliquer(total, `${g} g · ${heures(h)} · × ${r.coef}`)} className="btn-contour mt-3 w-full">Utiliser ce prix</button>
    </details>
  )
}

const CONSIGNES = [
  'Lisez la demande et le fichier, puis commencez l’étude.',
  'Fixez le prix et le délai, puis enregistrez le devis.',
  'Vérifiez le montant, puis envoyez le devis au client.',
  'En attente de la réponse du client.',
  'Le client a accepté. Créez la commande pour lancer la suite.',
]

function FicheDevis({ d }) {
  const { setDevis, creerCommande, notifier, signaler } = useApp()
  const [prix, setPrix] = useState(d.prix ? String(d.prix) : '')
  const [delai, setDelai] = useState(d.delaiProd || '')
  const [calcul, setCalcul] = useState(d.calcul || '')
  const [fenetre, setFenetre] = useState(null)
  const etape = etapeDevis(d), refuse = devisRefuse(d), quantite = d.type === 'lot' ? +d.quantite || 1 : 1
  const modifiable = !refuse && etape < 3
  const maj = (m) => setDevis((l) => l.map((x) => (x.code === d.code ? { ...x, ...m } : x)))
  const passer = (i, m = {}) => maj({ statut: ETAPES_DEVIS[i], historique: [...(d.historique || []).filter((h) => h.etape < i), { etape: i, date: new Date().toISOString() }], ...m })
  const prenom = d.contact.split(' ')[0]
  const texteDevis = `Bonjour ${prenom}, voici le devis Jeemko Lab ${d.code} pour « ${objetDevis(d)} » : ${fcfa(+prix || 0)}, fabrication en ${delai}. ${partAcompte() >= 100 ? 'Le paiement' : `Un acompte de ${partAcompte()} %`} lance la fabrication. Est-ce que cela vous convient ?`
  const precisions = waClient(d.tel, `Bonjour ${prenom}, c’est l’atelier Jeemko Lab à propos de votre demande ${d.code}. Pouvez-vous nous préciser les dimensions et la couleur souhaitées ?`)
  const preparer = () => { passer(2, { prix: +prix, delaiProd: delai, calcul }); notifier('Devis préparé') }
  const envoyer = () => {
    window.open(waClient(d.tel, texteDevis), '_blank', 'noopener')
    passer(3, { prix: +prix, delaiProd: delai, calcul })
    signaler({ pour: 'client', tel: d.tel, type: 'devis', titre: 'Votre devis est prêt', texte: `${d.code} : ${fcfa(+prix)} · délai ${delai}` })
    notifier('Devis envoyé')
  }
  // La commande part sans paiement reçu : l'atelier vérifie l'acompte, puis complète la zone et la couleur
  const [creation, setCreation] = useState(false)
  const cle = useRef(null)
  const creer = async () => {
    const total = +d.prix || 0
    let code
    setCreation(true)
    try {
      cle.current ??= crypto.randomUUID?.()
      ;({ code } = await creerCommande({ nom: d.contact, tel: telPropre(d.tel), adresse: '', lignes: [{ nom: `${d.type === 'lot' ? d.objet : objetDevis(d)} (devis ${d.code})`.slice(0, 110), couleur: 'À préciser', qte: quantite, prix: total / quantite, details: [d.dimensions, d.type === 'lot' ? d.usage : ''].filter(Boolean).join(' · '), fichier: d.fichier || '', apercu: d.apercu }], total, acompte: calculAcompte(total), etatPaiement: 'a-verifier', zone: 'À préciser', paiement: 'À préciser' }, cle.current))
    } catch { setCreation(false); return notifier('Commande non créée : vérifiez votre connexion, puis réessayez.') }
    setCreation(false)
    passer(5, { commande: code })
    signaler({ pour: 'client', tel: d.tel, type: 'commande', titre: 'Devis accepté', texte: `Commande ${code} créée à partir du devis ${d.code}.`, code })
    notifier('Commande créée', { libelle: 'Ouvrir', fn: () => { window.location.hash = `/admin/commandes?code=${code}` } })
  }
  const dates = Object.fromEntries((d.historique || []).map((h) => [h.etape, h.date]))
  const complet = +prix > 0 && !!delai
  const action = refuse ? null : [
    <button key="0" type="button" onClick={() => { passer(1); notifier('Étude commencée') }} className="btn-primaire w-full">Commencer l’étude</button>,
    <button key="1" type="button" disabled={!complet} onClick={preparer} className="btn-primaire w-full">Enregistrer le devis</button>,
    <button key="2" type="button" disabled={!complet} onClick={() => setFenetre('envoyer')} className="btn-primaire w-full">Envoyer le devis par WhatsApp</button>,
    <button key="3" type="button" onClick={() => { passer(4); notifier('Devis accepté') }} className="btn-primaire w-full">Le client a accepté</button>,
    <button key="4" type="button" disabled={creation} onClick={creer} className="btn-primaire w-full">Créer la commande</button>,
    <a key="5" href={`#/admin/commandes?code=${d.commande}`} className="btn-primaire w-full">Ouvrir la commande</a>,
  ][etape]
  return (
    <>
      <EnTeteSection retour={['#/admin/devis', 'Demandes et devis']} titre={objetDevis(d)} texte={`${d.code} · ${dateEtape(d.date)}`} />
      <Bloc titre="Où en est la demande" extra={<EtatDevis d={d} />} className="mb-5"><Parcours courante={etape} refuse={refuse} etapes={ETAPES_DEVIS.map((t, i) => [t, i === 0 ? d.date : i <= etape ? dates[i] : null])} /></Bloc>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Bloc titre="La demande du client">
          <dl>
            <Ligne t="Client">{d.contact}{d.orga && d.orga !== 'Particulier' ? `, ${d.orga}` : ''}</Ligne>
            <Ligne t="Téléphone">+221 {telAffiche(d.tel)}</Ligne>
            <Ligne t="Type">{d.type === 'lot' ? 'Lot B2B' : 'Sur mesure'}</Ligne>
            <Ligne t="Détails">{d.usage || d.objet}</Ligne>
            {d.dimensions && <Ligne t="Dimensions">{d.dimensions}</Ligne>}
            <Ligne t="Budget ou délai souhaité">{[d.budget, d.delai].filter(Boolean).join(' · ') || 'Non indiqué'}</Ligne>
          </dl>
          {d.fichier && <div className="mt-3"><FichierClient nom={d.fichier} apercu={d.apercu || d.photo} client={precisions} /></div>}
          <a href={precisions} target="_blank" rel="noreferrer" className="btn-contour mt-3 w-full">Demander des précisions</a>
        </Bloc>
        <Bloc titre="Le devis">
          {modifiable && etape > 0 ? (
            <div className="space-y-4">
              <Champ label="Prix total (FCFA)">{(id) => <input id={id} type="number" min="0" step="500" inputMode="numeric" value={prix} onChange={(e) => { setPrix(e.target.value); setCalcul('') }} placeholder="À définir" className="champ" />}</Champ>
              <Champ label="Délai de fabrication">{(id) => <Menu id={id} etiquette="Délai de fabrication" valeur={delai} changer={setDelai} options={[['', 'À définir'], ...DELAIS.map((x) => [x, x])]} />}</Champ>
            </div>
          ) : <dl><Ligne t="Prix total" fort>{d.prix ? fcfa(d.prix) : 'À définir'}</Ligne><Ligne t="Délai de fabrication">{d.delaiProd || 'À définir'}</Ligne></dl>}
          <dl className={modifiable && etape > 0 ? 'mt-3' : ''}><Ligne t={`Acompte de ${partAcompte()} %`}>{+prix > 0 ? fcfa(calculAcompte(+prix)) : 'À définir'}</Ligne><Ligne t="Calcul">{calcul || (+prix > 0 ? 'Prix saisi à la main' : 'À définir')}</Ligne></dl>
          {modifiable && etape > 0 && <Calculateur quantite={quantite} appliquer={(t, detail) => { setPrix(String(t)); setCalcul(detail) }} />}
          <p className="mt-4 text-sm text-gris">{refuse ? 'Cette demande est refusée. Rouvrez-la pour reprendre où vous en étiez.' : etape === 5 ? <span><span>Commande créée :</span> <b>{d.commande}</b></span> : CONSIGNES[etape]}</p>
          <div className="mt-3 space-y-2">
            {action}
            {!refuse && etape === 3 && <a href={waClient(d.tel, texteDevis)} target="_blank" rel="noreferrer" className="btn-contour w-full">Renvoyer le devis</a>}
            {refuse ? <button type="button" onClick={() => { maj({ statut: ETAPES_DEVIS[etape] }); notifier('Demande rouverte') }} className="btn-contour w-full">Rouvrir la demande</button>
              : etape < 5 && <button type="button" onClick={() => setFenetre('refuser')} className="btn-contour w-full">Refuser la demande</button>}
          </div>
        </Bloc>
      </div>
      {fenetre === 'refuser' && <Confirmation danger titre="Refuser cette demande ?" texte="Elle reste dans la liste avec la mention « Demande refusée ». Vous pourrez la rouvrir." action="Refuser la demande" fermer={() => setFenetre(null)} valider={() => { maj({ statut: 'Refusée', etapeAvantRefus: etape }); notifier('Demande refusée') }} />}
      {fenetre === 'envoyer' && <Confirmation titre="Envoyer ce devis ?" texte={`${fcfa(+prix || 0)} · ${delai}. WhatsApp s’ouvre avec le message prêt : il part quand vous appuyez sur Envoyer.`} action="Ouvrir WhatsApp" fermer={() => setFenetre(null)} valider={envoyer} />}
    </>
  )
}
