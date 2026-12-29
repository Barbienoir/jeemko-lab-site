/* V3 · Règles de suivi d'une commande, partagées par le client et l'atelier.
   Quatre dimensions distinctes, jamais mélangées :
     commande    en cours, terminée ou annulée
     paiement    voir ETATS_PAIEMENT (data.js)
     fabrication à valider, à lancer, en fabrication, contrôle, fabriquée, arrêtée
     livraison   à préparer, prête, en livraison, remise
   Une seule source : le statut de fabrication (0 à 5), l'état du paiement, le départ en livraison et l'annulation.
   Tout le reste se calcule ici, donc les deux espaces affichent toujours la même chose. */
import { EN_FABRICATION, PRETE, LIVREE, TOUS_PRODUITS, etatPaiement, resteAPayer, dejaRecu, calculAcompte, objetDevis } from './data.js'

export const estRetrait = (c) => /atelier/i.test(c.zone || '')
export const estAnnulee = (c) => !!c.annulee
export const estTerminee = (c) => !estAnnulee(c) && c.statut === LIVREE && resteAPayer(c) === 0
export const estOuverte = (c) => !c.archivee && !estAnnulee(c) && !estTerminee(c)

/* ---------- Les quatre dimensions ---------- */
export const etatCommande = (c) => (estAnnulee(c) ? 'Annulée' : estTerminee(c) ? 'Terminée' : 'En cours')
const FABRICATION = ['À valider', 'À lancer', 'En fabrication', 'Contrôle qualité', 'Fabriquée', 'Fabriquée']
export const etatFabrication = (c) => (estAnnulee(c) && c.statut < PRETE ? 'Arrêtée' : FABRICATION[c.statut])
export const etatLivraison = (c) => {
  const r = estRetrait(c)
  if (c.statut === LIVREE) return r ? 'Retirée' : 'Livrée'
  if (estAnnulee(c)) return 'Sans objet'
  if (c.statut < PRETE) return 'À préparer'
  return r ? 'Prête au retrait' : c.enLivraison ? 'En livraison' : 'À remettre au livreur'
}
// La fabrication ne démarre qu'une fois l'acompte vérifié par l'atelier
export const acompteRecu = (c) => ['acompte', 'paye'].includes(etatPaiement(c))
export const statutPermis = (c, s) => !estAnnulee(c) && (s < EN_FABRICATION || acompteRecu(c))

/* ---------- Date prévue et retard ----------
   Le délai court à partir de l'acompte vérifié (règle affichée au client). Plusieurs objets : le délai le plus long.
   Un délai « 24 h » compte 1 jour, « 1 semaine » 7 jours. Sans délai connu : 72 h, le maximum annoncé sur le site. */
const JOUR = 864e5
export const joursDe = (delai = '') => {
  const n = parseInt(delai, 10) || 0
  return /semaine/.test(delai) ? n * 7 : /h/.test(delai) ? n / 24 : n
}
export const delaiJours = (c) => Math.max(...(c.lignes || []).map((l) => joursDe(l.delai) || joursDe(TOUS_PRODUITS.find((p) => l.nom.startsWith(p.nom))?.delai) || 3), 1)
export const datePrevue = (c) => {
  if (c.prevuePour) return new Date(c.prevuePour)
  if (!acompteRecu(c)) return null
  return new Date(new Date(c.acompteLe || c.date).getTime() + delaiJours(c) * JOUR)
}
export const enRetard = (c, maintenant = Date.now()) => {
  const d = datePrevue(c)
  return !!d && !estAnnulee(c) && !c.archivee && c.statut < PRETE && maintenant > d.getTime()
}
export const joursDeRetard = (c, maintenant = Date.now()) => (enRetard(c, maintenant) ? Math.max(1, Math.floor((maintenant - datePrevue(c)) / JOUR)) : 0)
// Règle affichée : sans acompte sous 24 h, la commande peut être annulée. L'atelier décide, rien n'est automatique.
export const acompteDepasse = (c, maintenant = Date.now()) => estOuverte(c) && !acompteRecu(c) && etatPaiement(c) !== 'rembourse' && maintenant - new Date(c.date) > JOUR

/* ---------- Suivi du client : 6 étapes, selon le mode de réception ---------- */
export function etapesSuivi(c) {
  const r = estRetrait(c), dates = Object.fromEntries((c.historique || []).map((h) => [h.statut, h.date]))
  const noms = ['Commande reçue', 'Validation', 'Fabrication', 'Prête', r ? 'Retrait' : 'Livraison', 'Terminée']
  const jalons = [c.date, dates[1], dates[PRETE], dates[PRETE], dates[LIVREE], estTerminee(c) ? c.soldeLe || dates[LIVREE] : null]
  const actuelle = estTerminee(c) ? 6 : c.statut === LIVREE ? 5 : c.statut === PRETE ? 4 : c.statut >= 1 ? 2 : 1
  return noms.map((nom, i) => ({ nom, fait: i < actuelle, actuel: i === actuelle, date: i < actuelle ? jalons[i] : null }))
}
export const libelleClient = (c) => (estAnnulee(c) ? 'Annulée' : estTerminee(c) ? 'Terminée' : c.statut === LIVREE ? 'Solde à régler' : c.statut === PRETE ? (estRetrait(c) ? 'Prête au retrait' : c.enLivraison ? 'En livraison' : 'Prête') : ['Validation', 'Fabrication à lancer', 'En fabrication', 'Contrôle qualité'][c.statut])
// Part d'avancement de l'objet dessiné (0 à 1)
export const avancement = (c) => (estAnnulee(c) ? 0 : [0.08, 0.2, 0.55, 0.85, 1, 1][c.statut])

/* ---------- Côté atelier : la prochaine action utile, une seule par commande ----------
   L'ordre compte : l'argent avant la machine, la machine avant la remise. */
export function prochaineAction(c) {
  if (estAnnulee(c)) return dejaRecu(c) > 0 ? { id: 'remboursement', texte: 'Décider du remboursement', ton: 'alerte' } : null
  if (estTerminee(c)) return null
  if (c.statut < EN_FABRICATION && !acompteRecu(c)) return etatPaiement(c) === 'impaye' ? { id: 'relancer', texte: 'Attendre ou relancer l’acompte', ton: 'attente' } : { id: 'acompte', texte: 'Vérifier l’acompte', ton: 'argent' }
  if (c.statut === 0) return { id: 'valider', texte: 'Vérifier puis valider', statut: 1, ton: 'atelier' }
  if (c.statut === 1) return { id: 'lancer', texte: 'Lancer la fabrication', statut: 2, ton: 'atelier' }
  if (c.statut === 2) return { id: 'controler', texte: 'Passer au contrôle qualité', statut: 3, ton: 'atelier' }
  if (c.statut === 3) return { id: 'prete', texte: 'Marquer prête', statut: 4, ton: 'atelier' }
  if (c.statut === PRETE) {
    if (estRetrait(c)) return { id: 'remettre', texte: 'Remettre au client', statut: 5, ton: 'remise' }
    return c.enLivraison ? { id: 'remettre', texte: 'Confirmer la livraison', statut: 5, ton: 'remise' } : { id: 'depart', texte: 'Confier au livreur', ton: 'remise' }
  }
  return { id: 'solde', texte: 'Encaisser le solde', ton: 'argent' }
}

/* ---------- Production : ce qu'il reste à imprimer, par couleur ----------
   Calculé depuis les commandes (poids et durée estimés) : ce n'est pas un stock. */
export function chargeAtelier(commandes) {
  const parCouleur = {}
  let heures = 0, inconnues = 0
  for (const c of commandes) {
    if (c.archivee || estAnnulee(c) || c.statut > EN_FABRICATION || !acompteRecu(c)) continue
    for (const l of c.lignes) {
      const x = (parCouleur[l.couleur || 'À préciser'] ||= { couleur: l.couleur || 'À préciser', objets: 0, g: 0, h: 0 })
      x.objets += l.qte
      if (l.g) { x.g += l.g * l.qte; x.h += (l.h || 0) * l.qte; heures += (l.h || 0) * l.qte } else inconnues += l.qte
    }
  }
  return { couleurs: Object.values(parCouleur).sort((a, b) => b.g - a.g), heures, inconnues }
}

/* ---------- Devis accepté → commande ----------
   Une seule façon de créer la commande, que le client accepte en ligne ou que l'atelier note son accord.
   Rien n'est payé à ce stade : l'acompte reste à verser, puis à vérifier. */
export function commandeDepuisDevis(d, { zone, adresse = '', commandes, canal }) {
  const prix = +d.prix || 0, total = prix + (zone?.frais || 0), qte = d.type === 'lot' ? +d.quantite || 1 : 1
  const code = `JKL-${Math.max(1041, ...commandes.map((c) => +c.code.split('-')[1] || 0)) + 1}`
  const date = new Date().toISOString()
  return {
    code, nom: d.contact, tel: String(d.tel).replace(/\D/g, '').replace(/^221/, ''), adresse,
    lignes: [{ nom: `${d.type === 'lot' ? d.objet : objetDevis(d)} (devis ${d.code})`.slice(0, 110), couleur: d.couleur || 'À préciser', qte, prix: prix / qte, delai: d.delaiProd, details: [d.dimensions, d.type === 'lot' ? d.usage : ''].filter(Boolean).join(' · '), fichier: d.fichier || '', apercu: d.apercu, ...(d.g ? { g: d.g, h: d.h } : {}) }],
    total, acompte: calculAcompte(total), etatPaiement: 'impaye', zone: zone?.nom || 'À préciser', paiement: 'À préciser', canal, devis: d.code,
    statut: 0, date, historique: [{ statut: 0, date }], journal: [{ date, par: 'client', quoi: `Devis ${d.code} accepté` }],
  }
}
