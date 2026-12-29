/* Traduction anglaise du site, appliquée au rendu.
   Les composants restent écrits en français ; en anglais, chaque texte affiché
   (et les attributs placeholder, aria-label, title, alt) est remplacé à la volée
   grâce au dictionnaire et à des modèles pour les textes qui contiennent des valeurs. */
import EN1 from './en1.js'
import EN2 from './en2.js'
import EN3 from './en3.js'
import EN4 from './en4.js'
import EN5 from './en5.js'
import EN6 from './en6.js'
import EN7 from './en7.js'
import EN8 from './en8.js'
import EN9, { MODELES_EN9 } from './en9.js'
import EN10 from './en10.js'
import EN11, { MODELES_EN11 } from './en11.js'
import EN12, { MODELES_EN12 } from './en12.js'

const DICO = { ...EN9, ...EN4, ...EN1, ...EN2, ...EN3, ...EN5, ...EN6, ...EN7, ...EN8, ...EN10, ...EN11, ...EN12 }
const norm = (s) => s.replace(/\s+/g, ' ').trim()

const MOIS = { janvier: 'January', février: 'February', mars: 'March', avril: 'April', mai: 'May', juin: 'June', juillet: 'July', août: 'August', septembre: 'September', octobre: 'October', novembre: 'November', décembre: 'December' }
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// Modèles : [expression, fonction(correspondance, traduire)]
const MODELES = [
  ...MODELES_EN12,
  ...MODELES_EN11,
  ...MODELES_EN9,
  [/^(.+) est dans le panier \((\d+)\)\. Ajouter un exemplaire$/, (m, t) => `${t(m[1])} is in the cart (${m[2]}). Add one more`],
  [/^Fabrication : (.+)$/, (m) => `Production: ${m[1]}`],
  [/^(\d+) modèles?$/, (m) => `${m[1]} model${m[1] > 1 ? 's' : ''}`],
  [/^(Personnaliser|Commander) : (.+)$/, (m, t) => `${t(m[1])}: ${t(m[2])}`],
  [/^Sous-total \((\d+) articles?\)$/, (m) => `Subtotal (${m[1]} item${m[1] > 1 ? 's' : ''})`],
  [/^Articles \((\d+)\)$/, (m) => `Items (${m[1]})`],
  [/^Payer l’acompte \((.+)\)$/, (m) => `Pay the deposit (${m[1]})`],
  [/^Témoignage (\d+) : (.+)$/, (m) => `Testimonial ${m[1]}: ${m[2]}`],
  [/^(\d+) sur (\d+)$/, (m) => `${m[1]} of ${m[2]}`],
  [/^Note : ([\d,]+) sur 5$/, (m) => `Rating: ${m[1].replace(',', '.')} out of 5`],
  [/^(\d) sur 5 · (.+)$/, (m, t) => `${m[1]} out of 5 · ${t(m[2])}`],
  [/^\((\d+) avis( d’exemple)?\)$/, (m) => `(${m[1]} ${m[2] ? 'example ' : ''}review${m[1] > 1 ? 's' : ''})`],
  [/^(\d+) avis$/, (m) => `${m[1]} review${m[1] > 1 ? 's' : ''}`],
  [/^A commandé : (.+)$/, (m, t) => `Ordered: ${t(m[1])}`],
  [/^Exemple d’avis : (.+)$/, (m) => `Example review: ${m[1]}`],
  [/^Ajouter (.+) au panier, sans personnalisation$/, (m, t) => `Add ${t(m[1])} to cart, no customization`],
  [/^Ajouter (.+) aux favoris$/, (m, t) => `Add ${t(m[1])} to favorites`],
  [/^Retirer (.+) des favoris$/, (m, t) => `Remove ${t(m[1])} from favorites`],
  [/^Aperçu 3D de (.+?)(?: avec le texte (.+))?\. Glissez pour faire tourner\.$/, (m, t) => `3D preview of ${t(m[1])}${m[2] ? ` with the text ${m[2]}` : ''}. Drag to rotate.`],
  [/^(.+), Photo$/, (m, t) => `${t(m[1])}, photo`],
  [/^(.+) « (.+) »$/, (m, t) => `${t(m[1])} “${m[2]}”`],
  [/^« (.+) »$/, (m) => `“${m[1]}”`],
  [/^(\d+) commandes avec ce numéro$/, (m) => `${m[1]} orders with this number`],
  [/^Commande (JKL-\d+)$/, (m) => `Order ${m[1]}`],
  [/^Payer (.+?) par carte \(simulation\)$/, (m) => `Pay ${m[1]} by card (simulation)`],
  [/^Acompte · (.+)$/, (m) => `Deposit · ${m[1]}`],
  [/^Payer (.+?) avec (.+)$/, (m, t) => `Pay ${m[1]} with ${t(m[2])}`],
  [/^Payer avec (.+)$/, (m, t) => `Pay with ${t(m[1])}`],
  [/^Panier \((\d+) articles?\)$/, (m) => `Cart (${m[1]} item${m[1] > 1 ? 's' : ''})`],
  [/^Favoris \((\d+)\)$/, (m) => `Favorites (${m[1]})`],
  [/^Mes favoris \((\d+)\)$/, (m) => `My favorites (${m[1]})`],
  [/^Mes commandes \((\d+)\)$/, (m) => `My orders (${m[1]})`],
  [/^Votre panier \((\d+)\)$/, (m) => `Your cart (${m[1]})`],
  [/^Mon panier \((\d+)\)$/, (m) => `My cart (${m[1]})`],
  [/^Une demande de (.+) de « Jeemko Lab » vous attend\.$/, (m) => `A ${m[1]} request from “Jeemko Lab” is waiting for you.`],
  [/^Choisissez « Paiement marchand » puis confirmez (.+)\.$/, (m) => `Choose “Merchant payment”, then confirm ${m[1]}.`],
  [/^Saisissez votre carte pour (.+) : Jeemko Lab ne voit jamais vos numéros\.$/, (m) => `Enter your card for ${m[1]}: Jeemko Lab never sees your numbers.`],
  [/^Couche (\d+) \/ (\d+)$/, (m) => `Layer ${m[1]} / ${m[2]}`],
  [/^Étape (\d+) sur (\d+) · (.+)$/, (m, t) => `Step ${m[1]} of ${m[2]} · ${t(m[3])}`],
  [/^Étape (\d+) sur (\d+)$/, (m) => `Step ${m[1]} of ${m[2]}`],
  [/^Étape (\d+)$/, (m) => `Step ${m[1]}`],
  [/^Aller à l’étape (\d+) : (.+)$/, (m, t) => `Go to step ${m[1]}: ${t(m[2])}`],
  [/^Imprimante 3D en train de fabriquer un vase spiralé\. Étape (\d) sur 4 : (.+)\.$/, (m, t) => `3D printer making a spiral vase. Step ${m[1]} of 4: ${t(m[2])}.`],
  [/^Imprimante 3D en train de fabriquer un vase\. Étape (\d) sur 4 : ([^.]+)\. (.+)$/, (m, t) => `3D printer making a vase. Step ${m[1]} of 4: ${t(m[2])}. ${t(m[3])}`],
  [/^(.+) · ([\d\s  ]+FCFA|gratuit)$/, (m, t) => `${t(m[1])} · ${t(m[2])}`],
  [/^Dakar zone (\d) \((.+)\)$/, (m) => `Dakar zone ${m[1]} (${m[2]})`],
  [/^Bon retour, (.+) ! Vous êtes connecté\.$/, (m) => `Welcome back, ${m[1]}! You are signed in.`],
  [/^Bon retour, (.+) !$/, (m) => `Welcome back, ${m[1]}!`],
  [/^Bienvenue (.+) !$/, (m) => `Welcome ${m[1]}!`],
  [/^(.+) a été retiré du panier$/, (m, t) => `${t(m[1])} was removed from the cart`],
  [/^Mon profil \((.+)\)$/, (m) => `My profile (${m[1]})`],
  [/^Mon profil, (.+)$/, (m) => `My profile, ${m[1]}`],
  [/^Photo (\d+) : (.+)$/, (m, t) => `Photo ${m[1]}: ${t(m[2])}`],
  [/^Vue (\d+) : (.+)$/, (m, t) => `View ${m[1]}: ${t(m[2])}`],
  [/^Personnalisez : (.+)$/, (m, t) => `Customize: ${t(maj(m[1])).toLowerCase()}`],
  [/^reste (.+) à la livraison$/, (m) => `${m[1]} due on delivery`],
  [/^· taille (.+)$/, (m) => `· size ${m[1]}`],
  [/^· (\d+) pièces$/, (m) => `· ${m[1]} pieces`],
  [/^Fichier (.+\.stl)$/i, (m) => `File ${m[1]}`],
  [/^(\d{1,2}) (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) (\d{4})$/, (m) => `${MOIS[m[2]]} ${m[1]}, ${m[3]}`],
  [/^(\d+) objets?$/, (m) => `${m[1]} item${m[1] > 1 ? 's' : ''}`],
  [/^(\d+) résultats? pour « (.+) »$/, (m) => `${m[1]} result${m[1] > 1 ? 's' : ''} for “${m[2]}”`],
  [/^(\d+) × (.+)$/, (m, t) => `${m[1]} × ${t(m[2])}`],
  [/^au \+221 (.+)$/, (m) => `to +221 ${m[1]}`],
  [/^à (.+@.+)$/, (m) => `to ${m[1]}`],
  [/^(.+) : indisponible$/, (m, t) => `${t(m[1])}: unavailable`],
  [/^(.+), (indisponible|épuisé)$/, (m, t) => `${t(m[1])}, ${m[2] === 'épuisé' ? 'sold out' : 'unavailable'}`],
  [/^(.+) · texte (.+)$/, (m, t) => `${t(m[1])} · ${t(maj(m[2])).toLowerCase()} text`],
  [/^Fabriqué en (.+)$/, (m) => `Made in ${m[1]}`],
  [/^dès (.+)$/, (m) => `from ${m[1]}`],
  [/^Le modèle n’a pas pu être construit : (.+)$/, (m) => `The model could not be built: ${m[1]}`],
  [/^Voici mes propositions(?: (pour [^,]+))?(?:, (en cadeau|occasion : (.+)))?\.$/, (m, t) => `Here are my suggestions${m[1] ? ` ${t(m[1])}` : ''}${m[2] ? `, ${m[3] ? `occasion: ${t(m[3])}` : 'as a gift'}` : ''}.`],
  [/^([\d\s  ]+) à ([\d\s  ]+) F$/, (m) => `${m[1]} to ${m[2]} F`],
  [/^([\d\s  ]+FCFA) max\.$/, (m) => `${m[1]} max.`],
  [/^Statut de (.+)$/, (m) => `Status of ${m[1]}`],
  [/^Total (.+)$/, (m) => `Total ${m[1]}`],
  [/^Au-delà de (\d+) Mo, nous traitons le fichier en demande sur mesure\.$/, (m) => `Above ${m[1]} MB, we handle the file as a custom request.`],
  [/^Logo trop lourd : (\d+) Mo au maximum\.$/, (m) => `Logo too large: ${m[1]} MB maximum.`],
  [/^SVG en une couleur : converti en relief de 1,8 mm\. PNG ou JPG jusqu’à (\d+) Mo : aperçu à plat, l’atelier le vectorise avant impression\.$/, (m) => `Single-color SVG: converted to a 1.8 mm relief. PNG or JPG up to ${m[1]} MB: flat preview, the workshop vectorizes it before printing.`],
  [/^Plateau maximal (.+), fichier jusqu’à (\d+) Mo\. Le prix est estimé, puis confirmé par l’atelier avant l’acompte\.$/, (m) => `Maximum build plate ${m[1]}, file up to ${m[2]} MB. The price is estimated, then confirmed by the workshop before the deposit.`],
  [/^Fichier de plus de (\d+) Mo : nous le traitons en$/, (m) => `File over ${m[1]} MB: we handle it as a`],
  [/^il y a (\d+) (min|h|j)$/, (m) => `${m[1]} ${m[2] === 'j' ? 'd' : m[2]} ago`],
  [/^Notifications \((\d+) non lues\)$/, (m) => `Notifications (${m[1]} unread)`],
  [/^Commande (JKL-\d+) confirmée : (.+) payés via (.+)\.$/, (m, t) => `Order ${m[1]} confirmed: ${m[2]} paid via ${t(m[3])}.`],
  [/^Commande (JKL-\d+) créée à partir du devis (.+)\.$/, (m) => `Order ${m[1]} created from quote ${m[2]}.`],
  [/^(.+) : réponse sous 24 h\.$/, (m) => `${m[1]}: reply within 24 h.`],
  [/^(.+) : ([\d\s  ]+FCFA) · délai (.+)$/, (m) => `${m[1]}: ${m[2]} · lead time ${m[3]}`],
  [/^([\d\s  ]+FCFA) via (.+)$/, (m, t) => `${m[1]} via ${t(m[2])}`],
  [/^(.+) : (\d+) g restants$/, (m, t) => `${t(m[1])}: ${m[2]} g left`],
  [/^(.+) est masqué du Studio 3D\.$/, (m, t) => `${t(m[1])} is hidden from the 3D Studio.`],
  [/^Commande (JKL-\d+)$/, (m) => `Order ${m[1]}`],
  [/^Commande (JKL-\d+) créée$/, (m) => `Order ${m[1]} created`],
  [/^Imprimante #(\d+)( \(occupée\))?$/, (m) => `Printer #${m[1]}${m[2] ? ' (busy)' : ''}`],
  [/^(JKL-\d+) : (.+)$/, (m, t) => `${m[1]}: ${t(m[2])}`],
  [/^Devis (DEV-\d+) chiffré : (.+)$/, (m) => `Quote ${m[1]} priced: ${m[2]}`],
  [/^Grammes de (.+)$/, (m, t) => `Grams of ${t(m[1])}`],
  [/^Supprimer (.+)$/, (m, t) => `Delete ${t(m[1])}`],
  [/^(.+) : \+(\d+) g$/, (m, t) => `${t(m[1])}: +${m[2]} g`],
  [/^([\d\s  ]+FCFA) à la livraison$/, (m) => `${m[1]} on delivery`],
  [/^Les (\d+) premières commandes$/, (m) => `The first ${m[1]} orders`],
  [/^Sur mesure : (.+)$/, (m) => `Custom: ${m[1]}`],
  [/^(.+) \(devis (DEV-\d+)\)$/, (m, t) => `${t(m[1])} (quote ${m[2]})`],
  [/^Logo PNG, JPG ou SVG jusqu'à (\d+) Mo · fichier \.STL jusqu'à (\d+) Mo\.$/, (m) => `PNG, JPG or SVG logo up to ${m[1]} MB · .STL file up to ${m[2]} MB.`],
  [/^(.+) \+ (.+)$/, (m, t) => `${t(m[1])} + ${t(m[2])}`],
  [/^(.+) · (.+)$/, (m, t) => `${t(m[1])} · ${t(m[2])}`],
  [/^· (.+)$/, (m, t) => `· ${t(m[1])}`],
]

const cache = new Map()
export function traduire(brut) {
  const s = norm(brut)
  if (!s) return brut
  if (cache.has(s)) return cache.get(s)
  let r = DICO[s]
  if (r === undefined) {
    for (const [re, f] of MODELES) {
      const m = s.match(re)
      if (m) { r = f(m, (x) => { const y = traduire(x); return y }); break }
    }
  }
  if (r === undefined) r = s
  cache.set(s, r)
  return r
}
// Garde les espaces autour du texte d'origine (React découpe souvent les phrases en plusieurs nœuds)
const habiller = (orig, t) => { const a = orig.match(/^\s*/)[0], b = orig.match(/\s*$/)[0]; return a + t + b }

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt']
const posees = new WeakMap() // nœud texte → valeur que nous avons posée

function traduireTexte(n) {
  const v = n.nodeValue
  if (!v || !/[A-Za-zÀ-ÿ«»]/.test(v) || posees.get(n) === v) return
  const p = n.parentElement
  if (!p || p.closest('script,style,[data-sans-traduction]') || p.isContentEditable) return
  const t = habiller(v, traduire(v))
  posees.set(n, t)
  if (t !== v) n.nodeValue = t
}
function traduireAttributs(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a)
    if (!v || !/[A-Za-zÀ-ÿ]/.test(v) || el.dataset['en' + a.replace('-', '')] === v) continue
    const t = traduire(v)
    el.dataset['en' + a.replace('-', '')] = t
    if (t !== v) el.setAttribute(a, t)
  }
}
function parcourir(racine) {
  if (racine.nodeType === 3) return traduireTexte(racine)
  if (racine.nodeType !== 1) return
  if (racine.closest?.('[data-sans-traduction]')) return
  traduireAttributs(racine)
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let n
  while ((n = w.nextNode())) { if (n.nodeType === 3) traduireTexte(n); else traduireAttributs(n) }
}

export function activerAnglais() {
  document.documentElement.lang = 'en'
  document.title = 'Jeemko Lab · Personalized 3D-printed items in Dakar'
  const obs = new MutationObserver((liste) => {
    for (const m of liste) {
      if (m.type === 'characterData') traduireTexte(m.target)
      else if (m.type === 'attributes') traduireAttributs(m.target)
      else m.addedNodes.forEach(parcourir)
    }
  })
  const lancer = () => { parcourir(document.body); obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS }) }
  if (document.body) lancer(); else document.addEventListener('DOMContentLoaded', lancer)
}

// Textes produits hors du DOM (messages WhatsApp pré-remplis, fenêtres du navigateur)
export const t = (s) => (document.documentElement.lang === 'en' ? traduire(s) : s)

try { if (localStorage.getItem('jeemko.langue') === 'en') activerAnglais() } catch { /* rien */ }
