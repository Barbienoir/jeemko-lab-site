/* Suivi de commande par lien personnel.
   Après la commande, le client reçoit un lien (SMS ou WhatsApp) qui ouvre sa page de suivi :
   6 étapes adaptées à la livraison ou au retrait (règles dans etapes.js), sans compte ni code à saisir.
   Son reçu porte un QR code qu'il montre à l'atelier (ou au livreur) pour récupérer sa commande. */
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useApp, telPropre } from './store.jsx'
import { PRODUITS, PRETE, LIVREE, EN_FABRICATION, PAIEMENT, dejaRecu, resteAPayer, etatPaiement, jetonSuivi, cheminSuivi, cheminDevis, lienSuivi, fcfa, etapeDevis, devisRefuse, objetDevis, ETAPES_DEVIS } from './data.js'
import { estRetrait, estAnnulee, estTerminee, libelleClient, datePrevue, enRetard, acompteRecu } from './etapes.js'
import { FilSuivi, DessinCommande } from './fil.jsx'
import { AttentePaiement, MOYENS, LogoPaiement } from './pages2.jsx'
import { telechargerRecu } from './recu.js'
import { Icone, TitrePage, Conteneur, Pastille, lienWhatsApp, IconeWhatsApp } from './ui.jsx'

export const telLisible = (t) => String(t).replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
export { estRetrait }
// Lien affiché dans le message : court et lisible (le vrai lien complet est dans le bouton)
export const lienCourt = (code) => `jeemkolab.sn/${cheminSuivi(code)}`
export const messageSuivi = (c) => `Bonjour ${c.nom.split(' ')[0]}, votre commande Jeemko Lab est bien reçue. Suivez-la ici : ${lienSuivi(c.code)}${estRetrait(c) ? '\nPour la récupérer à l’atelier, montrez le QR code de votre reçu.' : ''}`
const lienSms = (tel, texte) => `sms:+221${telPropre(tel)}?body=${encodeURIComponent(texte)}`

/* Bouton de téléchargement du reçu PDF (confirmation, suivi, détail de commande) */
export function BoutonRecu({ commande, className = 'btn-primaire', texte = 'Télécharger mon reçu (PDF)' }) {
  const { notifier } = useApp()
  const [encours, setEncours] = useState(false)
  const lancer = async () => {
    setEncours(true)
    try { await telechargerRecu(commande); notifier('Reçu téléchargé : gardez-le sur votre téléphone') } catch { notifier('Le reçu n’a pas pu être créé. Réessayez.') }
    setEncours(false)
  }
  return <button type="button" onClick={lancer} disabled={encours} className={className}><Icone nom="telecharger" taille={20} /> {encours ? 'Préparation du reçu…' : texte}</button>
}

/* QR code d'une commande : il contient le lien personnel (l'atelier le scanne au retrait) */
export function QrSuivi({ code, taille = 132 }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    QRCode.toDataURL(lienSuivi(code), { margin: 1, width: taille * 2, color: { dark: '#0E1621', light: '#FFFFFF' } }).then(setSrc).catch(() => setSrc(''))
  }, [code, taille])
  return src ? <img src={src} width={taille} height={taille} alt={`QR code de la commande ${code}`} className="rounded-xl bg-white p-1.5 shadow-verre" /> : <span style={{ width: taille, height: taille }} className="block rounded-xl bg-pierre" />
}

/* Aperçu du message reçu par le client (SMS ou WhatsApp) avec son lien de suivi */
export function MessageLien({ commande: c, canal = 'whatsapp' }) {
  const wa = canal !== 'sms'
  return (
    <figure className={`rounded-2xl p-3 ${wa ? 'bg-[#E7DDD3]' : 'bg-[#EEF1F4]'}`} aria-label={`Message ${wa ? 'WhatsApp' : 'SMS'} reçu par le client`}>
      <figcaption className="mb-2 flex items-center gap-2 text-xs font-bold text-gris">
        {wa ? <IconeWhatsApp /> : <Icone nom="bulle" taille={16} />} {wa ? 'WhatsApp' : 'SMS'} · Jeemko Lab · maintenant
      </figcaption>
      <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-white p-3 text-[15px] leading-snug shadow-sm">
        <p>Bonjour {c.nom.split(' ')[0]}, votre commande Jeemko Lab est bien reçue ✅</p>
        <p className="mt-1.5">Suivez-la ici :</p>
        <a href={`#/${cheminSuivi(c.code)}`} className="mt-0.5 block break-all font-bold text-[#1F6FB2] underline">{lienCourt(c.code)}</a>
        {estRetrait(c) && <p className="mt-1.5">Pour la récupérer à l’atelier, montrez le QR code de votre reçu.</p>}
      </div>
    </figure>
  )
}

/* Bloc « Votre lien de suivi » : aperçu du message + envoi par WhatsApp ou SMS */
export function LienSuivi({ commande: c }) {
  const [canal, setCanal] = useState(c.canal || 'whatsapp')
  const texte = messageSuivi(c)
  return (
    <section className="carte overflow-hidden text-left" aria-labelledby="lien-suivi">
      <div className="flex items-start gap-3 p-5 pb-3">
        <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-citron"><Icone nom="telephone" taille={22} /></span>
        <div className="min-w-0">
          <h2 id="lien-suivi" className="font-sans text-lg font-extrabold leading-tight">Votre lien de suivi personnel</h2>
          <p className="text-sm text-gris">Envoyé au <b>+221 {telLisible(c.tel)}</b>. Ouvrez-le quand vous voulez : rien à retenir, ni compte ni code.</p>
        </div>
      </div>
      <div className="px-5">
        <div className="mb-3 inline-flex rounded-full bg-pierre p-1 text-sm font-bold" role="radiogroup" aria-label="Recevoir le lien par">
          {[['whatsapp', 'WhatsApp'], ['sms', 'SMS']].map(([v, t]) => (
            <button key={v} type="button" role="radio" aria-checked={canal === v} onClick={() => setCanal(v)} className={`rounded-full px-4 py-1.5 transition ${canal === v ? 'bg-white shadow-sm' : 'text-gris'}`}>{t}</button>
          ))}
        </div>
        <MessageLien commande={c} canal={canal} />
      </div>
      <div className="grid gap-2 p-5 sm:grid-cols-2">
        <a href={`#/${cheminSuivi(c.code)}`} className="btn-primaire">Suivre ma commande <Icone nom="fleche" taille={18} /></a>
        {canal === 'sms'
          ? <a href={lienSms(c.tel, texte)} className="btn-contour"><Icone nom="bulle" taille={18} /> Me le renvoyer par SMS</a>
          : <a href={`https://wa.me/221${telPropre(c.tel)}?text=${encodeURIComponent(texte)}`} target="_blank" rel="noreferrer" className="btn-contour"><IconeWhatsApp /> Me le renvoyer sur WhatsApp</a>}
      </div>
    </section>
  )
}

// Ce qui se passe ensuite : une phrase, selon l'état réel de la commande
const jourFr = (d) => d.toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
function suiteDe(c) {
  const retrait = estRetrait(c), reste = resteAPayer(c)
  if (estAnnulee(c)) return { titre: 'Commande annulée', texte: dejaRecu(c) ? 'L’atelier vous contacte au sujet de l’acompte déjà versé.' : 'Rien ne vous sera demandé pour cette commande.' }
  if (etatPaiement(c) === 'impaye') return { titre: 'Votre acompte est attendu', texte: 'La fabrication démarre dès que l’atelier l’a reçu.' }
  if (c.statut < EN_FABRICATION && !acompteRecu(c)) return { titre: 'L’atelier vérifie votre acompte', texte: 'Dès qu’il est confirmé, votre commande est validée et le délai de fabrication commence.' }
  if (c.statut === 0) return { titre: 'L’atelier vérifie votre commande', texte: 'Texte, couleur et fichier sont relus avant l’impression. Nous vous écrivons si un détail manque.' }
  if (c.statut === 1) return { titre: 'Votre objet attend son tour', texte: 'Tout est validé. Il passe sur l’imprimante dès qu’elle est libre.' }
  if (c.statut === 2) return { titre: 'Votre objet s’imprime', texte: 'Couche après couche, 0,2 mm à la fois.' }
  if (c.statut === 3) return { titre: 'Dernier contrôle', texte: 'Solidité, finitions et lisibilité du texte sont vérifiées.' }
  if (c.statut === PRETE) return retrait
    ? { titre: 'Venez la chercher', texte: 'À l’atelier de Yeumbeul, montrez votre QR code et réglez le solde.' }
    : c.enLivraison ? { titre: 'Le livreur est en route', texte: 'Il vous appelle avant de passer. Montrez votre QR code et réglez le solde.' } : { titre: 'Prête à partir', texte: 'Nous la confions au livreur. Il vous appelle avant de passer.' }
  if (reste > 0) return { titre: 'Il reste le solde à régler', texte: 'Votre objet est remis. La commande sera terminée après le solde.' }
  return { titre: 'Terminée, merci !', texte: 'Votre avis aide d’autres clients à choisir.' }
}

/* Acompte à payer depuis le suivi : après un devis accepté ou un paiement qui n'a pas abouti */
function PayerAcompte({ c }) {
  const { setCommandes, signaler } = useApp()
  const moyens = Object.keys(MOYENS).filter((id) => PAIEMENT[id])
  const [mode, setMode] = useState(moyens[0])
  const [attente, setAttente] = useState(false)
  const [encours, setEncours] = useState(false)
  const confirmer = () => {
    setEncours(true)
    setTimeout(() => {
      setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, etatPaiement: 'a-verifier', paiement: MOYENS[mode].nom, journal: [...(x.journal || []), { date: new Date().toISOString(), par: 'client', quoi: `Acompte de ${fcfa(c.acompte)} envoyé par ${MOYENS[mode].nom}` }] } : x)))
      signaler({ pour: 'atelier', type: 'paiement', titre: 'Acompte à vérifier', texte: `${fcfa(c.acompte)} via ${MOYENS[mode].nom} · ${c.code}`, lien: `admin/commandes?code=${c.code}` })
    }, 1200)
  }
  if (attente) return <div className="mt-4"><AttentePaiement mode={mode} acompte={c.acompte} tel={c.tel} encours={encours} confirmer={confirmer} changer={() => setAttente(false)} /></div>
  return (
    <section className="mt-4 rounded-2xl border-2 border-ambre bg-citron/60 p-4" aria-labelledby="payer-acompte">
      <h2 id="payer-acompte" className="font-sans text-lg font-extrabold">{`Acompte à payer : ${fcfa(c.acompte)}`}</h2>
      <p className="text-sm text-gris">{`Total ${fcfa(c.total)}, solde de ${fcfa(c.total - c.acompte)} ${estRetrait(c) ? 'au retrait' : 'à la livraison'}.`}</p>
      <div role="radiogroup" aria-label="Payer l’acompte avec" className="mt-3 grid gap-2 sm:grid-cols-2">
        {moyens.map((id) => (
          <label key={id} className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border-2 bg-white px-3 ${mode === id ? 'border-encre' : 'border-[#E1E7ED]'}`}>
            <input type="radio" name="moyen" checked={mode === id} onChange={() => setMode(id)} className="h-5 w-5 accent-encre" /><LogoPaiement id={id} taille="h-9 w-9" /><b>{MOYENS[id].nom}</b>
          </label>
        ))}
      </div>
      <button type="button" disabled={!moyens.length} onClick={() => setAttente(true)} className="btn-primaire mt-3 w-full text-base">Payer l’acompte</button>
    </section>
  )
}

/* Page ouverte par le lien personnel (#/s/<jeton>) */
export function SuiviPerso() {
  const { route, commandes, aller, retenirTel, setCommandes, signaler, notifier } = useApp()
  const c = commandes.find((x) => jetonSuivi(x.code) === route.id)
  const [demande, setDemande] = useState(false)
  useEffect(() => { if (c) retenirTel(c.tel) }, [c?.code]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) return (
    <Conteneur className="max-w-xl py-12 text-center">
      <h1 className="text-3xl font-extrabold">Ce lien de suivi n’est plus valide</h1>
      <p className="mt-2 text-gris">Vérifiez le message reçu par SMS ou WhatsApp, ou retrouvez votre commande avec votre numéro.</p>
      <a href="#/suivi" className="btn-primaire mt-6">Retrouver ma commande</a>
    </Conteneur>
  )
  const retrait = estRetrait(c), suite = suiteDe(c), prevue = datePrevue(c), tard = enRetard(c), annulee = estAnnulee(c)
  const premier = PRODUITS.find((p) => c.lignes[0]?.nom.startsWith(p.nom))
  const peutDemander = !annulee && c.statut < EN_FABRICATION && !c.demandeAnnulation
  const demander = () => {
    const date = new Date().toISOString()
    setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, demandeAnnulation: date, nonLu: true, journal: [...(x.journal || []), { date, par: 'client', quoi: 'Annulation demandée' }] } : x)))
    signaler({ pour: 'atelier', type: 'commande', titre: 'Annulation demandée', texte: `${c.code} · ${c.nom}`, lien: `admin/commandes?code=${c.code}` })
    setDemande(false); notifier('Demande envoyée à l’atelier')
  }
  return (
    <Conteneur className="max-w-4xl py-8">
      <TitrePage surtitre={`Commande ${c.code}`} titre={`Bonjour ${c.nom.split(' ')[0]} !`}>Voici où en est votre commande. Gardez ce lien : il se met à jour tout seul.</TitrePage>
      <section className="carte overflow-hidden" aria-live="polite">
        <div className="grid items-center gap-1 bg-[#EEF2F6] p-5 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-6 md:p-7 dark:bg-[#1B2838]">
          <DessinCommande c={c} className="mx-auto h-40 text-gris sm:h-48" />
          <div>
            <p className="flex items-center gap-2 text-sm font-extrabold">{annulee && <Icone nom="croix" taille={18} className="text-alerte" />}{estTerminee(c) && <Icone nom="ok" taille={18} className="text-valide" />}<span>{libelleClient(c)}</span></p>
            <h2 className="mt-1 text-[28px] font-extrabold leading-[1.1] md:text-4xl">{suite.titre}</h2>
            <p className="mt-2 text-[16px] text-gris">{suite.texte}</p>
            {annulee && c.annulee.motif && <p className="mt-2 text-sm"><span className="text-gris">Motif :</span> <b>{c.annulee.motif}</b></p>}
            {!annulee && c.statut < PRETE && prevue && (tard
              ? <p className="mt-3 flex items-start gap-2 rounded-xl bg-white p-3 text-[15px] font-bold"><Icone nom="horloge" taille={20} className="mt-0.5 flex-none text-alerte" /><span>Nous avons du retard. L’atelier vous confirme une nouvelle date très vite.</span></p>
              : <p className="mt-3 flex items-center gap-2 text-[15px] font-bold"><Icone nom="horloge" taille={20} className="flex-none" /><span>{`Prête au plus tard ${jourFr(prevue)}`}</span></p>)}
          </div>
        </div>
        <div className="p-5 md:p-7">
          <FilSuivi c={c} />
          {!annulee && etatPaiement(c) === 'impaye' && <PayerAcompte key={c.code} c={c} />}
          <div className="mt-6 flex flex-wrap gap-2">
            {c.statut === LIVREE && premier && !annulee && <a href={`#/produit/${premier.id}?avis=1`} className="btn-primaire text-sm"><Icone nom="etoile" taille={18} /> Donner mon avis</a>}
            <a href={lienWhatsApp(`Bonjour, une question sur ma commande ${c.code}`)} target="_blank" rel="noreferrer" className="btn-contour text-sm"><IconeWhatsApp /> Contacter l’atelier</a>
            <button type="button" onClick={() => aller('catalogue')} className="btn-contour text-sm">Continuer mes achats</button>
          </div>
        </div>
      </section>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <section className="carte p-5" aria-labelledby="montants">
          <h2 id="montants" className="font-sans text-lg font-extrabold">Votre commande</h2>
          <ul className="mt-2 space-y-1.5 text-[15px]">{c.lignes.map((l, i) => <li key={i} className="flex justify-between gap-3"><span>{l.qte} × {l.nom} <span className="text-gris">({l.couleur})</span></span><b className="whitespace-nowrap">{fcfa(l.prix * l.qte)}</b></li>)}</ul>
          <Montants c={c} />
          <BoutonRecu commande={c} texte="Télécharger mon reçu" className="btn-contour mt-4 w-full text-sm" />
        </section>
        {annulee ? null : (
          <section className="carte flex flex-col items-center gap-3 p-5 text-center" aria-labelledby="qr-retrait">
            <QrSuivi code={c.code} taille={150} />
            <h2 id="qr-retrait" className="font-sans text-lg font-extrabold">{retrait ? 'Votre QR code de retrait' : 'Votre QR code de livraison'}</h2>
            <p className="text-sm text-gris">{retrait ? 'À l’atelier, montrez ce QR code (ou votre reçu) : nous le scannons et vous remettons votre commande.' : 'Montrez ce QR code au livreur : il confirme que c’est bien votre commande.'}</p>
          </section>
        )}
      </div>
      <div className="mt-5"><FilCommentaires c={c} auteur="client" /></div>
      {c.demandeAnnulation && !annulee && <p role="status" className="mt-5 rounded-xl bg-citron p-4 text-sm font-semibold">Votre demande d’annulation est envoyée. L’atelier vous répond ici ou sur WhatsApp.</p>}
      {peutDemander && (demande
        ? <div className="carte mt-5 p-5"><h2 className="font-sans text-lg font-extrabold">Demander l’annulation ?</h2><p className="mt-1 text-[15px] text-gris">{dejaRecu(c) ? 'La fabrication n’a pas commencé. L’atelier vous répond et voit avec vous pour l’acompte.' : 'La fabrication n’a pas commencé. L’atelier vous confirme l’annulation.'}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={demander} className="btn-noir">Envoyer la demande</button><button type="button" onClick={() => setDemande(false)} className="btn-contour">Garder ma commande</button></div></div>
        : <button type="button" onClick={() => setDemande(true)} className="mt-4 min-h-[44px] text-sm font-bold text-gris underline underline-offset-4">Demander l’annulation</button>)}
    </Conteneur>
  )
}

/* Total, déjà reçu, reste : mêmes lignes et mêmes mots partout côté client */
export function Montants({ c }) {
  const sous = c.lignes.reduce((s, l) => s + l.prix * l.qte, 0), frais = Math.max(0, c.total - sous), retrait = estRetrait(c), etat = etatPaiement(c)
  const lignes = [
    [retrait ? 'Retrait à l’atelier' : c.zone === 'À préciser' ? 'Livraison' : `Livraison · ${c.zone.split(' (')[0]}`, frais ? fcfa(frais) : c.zone === 'À préciser' ? 'À préciser' : 'Gratuit'],
    ['Total', fcfa(c.total), 'font-extrabold'],
    ...(etat === 'rembourse' ? [['Commande', 'Remboursée']] : [
      [etat === 'paye' ? 'Déjà payé' : etat === 'a-verifier' ? 'Acompte envoyé' : 'Acompte payé', dejaRecu(c) ? fcfa(dejaRecu(c)) : etat === 'impaye' ? 'Pas encore payé' : `${fcfa(c.acompte)}, en vérification`],
      ...(c.annulee ? [] : [etat === 'a-verifier' ? ['Reste après vérification', fcfa(c.total - c.acompte), 'text-lg font-extrabold'] : ['Reste à payer', fcfa(resteAPayer(c)), 'text-lg font-extrabold']]),
    ]),
  ]
  return <dl className="mt-3 space-y-1.5 border-t border-pierre pt-3 text-[15px]">{lignes.map(([t, v, x = 'font-bold']) => <div key={t} className="flex items-baseline justify-between gap-3"><dt className={x.includes('extrabold') ? 'font-bold' : 'text-gris'}>{t}</dt><dd className={`text-right ${x}`}>{v}</dd></div>)}</dl>
}

/* Messages entre le client et l'atelier, attachés à la commande (visibles des deux côtés) */
export function FilCommentaires({ c, auteur }) {
  const { setCommandes, signaler, notifier } = useApp()
  const [t, setT] = useState('')
  const liste = c.commentaires || []
  const envoyer = (e) => {
    e.preventDefault()
    const texte = t.trim(); if (!texte) return
    const m = { auteur, texte, date: new Date().toISOString() }
    setCommandes((l) => l.map((x) => (x.code === c.code ? { ...x, commentaires: [...(x.commentaires || []), m], ...(auteur === 'client' ? { nonLu: true } : { nonLu: false }) } : x)))
    signaler(auteur === 'client'
      ? { pour: 'atelier', type: 'commande', titre: 'Nouveau message client', texte: `${c.code} · ${c.nom.split(' ')[0]} : ${texte.slice(0, 60)}`, lien: `admin/commandes?code=${c.code}` }
      : { pour: 'client', tel: c.tel, type: 'info', titre: 'Réponse de l’atelier', texte: `${c.code} : ${texte.slice(0, 60)}`, code: c.code })
    setT(''); notifier(auteur === 'client' ? 'Message envoyé à l’atelier' : 'Réponse envoyée au client')
  }
  return (
    <section className="carte p-5" aria-label="Messages">
      <h2 className="font-sans text-lg font-extrabold">{auteur === 'client' ? 'Une remarque sur votre commande ?' : 'Messages du client'}</h2>
      {liste.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {liste.map((m, i) => (
            <li key={i} className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] ${m.auteur === auteur ? 'ml-auto bg-ambre/30' : 'bg-pierre/60'}`}>
              <p>{m.texte}</p>
              <p className="mt-0.5 text-xs text-gris">{m.auteur === 'client' ? (auteur === 'client' ? 'Vous' : c.nom.split(' ')[0]) : 'Atelier'} · {new Date(m.date).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-sm text-gris">{auteur === 'client' ? 'Écrivez à l’atelier : il voit votre message avec la commande.' : 'Aucun message pour cette commande.'}</p>}
      <form onSubmit={envoyer} className="mt-3 flex gap-2">
        <label htmlFor={`msg-${c.code}`} className="sr-only">Votre message</label>
        <input id={`msg-${c.code}`} value={t} onChange={(e) => setT(e.target.value)} placeholder={auteur === 'client' ? 'Ex. Pouvez-vous livrer après 18 h ?' : 'Répondre au client'} className="champ min-w-0 flex-1" />
        <button type="submit" disabled={!t.trim()} className="btn-noir flex-none !px-4">Envoyer</button>
      </form>
    </section>
  )
}

/* L'état de la commande, avec les mêmes mots partout côté client */
export const EtatClient = ({ c }) => <Pastille ton={estTerminee(c) ? 'vert' : estAnnulee(c) ? 'clair' : 'ambre'}>{estTerminee(c) && <Icone nom="ok" taille={13} />}<span>{libelleClient(c)}</span></Pastille>

/* « Suivre ma commande » sans le lien : le numéro de téléphone suffit, le lien est renvoyé */
export function Suivi() {
  const { route, commandes, devis, aller, utilisateur, mesTels, retenirTel } = useApp()
  const [tel, setTel] = useState('')
  const [liste, setListe] = useState(null)
  const [err, setErr] = useState('')
  // Anciens liens (#/suivi/JKL-1047) et notifications : ils mènent au suivi personnel
  useEffect(() => {
    if (route.id && commandes.some((x) => x.code === route.id.toUpperCase())) aller(cheminSuivi(route.id.toUpperCase()))
  }, [route.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const telsAppareil = [...new Set([...(utilisateur ? [utilisateur.tel] : []), ...(mesTels || [])])]
  const surCetAppareil = commandes.filter((x) => telsAppareil.includes(telPropre(x.tel)))
  const mesDevis = devis.filter((x) => telsAppareil.includes(telPropre(x.tel)))
  const chercher = (e) => {
    e.preventDefault()
    const n = telPropre(tel)
    if (!/^(7[05678])\d{7}$/.test(n)) { setListe(null); setErr('Indiquez le numéro utilisé pour la commande, par exemple 77 123 45 67.'); return }
    const trouvees = commandes.filter((x) => telPropre(x.tel) === n)
    if (!trouvees.length && !devis.some((x) => telPropre(x.tel) === n)) { setListe(null); setErr('Aucune commande avec ce numéro. Vérifiez le numéro ou écrivez-nous.'); return }
    setErr(''); retenirTel(n); setListe({ tel: n, items: trouvees })
  }
  const listeCommandes = (items, titre) => (
    <section className="carte mt-4 p-4 md:p-5" aria-label={titre}>
      <h2 className="mb-3 font-sans text-base font-extrabold">{titre}</h2>
      <ul className="grid gap-2">{items.map((x) => (
        <li key={x.code}>
          <a href={`#/${cheminSuivi(x.code)}`} className="flex w-full items-center gap-3 rounded-2xl border border-pierre bg-white/80 p-3 text-left transition hover:bg-white">
            <DessinCommande c={x} className="h-12 w-12 flex-none text-gris" />
            <span className="min-w-0 flex-1"><b className="block truncate">{x.lignes[0]?.nom}{x.lignes.length > 1 ? ` + ${x.lignes.length - 1}` : ''}</b><span className="text-sm text-gris">{new Date(x.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} · {fcfa(x.total)}</span></span>
            <EtatClient c={x} />
          </a>
        </li>))}
      </ul>
    </section>
  )
  return (
    <Conteneur className="max-w-3xl py-8">
      <TitrePage surtitre="Sans compte, sans code" titre="Suivre ma commande">Après votre commande, vous avez reçu un lien de suivi par SMS ou WhatsApp : ouvrez-le. Lien perdu ? Votre numéro suffit.</TitrePage>
      {surCetAppareil.length > 0 && listeCommandes(surCetAppareil, 'Vos commandes sur ce téléphone')}
      {mesDevis.length > 0 && (
        <section className="carte mt-4 p-4 md:p-5" aria-label="Vos demandes et devis">
          <h2 className="mb-3 font-sans text-base font-extrabold">Vos demandes et devis</h2>
          <ul className="grid gap-2">{mesDevis.map((d) => (
            <li key={d.code}><a href={`#/${cheminDevis(d.code)}`} className="flex w-full items-center gap-3 rounded-2xl border border-pierre bg-white/80 p-3 transition hover:bg-white">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-citron"><Icone nom="fichier" taille={22} /></span>
              <span className="min-w-0 flex-1"><b className="block truncate">{objetDevis(d)}</b><span className="text-sm text-gris">{d.prix && etapeDevis(d) >= 3 ? fcfa(d.prix) : 'Prix en préparation'}</span></span>
              <Pastille ton={etapeDevis(d) === 3 && !devisRefuse(d) ? 'ambre' : 'clair'}>{devisRefuse(d) ? 'Sans suite' : etapeDevis(d) === 3 ? 'À vous de répondre' : ETAPES_DEVIS[etapeDevis(d)]}</Pastille>
            </a></li>))}
          </ul>
        </section>
      )}
      <form onSubmit={chercher} noValidate className="carte mt-4 p-5">
        <label htmlFor="tel-suivi" className="etiquette">Numéro utilisé pour la commande</label>
        <div className="flex gap-2">
          <span className="grid h-[46px] flex-none place-items-center rounded-xl border border-[#C3CFDA] bg-pierre px-3 font-bold">+221</span>
          <input id="tel-suivi" type="tel" inputMode="numeric" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="77 123 45 67" className="champ min-w-0 flex-1" />
        </div>
        <button type="submit" className="btn-primaire mt-3 w-full">Renvoyer mon lien de suivi</button>
        <p className="mt-3 text-sm text-gris">Nous renvoyons le lien au numéro de la commande, par SMS ou WhatsApp. Personne d’autre ne peut voir votre commande.</p>
      </form>
      {err && <p role="alert" className="mt-4 rounded-xl border border-alerte bg-[#FBEBEB] p-3 font-semibold text-alerte">{err} <a href={lienWhatsApp('Je ne retrouve pas ma commande')} className="underline" target="_blank" rel="noreferrer">Aide WhatsApp</a></p>}
      {liste && (
        <>
          <p role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-valide bg-[#E9F6EE] p-3 font-semibold"><Icone nom="ok" taille={18} className="text-valide" /> Lien renvoyé au +221 {telLisible(liste.tel)}.</p>
          {liste.items.length > 0 && listeCommandes(liste.items, 'Démo : ouvrir le lien reçu')}
        </>
      )}
      {!liste && <p className="mt-6 text-sm text-gris">Pour la démo : saisissez le <b>77 458 12 90</b> (commande en fabrication) ou le <b>77 111 22 33</b> (commande terminée et devis à accepter).</p>}
    </Conteneur>
  )
}
