/* Reçu de commande en PDF, créé dans le navigateur (aucun serveur).
   Le client le garde sur son téléphone ou l'imprime : il le montre au livreur ou à l'atelier
   au moment du retrait, et son QR code rouvre le suivi de la commande. */
import QRCode from 'qrcode'
import { TELEPHONE, dejaRecu, resteAPayer, etatPaiement, lienSuivi } from './data.js'
import { libelleClient, estAnnulee } from './etapes.js'

// Montants sans espace fine (les polices PDF standard ne l'ont pas)
const montant = (n) => `${Math.round(n).toLocaleString('fr-FR').replace(/[\s  ]/g, ' ')} FCFA`
// Les polices standard du PDF ne connaissent pas certains signes typographiques
const propre = (s) => String(s ?? '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[  ]/g, ' ').replace(/…/g, '...')
const dateLongue = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const telLisible = (t) => String(t).replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
const heure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

export { lienSuivi }

// Le logo SVG est converti en image pour le PDF ; sans lui, le nom s'écrit en texte
function logoPng() {
  return new Promise((ok) => {
    const img = new Image()
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = 805 * 2; c.height = 193 * 2
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
        ok(c.toDataURL('image/png'))
      } catch { ok(null) }
    }
    img.onerror = () => ok(null)
    img.src = 'logo-light.svg'
  })
}

export async function telechargerRecu(c) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const L = 210, M = 18
  const encre = [14, 22, 33], gris = [96, 108, 122], ambre = [244,189,63], creme = [250, 246, 238], vert = [31, 122, 77]
  const sous = c.lignes.reduce((s, l) => s + l.prix * l.qte, 0)
  const frais = Math.max(0, c.total - sous)
  const recu = dejaRecu(c), solde = resteAPayer(c), etat = etatPaiement(c)
  const retrait = /atelier/i.test(c.zone)
  const [qr, logo] = await Promise.all([QRCode.toDataURL(lienSuivi(c.code), { margin: 1, width: 360 }).catch(() => null), logoPng()])

  // En-tête
  doc.setFillColor(...ambre); doc.rect(0, 0, L, 4, 'F')
  if (logo) doc.addImage(logo, 'PNG', M, 12, 50, 12)
  else { doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(...encre); doc.text('Jeemko Lab', M, 21) }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...gris)
  doc.text(['Objets personnalisés imprimés en 3D', `Atelier : Yeumbeul, Dakar · WhatsApp +221 ${TELEPHONE}`], M, 30)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(...encre)
  doc.text('Reçu de commande', L - M, 19, { align: 'right' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...gris)
  doc.text(`Émis le ${dateLongue(c.date)} à ${heure(c.date)}`, L - M, 26, { align: 'right' })

  // Bandeau numéro + statut
  let y = 42
  doc.setFillColor(...creme); doc.roundedRect(M, y, L - 2 * M, 22, 3, 3, 'F')
  doc.setFontSize(9); doc.setTextColor(...gris); doc.text('N° DE COMMANDE', M + 6, y + 8)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(...encre); doc.text(c.code, M + 6, y + 17)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...gris); doc.text('PAIEMENT', 100, y + 8)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...(recu ? vert : encre)); doc.text(recu ? `${etat === 'paye' ? 'Payé' : 'Acompte'} · ${propre(c.paiement)}` : etat === 'rembourse' ? 'Remboursé' : etat === 'a-verifier' ? `À vérifier · ${propre(c.paiement)}` : 'À recevoir', 100, y + 16)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...gris); doc.text('ÉTAPE', 150, y + 8)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...encre); doc.text(propre(libelleClient(c)), 150, y + 16)

  // Client et livraison
  y += 32
  const bloc = (x, titre, lignes) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...gris); doc.text(titre, x, y)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...encre)
    doc.text(lignes.map(propre).flatMap((t) => doc.splitTextToSize(t, 80)), x, y + 6)
  }
  bloc(M, 'CLIENT', [c.nom, `+221 ${telLisible(c.tel)}`])
  bloc(110, retrait ? 'RETRAIT' : 'LIVRAISON', retrait ? ["À l'atelier, Yeumbeul (Dakar)", 'Gratuit'] : [c.zone.split(' (')[0], c.adresse || ''])

  // Tableau des objets
  y += 24
  doc.setFillColor(...encre); doc.rect(M, y, L - 2 * M, 9, 'F')
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(255, 255, 255)
  doc.text('OBJET', M + 4, y + 6); doc.text('QTÉ', 128, y + 6, { align: 'right' }); doc.text('PRIX UNIT.', 158, y + 6, { align: 'right' }); doc.text('TOTAL', L - M - 4, y + 6, { align: 'right' })
  y += 9
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...encre)
  c.lignes.forEach((l, i) => {
    const nom = doc.splitTextToSize(propre(l.nom) + (l.couleur ? ` · ${propre(l.couleur)}` : ''), 90)
    const h = Math.max(10, nom.length * 5 + 5)
    if (i % 2) { doc.setFillColor(...creme); doc.rect(M, y, L - 2 * M, h, 'F') }
    doc.text(nom, M + 4, y + 6.5)
    doc.text(String(l.qte), 128, y + 6.5, { align: 'right' })
    doc.text(montant(l.prix), 158, y + 6.5, { align: 'right' })
    doc.text(montant(l.prix * l.qte), L - M - 4, y + 6.5, { align: 'right' })
    y += h
  })
  doc.setDrawColor(220, 214, 200); doc.line(M, y, L - M, y)

  // Totaux
  y += 8
  const ligneTotal = (t, v, gras = false, couleur = encre) => {
    doc.setFont('helvetica', gras ? 'bold' : 'normal'); doc.setFontSize(gras ? 12 : 10); doc.setTextColor(...couleur)
    doc.text(t, 140, y, { align: 'right' }); doc.text(v, L - M - 4, y, { align: 'right' }); y += gras ? 8 : 6
  }
  ligneTotal('Sous-total', montant(sous))
  ligneTotal(retrait ? 'Retrait atelier' : 'Livraison', frais ? montant(frais) : 'Gratuit')
  ligneTotal('Total de la commande', montant(c.total), true)
  if (recu) ligneTotal(`${etat === 'paye' ? 'Déjà payé' : 'Acompte payé'} (${propre(c.paiement)})`, `- ${montant(recu)}`, false, vert)
  doc.setFillColor(...ambre); doc.roundedRect(76, y - 4, L - M - 76, 12, 2, 2, 'F'); y += 4
  ligneTotal(!solde ? 'Solde' : retrait ? 'Reste à payer au retrait' : 'Reste à payer à la livraison', !solde ? (etat === 'rembourse' ? 'Remboursé' : estAnnulee(c) ? 'Commande annulée' : 'Réglé') : montant(solde), true)

  // Suivi et retrait
  y = Math.max(y + 8, 196)
  doc.setDrawColor(...ambre); doc.setLineWidth(0.6); doc.roundedRect(M, y, L - 2 * M, 50, 3, 3, 'S'); doc.setLineWidth(0.2)
  if (qr) doc.addImage(qr, 'PNG', M + 5, y + 5, 40, 40)
  const x = M + 52
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...encre)
  doc.text(retrait ? 'Votre QR code de retrait' : 'Suivre et recevoir votre commande', x, y + 10)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
  doc.text(doc.splitTextToSize(propre([
    `1. ${retrait ? 'À l’atelier, montrez ce QR code : nous le scannons et vous remettons votre commande. Rien à retenir.' : 'À la livraison, montrez ce QR code au livreur. Rien à retenir.'}`,
    `2. Votre lien de suivi personnel vous a été envoyé par ${c.canal === 'sms' ? 'SMS' : 'WhatsApp'} : chaque étape y est à jour.`,
    '3. Le même QR code, scanné avec l’appareil photo, ouvre aussi ce suivi.',
  ].join('\n')), L - M - x - 4), x, y + 18)

  // Pied
  doc.setFontSize(8); doc.setTextColor(...gris)
  doc.text(propre('Fabrication lancée après vérification de l’acompte. Solde réglable en espèces, Wave ou Orange Money.'), L / 2, 280, { align: 'center' })
  doc.text(`Jeemko Lab · Reçu ${c.code} · ${propre(lienSuivi(c.code))}`, L / 2, 285, { align: 'center' })

  doc.save(`Recu-Jeemko-${c.code}.pdf`)
}
