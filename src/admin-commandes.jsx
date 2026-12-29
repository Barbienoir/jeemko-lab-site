/* Espace atelier · Commandes : liste, suivi de fabrication et fiche de commande */
import { useEffect, useMemo, useState } from 'react'
import { useApp } from './store.jsx'
import { Icone } from './ui.jsx'
import { FilCommentaires } from './suivi.jsx'
import { telechargerRecu } from './recu.js'
import { COULEURS, TOUS_PRODUITS, ZONES, STATUTS, STATUTS_DETAIL, EN_FABRICATION, PRETE, LIVREE, ETATS_PAIEMENT, etatPaiement, dejaRecu, resteAPayer, calculAcompte, fcfa, lienSuivi } from './data.js'
import { acompteRecu, statutPermis, datePrevue, enRetard, joursDeRetard, estRetrait, estAnnulee, estOuverte, prochaineAction, etatCommande, etatFabrication, etatLivraison, chargeAtelier } from './etapes.js'
import {
  IA, EnTeteSection, Bascule, Bloc, Ligne, Vide, Chargement, Parcours, Menu, Champ, Fenetre, Confirmation, FichierClient, BTN_ROUGE,
  Etat, PastillePaiement, Puce, dateCourte, telAffiche, waClient,
} from './admin-ui.jsx'

const TITRE_STATUT = ['Commande reçue', 'Commande validée', 'Fabrication lancée', 'Contrôle qualité en cours', 'Commande prête', 'Commande livrée']
const COLONNES = ['Fichier ou texte à vérifier', 'Prête à être lancée', 'En cours à l’atelier', 'Solidité, lisibilité', 'Retrait ou livraison', 'Remise au client']
const PAR_PAGE = 10
// Raccourcis de la liste : [filtre, libellé]
const RACCOURCIS = [['tous', 'Toutes'], ['retard', 'En retard'], ['a-verifier', 'Acompte à vérifier'], ['a-traiter', 'À lancer'], ['a-l-atelier', 'En fabrication'], [String(PRETE), 'Prêtes'], ['solde', 'Solde à encaisser'], ['annulees', 'Annulées'], ['archivees', 'Archivées']]
// Les quatre groupes de la V3 lisent la commande entière ; les autres lisent son statut
export const FILTRES_COMMANDE = {
  retard: (c) => enRetard(c),
  'a-verifier': (c) => estOuverte(c) && c.statut < EN_FABRICATION && etatPaiement(c) === 'a-verifier',
  solde: (c) => !estAnnulee(c) && c.statut === LIVREE && resteAPayer(c) > 0,
  annulees: (c) => estAnnulee(c),
}
const ICONE_CATEGORIE = { accessoires: 'etiquette', supports: 'telephone', deco: 'etincelle', bureau: 'grille', evenements: 'etoile', education: 'ecole' }
const iconeObjet = (l) => (/^Fichier /.test(l.nom) ? 'fichier' : ICONE_CATEGORIE[TOUS_PRODUITS.find((p) => l.nom.startsWith(p.nom))?.cat] || 'cube')
const GROUPES = { 'a-traiter': (s) => s < EN_FABRICATION, 'a-l-atelier': (s) => s >= EN_FABRICATION && s < PRETE }
const messageClient = (c, s) => `Bonjour ${c.nom.split(' ')[0]}, votre commande Jeemko Lab ${c.code} : ${STATUTS[s]}. ${STATUTS_DETAIL[s]}\nVotre suivi : ${lienSuivi(c.code)}`

export function useActionsCommande() {
  const { setCommandes, notifier, signaler } = useApp()
  // Chaque modification laisse une ligne dans l'historique de la commande (qui, quoi, quand)
  const maj = (c, m, quoi) => setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, ...m, ...(quoi ? { journal: [...(x.journal || []), { date: new Date().toISOString(), par: 'atelier', quoi }] } : {}) } : x)))
  const prevenir = (c, type, titre, texte) => signaler({ pour: 'client', tel: c.tel, type, titre, texte: `${c.code} : ${texte}`, code: c.code })
  return {
    maj,
    changerStatut: (c, s) => {
      if (s === c.statut) return
      if (!statutPermis(c, s)) return notifier(estAnnulee(c) ? 'Commande annulée : rouvrez-la d’abord' : 'Vérifiez d’abord l’acompte')
      maj(c, { statut: s, ...(s < PRETE ? { enLivraison: null } : {}), historique: [...(c.historique || [{ statut: 0, date: c.date }]).filter((h) => h.statut < s), { statut: s, date: new Date().toISOString() }] }, `Statut : ${STATUTS[s]}`)
      prevenir(c, s === LIVREE ? 'livraison' : 'statut', s === LIVREE && estRetrait(c) ? 'Commande retirée' : TITRE_STATUT[s], STATUTS_DETAIL[s])
      notifier('Statut mis à jour')
    },
    majPaiement: (c, etat, paiement) => {
      const date = new Date().toISOString(), avant = etatPaiement(c)
      maj(c, { etatPaiement: etat, paiement, ...(!acompteRecu(c) && ['acompte', 'paye'].includes(etat) ? { acompteLe: date } : {}), ...(etat === 'paye' && avant !== 'paye' ? { soldeLe: date } : {}) }, `Paiement : ${ETATS_PAIEMENT[etat]}${paiement ? ` (${paiement})` : ''}`)
      if (etat !== avant && etat === 'acompte') prevenir(c, 'paiement', 'Acompte vérifié', `${fcfa(c.acompte)} reçus. Le délai de fabrication commence.`)
      if (etat !== avant && etat === 'paye') prevenir(c, 'paiement', 'Paiement complet', `${fcfa(c.total)} reçus. Merci !`)
      if (etat !== avant && etat === 'rembourse') prevenir(c, 'paiement', 'Remboursement noté', 'L’atelier a noté votre remboursement.')
      notifier('Paiement mis à jour')
    },
    partirEnLivraison: (c) => { maj(c, { enLivraison: new Date().toISOString() }, 'Confiée au livreur'); prevenir(c, 'livraison', 'Commande en livraison', 'le livreur vous appelle avant de passer.'); notifier('Le client est prévenu') },
    changerDate: (c, jour, motif) => { const d = new Date(`${jour}T18:00:00`); maj(c, { prevuePour: d.toISOString() }, `Nouvelle date : ${jourLong(d)}${motif ? ` (${motif})` : ''}`); prevenir(c, 'statut', 'Nouvelle date', `prête au plus tard ${jourLong(d)}.${motif ? ` ${motif}` : ''}`); notifier('Le client est prévenu') },
    // Annuler arrête la commande sans rien effacer. L'argent déjà reçu reste noté : son sort se décide à part.
    annuler: (c, motif) => { maj(c, { annulee: { date: new Date().toISOString(), motif }, demandeAnnulation: null }, `Commande annulée : ${motif}`); prevenir(c, 'commande', 'Commande annulée', motif); notifier('Commande annulée') },
    rouvrir: (c) => { maj(c, { annulee: null }, 'Commande rouverte'); prevenir(c, 'commande', 'Commande rouverte', 'elle reprend où elle en était.'); notifier('Commande rouverte') },
    garder: (c) => { maj(c, { demandeAnnulation: null }, 'Demande d’annulation refusée'); prevenir(c, 'commande', 'Commande maintenue', 'l’atelier n’a pas pu l’annuler. Écrivez-nous pour en parler.'); notifier('Le client est prévenu') },
    // Une commande n'est jamais supprimée : elle est archivée, et peut toujours être restaurée
    archiver: (c) => { maj(c, { archivee: new Date().toISOString() }, 'Commande archivée'); notifier('Commande archivée', { libelle: 'Restaurer', fn: () => maj(c, { archivee: null }, 'Commande restaurée') }) },
    restaurer: (c) => { maj(c, { archivee: null }, 'Commande restaurée'); notifier('Commande restaurée') },
  }
}
const jourLong = (d) => d.toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

/* Choix du nouveau statut, puis confirmation. « cible » : statut déjà choisi à l'ouverture */
export function FenetreStatut({ c, cible, fermer }) {
  const { changerStatut } = useActionsCommande()
  const [choix, setChoix] = useState(() => { const s = cible ?? Math.min(LIVREE, c.statut + 1); return statutPermis(c, s) ? s : c.statut })
  const [prevenir, setPrevenir] = useState(false)
  const recul = choix < c.statut, reste = resteAPayer(c), bloque = !acompteRecu(c)
  const valider = () => {
    if (prevenir) window.open(waClient(c.tel, messageClient(c, choix)), '_blank', 'noopener')
    changerStatut(c, choix)
  }
  return (
    <Fenetre titre="Modifier le statut" texte={`Commande ${c.code}`} fermer={fermer} actions={(partir) => (
      <><button type="button" onClick={() => partir()} className="btn-contour">Annuler</button>
        <button type="button" disabled={choix === c.statut || !statutPermis(c, choix)} onClick={() => partir(valider)} className="btn-primaire">Confirmer</button></>
    )}>
      {bloque && <p className="mb-3 flex items-start gap-2 rounded-xl bg-citron p-3 text-sm font-semibold"><IA nom="cadenas" taille={18} className="mt-0.5 flex-none" /> <span>La fabrication démarre après l’acompte. Vérifiez-le dans « Paiement », puis revenez ici.</span></p>}
      <div role="radiogroup" aria-label="Nouveau statut" className="space-y-1.5">
        {STATUTS.map((s, i) => (
          <label key={s} className={`flex min-h-[48px] items-center gap-3 rounded-xl border-2 px-3 py-1.5 transition ${statutPermis(c, i) ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'} ${choix === i ? 'border-ambre bg-citron/60' : 'border-transparent bg-creme hover:border-pierre'}`}>
            <input type="radio" name="statut" checked={choix === i} disabled={!statutPermis(c, i)} onChange={() => setChoix(i)} className="h-5 w-5 flex-none accent-[#1F7A4D]" />
            <span className="min-w-0 flex-1"><b className="block text-sm">{i === LIVREE && estRetrait(c) ? 'Retirée' : s}</b><span className="block text-xs text-gris">{COLONNES[i]}</span></span>
            {i === c.statut && <span className="flex-none text-xs font-bold text-gris">Actuel</span>}
          </label>
        ))}
      </div>
      {recul && <p className="mt-3 text-sm font-semibold text-alerte">Vous revenez à une étape précédente : les dates des étapes suivantes seront effacées.</p>}
      {choix === LIVREE && c.statut !== LIVREE && reste > 0 && <p className="mt-3 rounded-xl bg-citron p-3 text-sm font-semibold"><span>Reste à payer :</span> <b>{fcfa(reste)}</b><span>. Pensez à mettre à jour le paiement quand le solde est reçu.</span></p>}
      <label className="mt-4 flex min-h-[44px] items-center gap-3 text-sm font-bold"><input type="checkbox" checked={prevenir} onChange={(e) => setPrevenir(e.target.checked)} className="h-5 w-5 accent-[#1F7A4D]" /> Prévenir le client par WhatsApp</label>
    </Fenetre>
  )
}

function FenetrePaiement({ c, vise, fermer }) {
  const { majPaiement } = useActionsCommande()
  const [etat, setEtat] = useState(vise || etatPaiement(c))
  const moyens = [...new Set([...(c.paiement ? [c.paiement] : []), 'Wave', 'Orange Money', 'Espèces'])]
  const [moyen, setMoyen] = useState(c.paiement || moyens[0])
  const inconnu = moyen === 'À préciser' && ['acompte', 'paye'].includes(etat)
  const apres = { ...c, etatPaiement: etat }
  return (
    <Fenetre titre={vise === 'acompte' ? 'Vérifier l’acompte' : vise === 'paye' ? 'Encaisser le solde' : 'Modifier le paiement'} texte={vise === 'acompte' ? `Ouvrez votre compte ${c.paiement} et vérifiez que ${fcfa(c.acompte)} sont bien arrivés.` : `Commande ${c.code}`} fermer={fermer} actions={(partir) => (
      <><button type="button" onClick={() => partir()} className="btn-contour">Annuler</button>
        <button type="button" disabled={(etat === etatPaiement(c) && moyen === c.paiement) || inconnu} onClick={() => partir(() => majPaiement(c, etat, moyen))} className="btn-primaire">{vise === 'acompte' ? 'Acompte bien reçu' : 'Enregistrer'}</button></>
    )}>
      <p className="etiquette">État du paiement</p>
      <div className="flex flex-wrap gap-2">{Object.entries(ETATS_PAIEMENT).map(([id, t]) => <button key={id} type="button" aria-pressed={etat === id} onClick={() => setEtat(id)} className={`puce !min-h-[44px] ${etat === id ? 'puce-on' : ''}`}>{t}</button>)}</div>
      <p className="etiquette mt-4">Moyen de paiement</p>
      <div className="flex flex-wrap gap-2">{moyens.filter((t) => t !== 'À préciser').map((t) => <button key={t} type="button" aria-pressed={moyen === t} onClick={() => setMoyen(t)} className={`puce !min-h-[44px] ${moyen === t ? 'puce-on' : ''}`}>{t}</button>)}</div>
      {inconnu && <p className="mt-2 text-sm font-semibold text-olive">Choisissez le moyen utilisé.</p>}
      <dl className="mt-4 border-t border-pierre pt-3"><Ligne t="Déjà reçu">{fcfa(dejaRecu(apres))}</Ligne><Ligne t="Reste à payer" fort>{fcfa(resteAPayer(apres))}</Ligne></dl>
    </Fenetre>
  )
}

function FenetreLivraison({ c, fermer }) {
  const { maj } = useActionsCommande()
  const { notifier } = useApp()
  const aPreciser = c.zone === 'À préciser' && !acompteRecu(c) // commande créée depuis un devis : le tarif de la zone s'ajoute maintenant
  const [zone, setZone] = useState(c.zone), [adresse, setAdresse] = useState(c.adresse || '')
  const zones = [...new Set([c.zone, ...ZONES.map((z) => z.nom)])].filter(Boolean)
  const frais = ZONES.find((z) => z.nom === zone)?.frais || 0, sous = c.lignes.reduce((n, l) => n + l.prix * l.qte, 0)
  const enregistrer = () => {
    const total = sous + frais
    maj(c, { zone, adresse: adresse.trim(), ...(aPreciser && zone !== c.zone ? { total, acompte: calculAcompte(total) } : {}) }, `Livraison : ${zone.split(' (')[0]}`)
    notifier('Livraison mise à jour')
  }
  return (
    <Fenetre titre="Modifier la livraison" texte={aPreciser ? 'Le tarif de la zone s’ajoute au total et à l’acompte.' : 'Le total de la commande ne change pas.'} fermer={fermer} actions={(partir) => (
      <><button type="button" onClick={() => partir()} className="btn-contour">Annuler</button>
        <button type="button" onClick={() => partir(enregistrer)} className="btn-primaire">Enregistrer</button></>
    )}>
      <div className="space-y-4">
        <Champ label="Zone">{(id) => <Menu id={id} etiquette="Zone" valeur={zone} changer={setZone} options={zones.map((z) => [z, z])} />}</Champ>
        {aPreciser && zone !== c.zone && <dl><Ligne t="Livraison">{frais ? fcfa(frais) : 'Gratuit'}</Ligne><Ligne t="Total" fort>{fcfa(sous + frais)}</Ligne><Ligne t="Acompte">{fcfa(calculAcompte(sous + frais))}</Ligne></dl>}
        <Champ label="Adresse">{(id) => <input id={id} value={adresse} onChange={(e) => setAdresse(e.target.value)} className="champ" />}</Champ>
      </div>
    </Fenetre>
  )
}

const MOTIFS_ANNULATION = ['Demandée par le client', 'Acompte non reçu', 'Fichier non imprimable', 'Matière ou couleur indisponible', 'Autre']
function FenetreAnnulation({ c, fermer }) {
  const { annuler } = useActionsCommande()
  const [motif, setMotif] = useState(c.demandeAnnulation ? MOTIFS_ANNULATION[0] : ''), [detail, setDetail] = useState('')
  const recu = dejaRecu(c), texte = motif === 'Autre' ? detail.trim() : motif
  return (
    <Fenetre titre="Annuler la commande" texte={`Commande ${c.code}. Le client est prévenu, rien n’est effacé.`} fermer={fermer} actions={(partir) => (
      <><button type="button" onClick={() => partir()} className="btn-contour">Garder la commande</button>
        <button type="button" disabled={!texte} onClick={() => partir(() => annuler(c, texte))} className={BTN_ROUGE}>Annuler la commande</button></>
    )}>
      <p className="etiquette">Motif, visible par le client</p>
      <div className="flex flex-wrap gap-2">{MOTIFS_ANNULATION.map((m) => <button key={m} type="button" aria-pressed={motif === m} onClick={() => setMotif(m)} className={`puce !min-h-[44px] ${motif === m ? 'puce-on' : ''}`}>{m}</button>)}</div>
      {motif === 'Autre' && <Champ label="Précisez" className="mt-3">{(id) => <input id={id} value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={120} className="champ" />}</Champ>}
      {recu > 0 && <p className="mt-4 rounded-xl bg-citron p-3 text-sm"><b>{`${fcfa(recu)} déjà reçus.`}</b> <span>Décidez du remboursement avec le client, puis notez-le dans « Paiement ».</span></p>}
    </Fenetre>
  )
}
function FenetreDate({ c, fermer }) {
  const { changerDate } = useActionsCommande()
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
  const demain = new Date(Date.now() + 864e5), base = datePrevue(c)
  const [jour, setJour] = useState(iso(base && base > demain ? base : demain)), [motif, setMotif] = useState('')
  return (
    <Fenetre titre="Changer la date prévue" texte="Le client voit la nouvelle date dans son suivi et reçoit une notification." fermer={fermer} actions={(partir) => (
      <><button type="button" onClick={() => partir()} className="btn-contour">Annuler</button>
        <button type="button" disabled={!jour || jour < iso(new Date())} onClick={() => partir(() => changerDate(c, jour, motif.trim()))} className="btn-primaire">Prévenir le client</button></>
    )}>
      <div className="space-y-4">
        <Champ label="Prête au plus tard le">{(id) => <input id={id} type="date" min={iso(new Date())} value={jour} onChange={(e) => setJour(e.target.value)} className="champ" />}</Champ>
        <Champ label="Un mot pour le client (facultatif)">{(id) => <input id={id} value={motif} onChange={(e) => setMotif(e.target.value)} maxLength={120} placeholder="Ex. nous réimprimons une pièce" className="champ" />}</Champ>
      </div>
    </Fenetre>
  )
}

/* La prochaine action d'une commande : une seule, faite d'ici. Même logique au tableau de bord et dans la fiche */
export function BoutonProchaine({ c, className = 'btn-primaire', bloque = false }) {
  const { changerStatut, partirEnLivraison } = useActionsCommande()
  const [f, setF] = useState(null)
  const a = prochaineAction(c)
  if (!a) return null
  const lancer = () => (['acompte', 'solde', 'remboursement', 'relancer'].includes(a.id) ? setF(a.id === 'relancer' ? 'relancer' : 'paiement') : a.id === 'remettre' ? setF('statut') : a.id === 'depart' ? partirEnLivraison(c) : changerStatut(c, a.statut))
  return (
    <>
      <button type="button" onClick={lancer} className={`${className} ${bloque ? 'w-full' : ''}`}>{a.texte}</button>
      {f === 'paiement' && <FenetrePaiement c={c} vise={a.id === 'acompte' ? 'acompte' : a.id === 'solde' ? 'paye' : 'rembourse'} fermer={() => setF(null)} />}
      {f === 'statut' && <FenetreStatut c={c} cible={LIVREE} fermer={() => setF(null)} />}
      {f === 'relancer' && <Fenetre titre="Acompte attendu" texte={`${c.nom} n’a pas encore versé ${fcfa(c.acompte)}.`} fermer={() => setF(null)} actions={(partir) => <><button type="button" onClick={() => partir(() => setTimeout(() => setF('paiement'), 0))} className="btn-contour">Je l’ai reçu</button><a href={waClient(c.tel, `Bonjour ${c.nom.split(' ')[0]}, votre commande Jeemko Lab ${c.code} attend son acompte de ${fcfa(c.acompte)}. Vous pouvez le payer ici : ${lienSuivi(c.code)}`)} target="_blank" rel="noreferrer" onClick={() => partir()} className="btn-primaire">Relancer sur WhatsApp</a></>} />}
    </>
  )
}

/* ---------------------------------------------------------------- Liste et suivi */
let dejaCharge = false
export function Commandes() {
  const { commandes, route } = useApp()
  const code = route.query.get('code')
  const vue = route.query.get('vue') === 'suivi' ? 'suivi' : 'liste'
  const c = code && commandes.find((x) => x.code === code)
  const [pret, setPret] = useState(dejaCharge)
  useEffect(() => { if (pret) return; const t = setTimeout(() => { dejaCharge = true; setPret(true) }, 700); return () => clearTimeout(t) }, [pret])
  if (c) return <FicheCommande key={c.code} c={c} />
  return (
    <>
      <EnTeteSection surtitre="Commandes" titre="Gestion des commandes">
        <Bascule etiquette="Affichage des commandes" actif={vue} items={[['liste', 'Liste', '#/admin/commandes', 'liste'], ['suivi', 'Suivi de fabrication (Kanban)', '#/admin/commandes?vue=suivi', 'kanban']]} />
      </EnTeteSection>
      {!pret ? <Chargement texte="Chargement des commandes…" />
        : !commandes.length ? <Vide titre="Aucune commande pour le moment" action={<a href="#/admin/devis" className="btn-primaire">Voir les demandes et devis</a>}>Les nouvelles commandes du site arrivent ici. Vous pouvez aussi en créer une depuis un devis accepté.</Vide>
          : vue === 'suivi' ? <SuiviFabrication /> : <Liste key={route.query.get('statut') || ''} />}
    </>
  )
}

function Liste() {
  const { commandes, route } = useApp()
  const [statut, setStatut] = useState(route.query.get('statut') || 'tous')
  const [paiement, setPaiement] = useState('tous')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const cherche = q.trim().toLowerCase(), chiffres = cherche.replace(/\s/g, '')
  const aLeStatut = (c, f) => (f === 'archivees' ? !!c.archivee : !c.archivee && (f === 'tous' || (FILTRES_COMMANDE[f] ? FILTRES_COMMANDE[f](c) : !estAnnulee(c) && (GROUPES[f] ? GROUPES[f](c.statut) : c.statut === +f))))
  // Recherche et paiement d'abord : les raccourcis affichent ainsi le nombre exact de résultats
  const trouvees = useMemo(() => commandes.filter((c) => (paiement === 'tous' || etatPaiement(c) === paiement)
    && (!cherche || `${c.code} ${c.nom} ${c.lignes.map((l) => l.nom).join(' ')}`.toLowerCase().includes(cherche) || (/^\+?\d{3,}$/.test(chiffres) && String(c.tel).includes(chiffres.replace(/^\+?221/, ''))))), [commandes, paiement, cherche, chiffres])
  const liste = trouvees.filter((c) => aLeStatut(c, statut))
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE)), pg = Math.min(page, pages - 1)
  const filtrer = (f) => (v) => { f(v); setPage(0) }
  return (
    <>
      <div className="relative z-30 grid gap-3 md:grid-cols-[minmax(0,320px)_200px_200px]">
        <div className="relative"><label htmlFor="q-cmd" className="sr-only">Rechercher une commande</label><Icone nom="recherche" taille={18} className="absolute left-3.5 top-1/2 z-[1] -translate-y-1/2 text-gris" /><input id="q-cmd" type="search" value={q} onChange={(e) => filtrer(setQ)(e.target.value)} placeholder="Code, client, téléphone, objet" className="champ pl-10" /></div>
        <Menu etiquette="Statut" valeur={statut} changer={filtrer(setStatut)} options={[['tous', 'Tous les statuts'], ['retard', 'En retard'], ['a-verifier', 'Acompte à vérifier'], ['solde', 'Solde à encaisser'], ['annulees', 'Annulées'], ['a-traiter', 'À lancer'], ['a-l-atelier', 'À l’atelier'], ...STATUTS.map((s, i) => [String(i), s]), ['archivees', 'Archivées']]} />
        <Menu etiquette="État du paiement" valeur={paiement} changer={filtrer(setPaiement)} options={[['tous', 'Tous les paiements'], ...Object.entries(ETATS_PAIEMENT)]} />
      </div>
      <div role="group" aria-label="Raccourcis par statut" className="-mx-4 mb-5 mt-3 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {RACCOURCIS.map(([id, t]) => {
          const n = trouvees.filter((c) => aLeStatut(c, id)).length
          if (!n && ['retard', 'a-verifier', 'solde', 'annulees'].includes(id) && statut !== id) return null // un raccourci vide n'aide à rien
          return <button key={id} type="button" aria-pressed={statut === id} onClick={() => filtrer(setStatut)(id)} className={`puce flex-none whitespace-nowrap !min-h-[44px] sm:!min-h-[38px] ${statut === id ? 'puce-on' : ''}`}>{`${t} (${n})`}</button>
        })}
      </div>
      {liste.length ? (
        <ul className="space-y-3">
          {liste.slice(pg * PAR_PAGE, (pg + 1) * PAR_PAGE).map((x) => <LigneCommande key={x.code} c={x} />)}
        </ul>
      ) : statut === 'archivees' && !cherche && paiement === 'tous' ? <Vide icone="boite" titre="Aucune commande archivée">Les commandes archivées depuis leur fiche se retrouvent ici.</Vide> : <Vide icone="recherche" titre="Aucune commande trouvée" action={<button type="button" onClick={() => { setQ(''); setStatut('tous'); setPaiement('tous') }} className="btn-contour">Effacer les filtres</button>}>Vérifiez l’orthographe ou élargissez les filtres.</Vide>}
      {pages > 1 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gris" aria-live="polite">{`Affichage ${pg * PAR_PAGE + 1}–${Math.min(liste.length, (pg + 1) * PAR_PAGE)} sur ${liste.length} commande${liste.length > 1 ? 's' : ''}`}</p>
          <nav aria-label="Pages" className="flex w-full items-center justify-between gap-3 sm:w-auto">
            <button type="button" disabled={pg === 0} onClick={() => setPage(pg - 1)} className="btn-contour !px-3.5 text-sm"><Icone nom="retour" taille={16} /> <span>Précédent</span></button>
            <span className="whitespace-nowrap text-sm font-bold">{`${pg + 1} / ${pages}`}</span>
            <button type="button" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)} className="btn-contour !px-3.5 text-sm"><span>Suivant</span> <Icone nom="fleche" taille={16} /></button>
          </nav>
        </div>
      )}
    </>
  )
}

/* Seules les exceptions se voient dans la liste : annulée, demande d'annulation ou retard */
function SignalCommande({ c }) {
  const t = estAnnulee(c) ? ['Annulée', 'bg-pierre text-encre'] : c.demandeAnnulation ? ['Annulation demandée', 'bg-[#FBEBEB] text-alerte'] : enRetard(c) ? ['En retard', 'bg-[#FBEBEB] text-alerte'] : null
  return t && <Etat ton={t[1]}>{t[0]}</Etat>
}

/* Une commande par ligne : le nom et l'objet seulement, tout le reste est dans la fiche */
function LigneCommande({ c }) {
  return (
    <li className="carte ligne-survol relative flex items-center gap-3.5 px-4 py-3.5 sm:gap-4 sm:px-5 lg:py-[18px]">
      <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-creme text-gris"><IA nom={iconeObjet(c.lignes[0])} taille={20} /></span>
      <div className="min-w-0 flex-1 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-center lg:gap-6">
        <h2 className="font-sans text-base font-extrabold !tracking-normal">
          <a href={`#/admin/commandes?code=${c.code}`} className="break-words after:absolute after:inset-0">{c.nom}</a>
          {c.nonLu && <><span aria-hidden="true" className="ml-2 inline-block h-2 w-2 rounded-full bg-alerte align-middle" /><span className="sr-only">Nouveau message</span></>}
        </h2>
        <p className="mt-0.5 line-clamp-2 text-sm lg:mt-0">{c.lignes.map((l) => `${l.qte} × ${l.nom}`).join(' + ')}</p>
      </div>
      <SignalCommande c={c} />
      <IA nom="chevron" taille={20} className="flex-none -rotate-90" />
    </li>
  )
}

/* Date prévue ou retard, en un coup d'œil */
export function Echeance({ c, className = '' }) {
  const d = datePrevue(c), r = joursDeRetard(c)
  if (estAnnulee(c) || c.statut >= PRETE) return null
  if (!d) return <p className={`mt-1 text-xs font-bold text-gris ${className}`}>Délai compté dès l’acompte vérifié</p>
  return <p className={`mt-1 flex items-center gap-1 text-xs font-bold ${r ? 'text-alerte' : 'text-gris'} ${className}`}><IA nom="horloge" taille={14} className="flex-none" /><span>{r ? `En retard de ${r} jour${r > 1 ? 's' : ''}` : `Pour le ${d.toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short' })}`}</span></p>
}

/* Ce qu'il faut charger sur les imprimantes, déduit des commandes payées. Ce n'est pas un stock. */
function MatiereAPreparer() {
  const { commandes } = useApp()
  const { couleurs, heures, inconnues } = chargeAtelier(commandes)
  if (!couleurs.length) return null
  return (
    <section className="carte mb-5 p-4 sm:p-5" aria-labelledby="matiere">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h2 id="matiere" className="text-lg font-extrabold">Filament à préparer</h2><p className="text-sm text-gris">{`Environ ${Math.round(heures)} h d’impression, acomptes vérifiés seulement`}</p></div>
      <ul className="mt-3 flex flex-wrap gap-2">{couleurs.map((x) => { const k = COULEURS.find((y) => y.nom === x.couleur); return (
        <li key={x.couleur} className="flex min-h-[44px] items-center gap-2 rounded-xl bg-creme px-3 text-sm"><Puce hex={k?.hex || '#ccc'} /><b>{x.couleur}</b><span className="text-gris">{`${x.objets} objet${x.objets > 1 ? 's' : ''}${x.g ? ` · ${Math.round(x.g)} g` : ''}`}</span>{k?.rupture && <Etat ton="bg-[#FBEBEB] text-alerte">Épuisée</Etat>}</li>) })}</ul>
      {inconnues > 0 && <p className="mt-2 text-xs text-gris">{`${inconnues} objet${inconnues > 1 ? 's' : ''} sans poids estimé`}</p>}
    </section>
  )
}

const MAX_LIVREES = 3
function SuiviFabrication() {
  const { commandes } = useApp()
  const [modif, setModif] = useState(null)
  const choisie = modif && commandes.find((x) => x.code === modif)
  return (
    <>
      <MatiereAPreparer />
      <div className="-mx-4 flex snap-x scroll-pl-4 sm:scroll-pl-6 lg:scroll-pl-0 gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 2xl:grid 2xl:grid-cols-6 2xl:overflow-visible" tabIndex={0} role="group" aria-label="Suivi de fabrication">
        {STATUTS.map((titre, s) => {
          const l = commandes.filter((c) => !c.archivee && !estAnnulee(c) && c.statut === s)
          const visibles = s === LIVREE ? l.slice(0, MAX_LIVREES) : l
          return (
            <section key={titre} className="w-[230px] flex-none snap-start self-start rounded-2xl bg-pierre/60 p-2 2xl:w-auto">
              <div className="mb-2 flex items-start justify-between gap-2 p-1.5"><div><h2 className="font-extrabold leading-tight">{titre}</h2><p className="mt-0.5 text-xs text-gris">{COLONNES[s]}</p></div><span className="grid h-7 min-w-7 place-items-center rounded-full bg-white px-2 text-sm font-extrabold">{l.length}</span></div>
              <ul className="space-y-2">
                {visibles.map((c) => (
                  <li key={c.code} className="carte ligne-survol p-3">
                    <b className="block text-sm">{`Commande ${c.code}`}</b>
                    <Echeance c={c} />
                    <p className="mt-1 line-clamp-3 text-sm text-gris">{c.lignes.map((x) => `${x.qte} × ${x.nom}`).join(' + ')}</p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-bold"><Puce hex={COULEURS.find((x) => x.nom === c.lignes[0]?.couleur)?.hex || '#ccc'} taille={12} /> {c.lignes[0]?.couleur}</p>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
                      <a href={`#/admin/commandes?code=${c.code}`} className="inline-flex min-h-[40px] items-center text-sm font-bold text-olive hover:underline">Ouvrir la fiche</a>
                      {s < LIVREE && <button type="button" onClick={() => setModif(c.code)} aria-label={`Modifier le statut de ${c.code}`} className="grid h-10 w-10 place-items-center rounded-full text-gris hover:bg-pierre hover:text-encre"><IA nom="crayon" taille={17} /></button>}
                    </div>
                  </li>
                ))}
                {!l.length && <li className="rounded-xl bg-white p-3 text-sm text-gris">Aucune commande</li>}
              </ul>
              {l.length > visibles.length && <a href={`#/admin/commandes?statut=${s}`} className="block p-2 text-xs font-bold underline-offset-2 hover:underline">{`+ ${l.length - visibles.length} autres commandes livrées`}</a>}
            </section>
          )
        })}
      </div>
      {choisie && <FenetreStatut c={choisie} fermer={() => setModif(null)} />}
    </>
  )
}

/* ---------------------------------------------------------------- Fiche de commande */
// Le texte demandé est entre guillemets dans le nom de l'objet : « Porte-clés prénom « AWA » »
const separer = (l) => { const m = l.nom.match(/^(.*?)\s*«\s*(.+?)\s*»\s*$/); return m ? [m[1], `« ${m[2]} »`] : [l.nom, ''] }

function FicheCommande({ c }) {
  const { commandes, setCommandes, notifier } = useApp()
  const autres = commandes.filter((x) => x.code !== c.code && String(x.tel) === String(c.tel))
  const { archiver, restaurer, rouvrir, garder } = useActionsCommande()
  const [fenetre, setFenetre] = useState(null)
  const [note, setNote] = useState(c.note || '')
  const [recu, setRecu] = useState(false)
  useEffect(() => { if (c.nonLu) setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, nonLu: false } : x))) }, [c.code]) // eslint-disable-line react-hooks/exhaustive-deps
  const dates = Object.fromEntries((c.historique || []).map((h) => [h.statut, h.date]))
  const livraison = Math.max(0, c.total - c.lignes.reduce((s, l) => s + l.prix * l.qte, 0))
  const wa = waClient(c.tel, `Bonjour ${c.nom.split(' ')[0]}, c’est l’atelier Jeemko Lab à propos de votre commande ${c.code}.`)
  const telecharger = async () => { setRecu(true); try { await telechargerRecu(c); notifier('Reçu téléchargé') } catch { notifier('Le reçu n’a pas pu être créé. Réessayez.') } setRecu(false) }
  const fermer = () => setFenetre(null)
  return (
    <>
      <EnTeteSection retour={['#/admin/commandes', 'Toutes les commandes']} titre={`Commande ${c.code}`} texte={dateCourte(c.date)}>
        <button type="button" disabled={recu} onClick={telecharger} className="btn-contour">{recu ? 'Préparation du reçu…' : 'Télécharger le reçu'}</button>
        {!estAnnulee(c) && <button type="button" onClick={() => setFenetre('statut')} className="btn-contour">Modifier le statut</button>}
      </EnTeteSection>
      {estAnnulee(c) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-pierre/60 p-4 sm:px-5">
          <p className="min-w-0 text-sm"><b className="block">{`Commande annulée le ${dateCourte(c.annulee.date)}`}</b><span>{c.annulee.motif}</span></p>
          <button type="button" onClick={() => rouvrir(c)} className="btn-contour w-full text-sm sm:w-auto">Rouvrir la commande</button>
        </div>
      )}
      {c.demandeAnnulation && !estAnnulee(c) && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-alerte bg-[#FBEBEB] p-4 sm:px-5">
          <p className="flex items-center gap-2.5 text-sm font-bold"><IA nom="alerte" taille={20} className="flex-none text-alerte" /> <span>Le client demande l’annulation.</span></p>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto"><button type="button" onClick={() => garder(c)} className="btn-contour flex-1 text-sm">Refuser</button><button type="button" onClick={() => setFenetre('annuler')} className="btn-noir flex-1 text-sm">Annuler la commande</button></div>
        </div>
      )}
      {c.archivee && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-pierre/60 p-4 sm:px-5">
          <p className="flex items-center gap-2.5 text-sm font-bold"><IA nom="boite" taille={20} className="flex-none" /> Cette commande est archivée.</p>
          <button type="button" onClick={() => restaurer(c)} className="btn-contour w-full text-sm sm:w-auto">Restaurer</button>
        </div>
      )}
      <section className="carte mb-5 overflow-hidden" aria-label="Où en est la commande">
        <div className="grid grid-cols-2 gap-px border-b border-pierre bg-pierre xl:grid-cols-4">
          {[['Commande', etatCommande(c), 'commandes'], ['Paiement', ETATS_PAIEMENT[etatPaiement(c)], 'billet'], ['Fabrication', etatFabrication(c), 'cube'], [estRetrait(c) ? 'Retrait' : 'Livraison', etatLivraison(c), 'camion']].map(([t, v, ic]) => (
            <div key={t} className="flex items-center gap-3 bg-white px-4 py-3.5 sm:px-5"><IA nom={ic} taille={22} className="flex-none text-gris" /><div><p className="text-xs text-gris">{t}</p><p className="font-extrabold leading-tight">{v}</p></div></div>
          ))}
        </div>
        <div className="p-5 sm:p-6">
          {!estAnnulee(c) && !c.archivee && (
            <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
              <BoutonProchaine c={c} />
              <Echeance c={c} className="!mt-0 !text-sm" />
              {datePrevue(c) && c.statut < PRETE && <button type="button" onClick={() => setFenetre('date')} className="min-h-[44px] text-sm font-bold text-olive underline underline-offset-4">Changer la date</button>}
            </div>
          )}
          {estAnnulee(c) && dejaRecu(c) > 0 && <div className="mb-6 flex flex-wrap items-center gap-3"><BoutonProchaine c={c} className="btn-noir" /><p className="text-sm text-gris">{`${fcfa(dejaRecu(c))} reçus avant l’annulation`}</p></div>}
          <Parcours courante={c.statut} refuse={estAnnulee(c)} etapes={STATUTS.map((s, i) => [i === LIVREE && estRetrait(c) ? 'Retirée' : s, i === 0 ? c.date : i <= c.statut ? dates[i] : null])} />
        </div>
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Bloc titre="Produits commandés">
            <ul className="space-y-3">
              {c.lignes.map((l, i) => {
                const [nom, texte] = separer(l)
                return (
                  <li key={i} className="rounded-xl bg-creme p-4">
                    <div className="flex items-start justify-between gap-3"><b className="min-w-0 break-words">{nom}</b><b className="whitespace-nowrap">{fcfa(l.prix * l.qte)}</b></div>
                    <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
                      {[['Couleur', l.couleur], ['Texte ou logo', texte || (l.fichier && !/\.stl$/i.test(l.fichier) ? 'Logo du client' : 'Aucun')], ['Quantité', l.qte]].map(([t, v]) => <div key={t} className="flex min-w-0 justify-between gap-3 sm:block"><dt className="text-xs text-gris">{t}</dt><dd className="min-w-0 break-words font-bold">{v}</dd></div>)}
                    </dl>
                    {l.details && <p className="mt-2 text-xs text-gris"><span>Détails :</span> <span>{l.details}</span></p>}
                  </li>
                )
              })}
            </ul>
            {c.lignes.filter((l) => l.fichier).map((l, i) => <div key={i} className="mt-3"><FichierClient nom={l.fichier} apercu={l.apercu} client={wa} /></div>)}
          </Bloc>
          <form onSubmit={(e) => { e.preventDefault(); setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, note: note.trim() } : x))); notifier('Note enregistrée') }} className="rounded-2xl bg-citron/70 p-4 sm:p-5">
            <label htmlFor="note" className="text-sm font-bold text-olive">Note interne, invisible pour le client</label>
            <textarea id="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. vérifier l’orthographe du prénom avant l’impression" className="champ mt-2 py-2.5" />
            {note.trim() !== (c.note || '') && <button type="submit" className="btn-noir mt-2">Enregistrer la note</button>}
          </form>
          <FilCommentaires c={c} auteur="atelier" />
        </div>
        <div className="space-y-5">
          <Bloc titre="Client">
            <dl><Ligne t="Nom complet">{c.nom}</Ligne><Ligne t="Téléphone">+221 {telAffiche(c.tel)}</Ligne><Ligne t="Adresse">{c.adresse || 'Non indiquée'}</Ligne><Ligne t="Zone">{c.zone}</Ligne><Ligne t="Commandes passées">{autres.length ? autres.length + 1 : '1 (première commande)'}</Ligne></dl>
            {autres.length > 0 && (
              <ul aria-label="Autres commandes de ce client" className="mt-2 space-y-1 border-t border-pierre pt-2 text-sm">
                {autres.slice(0, 5).map((x) => <li key={x.code}><a href={`#/admin/commandes?code=${x.code}`} className="flex min-h-[40px] items-center justify-between gap-3 font-bold text-olive hover:underline"><span>{`Commande ${x.code}`}</span><span className="font-normal text-gris">{dateCourte(x.date)}</span></a></li>)}
              </ul>
            )}
            <a href={wa} target="_blank" rel="noreferrer" className="btn-contour mt-3 w-full">Écrire sur WhatsApp</a>
          </Bloc>
          <Bloc titre="Paiement" extra={<PastillePaiement c={c} />}>
            <dl><Ligne t="Total" fort>{fcfa(c.total)}</Ligne><Ligne t="Dont livraison">{livraison ? fcfa(livraison) : 'Gratuit'}</Ligne><Ligne t="Déjà reçu">{fcfa(dejaRecu(c))}</Ligne><Ligne t="Reste à payer" fort>{fcfa(resteAPayer(c))}</Ligne><Ligne t="Moyen de paiement">{c.paiement || 'Wave'}</Ligne></dl>
            <button type="button" onClick={() => setFenetre('paiement')} className="btn-contour mt-3 w-full">Modifier le paiement</button>
          </Bloc>
          <Bloc titre={estRetrait(c) ? 'Retrait' : 'Livraison'} extra={<Etat ton={c.statut === LIVREE ? 'bg-[#E3F5EA] text-valide' : 'bg-glace text-encre'}>{etatLivraison(c)}</Etat>}>
            <dl><Ligne t="Zone">{c.zone}</Ligne><Ligne t="Adresse">{c.adresse || 'Non indiquée'}</Ligne></dl>
            {c.statut < LIVREE && !estAnnulee(c) && <button type="button" onClick={() => setFenetre('livraison')} className="btn-contour mt-3 w-full">Modifier la livraison</button>}
          </Bloc>
          {(c.journal || []).length > 0 && (
            <Bloc titre="Historique">
              <ol className="space-y-2.5 text-sm">{[...c.journal].reverse().slice(0, 12).map((j, i) => <li key={i} className="flex justify-between gap-3"><span className="min-w-0"><span>{j.quoi}</span><span className="text-gris"> · {j.par === 'client' ? 'client' : 'atelier'}</span></span><span className="whitespace-nowrap text-xs text-gris">{dateCourte(j.date)}</span></li>)}</ol>
            </Bloc>
          )}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {!c.archivee && <button type="button" onClick={() => setFenetre('archiver')} className="btn-contour w-full sm:w-auto"><IA nom="boite" taille={18} /> Archiver la commande</button>}
        {!estAnnulee(c) && c.statut < LIVREE && <button type="button" onClick={() => setFenetre('annuler')} className="btn w-full border border-alerte text-alerte hover:bg-[#FBEBEB] sm:w-auto">Annuler la commande</button>}
      </div>
      {fenetre === 'statut' && <FenetreStatut c={c} fermer={fermer} />}
      {fenetre === 'paiement' && <FenetrePaiement c={c} fermer={fermer} />}
      {fenetre === 'livraison' && <FenetreLivraison c={c} fermer={fermer} />}
      {fenetre === 'annuler' && <FenetreAnnulation c={c} fermer={fermer} />}
      {fenetre === 'date' && <FenetreDate c={c} fermer={fermer} />}
      {fenetre === 'archiver' && <Confirmation titre="Archiver cette commande ?" texte="Elle quitte la liste, mais rien n’est effacé. Vous la retrouvez dans « Archivées » et vous pouvez la restaurer." action="Archiver" fermer={fermer} valider={() => { archiver(c); window.location.hash = '/admin/commandes' }} />}
    </>
  )
}
