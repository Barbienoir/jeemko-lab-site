/* Espace atelier · Commandes : liste, suivi de fabrication et fiche de commande */
import { useEffect, useMemo, useState } from 'react'
import { useApp } from './store.jsx'
import { Icone } from './ui.jsx'
import { FilCommentaires } from './suivi.jsx'
import { telechargerRecu } from './recu.js'
import { COULEURS, TOUS_PRODUITS, ZONES, STATUTS, STATUTS_DETAIL, EN_FABRICATION, PRETE, LIVREE, ETATS_PAIEMENT, etatPaiement, dejaRecu, resteAPayer, fcfa, lienSuivi } from './data.js'
import {
  IA, EnTeteSection, Bascule, Bloc, Ligne, Vide, Chargement, Parcours, Menu, MenuActions, Champ, Fenetre, Confirmation, FichierClient,
  Etat, PastilleStatut, PastillePaiement, Puce, dateCourte, telAffiche, waClient,
} from './admin-ui.jsx'

const TITRE_STATUT = ['Commande reçue', 'Commande validée', 'Fabrication lancée', 'Contrôle qualité en cours', 'Commande prête', 'Commande livrée']
const COLONNES = ['Fichier ou texte à vérifier', 'Prête à être lancée', 'En cours à l’atelier', 'Solidité, lisibilité', 'Retrait ou livraison', 'Remise au client']
const PAR_PAGE = 5
// Bouton principal d'une ligne, selon le statut : [libellé, statut proposé, style]
const ACTIONS = [
  ['Valider', 1, 'btn-valide'],
  ['Lancer', EN_FABRICATION, 'btn-valide'],
  ['Marquer prête', PRETE, 'btn-noir'],
  ['Marquer prête', PRETE, 'btn-noir'],
  ['Marquer livrée', LIVREE, 'btn-noir'],
]
// Raccourcis de la liste : [filtre, libellé]
const RACCOURCIS = [['tous', 'Toutes'], ['a-traiter', 'À lancer'], ['a-l-atelier', 'En fabrication'], [String(PRETE), 'Prêtes']]
const ICONE_CATEGORIE = { accessoires: 'etiquette', supports: 'telephone', deco: 'etincelle', bureau: 'grille', evenements: 'etoile', education: 'ecole' }
const iconeObjet = (l) => (/^Fichier /.test(l.nom) ? 'fichier' : ICONE_CATEGORIE[TOUS_PRODUITS.find((p) => l.nom.startsWith(p.nom))?.cat] || 'cube')
const zoneCourte = (z = '') => z.replace(/\s*\(.*\)$/, '')
const GROUPES = { 'a-traiter': (s) => s < EN_FABRICATION, 'a-l-atelier': (s) => s >= EN_FABRICATION && s < PRETE }
const messageClient = (c, s) => `Bonjour ${c.nom.split(' ')[0]}, votre commande Jeemko Lab ${c.code} : ${STATUTS[s]}. ${STATUTS_DETAIL[s]}\nVotre suivi : ${lienSuivi(c.code)}`

export function useActionsCommande() {
  const { setCommandes, notifier, signaler } = useApp()
  const maj = (c, m) => setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, ...m } : x)))
  return {
    maj,
    changerStatut: (c, s) => {
      if (s === c.statut) return
      maj(c, { statut: s, historique: [...(c.historique || [{ statut: 0, date: c.date }]).filter((h) => h.statut < s), { statut: s, date: new Date().toISOString() }] })
      signaler({ pour: 'client', tel: c.tel, type: s === LIVREE ? 'livraison' : 'statut', titre: TITRE_STATUT[s], texte: `${c.code} : ${STATUTS_DETAIL[s]}`, code: c.code })
      notifier('Statut mis à jour')
    },
    majPaiement: (c, etatPaiement, paiement) => { maj(c, { etatPaiement, paiement }); notifier('Paiement mis à jour') },
    supprimer: (c) => { setCommandes((l) => l.filter((x) => x.code !== c.code)); notifier('Commande supprimée') },
  }
}

/* Choix du nouveau statut, puis confirmation. « cible » : statut déjà choisi à l'ouverture */
export function FenetreStatut({ c, cible, fermer }) {
  const { changerStatut } = useActionsCommande()
  const [choix, setChoix] = useState(cible ?? Math.min(LIVREE, c.statut + 1))
  const [prevenir, setPrevenir] = useState(false)
  const recul = choix < c.statut, reste = resteAPayer(c)
  const valider = () => {
    if (prevenir) window.open(waClient(c.tel, messageClient(c, choix)), '_blank', 'noopener')
    changerStatut(c, choix)
  }
  return (
    <Fenetre titre="Modifier le statut" texte={`Commande ${c.code}`} fermer={fermer} actions={(partir) => (
      <><button type="button" onClick={() => partir()} className="btn-contour">Annuler</button>
        <button type="button" disabled={choix === c.statut} onClick={() => partir(valider)} className="btn-primaire">Confirmer</button></>
    )}>
      <div role="radiogroup" aria-label="Nouveau statut" className="space-y-1.5">
        {STATUTS.map((s, i) => (
          <label key={s} className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-1.5 transition ${choix === i ? 'border-ambre bg-citron/60' : 'border-transparent bg-creme hover:border-pierre'}`}>
            <input type="radio" name="statut" checked={choix === i} onChange={() => setChoix(i)} className="h-5 w-5 flex-none accent-[#1F7A4D]" />
            <span className="min-w-0 flex-1"><b className="block text-sm">{s}</b><span className="block text-xs text-gris">{COLONNES[i]}</span></span>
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

function FenetrePaiement({ c, fermer }) {
  const { majPaiement } = useActionsCommande()
  const [etat, setEtat] = useState(etatPaiement(c))
  const moyens = [...new Set([...(c.paiement ? [c.paiement] : []), 'Wave', 'Orange Money', 'Espèces'])]
  const [moyen, setMoyen] = useState(c.paiement || moyens[0])
  const apres = { ...c, etatPaiement: etat }
  return (
    <Fenetre titre="Modifier le paiement" texte={`Commande ${c.code}`} fermer={fermer} actions={(partir) => (
      <><button type="button" onClick={() => partir()} className="btn-contour">Annuler</button>
        <button type="button" disabled={etat === etatPaiement(c) && moyen === c.paiement} onClick={() => partir(() => majPaiement(c, etat, moyen))} className="btn-primaire">Enregistrer</button></>
    )}>
      <p className="etiquette">État du paiement</p>
      <div className="flex flex-wrap gap-2">{Object.entries(ETATS_PAIEMENT).map(([id, t]) => <button key={id} type="button" aria-pressed={etat === id} onClick={() => setEtat(id)} className={`puce !min-h-[44px] ${etat === id ? 'puce-on' : ''}`}>{t}</button>)}</div>
      <p className="etiquette mt-4">Moyen de paiement</p>
      <div className="flex flex-wrap gap-2">{moyens.map((t) => <button key={t} type="button" aria-pressed={moyen === t} onClick={() => setMoyen(t)} className={`puce !min-h-[44px] ${moyen === t ? 'puce-on' : ''}`}>{t}</button>)}</div>
      <dl className="mt-4 border-t border-pierre pt-3"><Ligne t="Déjà reçu">{fcfa(dejaRecu(apres))}</Ligne><Ligne t="Reste à payer" fort>{fcfa(resteAPayer(apres))}</Ligne></dl>
    </Fenetre>
  )
}

function FenetreLivraison({ c, fermer }) {
  const { maj } = useActionsCommande()
  const { notifier } = useApp()
  const [zone, setZone] = useState(c.zone), [adresse, setAdresse] = useState(c.adresse || '')
  const zones = [...new Set([c.zone, ...ZONES.map((z) => z.nom)])].filter(Boolean)
  return (
    <Fenetre titre="Modifier la livraison" texte="Le total de la commande ne change pas." fermer={fermer} actions={(partir) => (
      <><button type="button" onClick={() => partir()} className="btn-contour">Annuler</button>
        <button type="button" onClick={() => partir(() => { maj(c, { zone, adresse: adresse.trim() }); notifier('Livraison mise à jour') })} className="btn-primaire">Enregistrer</button></>
    )}>
      <div className="space-y-4">
        <Champ label="Zone">{(id) => <Menu id={id} etiquette="Zone" valeur={zone} changer={setZone} options={zones.map((z) => [z, z])} />}</Champ>
        <Champ label="Adresse">{(id) => <input id={id} value={adresse} onChange={(e) => setAdresse(e.target.value)} className="champ" />}</Champ>
      </div>
    </Fenetre>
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
  const [fenetre, setFenetre] = useState(null) // { type, code, cible }
  const cherche = q.trim().toLowerCase(), chiffres = cherche.replace(/\s/g, '')
  const aLeStatut = (c, f) => f === 'tous' || (GROUPES[f] ? GROUPES[f](c.statut) : c.statut === +f)
  // Recherche et paiement d'abord : les raccourcis affichent ainsi le nombre exact de résultats
  const trouvees = useMemo(() => commandes.filter((c) => (paiement === 'tous' || etatPaiement(c) === paiement)
    && (!cherche || `${c.code} ${c.nom} ${c.lignes.map((l) => l.nom).join(' ')}`.toLowerCase().includes(cherche) || (/^\+?\d{3,}$/.test(chiffres) && String(c.tel).includes(chiffres.replace(/^\+?221/, ''))))), [commandes, paiement, cherche, chiffres])
  const liste = trouvees.filter((c) => aLeStatut(c, statut))
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE)), pg = Math.min(page, pages - 1)
  const filtrer = (f) => (v) => { f(v); setPage(0) }
  const choisie = fenetre && commandes.find((x) => x.code === fenetre.code)
  const fermer = () => setFenetre(null)
  return (
    <>
      <div className="relative z-30 grid gap-3 md:grid-cols-[minmax(0,320px)_200px_200px]">
        <div className="relative"><label htmlFor="q-cmd" className="sr-only">Rechercher une commande</label><Icone nom="recherche" taille={18} className="absolute left-3.5 top-1/2 z-[1] -translate-y-1/2 text-gris" /><input id="q-cmd" type="search" value={q} onChange={(e) => filtrer(setQ)(e.target.value)} placeholder="Code, client, téléphone, objet" className="champ pl-10" /></div>
        <Menu etiquette="Statut" valeur={statut} changer={filtrer(setStatut)} options={[['tous', 'Tous les statuts'], ['a-traiter', 'À lancer'], ['a-l-atelier', 'À l’atelier'], ...STATUTS.map((s, i) => [String(i), s])]} />
        <Menu etiquette="État du paiement" valeur={paiement} changer={filtrer(setPaiement)} options={[['tous', 'Tous les paiements'], ...Object.entries(ETATS_PAIEMENT)]} />
      </div>
      <div role="group" aria-label="Raccourcis par statut" className="-mx-4 mb-5 mt-3 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {RACCOURCIS.map(([id, t]) => {
          const n = trouvees.filter((c) => aLeStatut(c, id)).length
          return <button key={id} type="button" aria-pressed={statut === id} onClick={() => filtrer(setStatut)(id)} className={`puce flex-none whitespace-nowrap !min-h-[44px] sm:!min-h-[38px] ${statut === id ? 'puce-on' : id === 'a-traiter' && n > 0 ? 'puce-urgente' : ''}`}>{`${t} (${n})`}</button>
        })}
      </div>
      {liste.length ? (
        <ul className="space-y-3">
          {liste.slice(pg * PAR_PAGE, (pg + 1) * PAR_PAGE).map((x) => <LigneCommande key={x.code} c={x} ouvrir={(type, cible) => setFenetre({ type, cible, code: x.code })} />)}
        </ul>
      ) : <Vide icone="recherche" titre="Aucune commande trouvée" action={<button type="button" onClick={() => { setQ(''); setStatut('tous'); setPaiement('tous') }} className="btn-contour">Effacer les filtres</button>}>Vérifiez l’orthographe ou élargissez les filtres.</Vide>}
      {liste.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gris" aria-live="polite">{`Affichage ${pg * PAR_PAGE + 1}–${Math.min(liste.length, (pg + 1) * PAR_PAGE)} sur ${liste.length} commande${liste.length > 1 ? 's' : ''}`}</p>
          {pages > 1 && (
            <nav aria-label="Pages" className="flex w-full items-center justify-between gap-3 sm:w-auto">
              <button type="button" disabled={pg === 0} onClick={() => setPage(pg - 1)} className="btn-contour !px-3.5 text-sm"><Icone nom="retour" taille={16} /> <span>Précédent</span></button>
              <span className="whitespace-nowrap text-sm font-bold">{`${pg + 1} / ${pages}`}</span>
              <button type="button" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)} className="btn-contour !px-3.5 text-sm"><span>Suivant</span> <Icone nom="fleche" taille={16} /></button>
            </nav>
          )}
        </div>
      )}
      {choisie && fenetre.type === 'statut' && <FenetreStatut c={choisie} cible={fenetre.cible} fermer={fermer} />}
      {choisie && fenetre.type === 'paiement' && <FenetrePaiement c={choisie} fermer={fermer} />}
    </>
  )
}

/* Une commande par ligne : client, objet, statut et paiement, montant, action suivante */
function LigneCommande({ c, ouvrir }) {
  const { notifier } = useApp()
  const fiche = `#/admin/commandes?code=${c.code}`
  const etat = etatPaiement(c), action = ACTIONS[c.statut]
  const recu = async () => { try { await telechargerRecu(c); notifier('Reçu téléchargé') } catch { notifier('Le reçu n’a pas pu être créé. Réessayez.') } }
  return (
    <li className="carte ligne-survol ligne-commande relative p-4">
      <div className="min-w-0 [grid-area:titre]">
        <h2 className="font-sans text-base font-extrabold !tracking-normal"><a href={fiche} className="after:absolute after:inset-0">{`Commande ${c.code}`}</a></h2>
        <p className="mt-0.5 text-[13px] leading-snug text-gris"><span>{c.nom}</span> · <span className="whitespace-nowrap">+221 {telAffiche(c.tel)}</span> · <span>{zoneCourte(c.zone)}</span></p>
        {(c.nonLu || c.lignes.some((l) => l.fichier)) && (
          <p className="mt-1.5 flex flex-wrap gap-1.5">
            {c.nonLu && <Etat ton="bg-alerte text-white"><Icone nom="bulle" taille={14} /> Nouveau message</Etat>}
            {c.lignes.some((l) => l.fichier) && <Etat ton="bg-pierre/60 text-encre"><Icone nom="fichier" taille={14} /> Fichier client</Etat>}
          </p>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-3 [grid-area:objet]">
        <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-creme text-gris"><IA nom={iconeObjet(c.lignes[0])} taille={20} /></span>
        <p className="line-clamp-3 min-w-0 text-sm font-semibold">{c.lignes.map((l) => `${l.qte} × ${l.nom}`).join(' + ')}</p>
      </div>
      <div className="flex min-w-0 flex-row flex-wrap items-center gap-1.5 [grid-area:etat] md:flex-col md:flex-nowrap md:items-start">
        <PastilleStatut s={c.statut} />
        <span className={`inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-md bg-creme px-2 py-1 text-xs font-semibold ${etat === 'impaye' ? 'text-alerte' : etat === 'a-verifier' ? 'text-olive' : 'text-gris'}`}><span>{c.paiement || 'Wave'}</span> · <span>{ETATS_PAIEMENT[etat]}</span></span>
      </div>
      <p className="self-center whitespace-nowrap font-extrabold [grid-area:prix] md:text-right">{fcfa(c.total)}</p>
      <div className="relative z-[1] flex justify-end self-center [grid-area:action]">
        {action ? <button type="button" onClick={() => ouvrir('statut', action[1])} aria-label={`${action[0]} : ${c.code}`} className={`${action[2]} whitespace-nowrap !px-3.5 text-sm`}>{action[0]}</button>
          : <a href={fiche} className="btn-contour whitespace-nowrap !px-3.5 text-sm">Voir la fiche</a>}
      </div>
      <MenuActions className="self-start justify-self-end [grid-area:menu] md:self-center" etiquette={`Autres actions pour ${c.code}`} actions={[
        ['Ouvrir la fiche', 'oeil', () => { window.location.hash = fiche }],
        ['Modifier le statut', 'crayon', () => ouvrir('statut')],
        ['Modifier le paiement', 'portefeuille', () => ouvrir('paiement')],
        ['Écrire sur WhatsApp', 'bulle', () => window.open(waClient(c.tel, `Bonjour ${c.nom.split(' ')[0]}, c’est l’atelier Jeemko Lab à propos de votre commande ${c.code}.`), '_blank', 'noopener')],
        ['Télécharger le reçu', 'telecharger', recu],
      ]} />
    </li>
  )
}

const MAX_LIVREES = 3
function SuiviFabrication() {
  const { commandes } = useApp()
  const [modif, setModif] = useState(null)
  const choisie = modif && commandes.find((x) => x.code === modif)
  return (
    <>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 2xl:grid 2xl:grid-cols-6 2xl:overflow-visible" tabIndex={0} role="group" aria-label="Suivi de fabrication">
        {STATUTS.map((titre, s) => {
          const l = commandes.filter((c) => c.statut === s)
          const visibles = s === LIVREE ? l.slice(0, MAX_LIVREES) : l
          return (
            <section key={titre} className="w-[230px] flex-none snap-start self-start rounded-2xl bg-pierre/60 p-2 2xl:w-auto">
              <div className="mb-2 flex items-start justify-between gap-2 p-1.5"><div><h2 className="font-extrabold leading-tight">{titre}</h2><p className="mt-0.5 text-xs text-gris">{COLONNES[s]}</p></div><span className="grid h-7 min-w-7 place-items-center rounded-full bg-white px-2 text-sm font-extrabold">{l.length}</span></div>
              <ul className="space-y-2">
                {visibles.map((c) => (
                  <li key={c.code} className="carte ligne-survol p-3">
                    <b className="block text-sm">{`Commande ${c.code}`}</b>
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
  const { setCommandes, notifier } = useApp()
  const { supprimer } = useActionsCommande()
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
        <button type="button" onClick={() => setFenetre('statut')} className="btn-primaire">Modifier le statut</button>
      </EnTeteSection>
      <Bloc titre="Suivi de la commande" className="mb-5"><Parcours courante={c.statut} etapes={STATUTS.map((s, i) => [s, i === 0 ? c.date : i <= c.statut ? dates[i] : null])} /></Bloc>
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
          <Bloc titre="Paiement" extra={<PastillePaiement c={c} />}>
            <dl><Ligne t="Total" fort>{fcfa(c.total)}</Ligne><Ligne t="Dont livraison">{livraison ? fcfa(livraison) : 'Gratuit'}</Ligne><Ligne t="Déjà reçu">{fcfa(dejaRecu(c))}</Ligne><Ligne t="Reste à payer" fort>{fcfa(resteAPayer(c))}</Ligne><Ligne t="Moyen de paiement">{c.paiement || 'Wave'}</Ligne></dl>
            <button type="button" onClick={() => setFenetre('paiement')} className="btn-contour mt-3 w-full">Modifier le paiement</button>
          </Bloc>
          <Bloc titre="Livraison" extra={<Etat ton={c.statut === LIVREE ? 'bg-valide text-white' : 'bg-glace text-encre'}>{c.statut === LIVREE ? 'Effectuée' : 'Non effectuée'}</Etat>}>
            <dl><Ligne t="Zone">{c.zone}</Ligne><Ligne t="Adresse">{c.adresse || 'Non indiquée'}</Ligne></dl>
            {c.statut < LIVREE && <button type="button" onClick={() => setFenetre('livraison')} className="btn-contour mt-3 w-full">Modifier la livraison</button>}
          </Bloc>
          <Bloc titre="Client">
            <dl><Ligne t="Nom complet">{c.nom}</Ligne><Ligne t="Téléphone">+221 {telAffiche(c.tel)}</Ligne></dl>
            <a href={wa} target="_blank" rel="noreferrer" className="btn-contour mt-3 w-full">Écrire sur WhatsApp</a>
          </Bloc>
        </div>
      </div>
      <button type="button" onClick={() => setFenetre('supprimer')} className="btn mt-6 w-full border border-alerte text-alerte hover:bg-[#FBEBEB] sm:w-auto">Supprimer la commande</button>
      {fenetre === 'statut' && <FenetreStatut c={c} fermer={fermer} />}
      {fenetre === 'paiement' && <FenetrePaiement c={c} fermer={fermer} />}
      {fenetre === 'livraison' && <FenetreLivraison c={c} fermer={fermer} />}
      {fenetre === 'supprimer' && <Confirmation danger titre="Supprimer cette commande ?" texte="La commande et son historique seront effacés. Cette action est définitive." action="Supprimer" fermer={fermer} valider={() => { supprimer(c); window.location.hash = '/admin/commandes' }} />}
    </>
  )
}
