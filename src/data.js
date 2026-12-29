// Données du catalogue Jeemko Lab et règles de prix.
// Prix catalogue : chaque produit a un prix validé (champ prix, taille S ou taille unique).
// Les tailles M et L suivent le facteur de taille, arrondies au 500 FCFA supérieur.
// Sur mesure et fichier STL client : Prix = (Matière + Temps machine) × coefficient
//   Matière       = poids estimé (g) × 30 FCFA
//   Temps machine = durée de fabrication estimée (h) × 500 FCFA
//   Coefficient   = × 5 jusqu'à 1 h incluse, × 10 au-delà
// Arrondi au 500 FCFA supérieur. Poids et durée sont estimés avec le profil de la catégorie
// (remplissage, vitesse), puis confirmés par l'atelier avant l'acompte.
// Tout est réglable dans l'espace atelier. Remplissage et vitesse : valeurs à confirmer.

const PROFIL_DEFAUT = { remplissage: 0.35, gParHeure: 10 }
export const TAUX = {
  parGramme: 30,
  parHeure: 500,
  coefCourt: 5, // jusqu'à 1 h incluse
  coefLong: 10, // au-delà de 1 h
  ajustement: 0, // kits et lots : repris dans chaque devis, modifiable à la main
  categories: {
    accessoires: { ...PROFIL_DEFAUT },
    supports: { ...PROFIL_DEFAUT },
    deco: { ...PROFIL_DEFAUT },
    bureau: { ...PROFIL_DEFAUT },
    evenements: { ...PROFIL_DEFAUT },
    education: { ...PROFIL_DEFAUT },
  },
}
export const profil = (cat) => ({ ...PROFIL_DEFAUT, ...(TAUX.categories?.[cat] || {}) })
export const MINIMUM_COMMANDE = 2500 // FCFA, hors livraison

// Prix ronds : toujours au 500 FCFA supérieur (jamais 950 ni 2 350)
export const arrondiPrix = (x) => Math.ceil(x / 500) * 500

// Détail du devis d'une pièce : (Matière + Temps machine) × coefficient = total
export function devis({ g, h }, taux = TAUX) {
  const matiere = Math.round(taux.parGramme * g)
  const machine = Math.round(taux.parHeure * h)
  const coef = h <= 1 ? taux.coefCourt : taux.coefLong
  // Math.round avant l'arrondi au 500 FCFA : évite qu'un reste décimal fasse passer au palier suivant
  return { matiere, machine, coef, total: arrondiPrix(Math.round((matiere + machine) * coef)) }
}
// Coordonnées de l'atelier, modifiables dans Paramètres (appliquerConfig met ces valeurs à jour partout)
export const ENTREPRISE = { nom: 'Jeemko Lab', presentation: 'Atelier d’impression 3D à Dakar', telephone: '76 267 73 52', email: 'jeemkolab3d@gmail.com', adresse: 'Yeumbeul, Dakar' }
export let WHATSAPP = '221762677352' // numéro WhatsApp de l'atelier
export let TELEPHONE = ENTREPRISE.telephone
export let EMAIL = ENTREPRISE.email

// Paiement : moyens proposés au client et part de l'acompte, réglables dans Paramètres
export const PAIEMENT = { wave: true, om: true, solde: true, acompte: 50 }
// Sans solde à la livraison, la commande se paie en une fois
export const partAcompte = () => (PAIEMENT.solde ? PAIEMENT.acompte : 100)
export const calculAcompte = (total) => (partAcompte() >= 100 ? total : arrondi((total * partAcompte()) / 100))

export const COULEURS = [
  { id: 'ambre', nom: 'Jaune', hex: '#F4BD3F' },
  { id: 'noir', nom: 'Noir', hex: '#1d1d1b' },
  { id: 'blanc', nom: 'Blanc', hex: '#F4F3EE' },
  { id: 'gris', nom: 'Gris', hex: '#9A9A95' },
  { id: 'bleu', nom: 'Bleu', hex: '#2F5DA8' },
  { id: 'orange', nom: 'Orange', hex: '#F26B1D' },
  { id: 'rose', nom: 'Rose', hex: '#E5348A' },
  { id: 'vert', nom: 'Vert', hex: '#1F7A4D' },
  { id: 'rouge', nom: 'Rouge', hex: '#B3261E' },
  { id: 'turquoise', nom: 'Turquoise', hex: '#1FA3A0' },
  { id: 'or', nom: 'Or soyeux', hex: '#C9A13B' },
  { id: 'argent', nom: 'Argent', hex: '#B9BEC4' },
]

export const POLICES = [
  { id: 'grotesque', nom: 'Grotesque', css: '"Bricolage Grotesque", sans-serif' },
  { id: 'ronde', nom: 'Ronde', css: 'Manrope, sans-serif' },
  { id: 'manuscrite', nom: 'Manuscrite', css: '"Brush Script MT", "Segoe Script", cursive' },
]

export const TAILLES = [
  { id: 'S', nom: 'S', facteur: 0.7 },
  { id: 'M', nom: 'M', facteur: 1 },
  { id: 'L', nom: 'L', facteur: 1.6 },
]

export const CATEGORIES = [
  { id: 'accessoires', nom: 'Accessoires' },
  { id: 'supports', nom: 'Supports téléphone et ordinateur' },
  { id: 'deco', nom: 'Décoration' },
  { id: 'bureau', nom: 'Bureau' },
  { id: 'evenements', nom: 'Événements' },
  { id: 'education', nom: 'Éducation et jeux' },
]

/* Univers de l'accueil : « Envie d'un objet ? » ouvre ces gammes.
   Chaque univers regroupe des catégories et des objets précis ; « mots » sert aux suggestions de la demande libre. */
export const UNIVERS = [
  { id: 'bureau', nom: 'Bureau', court: 'Bureau', accroche: 'Organisez votre espace de travail.', photo: 'photos/organiseur.jpg', cats: ['bureau', 'supports'], ids: ['range-cables'], mots: ['bureau', 'support', 'téléphone', 'telephone', 'ordinateur', 'pc', 'stylo', 'crayon', 'organiseur', 'câble', 'cable', 'horloge', 'travail'] },
  { id: 'enfant', nom: 'Enfants', court: 'Enfants', accroche: 'Apprenez et jouez autrement.', photo: 'real/chiffres.jpg', cats: ['education'], ids: ['flexi', 'libellule', 'porte-cles-articule'], mots: ['enfant', 'école', 'ecole', 'jeu', 'jouet', 'puzzle', 'chiffre', 'lettre', 'apprendre', 'dino', 'crèche', 'creche', 'braille'] },
  { id: 'cadeau', nom: 'Cadeaux', court: 'Cadeaux', accroche: 'Offrez un objet qui a du sens.', photo: 'photos/pc-frederic.jpg', cats: ['accessoires', 'evenements'], ids: ['chiffre'], mots: ['cadeau', 'prénom', 'prenom', 'porte-clés', 'porte-cles', 'clé', 'anniversaire', 'mariage', 'baptême', 'fête', 'offrir', 'message', 'coeur', 'cœur'] },
  { id: 'deco', nom: 'Maison et déco', court: 'Maison et déco', accroche: 'Personnalisez votre intérieur.', photo: 'photos/vase-spirale.jpg', cats: ['deco'], ids: [], mots: ['déco', 'deco', 'maison', 'vase', 'lampe', 'plante', 'pot', 'mur', 'salon', 'bougie'] },
]
export const dansUnivers = (p, u) => !!u && (u.cats.includes(p.cat) || u.ids.includes(p.id))
export const universDe = (id) => UNIVERS.find((u) => u.id === id)
/* Suggestions pour une demande libre : objets dont le nom ou la description reprend les mots du client, sinon les plus demandés de la gamme */
export function suggestions(texte = '', universId = '', n = 4) {
  const u = universDe(universId)
  const vides = ['pour', 'avec', 'dans', 'une', 'des', 'les', 'son', 'sa', 'ses', 'mon', 'ma', 'mes', 'qui', 'que', 'est', 'sur', 'par', 'veux', 'voudrais', 'aimerais']
  const mots = texte.toLowerCase().split(/[^a-zà-ÿœ0-9-]+/).filter((m) => m.length > 2 && !vides.includes(m))
  const score = (p) => mots.reduce((s, m) => s + (p.nom.toLowerCase().includes(m) ? 5 : (p.desc || '').toLowerCase().includes(m) ? 1 : 0), 0) + (u && dansUnivers(p, u) ? 3 : 0) + (p.populaire || 0) / 50
  return [...PRODUITS].filter((p) => !u || dansUnivers(p, u) || mots.length).sort((a, b) => score(b) - score(a)).slice(0, n)
}
/* Univers deviné depuis la description du client */
export function deviner(texte = '') {
  const t = texte.toLowerCase()
  let best = null, max = 0
  UNIVERS.forEach((u) => { const n = u.mots.filter((m) => t.includes(m)).length; if (n > max) { max = n; best = u.id } })
  return best
}

export const ZONES = [
  { id: 'dk1', nom: 'Dakar (tous les quartiers)', frais: 1000 },
  { id: 'reg', nom: 'Régions du Sénégal (groupage)', frais: 2000 },
  { id: 'atelier', nom: "Retrait à l'atelier (Yeumbeul, Dakar)", frais: 0 },
]
// Zone connue, sinon Dakar (anciennes zones dk2, dk3 ou zone supprimée par l’atelier)
export const zoneValide = (id) => (ZONES.some((z) => z.id === id) ? id : (ZONES[0] || {}).id)

// Parcours unique d'une commande, le même pour l'atelier et pour le client
export const STATUTS = ['Reçue', 'Validée', 'En fabrication', 'Contrôle qualité', 'Prête', 'Livrée']
export const EN_FABRICATION = 2, PRETE = 4, LIVREE = 5
export const STATUTS_DETAIL = [
  'Votre commande est enregistrée.',
  "L'atelier a vérifié votre personnalisation ou votre fichier.",
  'Votre objet est en cours de fabrication, couche par couche.',
  'Nous vérifions la solidité, les finitions et la lisibilité du texte.',
  'Contrôlée et emballée : prête à être livrée ou retirée à l’atelier.',
  'Livrée. Merci de votre confiance !',
]

// Suivi côté client : 6 étapes adaptées au mode de réception, calculées dans etapes.js

/* ---------- Paiement d'une commande ----------
   L'état est tenu par l'atelier et ne dépend pas de la livraison : une commande livrée peut rester à payer. */
export const ETATS_PAIEMENT = { 'a-verifier': 'À vérifier', acompte: 'Acompte payé', paye: 'Payé', impaye: 'Acompte non payé', rembourse: 'Remboursé' }
export const etatPaiement = (c) => (ETATS_PAIEMENT[c.etatPaiement] ? c.etatPaiement : 'a-verifier') // jamais « payé » par défaut : l'atelier vérifie d'abord
export const dejaRecu = (c) => ({ acompte: c.acompte, paye: c.total })[etatPaiement(c)] || 0
export const resteAPayer = (c) => (c.annulee || etatPaiement(c) === 'rembourse' ? 0 : c.total - dejaRecu(c))

/* ---------- Demandes et devis : 6 étapes ----------
   Les demandes arrivent avec le statut « Reçue » ; les anciens noms restent lisibles. */
export const ETAPES_DEVIS = ['Demande reçue', 'Demande étudiée', 'Devis préparé', 'Devis envoyé', 'Devis accepté', 'Commande créée']
const ANCIENS_DEVIS = { Reçue: 0, Acceptée: 5 }
export const devisRefuse = (d) => d.statut === 'Refusée'
export const etapeDevis = (d) => (devisRefuse(d) ? d.etapeAvantRefus || 0 : ANCIENS_DEVIS[d.statut] ?? Math.max(0, ETAPES_DEVIS.indexOf(d.statut)))
export const devisATraiter = (d) => !devisRefuse(d) && etapeDevis(d) < 3
export const objetDevis = (d) => (d.type === 'lot' ? `${d.quantite} × ${d.objet}` : d.usage || d.objet || 'Demande sur mesure')

// Lien de suivi personnel : un jeton propre à la commande, impossible à deviner à partir du numéro.
// Prototype : jeton calculé dans le navigateur. En production, jeton aléatoire créé par le serveur.
export function jetonSuivi(code) {
  let h = 2166136261
  for (const ch of `jeemko:${code}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
  const a = 'abcdefghjkmnpqrstuvwxyz23456789'
  let j = ''
  for (let i = 0; i < 7; i++) { j += a[h % a.length]; h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0 }
  return j
}
// Lien personnel d'une demande ou d'un devis : le client y lit le prix, accepte ou refuse
export const cheminDevis = (code) => `devis/${jetonSuivi(code)}`
export const lienDevis = (code) => `${location.origin}${location.pathname}#/${cheminDevis(code)}`
export const cheminSuivi = (code) => `s/${jetonSuivi(code)}`
export const lienSuivi = (code) => `${location.origin}${location.pathname}#/${cheminSuivi(code)}`

// forme : sert au dessin de l'objet (visuel vectoriel)
export const PRODUITS = [
  { id: 'porte-cles', nom: 'Porte-clés prénom', cat: 'accessoires', forme: 'etiquette', images: ['photos/pc-frederic.jpg', 'photos/pc-prenoms-3d.jpg', 'photos/pc-ronds-prenom.jpg', 'photos/pc-prenoms-couleurs.jpg'], prixFixe: 1500, g: 8, h: 0.5, delai: '24 h', texteMax: 10, dims: '5,5 × 3,5 × 0,4 cm', badge: 'Le plus offert', desc: "L'étiquette Jeemko à votre prénom, en relief ou gravé. Solide, légère, prête à offrir.", tailles: false, populaire: 98 },
  { id: 'porte-cles-coeur', nom: 'Porte-clés cœur message', cat: 'accessoires', forme: 'etiquette', images: ['photos/pc-coeur-merci.jpg', 'photos/pc-coeur-geo.jpg'], prixFixe: 2000, g: 8, h: 0.5, delai: '24 h', texteMax: 16, dims: '6 × 5 cm', desc: 'Un cœur ajouré avec un mot doux : « Merci maîtresse », un prénom, une date.', tailles: false, badge: 'Fête des maîtres', populaire: 85 },
  { id: 'porte-cles-articule', nom: 'Porte-clés articulé (dino ou poisson)', cat: 'accessoires', forme: 'serpent', images: ['photos/pc-dino.jpg', 'photos/pc-poissons.jpg'], prixFixe: 2500, g: 9, h: 0.6, delai: '24 h', texteMax: 0, dims: '8 cm', desc: 'Il bouge, il se plie : le porte-clés que les enfants ne lâchent plus. Toutes les couleurs.', tailles: false, populaire: 82 },
  { id: 'aimant', nom: 'Aimant de frigo prénom', cat: 'accessoires', prix: 1000, photo: 'photos/pc-ronds-prenom.jpg', forme: 'aimant', g: 6, h: 0.35, delai: '24 h', texteMax: 10, dims: '6 × 2,5 × 0,5 cm', desc: 'Un prénom ou un mot doux pour le frigo, avec aimant collé au dos.', populaire: 70 },
  { id: 'marque-page', nom: 'Marque-page prénom', cat: 'accessoires', prix: 1000, images: ['photos/marque-page-prenoms.jpg'], forme: 'marque', g: 6, h: 0.35, delai: '24 h', texteMax: 12, dims: '15 × 4 × 0,2 cm', desc: 'Fin et souple, pour les lecteurs et les étudiants.', populaire: 55 },
  { id: 'range-cables', nom: 'Range-câbles (lot de 4)', cat: 'accessoires', prix: 1500, images: ['photos/range-cables-clips.jpg'], forme: 'clip', g: 8, h: 0.5, delai: '24 h', texteMax: 0, dims: '3 × 2 cm chacun', desc: 'Quatre clips pour ranger chargeurs et écouteurs.', populaire: 60 },
  { id: 'etiquette-bagage', nom: 'Étiquette de bagage', cat: 'accessoires', prix: 2000, images: ['photos/etiquette-bagage-bleue.jpg'], forme: 'bagage', g: 12, h: 0.66, delai: '24 h', texteMax: 14, dims: '9 × 5,5 cm', desc: 'Votre nom et votre numéro, lisibles de loin.', populaire: 40 },
  { id: 'support-tel', nom: 'Support de téléphone', cat: 'supports', prix: 5000, forme: 'support', g: 40, h: 2, delai: '48 h', texteMax: 10, dims: '8 × 7 × 6 cm', badge: 'Coup de cœur', desc: 'Stable, pour le bureau ou la table de chevet. Compatible avec tous les téléphones.', images: ['photos/support-rond.jpg', 'photos/support-tel-triangle.jpg', 'photos/support-tel-gris.jpg', 'photos/support-vague.jpg'], populaire: 95 },
  { id: 'support-pc', nom: "Support d'ordinateur", cat: 'supports', prix: 9000, images: ['photos/support-ordi-vertical.jpg', 'photos/support-ordi-noir.webp', 'photos/support-ordi-blanc.jpg', 'photos/support-ecran-nuage.jpg'], forme: 'laptop', g: 150, h: 7, delai: '72 h', texteMax: 14, dims: '26 × 22 × 8 cm', desc: "Surélève l'écran pour une meilleure posture. Logo d'entreprise possible.", populaire: 50 },
  { id: 'flexi', nom: 'Flexi articulé (serpent ou dragon)', cat: 'deco', prix: 1000, forme: 'serpent', g: 15, h: 1, delai: '24 h', texteMax: 0, dims: '20 cm', desc: 'Serpent ou dragon articulé, imprimé en une seule pièce, sans montage. Les enfants l’adorent.', images: ['photos/flexi-squelette-serpent.jpg', 'photos/dragons.jpg'], populaire: 80 },
  { id: 'chiffre', nom: 'Chiffre ou lettre décorative', cat: 'deco', prix: 2000, images: ['photos/chiffre-lettres-deco.jpg'], forme: 'chiffre', g: 50, h: 2.5, delai: '48 h', texteMax: 2, dims: '10 cm de haut', desc: "Pour un anniversaire, une chambre d'enfant ou une vitrine.", populaire: 75 },
  { id: 'arche', nom: 'Arche décorative', cat: 'deco', prix: 7000, images: ['photos/arche-cadre-tete-mort.jpg'], forme: 'arche', g: 80, h: 4, delai: '72 h', texteMax: 12, dims: '15 × 12 cm', desc: "L'arche épurée, avec ou sans prénom, pour une étagère.", populaire: 65 },
  { id: 'topper', nom: 'Topper de gâteau', cat: 'evenements', prix: 1000, images: ['photos/topper-happy-birthday.jpg'], forme: 'topper', g: 15, h: 1, delai: '48 h', texteMax: 12, dims: '15 cm', desc: 'Baptême, anniversaire, mariage : le prénom en haut du gâteau.', badge: 'Nouveau', populaire: 58 },
  { id: 'chiffres-aimantes', nom: 'Chiffres tactiles aimantés 0–9', cat: 'education', prix: 10500, photo: 'real/chiffres.jpg', g: 60, h: 4, delai: '72 h', texteMax: 0, dims: '10 pièces, 6 cm', desc: 'Chiffres en relief, aimantés pour le tableau blanc. Déjà utilisés en classe.', populaire: 52, tailles: false },
  { id: 'lettres', nom: 'Lettres aimantées A–Z', cat: 'education', prix: 5000, photo: 'real/lettres.jpg', g: 120, h: 8, delai: '72 h', texteMax: 0, dims: '26 pièces', desc: "L'alphabet à manipuler, en couleur, pour apprendre en jouant.", populaire: 48, tailles: false },
  { id: 'vase-spirale', nom: 'Vase spirale', cat: 'deco', prix: 12000, photo: 'photos/vase-spirale.jpg', images: ['photos/vase-spirale.jpg', 'photos/vases.jpg'], g: 110, h: 5, delai: '72 h', texteMax: 0, dims: '20 cm de haut', desc: 'Vase torsadé aux lignes fines, pour fleurs séchées ou en décoration seule.', badge: 'Nouveau', populaire: 72 },
  { id: 'cache-pot', nom: 'Cache-pot maison', cat: 'deco', prix: 2000, photo: 'photos/cache-pot-maison.jpg', g: 90, h: 5, delai: '72 h', texteMax: 0, dims: '14 × 10 cm', desc: 'Une petite maison à escalier pour vos succulentes et plantes grasses.', populaire: 50 },
  { id: 'panneau', nom: 'Panneau décoratif ajouré', cat: 'deco', prix: 3000, photo: 'photos/panneau-ajoure.jpg', g: 120, h: 7, delai: '72 h', texteMax: 0, dims: '30 × 20 cm', desc: 'Motif organique ajouré, à poser ou accrocher. Superbe en or ou en blanc.', populaire: 38 },
  { id: 'dessous-verre', nom: 'Dessous de verre ajourés (lot de 4)', cat: 'deco', prix: 2000, photo: 'photos/dessous-verre.jpg', g: 40, h: 2.5, delai: '48 h', texteMax: 0, dims: '10 cm de diamètre', desc: 'Quatre dessous de verre en rosace, légers et lavables.', populaire: 46 },
  { id: 'organiseur', nom: 'Organiseur de bureau modulable', cat: 'bureau', prix: 10000, photo: 'photos/organiseur.jpg', images: ['photos/organiseur.jpg', 'photos/plateau-bureau.jpg'], g: 160, h: 8, delai: '72 h', texteMax: 0, dims: '32 × 12 cm', desc: 'Pots et bacs qui s’emboîtent pour ranger stylos, trombones et téléphone.', populaire: 56 },
  { id: 'horloge', nom: 'Horloge de bureau', cat: 'bureau', prix: 3000, photo: 'photos/horloge.jpg', g: 80, h: 4.5, delai: '72 h', texteMax: 0, dims: '12 × 12 cm', desc: 'Horloge à poser, mécanisme silencieux inclus.', populaire: 34 },
  { id: 'puzzle-papillon', nom: 'Puzzle papillon et chenille', cat: 'education', prix: 5000, photo: 'photos/puzzle-papillon.jpg', g: 90, h: 5, delai: '72 h', texteMax: 0, dims: '25 cm', desc: 'Grandes pièces colorées aux bords arrondis, pour les tout-petits.', populaire: 42, tailles: false },
  { id: 'crane-dino', nom: 'Crâne de dinosaure décoratif', cat: 'deco', prix: 2500, photo: 'photos/deco-crane-dino.jpg', g: 120, h: 6, delai: '72 h', texteMax: 0, dims: '25 × 18 cm', desc: 'Un crâne de T-rex à poser sur une étagère. Une pièce qui fait sensation.', populaire: 66 },
  { id: 'pot-stylos-fleuri', nom: 'Pot à stylos fleuri et papillon', cat: 'bureau', prix: 12000, photo: 'photos/deco-pot-stylos-fleuri.jpg', g: 110, h: 6, delai: '72 h', texteMax: 0, dims: '12 × 10 × 13 cm', desc: 'Stylos, bijoux et bloc-notes : un pot ajouré avec compartiments.', populaire: 62 },
  { id: 'organiseur-rotatif', nom: 'Organiseur de bureau rotatif', cat: 'bureau', prix: 18000, photo: 'photos/deco-organiseur-rotatif.jpg', g: 180, h: 9, delai: '72 h', texteMax: 0, dims: '18 × 18 × 12 cm', desc: 'Un pot central et des compartiments qui tournent, pour tout garder à portée.', populaire: 58 },
  { id: 'pot-ondule', nom: 'Pot à crayons ondulé', cat: 'bureau', prix: 4500, photo: 'photos/deco-pot-ondule.jpg', g: 90, h: 5, delai: '48 h', texteMax: 0, dims: '9 × 9 × 11 cm', desc: 'Un pot aux lignes ondulées pour crayons et stylos.', populaire: 50 },
  { id: 'chat-bleu', nom: 'Chat géométrique bleu', cat: 'deco', prix: 2000, photo: 'photos/deco-chat-bleu.jpg', g: 40, h: 3, delai: '48 h', texteMax: 0, dims: '10 cm de haut', desc: 'Un chat facetté, imprimé en une seule pièce. Parfait sur un bureau ou une étagère.', populaire: 48 },
  { id: 'arbre-mdf', nom: 'Arbre décoratif en MDF', cat: 'deco', prix: 2000, photo: 'photos/deco-arbre-mdf.jpg', g: 70, h: 3, delai: '72 h', texteMax: 0, dims: '20 × 30 cm', desc: 'Un arbre ajouré à poser sur une étagère.', populaire: 44 },
  { id: 'cerf-ajoure', nom: 'Cerf ajouré (blanc ou noir)', cat: 'deco', prix: 10000, photo: 'photos/deco-cerf-ajoure.jpg', g: 140, h: 7, delai: '72 h', texteMax: 0, dims: '20 cm de haut', desc: 'Un cerf à la dentelle fine, en blanc ou en noir.', populaire: 60 },
  { id: 'cerf-bougie', nom: 'Porte-bougie spirale cerf', cat: 'deco', prix: 2500, photo: 'photos/deco-cerf-bougie.webp', g: 110, h: 5, delai: '72 h', texteMax: 0, dims: '14 × 14 × 20 cm', desc: 'Un cerf en spirale qui entoure une bougie, en noir ou en blanc.', populaire: 56 },
  { id: 'libellule', nom: 'Libellule articulée', cat: 'deco', prix: 2000, photo: 'photos/deco-libellule.jpg', g: 25, h: 1.5, delai: '24 h', texteMax: 0, dims: '12 cm', desc: 'Ailes et corps articulés, imprimés en une seule pièce.', populaire: 52 },
  { id: 'kit-maths', nom: 'Kit maths tactile (chiffres, signes, Braille)', cat: 'education', prix: 33000, photo: 'real/braille.jpg', images: ['real/braille.jpg', 'real/chiffres.jpg', 'photos/formes-jaunes.jpg'], g: 200, h: 12, delai: '72 h', texteMax: 0, dims: 'Plus de 60 pièces', desc: 'Chiffres, signes, formes et alphabet Braille pour une classe inclusive. Déjà imprimé pour des écoles.', badge: 'Pour les écoles', populaire: 54, tailles: false },
  { id: 'kit-complet', nom: 'Kit éducatif complet (Braille, lettrages, géométrie)', cat: 'education', prix: 79800, photo: 'real/braille.jpg', images: ['real/braille.jpg', 'real/chiffres.jpg', 'photos/formes-jaunes.jpg'], g: 200, h: 12, delai: '72 h', texteMax: 0, dims: 'Kit complet pour une classe', desc: 'Le kit complet pour une classe inclusive : alphabet et chiffres Braille, lettrages, signes et matériel de géométrie. Sur devis pour les écoles et les ONG.', badge: 'Pour les écoles', populaire: 50, tailles: false },
  // Pièces éducatives à l'unité, à ajouter aussi dans le Kit éducatif (photos de référence de l'atelier, prix à valider)
  { id: 'formes-geometriques', nom: 'Formes géométriques à manipuler', cat: 'education', prix: 4000, photo: 'real/polygones.jpg', g: 70, h: 4, delai: '72 h', texteMax: 0, dims: '12 polygones et solides', desc: 'Triangles, carrés, hexagones et solides pour toucher la géométrie.', populaire: 40, tailles: false },
  { id: 'trieur-formes', nom: 'Trieur de formes à empiler', cat: 'education', prix: 6000, photo: 'photos/edu-trieur-formes.jpg', g: 160, h: 9, delai: '72 h', texteMax: 0, dims: '15 × 15 cm, 4 formes', desc: 'Rond, carré, rectangle et triangle à empiler sur leurs tiges : couleurs, formes et comptage de 1 à 4.', badge: 'Dès 2 ans', populaire: 46, tailles: false },
  { id: 'plateau-chiffres-formes', nom: 'Plateau chiffres et formes 1–5', cat: 'education', prix: 7500, photo: 'photos/edu-plateau-chiffres-formes.jpg', g: 180, h: 10, delai: '72 h', texteMax: 0, dims: '25 × 12 cm, 20 pièces', desc: 'Chaque chiffre a sa case et son nombre de formes à encastrer : on compte en touchant.', populaire: 47, tailles: false },
  { id: 'carte-monde', nom: 'Carte du monde puzzle', cat: 'education', prix: 9000, photo: 'photos/edu-carte-monde.jpg', g: 220, h: 12, delai: '72 h', texteMax: 0, dims: '28 × 18 cm, socle inclus', desc: 'Continents et océans en relief, avec leur nom, à replacer sur la carte. Socle pour l’exposer en classe.', badge: 'Géographie', populaire: 49, tailles: false },
  { id: 'avion-assembler', nom: 'Avion à assembler', cat: 'education', prix: 12000, photo: 'photos/edu-avion-assembler.jpg', g: 260, h: 14, delai: '72 h', texteMax: 0, dims: '30 cm, plus de 50 pièces', desc: 'Fuselage, ailes, réacteurs et roues à clipser, avec ses outils : un jeu de construction pour les 6 ans et plus.', badge: 'Dès 6 ans', populaire: 44, tailles: false },
  { id: 'trex-squelette', nom: 'Squelette de T-Rex à assembler', cat: 'education', prix: 8000, photo: 'photos/edu-trex-squelette.jpg', g: 150, h: 8, delai: '72 h', texteMax: 0, dims: '25 cm, planche de pièces', desc: 'Toutes les pièces du squelette sur une planche à détacher, puis à emboîter. Sciences et motricité fine.', badge: 'Dès 7 ans', populaire: 45, tailles: false },
  { id: 'circuit-billes', nom: 'Circuit à billes modulable', cat: 'education', prix: 15000, photo: 'photos/edu-circuit-billes.jpg', g: 320, h: 18, delai: '72 h', texteMax: 0, dims: '35 cm de haut, billes incluses', desc: 'Tubes, rampes et entonnoir à combiner : les enfants construisent leur parcours et observent la gravité.', badge: 'Dès 4 ans', populaire: 43, tailles: false },
  // ---------- Collection Noël (saisonnière : visible du 1er au 31 décembre, réglable dans l'atelier) et objets des packs ----------
  { id: 'boule-noel', nom: 'Boule de Noël au prénom', cat: 'deco', saison: 'noel', prix: 2000, photo: 'packs/noel-boules-prenoms.jpg', images: ['packs/noel-boules-prenoms.jpg'], g: 12, h: 0.8, delai: '48 h', texteMax: 12, dims: 'Ø 8 cm, épaisseur 6 mm', desc: 'Une boule plate ajourée avec un prénom en relief, deux couleurs PLA+. Une par membre de la famille.', badge: 'Au prénom', tailles: false, populaire: 92 },
  { id: 'couronne-noel', nom: 'Couronne de porte en relief', cat: 'deco', saison: 'noel', prix: 8000, photo: 'packs/noel-couronne.jpg', g: 160, h: 7, delai: '72 h', texteMax: 16, dims: 'Ø 25 cm', desc: 'Une couronne sculptée avec le message de votre choix au centre (« Joyeux Noël », le nom de la famille…).', badge: 'Message au choix', tailles: false, populaire: 74 },
  { id: 'village-noel', nom: 'Village de Noël décoratif', cat: 'deco', saison: 'noel', prix: 12000, photo: 'packs/noel-village.jpg', g: 220, h: 10, delai: '72 h', texteMax: 0, dims: '24 × 16 × 18 cm', desc: 'Des maisons enneigées sur une coupe, en blanc ou ivoire. Une bougie LED s’y glisse.', badge: 'Coup de cœur', tailles: false, populaire: 80 },
  { id: 'creche-noel', nom: 'Crèche de Noël', cat: 'deco', saison: 'noel', prix: 9000, photo: 'packs/noel-creche.jpg', g: 150, h: 7, delai: '72 h', texteMax: 0, dims: '20 × 12 × 14 cm', desc: 'L’arche et la Sainte Famille en un seul bloc, en finition blanche ou ivoire.', badge: 'Blanc ou ivoire', tailles: false, populaire: 64 },
  { id: 'bonhomme-pain-epice', nom: 'Bonhomme pain d’épice · jeu de couleurs', cat: 'education', saison: 'noel', prix: 5000, photo: 'packs/noel-bonhomme-pain-epice.jpg', g: 80, h: 4, delai: '48 h', texteMax: 0, dims: '22 cm, 10 boutons', desc: 'Un plateau en forme de bonhomme et des boutons de couleur à trier : un jeu de Noël pour les petits.', badge: 'Pour les enfants', tailles: false, populaire: 60 },
  { id: 'vase-rouge', nom: 'Vase spirale · rouge des fêtes', cat: 'deco', saison: 'noel', prix: 12000, photo: 'packs/deco-vase-rouge.jpg', g: 110, h: 5, delai: '72 h', texteMax: 0, dims: '20 cm de haut', desc: 'Le vase spirale en rouge Noël, pour les fleurs ou les branches de sapin.', badge: 'Rouge Noël', tailles: false, populaire: 58 },
  { id: 'etoile-cime', nom: 'Étoile de cime', cat: 'deco', saison: 'noel', prix: 2500, photo: 'packs/noel-etoile.jpg', g: 35, h: 2, delai: '48 h', texteMax: 1, dims: '12 cm', desc: 'L’étoile du haut du sapin, en or soyeux ou blanc, avec une initiale en option.', tailles: false, populaire: 50 },
  { id: 'flocon', nom: 'Flocon décoratif', cat: 'deco', saison: 'noel', prix: 600, photo: 'packs/noel-flocons.jpg', g: 5, h: 0.3, delai: '24 h', texteMax: 0, dims: '7 cm', desc: 'Flocon ajouré à suspendre, en blanc, argent ou or.', tailles: false, populaire: 40 },
  { id: 'sapin-table', nom: 'Mini-sapin de table', cat: 'deco', saison: 'noel', prix: 1500, photo: 'packs/noel-table.jpg', g: 20, h: 1.2, delai: '48 h', texteMax: 0, dims: '9 cm de haut', desc: 'Petit sapin à poser au centre de la table ou près des couverts.', tailles: false, populaire: 44 },
  { id: 'centre-table-noel', nom: 'Centre de table de Noël', cat: 'deco', saison: 'noel', prix: 9000, photo: 'packs/noel-table.jpg', g: 140, h: 7, delai: '72 h', texteMax: 16, dims: '30 × 12 cm', desc: 'Un plateau étoilé pour le centre de la table, avec le nom de la famille en option.', tailles: false, populaire: 42 },
  { id: 'etiquette-cadeau', nom: 'Étiquette cadeau au prénom', cat: 'accessoires', saison: 'noel', prix: 500, photo: 'packs/noel-etiquettes.jpg', g: 4, h: 0.25, delai: '24 h', texteMax: 12, dims: '7 × 3,5 cm', desc: 'L’étiquette à nouer sur le paquet, au prénom de chaque destinataire.', tailles: false, populaire: 46 },
  { id: 'plaque-porte', nom: 'Plaque de porte au nom de famille', cat: 'deco', prix: 6000, photo: 'packs/noel-plaque-porte.jpg', g: 70, h: 4, delai: '72 h', texteMax: 14, dims: '30 × 12 cm', desc: 'Le nom de la famille en lettres découpées, avec un motif au choix.', badge: 'Nom de famille', tailles: false, populaire: 52 },
  { id: 'boite-cadeau', nom: 'Boîte cadeau au prénom', cat: 'evenements', prix: 1000, photo: 'packs/noel-cadeaux.jpg', g: 30, h: 1.6, delai: '48 h', texteMax: 12, dims: '8 × 8 × 6 cm', desc: 'Petite boîte à couvercle, le prénom de l’invité sur le dessus.', tailles: false, populaire: 38 },
  { id: 'marque-place', nom: 'Marque-place au prénom', cat: 'evenements', prix: 1000, photo: 'packs/mariage-decor.jpg', g: 8, h: 0.5, delai: '48 h', texteMax: 12, dims: '8 × 3 cm', desc: 'Le prénom de chaque invité, debout sur son socle, pour la table de fête.', tailles: false, populaire: 36 },
  { id: 'numero-table', nom: 'Numéro de table « Mr & Mrs »', cat: 'evenements', prix: 1500, photo: 'packs/mariage-numeros-table.jpg', g: 25, h: 1.5, delai: '72 h', texteMax: 3, dims: '18 cm de haut', desc: 'Numéros de table sur pied, en PLA+ argent, or ou blanc.', tailles: false, populaire: 34 },
  { id: 'lampe-sablier', nom: 'Lampe sablier décorative', cat: 'deco', prix: 10500, photo: 'packs/maison-sablier.jpg', g: 130, h: 7, delai: '72 h', texteMax: 0, dims: '22 cm de haut', desc: 'Une lampe d’ambiance en forme de sablier, lumière LED incluse.', tailles: false, populaire: 40 },
  { id: 'carte-message', nom: 'Carte message (jusqu’à 100 mots)', cat: 'accessoires', prix: 1000, images: ['photos/carte-message.svg'], forme: 'bagage', g: 10, h: 0.6, delai: '24 h', texteMax: 900, motsMax: 100, dims: '10 × 7 cm', desc: 'Votre message gravé ou en relief, jusqu’à 100 mots, pour accompagner un cadeau.', tailles: false, populaire: 30 },
]

export const arrondi = (x) => Math.round(x / 100) * 100

export function prixUnitaire(p, opts = {}, taux = TAUX) {
  if (p.prixFixe) return p.prixFixe
  const f = (TAILLES.find((t) => t.id === opts.taille) || TAILLES[1]).facteur
  // Prix validé : base = taille S (ou taille unique)
  // Math.round avant l'arrondi : 2 000 × 0,7 / 0,7 donnait 2 000,000…2 et passait à 2 500 FCFA
  if (p.prix) return p.tailles === false ? p.prix : arrondiPrix(Math.round((p.prix * f) / TAILLES[0].facteur))
  // Produit sans prix validé (ajouté dans l'atelier) : devis depuis son poids et sa durée
  return devis({ g: p.g * f, h: p.h * f, cat: p.cat, texte: !!opts.texte, logo: !!opts.logo }, taux).total
}

export const prixDepart = (p) => (p.prixFixe ? p.prixFixe : prixUnitaire(p, { taille: p.tailles === false ? 'M' : 'S' }))

export const fcfa = (n) => `${Math.round(n).toLocaleString('fr-FR').replace(/[\s\u202f]/g, '\u00a0')}\u00a0FCFA` // espaces insécables : un prix ne se coupe jamais

export const REALISATIONS = [
  { src: 'real/braille.jpg', titre: 'Alphabet Braille tactile', legende: 'Projet éducatif inclusif, 26 pièces, PLA.' },
  { src: 'real/chiffres.jpg', titre: 'Chiffres en relief', legende: 'Pour apprendre à compter au toucher.' },
  { src: 'real/lettres.jpg', titre: 'Lettres minimalistes', legende: 'Couleurs vives, bords arrondis.' },
  { src: 'real/polygones.jpg', titre: 'Formes géométriques', legende: 'Polygones et solides à manipuler.' },
  { src: 'real/jumelles.jpg', titre: 'Jumelles pédagogiques', legende: 'Objet fonctionnel en plusieurs pièces.' },
]

// Idées d'objets que l'atelier sait imprimer (photos d'illustration)
export const INSPIRATIONS = [
  { src: 'photos/pc-prenoms-3d.jpg', titre: 'Porte-clés prénoms en relief', cat: 'accessoires' },
  { src: 'photos/pc-poissons.jpg', titre: 'Porte-clés articulés', cat: 'accessoires' },
  { src: 'photos/pc-ronds-prenom.jpg', titre: 'Médailles prénom', cat: 'accessoires' },
  { src: 'photos/dragons.jpg', titre: 'Dragons articulés', cat: 'deco' },
  { src: 'photos/vases.jpg', titre: 'Vases torsadés', cat: 'deco' },
  { src: 'photos/vase-spirale.jpg', titre: 'Vase spirale', cat: 'deco' },
  { src: 'photos/organiseur.jpg', titre: 'Organiseur de bureau', cat: 'bureau' },
  { src: 'photos/support-vague.jpg', titre: 'Support vague', cat: 'supports' },
  { src: 'photos/echiquier.jpg', titre: 'Échiquier complet', cat: 'education' },
  { src: 'photos/puzzle-papillon.jpg', titre: 'Puzzle papillon', cat: 'education' },
  { src: 'photos/panneau-ajoure.jpg', titre: 'Panneau ajouré', cat: 'deco' },
  { src: 'photos/support-ecran-nuage.jpg', titre: 'Support d’écran nuage', cat: 'supports' },
  { src: 'photos/support-ordi-vertical.jpg', titre: 'Support d’ordinateur vertical', cat: 'supports' },
  { src: 'photos/support-tel-triangle.jpg', titre: 'Support de téléphone triangle', cat: 'supports' },
  { src: 'photos/deco-pot-stylos-fleuri.jpg', titre: 'Pot à stylos fleuri', cat: 'bureau' },
  { src: 'photos/deco-organiseur-rotatif.jpg', titre: 'Organiseur rotatif', cat: 'bureau' },
  { src: 'photos/deco-cerf-ajoure.jpg', titre: 'Cerfs ajourés', cat: 'deco' },
  { src: 'photos/deco-libellule.jpg', titre: 'Libellule articulée', cat: 'deco' },
  { src: 'photos/flexi-squelette-serpent.jpg', titre: 'Serpent squelette articulé', cat: 'deco' },
]

export const FAQ = [
  { q: 'Combien de temps pour fabriquer mon objet ?', r: 'Entre 24 et 72 h selon l’objet, à partir du paiement de l’acompte. Le délai est affiché sur chaque produit.' },
  { q: 'Comment marche l’acompte ?', r: 'Toute commande est une précommande : vous payez 50 % par Wave ou Orange Money, nous fabriquons, puis vous payez le solde à la livraison (espèces, Wave ou Orange Money). Sans acompte sous 24 h, la commande est annulée.' },
  { q: 'Dois-je créer un compte ?', r: 'Non. Vous parcourez le catalogue, enregistrez vos favoris, personnalisez et commandez sans compte. Après la commande, vous pouvez créer un compte en un clic pour retrouver vos commandes et vos favoris. Le suivi marche aussi avec votre code et votre téléphone.' },
  { q: 'Quelle matière utilisez-vous ?', r: 'Du PLA+, un plastique d’origine végétale, solide et agréable au toucher. Couches de 0,2 mm.' },
  { q: 'Livrez-vous en régions ?', r: 'Oui, partout au Sénégal par envoi groupé, pour 2 000 FCFA. À Dakar, la livraison coûte 1 000 FCFA dans tous les quartiers, et le retrait à l’atelier de Yeumbeul est gratuit.' },
  { q: 'Puis-je envoyer mon propre fichier 3D ?', r: 'Oui, au format .STL jusqu’à 20 Mo dans le Studio. Le prix affiché est alors une estimation que l’atelier confirme avant l’acompte.' },
  { q: 'Y a-t-il un minimum de commande ?', r: 'Oui, 2 500 FCFA par commande, hors livraison. Un porte-clés à 1 500 FCFA se commande donc avec un deuxième objet.' },
]

/* ---------- Réglages de l'espace atelier ----------
   L'atelier peut modifier ses coordonnées, les prix, les zones, le catalogue, les couleurs et les limites.
   Les réglages sont enregistrés sur l'appareil (prototype) et appliqués à tout le site. */
export const LIMITES = { logoMo: 5, stlMo: 20, plateau: '220 × 220 × 250 mm', objectifPilote: 10 }
export const ADMIN = { identifiant: 'atelier', motDePasse: 'jeemko2026' }
// Couleurs épuisées tant que l'atelier n'a rien changé (Catalogue › Couleurs)
export const EPUISEES_DEFAUT = ['rouge']
export const TOUS_PRODUITS = PRODUITS.slice()
const ORIGINE = {
  taux: structuredClone(TAUX), entreprise: { ...ENTREPRISE }, paiement: { ...PAIEMENT }, limites: { ...LIMITES }, admin: { ...ADMIN },
  zones: ZONES.map((z) => ({ ...z })), couleurs: COULEURS.map((c) => ({ ...c })), produits: PRODUITS.map((p) => ({ ...p })),
}
export const origine = ORIGINE

/* ---------- Collections saisonnières ----------
   Règle métier : une collection saisonnière (Noël) n'est visible que pendant sa période
   (1er au 31 décembre), sauf si l'atelier la force (« on ») ou la coupe (« off »). */
export const SAISONS = {
  noel: { nom: 'Noël', debut: [12, 1], fin: [12, 31], periode: '1er – 31 décembre', dateLimite: '18 décembre' },
}
export function saisonActive(id, conf = {}, date = new Date()) {
  const s = SAISONS[id]; if (!s) return true
  const mode = conf.saisons?.[id] || 'auto'
  if (mode === 'on') return true
  if (mode === 'off') return false
  const v = (date.getMonth() + 1) * 100 + date.getDate()
  return v >= s.debut[0] * 100 + s.debut[1] && v <= s.fin[0] * 100 + s.fin[1]
}

export function lireConfig() {
  try { return JSON.parse(globalThis.localStorage?.getItem('jeemko.config')) || {} } catch { return {} }
}
export const couleursEpuisees = (conf = {}) => conf.epuisees || EPUISEES_DEFAUT
// Applique les réglages en place : toutes les pages lisent les mêmes tableaux
export function appliquerConfig(conf = {}) {
  const t = conf.taux || {}, o = structuredClone(ORIGINE.taux)
  ;['parGramme', 'parHeure', 'coefCourt', 'coefLong', 'ajustement'].forEach((k) => { TAUX[k] = t[k] ?? o[k] })
  TAUX.categories = Object.fromEntries(Object.entries(o.categories).map(([k, v]) => [k, { ...v, ...(t.categories?.[k] || {}) }]))
  Object.assign(ENTREPRISE, ORIGINE.entreprise, conf.entreprise || {})
  TELEPHONE = ENTREPRISE.telephone; EMAIL = ENTREPRISE.email
  WHATSAPP = `221${TELEPHONE.replace(/\D/g, '').replace(/^221/, '')}`
  Object.assign(PAIEMENT, ORIGINE.paiement, conf.paiement || {})
  Object.assign(LIMITES, ORIGINE.limites, conf.limites || {})
  Object.assign(ADMIN, ORIGINE.admin, conf.admin || {})
  ZONES.splice(0, ZONES.length, ...(conf.zones || ORIGINE.zones).map((z) => ({ ...z })))
  const couleurs = [...ORIGINE.couleurs, ...(conf.couleursAjout || [])], epuisees = couleursEpuisees(conf)
  COULEURS.splice(0, COULEURS.length, ...couleurs.map((c) => ({ ...c, rupture: epuisees.includes(c.id) })))
  TOUS_PRODUITS.splice(0, TOUS_PRODUITS.length, ...ORIGINE.produits.map((p) => ({ ...p, ...(conf.produits?.[p.id] || {}) })).filter((p) => !p.supprime), ...(conf.ajouts || []))
  PRODUITS.splice(0, PRODUITS.length, ...TOUS_PRODUITS.filter((p) => p.actif !== false && (!p.saison || saisonActive(p.saison, conf))))
}
appliquerConfig(lireConfig())

/* ---------- Avis clients et témoignages ----------
   Les avis clients sont déposés sur le site (code de commande livrée + téléphone),
   relus par l'atelier puis publiés : ils sont enregistrés avec les commandes (store.jsx).

   CONTENU D'EXEMPLE : les avis et témoignages ci-dessous sont inventés pour montrer
   le rendu de la maquette. Ils portent tous `exemple: true` et sont affichés avec la
   mention « Exemple ». Ils disparaissent d'eux-mêmes dès que de vrais avis sont publiés,
   ou partout si AFFICHER_EXEMPLES passe à false.
   Pour ajouter un vrai témoignage : copier un objet de TEMOIGNAGES sans `exemple`. */
export const AFFICHER_EXEMPLES = false

export const AVIS_EXEMPLES = [
  { id: 'ex-1', produit: 'support-tel', note: 5, prenom: 'Client A.', texte: 'Exemple d’avis : le prénom en relief est net et la couleur jaune correspond à l’aperçu 3D.', date: '2026-11-20T10:00:00Z', exemple: true },
  { id: 'ex-2', produit: 'support-tel', note: 4, prenom: 'Cliente B.', texte: 'Exemple d’avis : solide et stable sur le bureau. Livraison un jour plus tard que prévu.', date: '2026-11-08T10:00:00Z', exemple: true },
  { id: 'ex-3', produit: 'porte-cles', note: 5, prenom: 'Cliente C.', texte: 'Exemple d’avis : commandé pour les enfants de la classe, chaque prénom était bien lisible.', date: '2026-11-15T10:00:00Z', exemple: true },
  { id: 'ex-4', produit: 'porte-cles', note: 4, prenom: 'Client D.', texte: 'Exemple d’avis : joli rendu, on voit les couches de près mais c’est propre.', date: '2026-10-30T10:00:00Z', exemple: true },
  { id: 'ex-5', produit: 'kit-maths', note: 5, prenom: 'Enseignante E.', texte: 'Exemple d’avis : les élèves manipulent les chiffres sans difficulté, les pièces sont robustes.', date: '2026-11-02T10:00:00Z', exemple: true },
]

export const TEMOIGNAGES = [
  // Vrais témoignages de clients. note : celle donnée par le client (5/5 confirmé par ndieme le 15/12/2026).
  // (reformulés : orthographe et nom de la marque corrigés)
  { id: 'tem-ndiaye', citation: 'Grâce au kit pour enfants de Jeemko Lab, mon enfant passe de moins en moins de temps sur le téléphone.', nom: 'Ami Ndiaye', role: 'Maman', note: 5 },
  { id: 'tem-diallo', citation: 'Avec Jeemko Lab, j’ai fait réaliser des objets personnalisés pour tout mon bureau.', nom: 'Moustapha Diallo', role: 'Directeur de startup', note: 5 },
  { id: 'tem-kane', citation: 'Grâce à Jeemko Lab, nous avons pu éveiller davantage la curiosité des enfants de la crèche et développer leur sens technique.', nom: 'Sokhna Kane', role: 'Gérante de crèche', note: 5 },
  // Exemples (affichés seulement s'il n'existe aucun vrai témoignage)
  { id: 'tem-ex-1', citation: 'Exemple de témoignage : nous avons offert des porte-clés au logo à tous les participants. Livré à temps, et l’atelier nous a montré un aperçu avant de lancer.', nom: 'Prénom Nom', role: 'Organisatrice d’événement, Dakar', produit: 'porte-cles', exemple: true },
  { id: 'tem-ex-2', citation: 'Exemple de témoignage : le kit tactile a changé nos séances de calcul. Les élèves malvoyants suivent la leçon avec les autres.', nom: 'Prénom Nom', role: 'Enseignant, école primaire', produit: 'kit-maths', exemple: true },
  { id: 'tem-ex-3', citation: 'Exemple de témoignage : j’ai envoyé une photo d’une pièce cassée, ils l’ont modélisée et imprimée en deux jours.', nom: 'Prénom Nom', role: 'Particulier, projet sur mesure', exemple: true },
]

export const moyenneNotes = (l) => (l.length ? l.reduce((s, a) => s + a.note, 0) / l.length : 0)
export const noteAffichee = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
