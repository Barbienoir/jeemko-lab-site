/* État des commandes quand le serveur est branché (src/serveur.js).
   - Site public : l'appareil garde seulement les commandes du client (avec leur lien secret) et les remet à jour.
   - Espace atelier : toutes les commandes, gardées en mémoire, relues toutes les 30 secondes. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { SERVEUR, passerCommande, suivreCommandes, ecrireMessage, sessionAtelier, deconnecterAtelier, lireCommandes, modifierCommande, supprimerCommande } from './serveur.js'
import { STATUTS_DETAIL, STATUTS, LIVREE, fcfa } from './data.js'

const PAGES_SUIVI = ['s', 'suivi', 'profil', 'detail', 'confirmation']
const VUES = 'jeemko.atelierVues'
const nbMessages = (c, auteur) => (c.commentaires || []).filter((m) => m.auteur === auteur).length
const sansApercu = (c) => ({ ...c, lignes: c.lignes.map(({ apercu, ...l }) => l) }) // eslint-disable-line no-unused-vars

// Relit tout de suite, puis à intervalle régulier et au retour sur l'onglet
function useRelecture(actif, fn, delai) {
  useEffect(() => {
    if (!actif) return
    fn()
    const relire = () => { if (!document.hidden) fn() }
    const t = setInterval(relire, delai)
    document.addEventListener('visibilitychange', relire)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', relire) }
  }, [actif, fn, delai])
}

// Ce qui a changé entre deux versions d'une commande : champs modifiés et nouveau message
function difference(avant, apres) {
  const champs = Object.fromEntries(Object.entries(apres).filter(([k, v]) => k !== 'commentaires' && JSON.stringify(v) !== JSON.stringify(avant[k])))
  const n = (avant.commentaires || []).length
  return { champs, message: (apres.commentaires || [])[n]?.texte }
}

export function useCommandesServeur({ route, mesCommandes, setMesCommandes, ajouterAlertes, notifier }) {
  const admin = route.page === 'admin'
  const [atelier, poserAtelier] = useState(null) // null : session pas encore vérifiée
  const [toutes, setToutes] = useState(null) // Map code → { maj, commande }, null avant la première lecture
  const [erreur, setErreur] = useState(false)
  const [lien, setLien] = useState({}) // recherche de la commande du lien ouvert : { jeton, etat: 'lu' | 'erreur' }
  const carte = useRef(null), miennes = useRef(mesCommandes), file = useRef(Promise.resolve()), lecture = useRef(null)
  useEffect(() => { miennes.current = mesCommandes }, [mesCommandes])
  const poser = useCallback((m) => { carte.current = m; setToutes(m) }, [])

  /* ---------- Atelier ---------- */
  useEffect(() => {
    if (!SERVEUR || !admin || atelier !== null) return
    sessionAtelier().then(poserAtelier).catch(() => poserAtelier(false))
  }, [admin, atelier])
  const setAtelier = useCallback((v) => {
    poserAtelier(v)
    if (v) return
    poser(null); setErreur(false)
    deconnecterAtelier().catch(() => {})
  }, [poser])

  const annoncer = useCallback((liste) => {
    let vues = {}
    try { vues = JSON.parse(localStorage.getItem(VUES)) || {} } catch { /* rien */ }
    const alertes = []
    for (const c of liste) {
      const base = { pour: 'atelier', type: 'commande', lien: `admin/commandes?code=${c.code}` }, n = nbMessages(c, 'client')
      if (vues[c.code] === undefined && c.statut === 0) alertes.push({ ...base, date: c.date, titre: c.lignes.some((l) => /^Fichier /.test(l.nom)) ? 'Fichier client à vérifier' : 'Nouvelle commande', texte: `${c.code} · ${c.nom} · ${fcfa(c.total)}` })
      if (n > (vues[c.code] || 0)) { const m = c.commentaires.filter((x) => x.auteur === 'client').at(-1); alertes.push({ ...base, date: m.date, titre: 'Nouveau message client', texte: `${c.code} · ${c.nom.split(' ')[0]} : ${m.texte.slice(0, 60)}` }) }
    }
    try { localStorage.setItem(VUES, JSON.stringify(Object.fromEntries(liste.map((c) => [c.code, nbMessages(c, 'client')])))) } catch { /* rien */ }
    if (alertes.length) ajouterAlertes(...alertes.sort((a, b) => (a.date < b.date ? 1 : -1)))
  }, [ajouterAlertes])

  const charger = useCallback(() => {
    // Une seule lecture à la fois
    lecture.current ??= (async () => {
      const avant = carte.current || new Map()
      try {
        const lues = await lireCommandes(avant)
        const actuelle = carte.current || new Map()
        // Une modification faite pendant la lecture garde la priorité
        const touchee = (code) => actuelle.get(code) !== avant.get(code)
        const suite = new Map([...lues].filter(([code]) => !touchee(code) || actuelle.has(code)).map(([code, x]) => [code, touchee(code) ? actuelle.get(code) : x]))
        const ajoutees = [...actuelle].filter(([code]) => touchee(code) && !suite.has(code))
        poser(new Map([...ajoutees, ...suite])); setErreur(false)
        annoncer([...carte.current.values()].map((x) => x.commande))
      } catch { setErreur(true) } finally { lecture.current = null }
    })()
    return lecture.current
  }, [poser, annoncer])
  useRelecture(SERVEUR && admin && atelier === true, charger, 30000)

  // Les écrans modifient la liste comme avant ; ici, chaque changement part au serveur
  const modifierToutes = (fn) => {
    const m = carte.current || new Map(), avant = [...m.values()].map((x) => x.commande), apres = fn(avant)
    const restantes = new Set(apres.map((c) => c.code)), suite = new Map(m), envois = []
    for (const c of avant) if (!restantes.has(c.code)) { suite.delete(c.code); envois.push(() => supprimerCommande(c.code)) }
    for (const c of apres) {
      const x = m.get(c.code)
      if (!x || x.commande === c) continue
      suite.set(c.code, { ...x, commande: c })
      const { champs, message } = difference(x.commande, c)
      envois.push(() => modifierCommande(c.code, champs, message))
    }
    poser(suite)
    file.current = file.current.then(async () => {
      try { for (const envoyer of envois) await envoyer() } catch {
        notifier('Modification non enregistrée : vérifiez votre connexion, puis recommencez.')
        poser(new Map([...(carte.current || [])].map(([k, x]) => [k, { ...x, maj: null }]))) // relire tout depuis le serveur
        await lecture.current; await charger()
      }
    })
  }

  /* ---------- Client ---------- */
  const jetonOuvert = route.page === 's' ? route.id : null
  const rafraichir = useCallback(async () => {
    const connues = miennes.current, jetons = [...new Set([...(jetonOuvert ? [jetonOuvert] : []), ...connues.map((c) => c.jeton)])].slice(0, 50)
    if (!jetons.length) return
    try {
      const lues = new Map((await suivreCommandes(jetons)).map((c) => [c.jeton, c]))
      const alertes = []
      for (const a of connues) {
        const c = lues.get(a.jeton); if (!c) continue
        const base = { pour: 'client', tel: c.tel, code: c.code, jeton: c.jeton }
        if (c.statut > a.statut) alertes.push({ ...base, type: c.statut === LIVREE ? 'livraison' : 'statut', titre: STATUTS[c.statut], texte: `${c.code} : ${STATUTS_DETAIL[c.statut]}` })
        if (nbMessages(c, 'atelier') > nbMessages(a, 'atelier')) alertes.push({ ...base, type: 'info', titre: 'Réponse de l’atelier', texte: `${c.code} : ${c.commentaires.filter((m) => m.auteur === 'atelier').at(-1).texte.slice(0, 60)}` })
      }
      setMesCommandes((l) => {
        const suite = l.filter((c) => !jetons.includes(c.jeton) || lues.has(c.jeton)).map((c) => lues.get(c.jeton) || c)
        const ouverte = jetonOuvert && !suite.some((c) => c.jeton === jetonOuvert) && lues.get(jetonOuvert)
        return ouverte ? [ouverte, ...suite] : suite
      })
      if (alertes.length) ajouterAlertes(...alertes)
      setLien({ jeton: jetonOuvert, etat: 'lu' })
    } catch { setLien({ jeton: jetonOuvert, etat: 'erreur' }) }
  }, [jetonOuvert, setMesCommandes, ajouterAlertes])
  useRelecture(SERVEUR && PAGES_SUIVI.includes(route.page), rafraichir, 60000)

  // Le client peut seulement ajouter un message à sa commande
  const modifierMiennes = (fn) => {
    const avant = miennes.current, apres = fn(avant)
    setMesCommandes(apres)
    apres.forEach((c) => {
      const a = avant.find((x) => x.code === c.code)
      if (!a || a === c) return
      const { message } = difference(a, c)
      if (message) ecrireMessage(c.jeton, message).then((r) => setMesCommandes((l) => l.map((x) => (x.jeton === r.jeton ? r : x)))).catch(() => {
        setMesCommandes((l) => l.map((x) => (x.jeton === c.jeton ? a : x)))
        notifier('Message non envoyé : vérifiez votre connexion, puis recommencez.')
      })
    })
  }

  // Enregistre une nouvelle commande ; le numéro et le lien secret viennent du serveur
  const creerCommande = async (commande, cle = crypto.randomUUID()) => {
    const c = await passerCommande(cle, commande)
    if (admin) poser(new Map([[c.code, { maj: null, commande: c }], ...(carte.current || [])]))
    else setMesCommandes((l) => [sansApercu(c), ...l.filter((x) => x.jeton !== c.jeton)])
    return c
  }

  return {
    atelier, setAtelier, creerCommande,
    commandes: admin ? [...(toutes || new Map()).values()].map((x) => x.commande) : mesCommandes,
    setCommandes: admin ? modifierToutes : modifierMiennes,
    serveurEtat: { pret: !!toutes, erreur, charger, lien: lien.jeton === jetonOuvert ? lien.etat : undefined, rafraichir },
  }
}
