/* ======================================================================
   Packs personnalisables et collections (maquette V1 améliorée, écrans 30 à 34 et 43)

   Un pack = plusieurs objets du catalogue imprimés ensemble, chacun personnalisable.
   Prix d'un pack (calculé, jamais saisi à la main) :
     somme      = Σ prix unitaire de l'objet dans le pack × quantité (objets cochés)
     remise     = somme × remise du pack (10 % par défaut) ou montant fixe
     total pack = somme − remise, arrondi à la centaine (au plus proche, à la baisse à égalité)
     options    = emballage cadeau, etc. (ajoutées après la remise)
   Les prix unitaires d'un objet dans un pack sont réglables dans l'atelier (écran 43) ;
   par défaut, c'est le prix catalogue de l'objet (data.js → prixDepart).
   Ce fichier ne dépend pas du navigateur : le serveur (server/) l'utilise aussi.
   ====================================================================== */
import { TOUS_PRODUITS, prixDepart, saisonActive, SAISONS } from './data.js'

export const COLLECTIONS = [
  { id: 'bureau', nom: 'Bureau & études' },
  { id: 'cadeaux', nom: 'Cadeaux' },
  { id: 'deco', nom: 'Décoration & Événements' },
  { id: 'noel', nom: 'Noël', saison: 'noel' },
]
// Filtres de la page Packs (écran 30)
export const TYPES = [
  ['bureau', 'Bureau'], ['cadeau', 'Cadeau'], ['etudiant', 'Étudiant'], ['education', 'Kit éducatif'],
  ['entreprise', 'Entreprise'], ['deco', 'Décoration'], ['evenement', 'Événements'],
]
// Filtres de la collection Noël (écran 32)
export const FILTRES_NOEL = [['sapin', 'Sapin & déco'], ['table', 'Table'], ['cadeaux', 'Cadeaux'], ['porte', 'Porte'], ['prenoms', 'Avec prénoms']]

// Ambiances de départ (fiche pack Noël) : couleur du corps et du texte, modifiables objet par objet
export const AMBIANCES = [
  { id: 'rouge-or', nom: 'Rouge & or', corps: 'rouge', texte: 'or' },
  { id: 'vert-blanc', nom: 'Vert sapin & blanc', corps: 'vert', texte: 'blanc' },
  { id: 'blanc-argent', nom: 'Blanc & argent', corps: 'blanc', texte: 'argent' },
]

export const OPTIONS = { emballage: { id: 'emballage', nom: 'Emballage cadeau + nom du destinataire', prix: 1000 } }

/* Objet d'un pack :
   produit   id du catalogue · qte · prix (prix unitaire dans le pack, sinon prix catalogue)
   option    true : objet facultatif, décoché au départ (« Horloge de bureau (option) »)
   parUnite  true : chaque exemplaire a son propre texte (une boule = un prénom)
   texte     'prenom' (max caractères) | 'message' (mots) | 'initiale' | null
   max       nombre de caractères (prénom, initiale) ou de mots (message)
   libelle   nom affiché dans le pack si différent du catalogue
   exemples  textes de départ (prénoms d'exemple)
   Pack avec `catalogue` : le client ajoute des pièces du catalogue en plus des objets de départ
     catalogue.categories  catégories proposées en premier (« Éducation et jeux »)
     catalogue.suggestions pièces mises en avant
   Les pièces ajoutées sont dans choix.ajouts = [{ produit, qte }], au prix catalogue, et profitent de la remise du pack. */
const P = [
  // ---------- Bureau & études ----------
  { id: 'bureau', nom: 'Pack Bureau', collection: 'bureau', type: 'bureau', etiquette: 'Le plus demandé', surtitre: 'Bureau',
    desc: 'Support de téléphone + pot à crayons + organiseur modulable', long: '3 objets imprimés ensemble, aux couleurs assorties. Le total se met à jour à chaque choix.',
    puces: ['3 objets', 'Couleurs assorties', 'Texte en relief'], images: ['packs/bureau-noir.jpg', 'packs/bureau-turquoise.jpg', 'packs/bureau-rose.jpg', 'packs/bureau-avant-apres.jpg'], remise: 0.1, delai: '72 h', memeCouleur: true,
    objets: [
      { produit: 'support-tel', qte: 1, texte: 'message', max: 4, exemples: ['Gaston'] },
      { produit: 'pot-ondule', qte: 1, texte: null },
      { produit: 'organiseur', qte: 1, texte: 'message', max: 25, exemples: ['Bureau de Mame Diarra — Bonne année et pleine réussite pour 2027 !'] },
      { produit: 'horloge', qte: 1, option: true, texte: null },
    ] },
  { id: 'etudiant', nom: 'Pack Étudiant', collection: 'bureau', type: 'etudiant', etiquette: 'Rentrée & examens', surtitre: 'Étudiant',
    desc: 'Support d’ordinateur + pot à crayons + marque-page prénom + range-câbles', puces: ['4 objets', 'Prénom offert'],
    images: ['packs/etudiant-emma.jpg', 'packs/bureau-organiseur.jpg', 'packs/bureau-pot-crayons.jpg'], remise: 0.1, delai: '72 h', memeCouleur: true,
    objets: [
      { produit: 'support-pc', qte: 1, texte: 'prenom', max: 14, exemples: ['Saliou'] },
      { produit: 'pot-ondule', qte: 1, texte: null },
      { produit: 'marque-page', qte: 1, prix: 1500, texte: 'prenom', max: 12, exemples: ['Saliou'] },
      { produit: 'range-cables', qte: 1, texte: null },
    ] },
  { id: 'kit-educatif', nom: 'Kit Éducatif', collection: 'bureau', type: 'education', etiquette: 'Écoles & familles', surtitre: 'Kit éducatif',
    desc: 'Chiffres tactiles 0–9 + lettres aimantées A–Z + puzzle de formes', puces: ['3 objets', 'Dès 3 ans'],
    long: 'Trois objets de départ, puis ajoutez les pièces du catalogue que vous voulez : carte du monde, trieur de formes, T-Rex à assembler, circuit à billes… Le total du kit se met à jour à chaque pièce.',
    images: ['packs/edu-chiffres-pastel.jpg', 'packs/edu-plateau-formes.jpg', 'packs/edu-puzzle-formes.jpg', 'packs/edu-lettres.jpg', 'packs/edu-calcul.jpg'], remise: 0.1, delai: '72 h',
    catalogue: { categories: ['education'], suggestions: ['carte-monde', 'trieur-formes', 'plateau-chiffres-formes', 'trex-squelette', 'circuit-billes', 'avion-assembler'] },
    objets: [
      { produit: 'chiffres-aimantes', qte: 1, texte: null },
      { produit: 'lettres', qte: 1, texte: null },
      { produit: 'puzzle-papillon', qte: 1, libelle: 'Puzzle de formes', texte: null },
    ] },
  { id: 'entreprise', nom: 'Pack Entreprise', collection: 'bureau', type: 'entreprise', etiquette: 'Logo & identité', surtitre: 'Entreprise',
    desc: 'Plaque nominative + pot à stylos + porte-clés au logo de votre structure', puces: ['Dès 10 kits', 'Logo inclus'], surDevis: true,
    images: ['packs/entreprise-plaque.jpg', 'packs/bureau-pot-crayons.jpg', 'packs/bureau-turquoise.jpg'], remise: 0.1, delai: '72 h',
    objets: [
      { produit: 'etiquette-bagage', qte: 1, libelle: 'Plaque nominative', texte: 'prenom', max: 14 },
      { produit: 'pot-ondule', qte: 1, texte: null },
      { produit: 'porte-cles', qte: 1, libelle: 'Porte-clés au logo', texte: 'prenom', max: 10 },
    ] },
  // ---------- Cadeaux ----------
  { id: 'cadeau', nom: 'Pack Cadeau', collection: 'cadeaux', type: 'cadeau', etiquette: 'Message personnalisé', surtitre: 'Cadeau',
    desc: 'Porte-clés prénom + objet décoratif + carte message (jusqu’à 100 mots)', puces: ['3 objets', 'Option emballage'],
    images: ['packs/noel-boules-prenoms.jpg', 'packs/deco-horloge.jpg', 'packs/deco-vase-rouge.jpg'], remise: 0.1, delai: '48 h', options: ['emballage'],
    objets: [
      { produit: 'porte-cles', qte: 1, texte: 'prenom', max: 10, exemples: ['Gaston'] },
      { produit: 'chat-bleu', qte: 1, libelle: 'Objet décoratif (chat géométrique)', texte: null },
      { produit: 'carte-message', qte: 1, texte: 'message', max: 100, exemples: ['Joyeux anniversaire Amina ! Que cette année t’apporte autant de joie que tu nous en donnes.'] },
    ] },
  { id: 'cadeau-noel', nom: 'Pack Cadeau Noël', collection: 'cadeaux', type: 'cadeau', saison: 'noel', noel: ['cadeaux', 'prenoms'], surtitre: 'Pack cadeau Noël',
    etiquette: 'Au prénom', desc: '4 boules au prénom + couronne + carte message', long: 'Un prénom par boule, une couronne avec votre message en relief et une carte jusqu’à 100 mots. Emballage cadeau en option.',
    puces: ['6 objets', 'Prénoms inclus'], images: ['packs/noel-boules-prenoms.jpg', 'packs/noel-couronne.jpg', 'packs/noel-bonhomme-pain-epice.jpg'], remiseMontant: 2000, delai: '72 h', options: ['emballage'], optionsCochees: ['emballage'],
    objets: [
      { produit: 'boule-noel', qte: 4, parUnite: true, texte: 'prenom', max: 12, exemples: ['Mame Diarra', 'Saliou', 'Gaston', 'Amina'] },
      { produit: 'couronne-noel', qte: 1, prix: 8500, texte: 'prenom', max: 16, exemples: ['Joyeux Noël'] },
      { produit: 'carte-message', qte: 1, texte: 'message', max: 100, exemples: ['Joyeux Noël à toute la famille !'] },
    ] },
  // ---------- Décoration & Événements ----------
  { id: 'decoration', nom: 'Pack Décoration', collection: 'deco', type: 'deco', etiquette: 'Couleurs assorties', surtitre: 'Décoration',
    desc: 'Vase spirale + cache-pot + dessous de verre ajourés (lot de 4)', puces: ['3 objets', 'Teintes coordonnées'],
    images: ['packs/deco-vase-rouge.jpg', 'packs/deco-vases.jpg', 'packs/deco-horloge.jpg'], remise: 0.1, delai: '72 h', memeCouleur: true,
    objets: [
      { produit: 'vase-spirale', qte: 1, texte: null },
      { produit: 'cache-pot', qte: 1, texte: null },
      { produit: 'dessous-verre', qte: 1, prix: 3000, texte: null },
    ] },
  { id: 'maison-moderne', nom: 'Pack Maison moderne', collection: 'deco', type: 'deco', etiquette: 'Nouveau', surtitre: 'Décoration · Maison',
    desc: 'Lampe sablier, vase spirale, cache-pot et dessous de verre', puces: ['4 objets', 'Teintes coordonnées'],
    images: ['packs/maison-sablier.jpg', 'photos/vase-spirale.jpg', 'photos/cache-pot-maison.jpg'], remise: 0.1, delai: '72 h', memeCouleur: true,
    objets: [
      { produit: 'lampe-sablier', qte: 1, texte: null },
      { produit: 'vase-spirale', qte: 1, texte: null },
      { produit: 'cache-pot', qte: 1, texte: null },
      { produit: 'dessous-verre', qte: 1, prix: 2200, texte: null },
    ] },
  { id: 'anniversaire', nom: 'Pack Anniversaire', collection: 'deco', type: 'evenement', etiquette: 'Au prénom', surtitre: 'Événements · Anniversaire',
    desc: 'Topper « Saliou a 2 ans », marque-places et boîtes cadeaux au prénom.', puces: ['13 objets', 'Chiffres inclus'],
    images: ['packs/anniversaire-topper.jpg', 'photos/chiffre-lettres-deco.jpg', 'packs/noel-cadeaux.jpg'], remise: 0.1, delai: '48 h',
    objets: [
      { produit: 'topper', qte: 1, texte: 'prenom', max: 16, exemples: ['Saliou a 2 ans'] },
      { produit: 'chiffre', qte: 1, texte: 'initiale', max: 2, exemples: ['2'] },
      { produit: 'marque-place', qte: 6, parUnite: true, texte: 'prenom', max: 12, exemples: ['Saliou', 'Mame Diarra', 'Gaston', 'Amina', '', ''] },
      { produit: 'boite-cadeau', qte: 5, prix: 800, parUnite: true, texte: 'prenom', max: 12, exemples: ['Saliou', 'Amina', '', '', ''] },
    ] },
  { id: 'mariage', nom: 'Pack Mariage', collection: 'deco', type: 'evenement', etiquette: 'Argent, or ou blanc', surtitre: 'Événements · Mariage',
    desc: 'Numéros de table « Mr & Mrs » et marque-places au prénom des invités.', puces: ['30 objets', 'Sur mesure'], surDevis: true,
    images: ['packs/mariage-numeros-table.jpg', 'packs/mariage-decor.jpg'], remise: 0.1, delai: '72 h',
    objets: [
      { produit: 'numero-table', qte: 10, texte: 'initiale', max: 3 },
      { produit: 'marque-place', qte: 20, texte: 'prenom', max: 12 },
    ] },
  { id: 'evenements', nom: 'Pack Événements', collection: 'deco', type: 'evenement', etiquette: 'Logo inclus', surtitre: 'Événements',
    desc: 'Porte-clés au logo, chevalets de table et badges pour vos salons et séminaires.', puces: ['Dès 20 pièces', 'Logo inclus'], surDevis: true,
    images: ['packs/entreprise-plaque.jpg'], remise: 0.1, delai: '72 h', provisoire: true,
    objets: [
      { produit: 'porte-cles', qte: 20, libelle: 'Porte-clés au logo', texte: 'prenom', max: 10 },
      { produit: 'etiquette-bagage', qte: 5, libelle: 'Chevalet de table', texte: 'prenom', max: 14 },
    ] },
  // ---------- Noël (collection saisonnière) ----------
  { id: 'sapin-noel', nom: 'Pack Sapin de Noël', collection: 'noel', saison: 'noel', noel: ['sapin', 'prenoms'], etiquette: 'Au prénom', surtitre: 'Noël · Sapin',
    desc: '4 boules au prénom, 1 étoile de cime et 6 flocons', long: 'Des boules au prénom de chaque membre de la famille, une étoile de cime et des flocons, imprimés en PLA+ à Dakar. Chaque objet se personnalise séparément : couleur, prénom, finition.',
    puces: ['11 objets', 'Prénoms inclus'], images: ['packs/noel-boules-prenoms.jpg', 'packs/noel-couronne.jpg', 'packs/noel-village.jpg', 'packs/noel-etoile.jpg', 'packs/noel-flocons.jpg'],
    remise: 0.1, delai: '72 h', note: 4.9, avis: 38, ambiances: true, options: ['emballage'],
    objets: [
      { produit: 'boule-noel', qte: 4, prix: 2500, parUnite: true, texte: 'prenom', max: 12, detail: '1 prénom par boule · 2 couleurs', libelle: 'Boule au prénom · Ø 8 cm', exemples: ['Mame Diarra', 'Saliou', '', 'Amina'] },
      { produit: 'etoile-cime', qte: 1, texte: 'initiale', max: 1, detail: 'Or soyeux ou blanc · initiale en option', libelle: 'Étoile de cime · 12 cm' },
      { produit: 'flocon', qte: 6, texte: null, detail: 'Blanc, argent ou or', libelle: 'Flocon · 7 cm' },
    ] },
  { id: 'table-noel', nom: 'Pack Table de Noël', collection: 'noel', saison: 'noel', noel: ['table', 'prenoms'], etiquette: 'Centre de table', surtitre: 'Noël · Table',
    desc: 'Centre de table, 4 mini-sapins et 6 marque-places au prénom', puces: ['11 objets', 'Prénoms inclus'], images: ['packs/noel-table.jpg', 'packs/noel-flocons.jpg', 'packs/noel-etoile.jpg'],
    remise: 0.1, delai: '72 h', ambiances: true,
    objets: [
      { produit: 'centre-table-noel', qte: 1, texte: 'prenom', max: 16, exemples: ['Famille Diop'] },
      { produit: 'sapin-table', qte: 4, texte: null },
      { produit: 'marque-place', qte: 6, parUnite: true, texte: 'prenom', max: 12, exemples: ['Mame Diarra', 'Saliou', 'Gaston', 'Amina', '', ''] },
    ] },
  { id: 'cadeaux-noel', nom: 'Pack Cadeaux de Noël', collection: 'noel', saison: 'noel', noel: ['cadeaux', 'prenoms'], etiquette: 'Message perso', surtitre: 'Noël · Cadeaux',
    desc: '8 étiquettes, 3 porte-noms et 1 carte message (100 mots)', puces: ['12 objets', 'Texte long'], images: ['packs/noel-cadeaux.jpg', 'packs/noel-etiquettes.jpg'],
    remise: 0.1, delai: '48 h', options: ['emballage'],
    objets: [
      { produit: 'etiquette-cadeau', qte: 8, parUnite: true, texte: 'prenom', max: 12, exemples: ['Mame Diarra', 'Saliou', 'Gaston', 'Amina', '', '', '', ''] },
      { produit: 'porte-cles', qte: 3, prix: 2000, parUnite: true, libelle: 'Porte-nom au prénom', texte: 'prenom', max: 10, exemples: ['Saliou', 'Amina', 'Gaston'] },
      { produit: 'carte-message', qte: 1, texte: 'message', max: 100, exemples: ['Joyeux Noël ! Avec toute notre affection, la famille Diop.'] },
    ] },
  { id: 'village-noel', nom: 'Pack Village de Noël', collection: 'noel', saison: 'noel', noel: ['sapin'], etiquette: 'Coup de cœur', surtitre: 'Noël · Village',
    desc: '5 maisons miniatures, 2 sapins et 2 personnages', puces: ['9 objets', 'Blanc ou ivoire'], images: ['packs/noel-village.jpg', 'packs/noel-table.jpg'],
    remise: 0.1, delai: '72 h', statut: 'publie',
    objets: [
      { produit: 'village-noel', qte: 5, prix: 3000, libelle: 'Maison miniature', texte: null },
      { produit: 'sapin-table', qte: 2, texte: null },
      { produit: 'creche-noel', qte: 2, prix: 3200, libelle: 'Personnage miniature', texte: null },
    ] },
  { id: 'porte-noel', nom: 'Pack Porte de Noël', collection: 'noel', saison: 'noel', noel: ['porte', 'prenoms'], etiquette: 'Nom de famille', surtitre: 'Noël · Porte',
    desc: 'Plaque de porte au nom de famille + couronne en relief', puces: ['2 objets', 'Message au choix'], images: ['packs/noel-plaque-porte.jpg', 'packs/noel-couronne.jpg'],
    remise: 0.1, delai: '72 h', ambiances: true,
    objets: [
      { produit: 'plaque-porte', qte: 1, prix: 5900, texte: 'prenom', max: 14, exemples: ['Famille Diop'] },
      { produit: 'couronne-noel', qte: 1, texte: 'prenom', max: 16, exemples: ['Joyeux Noël'] },
    ] },
  { id: 'creche', nom: 'Pack Crèche décorative', collection: 'noel', saison: 'noel', noel: ['sapin'], etiquette: 'Blanc ou ivoire', surtitre: 'Noël · Crèche',
    desc: 'Arche, Sainte Famille et 4 éléments miniatures', puces: ['7 objets', 'Finition blanche'], images: ['packs/noel-creche.jpg'],
    remise: 0.1, delai: '72 h',
    objets: [
      { produit: 'creche-noel', qte: 1, libelle: 'Arche et Sainte Famille', texte: null },
      { produit: 'creche-noel', qte: 6, prix: 1550, libelle: 'Élément miniature (berger, âne, bœuf…)', texte: null },
    ] },
]
export const PACKS_ORIGINE = P

/* ---------- Calcul du prix ---------- */
export const arrondiPack = (x) => Math.ceil(x / 100 - 0.5) * 100 // centaine la plus proche, à la baisse à égalité
export const produitDe = (id) => TOUS_PRODUITS.find((p) => p.id === id)
export const prixObjet = (o) => (o.prix ?? (produitDe(o.produit) ? prixDepart(produitDe(o.produit)) : 0))
export const nomObjet = (o) => o.libelle || produitDe(o.produit)?.nom || o.produit

/* ---------- Pièces du catalogue ajoutées au pack ---------- */
export const MAX_AJOUT = 50
// Pièces que le client peut ajouter : tout le catalogue actif, sauf les kits complets et les objets déjà dans le pack
export function piecesAjoutables(pack) {
  if (!pack?.catalogue) return []
  const dejaLa = new Set(pack.objets.map((o) => o.produit))
  return TOUS_PRODUITS.filter((p) => p.actif !== false && !p.saison && !dejaLa.has(p.id) && !/^kit-/.test(p.id))
}
// Ajouts valides uniquement (produit connu, quantité entre 1 et 50) : le serveur recalcule avec la même règle
export function ajoutsValides(pack, ajouts = []) {
  if (!pack?.catalogue || !Array.isArray(ajouts)) return []
  const permis = new Set(piecesAjoutables(pack).map((p) => p.id)), vus = new Set()
  return ajouts.filter((a) => a && permis.has(a.produit) && !vus.has(a.produit) && vus.add(a.produit))
    .map((a) => ({ produit: a.produit, qte: Math.max(1, Math.min(MAX_AJOUT, Math.round(+a.qte) || 1)) }))
}
// Objets du pack + pièces ajoutées (clé stable « a:<id> » pour garder les couleurs quand on retire une pièce)
export function objetsDe(pack, choix = {}) {
  return [...pack.objets, ...ajoutsValides(pack, choix.ajouts).map((a) => ({ produit: a.produit, qte: a.qte, texte: null, ajout: true, cle: `a:${a.produit}` }))]
}

/* choix : { qtes: { [index]: n }, coches: { [index]: bool }, options: [ids], ajouts: [{ produit, qte }] } (facultatif)
   Renvoie le détail affiché dans le récapitulatif (écrans 31 et 34). */
export function prixPack(pack, choix = {}) {
  const lignes = objetsDe(pack, choix).map((o, i) => {
    const qte = o.ajout ? o.qte : choix.qtes?.[i] ?? o.qte
    const actif = o.ajout || (choix.coches?.[i] ?? !o.option)
    return { i, nom: nomObjet(o), qte, unitaire: prixObjet(o), actif, ajout: !!o.ajout, total: actif ? prixObjet(o) * qte : 0 }
  })
  const somme = lignes.reduce((s, l) => s + l.total, 0)
  const brut = pack.remiseMontant ? somme - pack.remiseMontant : somme * (1 - (pack.remise || 0))
  const apres = Math.max(0, arrondiPack(brut))
  const options = (choix.options ?? pack.optionsCochees ?? []).filter((id) => (pack.options || []).includes(id)).map((id) => OPTIONS[id]).filter(Boolean)
  const totalOptions = options.reduce((s, o) => s + o.prix, 0)
  const nbObjets = lignes.reduce((s, l) => s + (l.actif ? l.qte : 0), 0)
  return { lignes, somme, remise: somme - apres, apres, options, totalOptions, total: apres + totalOptions, nbObjets }
}
// Prix « dès » affiché sur les cartes (objets obligatoires, quantités de départ, sans option)
export const prixDepartPack = (pack) => prixPack(pack, { options: [] })
export const pourcentRemise = (pack) => (pack.remiseMontant ? null : Math.round((pack.remise || 0) * 100))

/* ---------- Réglages de l'atelier ----------
   conf.packs = { [id]: modifications } · conf.packsAjouts = [packs créés dans l'atelier] */
export function tousLesPacks(conf = {}) {
  return [...P.map((p) => ({ ...p, ...(conf.packs?.[p.id] || {}) })), ...(conf.packsAjouts || [])]
}
// Packs visibles sur le site : publiés, et dans leur période pour une collection saisonnière
export function packsVisibles(conf = {}, date = new Date()) {
  return tousLesPacks(conf).filter((p) => (p.statut || 'publie') === 'publie' && (!p.saison || saisonActive(p.saison, conf, date)))
}
export const packDe = (id, conf) => tousLesPacks(conf).find((p) => p.id === id)
export const nbParCollection = (liste, id) => liste.filter((p) => p.collection === id).length
export { SAISONS, saisonActive }

/* ---------- Texte d'un objet ---------- */
export const compterMots = (t = '') => (t.trim() ? t.trim().split(/\s+/).length : 0)
// Contrôle de lisibilité : renvoie null si le texte est imprimable, sinon le message d'alerte
export function verifierTexte(o, texte = '') {
  if (!o.texte || !texte.trim()) return null
  if (o.texte === 'message') {
    const n = compterMots(texte)
    return n > o.max ? `${n} mots : ${o.max} mots maximum sur cet objet. Au-delà, le texte devient illisible ; mettez le message long sur la carte message.` : null
  }
  return texte.length > o.max ? `${texte.length} caractères : ${o.max} maximum sur cet objet.` : null
}

/* Exemplaires à personnaliser : un objet « parUnite » donne un exemplaire par unité (Boule 1, Boule 2…) */
export function exemplaires(pack, choix = {}) {
  const res = []
  objetsDe(pack, choix).forEach((o, i) => {
    if (!o.ajout && !(choix.coches?.[i] ?? !o.option)) return
    const qte = o.ajout ? o.qte : choix.qtes?.[i] ?? o.qte
    const n = o.parUnite ? qte : 1
    for (let k = 0; k < n; k++) res.push({ cle: `${o.cle ?? i}-${k}`, i, k, objet: o, nom: o.parUnite ? `${(nomObjet(o).split(' · ')[0]).replace(/ au prénom$/, '')} ${k + 1}` : nomObjet(o), qte: o.parUnite ? 1 : qte })
  })
  return res
}
