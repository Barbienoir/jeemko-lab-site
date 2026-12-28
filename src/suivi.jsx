/* Suivi de commande par lien personnel.
   Après la commande, le client reçoit un lien (SMS ou WhatsApp) qui ouvre sa page de suivi :
   une barre de 3 étapes (reçue, en fabrication, prête), sans compte ni code à saisir.
   Son reçu porte un QR code qu'il montre à l'atelier (ou au livreur) pour récupérer sa commande. */
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useApp, telPropre } from './store.jsx'
import { PRODUITS, STATUTS, PRETE, LIVREE, dejaRecu, resteAPayer, etatPaiement, ETAPES_CLIENT, etapeClient, jetonSuivi, cheminSuivi, lienSuivi, fcfa } from './data.js'
import { telechargerRecu } from './recu.js'
import { SERVEUR } from './serveur.js'
import { Icone, TitrePage, Conteneur, Pastille, lienWhatsApp, IconeWhatsApp } from './ui.jsx'

export const telLisible = (t) => String(t).replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
export const estRetrait = (c) => /atelier/i.test(c.zone)
// Lien affiché dans le message : court et lisible (le vrai lien complet est dans le bouton)
export const lienCourt = (c) => `jeemkolab.sn/${cheminSuivi(c)}`
export const messageSuivi = (c) => `Bonjour ${c.nom.split(' ')[0]}, votre commande Jeemko Lab est bien reçue. Suivez-la ici : ${lienSuivi(c)}${estRetrait(c) ? '\nPour la récupérer à l’atelier, montrez le QR code de votre reçu.' : ''}`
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
export function QrSuivi({ commande, taille = 132 }) {
  const { code } = commande, lien = lienSuivi(commande)
  const [src, setSrc] = useState('')
  useEffect(() => {
    QRCode.toDataURL(lien, { margin: 1, width: taille * 2, color: { dark: '#0E1621', light: '#FFFFFF' } }).then(setSrc).catch(() => setSrc(''))
  }, [lien, taille])
  return src ? <img src={src} width={taille} height={taille} alt={`QR code de la commande ${code}`} className="rounded-xl bg-white p-1.5 shadow-verre" /> : <span style={{ width: taille, height: taille }} className="block rounded-xl bg-pierre" />
}

/* Barre de 3 étapes : reçue → en fabrication → prête */
export function BarreEtapes({ statut, retrait = false }) {
  const etape = etapeClient(statut)
  const termine = statut >= PRETE // prête ou remise : les 3 étapes sont faites
  return (
    <ol className="grid grid-cols-3" aria-label="Avancement de votre commande">
      {ETAPES_CLIENT.map((t, i) => {
        const fait = i < etape || termine, actuel = i === etape && !termine
        return (
          <li key={t} aria-current={actuel ? 'step' : undefined} className="relative flex flex-col items-center gap-2 text-center">
            {i > 0 && (
              <span className="absolute right-1/2 top-5 h-1.5 w-full -translate-y-1/2 overflow-hidden rounded-full bg-pierre" aria-hidden="true">
                <span className="block h-full rounded-full bg-valide transition-[width] duration-700 ease-out" style={{ width: i <= etape ? '100%' : '0%' }} />
              </span>
            )}
            <span className={`relative z-10 grid h-10 w-10 place-items-center rounded-full border-[3px] font-extrabold ${fait ? 'border-valide bg-valide text-white' : actuel ? 'border-encre bg-ambre text-encre shadow-lueur' : 'border-pierre bg-white text-gris'}`}>
              {fait ? <Icone nom="ok" taille={20} /> : <Icone nom={['recu', 'cube', retrait ? 'maison' : 'camion'][i]} taille={18} />}
            </span>
            <span className={`text-sm font-extrabold leading-tight md:text-base ${!fait && !actuel ? 'text-gris' : ''}`}>{i === 2 && retrait ? 'Prête à retirer' : t}</span>
            {actuel && <Pastille ton="ambre">En cours</Pastille>}
          </li>
        )
      })}
    </ol>
  )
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
        <a href={`#/${cheminSuivi(c)}`} className="mt-0.5 block break-all font-bold text-[#1F6FB2] underline">{lienCourt(c)}</a>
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
        <a href={`#/${cheminSuivi(c)}`} className="btn-primaire">Suivre ma commande <Icone nom="fleche" taille={18} /></a>
        {canal === 'sms'
          ? <a href={lienSms(c.tel, texte)} className="btn-contour"><Icone nom="bulle" taille={18} /> Me le renvoyer par SMS</a>
          : <a href={`https://wa.me/221${telPropre(c.tel)}?text=${encodeURIComponent(texte)}`} target="_blank" rel="noreferrer" className="btn-contour"><IconeWhatsApp /> Me le renvoyer sur WhatsApp</a>}
      </div>
    </section>
  )
}

// Ce qui se passe ensuite, selon le statut atelier (0 à 5) : le client sait toujours quelle est la suite
const suiteDe = (c) => {
  const retrait = estRetrait(c)
  return [
    { titre: 'L’atelier vérifie votre commande', texte: 'Sous 2 h ouvrées, nous contrôlons votre personnalisation et vous écrivons si besoin.', quand: 'Aujourd’hui' },
    { titre: 'Lancement de l’impression', texte: 'Votre objet passe sur l’imprimante 3D dans les 24 h, couche par couche.', quand: 'Sous 24 h' },
    { titre: 'Impression en cours', texte: 'Nous vérifions ensuite les finitions et vous prévenons dès que c’est prêt.', quand: 'Sous 24 à 48 h' },
    { titre: 'Contrôle qualité', texte: 'Nous vérifions la solidité, les finitions et la lisibilité avant de vous prévenir.', quand: 'Bientôt prête' },
    retrait
      ? { titre: 'Prête : venez la chercher', texte: 'À l’atelier de Yeumbeul, montrez le QR code de votre reçu. Nous le scannons et vous remettons votre commande. Solde en espèces, Wave ou Orange Money.', quand: 'Dès maintenant' }
      : { titre: 'Prête : le livreur arrive', texte: 'Le livreur vous appelle avant de passer. Montrez-lui le QR code de votre reçu et réglez le solde (Wave, Orange Money ou espèces).', quand: 'Sous 24 h' },
    { titre: retrait ? 'Récupérée, merci !' : 'Livrée, merci !', texte: 'Votre avis aide d’autres clients à choisir. Vous pouvez aussi recommander le même objet.', quand: 'Terminé' },
  ][c.statut]
}

/* Page ouverte par le lien personnel (#/s/<jeton>) */
export function SuiviPerso() {
  const { route, commandes, aller, retenirTel, serveurEtat } = useApp()
  const c = commandes.find((x) => jetonSuivi(x) === route.id)
  useEffect(() => { if (c) retenirTel(c.tel) }, [c?.code]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!c && SERVEUR && serveurEtat.lien !== 'lu') return (
    <Conteneur className="max-w-xl py-12 text-center">
      {serveurEtat.lien === 'erreur' ? (
        <>
          <h1 className="text-3xl font-extrabold">Connexion impossible</h1>
          <p className="mt-2 text-gris">Vérifiez votre connexion internet, puis réessayez.</p>
          <button type="button" onClick={serveurEtat.rafraichir} className="btn-primaire mt-6">Réessayer</button>
        </>
      ) : <p role="status" className="text-lg font-bold">Recherche de votre commande…</p>}
    </Conteneur>
  )
  if (!c) return (
    <Conteneur className="max-w-xl py-12 text-center">
      <h1 className="text-3xl font-extrabold">Ce lien de suivi n’est plus valide</h1>
      <p className="mt-2 text-gris">{SERVEUR ? 'Vérifiez le message reçu par SMS ou WhatsApp, ou écrivez à l’atelier.' : 'Vérifiez le message reçu par SMS ou WhatsApp, ou retrouvez votre commande avec votre numéro.'}</p>
      <a href="#/suivi" className="btn-primaire mt-6">Retrouver ma commande</a>
    </Conteneur>
  )
  const retrait = estRetrait(c)
  const suite = suiteDe(c)
  const premier = PRODUITS.find((p) => c.lignes[0]?.nom.startsWith(p.nom))
  return (
    <Conteneur className="max-w-3xl py-8">
      <TitrePage surtitre={`Commande du ${new Date(c.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`} titre={`Bonjour ${c.nom.split(' ')[0]} !`}>Voici où en est votre commande. Gardez ce lien : il se met à jour tout seul.</TitrePage>
      <section className="carte p-5 md:p-7" aria-live="polite">
        <BarreEtapes statut={c.statut} retrait={retrait} />
        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-creme p-4">
          <span className={`grid h-10 w-10 flex-none place-items-center rounded-xl ${c.statut >= PRETE ? 'bg-valide text-white' : 'bg-ambre text-[#0E1621]'}`}><Icone nom={c.statut >= PRETE ? 'ok' : 'horloge'} taille={20} /></span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2"><b className="text-lg leading-tight">{suite.titre}</b><span className="text-xs font-bold uppercase tracking-wider text-gris">{suite.quand}</span></p>
            <p className="mt-1 text-[15px]">{suite.texte}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {c.statut === LIVREE && premier
            ? <a href={`#/produit/${premier.id}?avis=1`} className="btn-primaire !min-h-[44px] text-sm"><Icone nom="etoile" taille={18} /> Donner mon avis</a>
            : <a href={lienWhatsApp(`Bonjour, une question sur ma commande ${c.code}`)} target="_blank" rel="noreferrer" className="btn-primaire !min-h-[44px] text-sm"><IconeWhatsApp /> Contacter l’atelier</a>}
          <button type="button" onClick={() => aller('catalogue')} className="btn-contour !min-h-[44px] text-sm">Continuer mes achats</button>
        </div>
      </section>

      <div className="mt-5 grid gap-5 md:grid-cols-[1fr_300px]">
        <section className="carte flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:text-left md:flex-col md:text-center" aria-labelledby="qr-retrait">
          <QrSuivi commande={c} taille={150} />
          <div>
            <h2 id="qr-retrait" className="font-sans text-lg font-extrabold">{retrait ? 'Votre QR code de retrait' : 'Votre QR code de livraison'}</h2>
            <p className="mt-1 text-sm text-gris">{retrait ? 'À l’atelier, montrez ce QR code (ou votre reçu) : nous le scannons et vous remettons votre commande.' : 'Montrez ce QR code au livreur : il confirme que c’est bien votre commande.'} Rien à retenir.</p>
            <p className="mt-2 font-mono text-xs text-gris">Commande {c.code}</p>
          </div>
        </section>
        <aside className="carte h-fit space-y-2 p-5 text-sm">
          <h2 className="font-sans text-base font-extrabold">Votre commande</h2>
          {c.lignes.map((l, i) => (<p key={i}>{l.qte} × {l.nom} <span className="text-gris">({l.couleur})</span></p>))}
          <p className="border-t border-pierre pt-2">{retrait ? 'Retrait : atelier, Yeumbeul' : `Livraison : ${c.zone.split(' (')[0]}`}</p>
          {etatPaiement(c) === 'rembourse' ? <p><b>Commande remboursée</b></p> : <>
            <p><span>{etatPaiement(c) === 'paye' ? 'Déjà payé :' : 'Acompte payé :'}</span> <b>{dejaRecu(c) ? fcfa(dejaRecu(c)) : 'en attente de vérification'}</b></p>
            <p><span>Reste à payer :</span> <b>{fcfa(resteAPayer(c))}</b></p>
          </>}
          <div className="border-t border-pierre pt-3"><BoutonRecu commande={c} texte="Télécharger mon reçu" className="btn-contour w-full !min-h-[44px] text-sm" /></div>
        </aside>
      </div>
      <div className="mt-5"><FilCommentaires c={c} auteur="client" /></div>
    </Conteneur>
  )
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

/* « Suivre ma commande » sans le lien : le numéro de téléphone suffit, le lien est renvoyé */
export function Suivi() {
  const { route, commandes, aller, utilisateur, mesTels, retenirTel } = useApp()
  const [tel, setTel] = useState('')
  const [liste, setListe] = useState(null)
  const [err, setErr] = useState('')
  // Anciens liens (#/suivi/JKL-1047) et notifications : ils mènent au suivi personnel
  useEffect(() => {
    const c = route.id && commandes.find((x) => x.code === route.id.toUpperCase())
    if (c) aller(cheminSuivi(c))
  }, [route.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const telsAppareil = [...new Set([...(utilisateur ? [utilisateur.tel] : []), ...(mesTels || [])])]
  const surCetAppareil = commandes.filter((x) => telsAppareil.includes(telPropre(x.tel)))
  const chercher = (e) => {
    e.preventDefault()
    const n = telPropre(tel)
    if (!/^(7[05678])\d{7}$/.test(n)) { setListe(null); setErr('Indiquez le numéro utilisé pour la commande, par exemple 77 123 45 67.'); return }
    const trouvees = commandes.filter((x) => telPropre(x.tel) === n)
    if (!trouvees.length) { setListe(null); setErr('Aucune commande avec ce numéro. Vérifiez le numéro ou écrivez-nous.'); return }
    setErr(''); retenirTel(n); setListe({ tel: n, items: trouvees })
  }
  const listeCommandes = (items, titre) => (
    <section className="carte mt-4 p-4 md:p-5" aria-label={titre}>
      <h2 className="mb-3 font-sans text-base font-extrabold">{titre}</h2>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">{items.map((x) => (
        <li key={x.code}>
          <a href={`#/${cheminSuivi(x)}`} className="flex w-full items-center gap-3 rounded-2xl border border-pierre bg-white/80 p-3 text-left transition hover:bg-white">
            <span className={`grid h-10 w-10 flex-none place-items-center rounded-xl ${x.statut === LIVREE ? 'bg-valide text-white' : 'bg-ambre text-[#0E1621]'}`}><Icone nom={x.statut === LIVREE ? 'ok' : 'cube'} taille={20} /></span>
            <span className="min-w-0 flex-1"><b className="block truncate">{x.lignes[0]?.nom}{x.lignes.length > 1 ? ` + ${x.lignes.length - 1}` : ''}</b><span className="text-sm text-gris">{new Date(x.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} · {fcfa(x.total)}</span></span>
            <Pastille ton={x.statut >= PRETE ? 'vert' : 'ambre'}>{x.statut === LIVREE ? STATUTS[LIVREE] : ETAPES_CLIENT[etapeClient(x.statut)]}</Pastille>
          </a>
        </li>))}
      </ul>
    </section>
  )
  return (
    <Conteneur className="max-w-3xl py-8">
      <TitrePage surtitre="Sans compte, sans code" titre="Suivre ma commande">Après votre commande, vous avez reçu un lien de suivi par SMS ou WhatsApp : ouvrez-le. <span>{SERVEUR ? 'Lien perdu ? L’atelier vous le renvoie.' : 'Lien perdu ? Votre numéro suffit.'}</span></TitrePage>
      {surCetAppareil.length > 0 && listeCommandes(surCetAppareil, 'Vos commandes sur ce téléphone')}
      {/* Avec le serveur, pas de recherche par numéro : n'importe qui pourrait lire l'adresse d'un client */}
      {SERVEUR ? (
        <section className="carte mt-4 p-5" aria-labelledby="lien-perdu">
          <h2 id="lien-perdu" className="font-sans text-lg font-extrabold">Lien perdu ?</h2>
          <p className="mt-1 text-gris">Écrivez à l’atelier depuis le numéro utilisé pour la commande : nous vous renvoyons votre lien. Personne d’autre ne peut voir votre commande.</p>
          <a href={lienWhatsApp('Bonjour, j’ai perdu le lien de suivi de ma commande. Pouvez-vous me le renvoyer ?')} target="_blank" rel="noreferrer" className="btn-primaire mt-4 w-full"><IconeWhatsApp /> Demander mon lien</a>
        </section>
      ) : <form onSubmit={chercher} noValidate className="carte mt-4 p-5">
        <label htmlFor="tel-suivi" className="etiquette">Numéro utilisé pour la commande</label>
        <div className="flex gap-2">
          <span className="grid h-[46px] flex-none place-items-center rounded-xl border border-[#C3CFDA] bg-pierre px-3 font-bold">+221</span>
          <input id="tel-suivi" type="tel" inputMode="numeric" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="77 123 45 67" className="champ min-w-0 flex-1" />
        </div>
        <button type="submit" className="btn-primaire mt-3 w-full">Renvoyer mon lien de suivi</button>
        <p className="mt-3 text-sm text-gris">Nous renvoyons le lien au numéro de la commande, par SMS ou WhatsApp. Personne d’autre ne peut voir votre commande.</p>
      </form>}
      {err && <p role="alert" className="mt-4 rounded-xl border border-alerte bg-[#FBEBEB] p-3 font-semibold text-alerte">{err} <a href={lienWhatsApp('Je ne retrouve pas ma commande')} className="underline" target="_blank" rel="noreferrer">Aide WhatsApp</a></p>}
      {liste && (
        <>
          <p role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-valide bg-[#E9F6EE] p-3 font-semibold"><Icone nom="ok" taille={18} className="text-valide" /> Lien renvoyé au +221 {telLisible(liste.tel)}.</p>
          {listeCommandes(liste.items, 'Démo : ouvrir le lien reçu')}
        </>
      )}
      {!SERVEUR && !liste && <p className="mt-6 text-sm text-gris">Pour la démo : saisissez le <b>77 458 12 90</b> (commande en fabrication) ou le <b>77 111 22 33</b> (commande livrée).</p>}
    </Conteneur>
  )
}
