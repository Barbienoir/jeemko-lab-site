import { useState } from 'react'
import { useApp } from './store.jsx'
import { AccesAtelier, Icone, Conteneur, TitrePage, Pastille, CarteProduit } from './ui.jsx'
import { PRODUITS, STATUTS, PRETE, resteAPayer, ZONES, fcfa, zoneValide, cheminSuivi } from './data.js'

export const REGIONS = ['Dakar', 'Diourbel', 'Fatick', 'Kaffrine', 'Kaolack', 'Kédougou', 'Kolda', 'Louga', 'Matam', 'Saint-Louis', 'Sédhiou', 'Tambacounda', 'Thiès', 'Ziguinchor']
const telPropre = (t) => t.replace(/\D/g, '').replace(/^221/, '')
const telValide = (t) => /^(7[05678])\d{7}$/.test(telPropre(t))

// Code PIN à 4 chiffres, saisi masqué
export function ChampPin({ id, valeur, changer, libelle, erreur, autoFocus = false }) {
  return (
    <div>
      <label htmlFor={id} className="etiquette">{libelle}</label>
      <input id={id} type="password" inputMode="numeric" autoComplete="off" maxLength={4} autoFocus={autoFocus} value={valeur} onChange={(e) => changer(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="••••" aria-invalid={!!erreur} aria-describedby={erreur ? `${id}-e` : undefined}
        className={`champ text-center font-titre text-2xl tracking-[.6em] placeholder:tracking-[.4em] ${erreur ? '!border-alerte' : ''}`} />
      {erreur && <p id={`${id}-e`} className="mt-1 text-sm font-semibold text-alerte">{erreur}</p>}
    </div>
  )
}

const Bloc = ({ n, titre, children }) => (
  <fieldset className="min-w-0 rounded-2xl border border-white/90 bg-white/60 p-3.5">
    <legend className="flex items-center gap-2 px-1 text-sm font-extrabold"><span className="grid h-6 w-6 place-items-center rounded-full bg-ambre text-xs">{n}</span>{titre}</legend>
    <div className="space-y-3">{children}</div>
  </fieldset>
)

export function FormCompte({ initial = {}, onValider, libelle, avecPin = true, large = false }) {
  const [f, setF] = useState({ prenom: '', nom: '', tel: '', email: '', region: 'Dakar', zone: 'dk1', quartier: '', repere: '', pin: '', pin2: '', ...initial, zone: zoneValide(initial?.zone || 'dk1') })
  const [err, setErr] = useState({})
  const valider = (e) => {
    e.preventDefault()
    const x = {}
    if (!f.prenom.trim()) x.prenom = 'Indiquez votre prénom.'
    if (!f.nom.trim()) x.nom = 'Indiquez votre nom.'
    if (!telValide(f.tel)) x.tel = 'Numéro à 9 chiffres, par exemple 77 123 45 67.'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) x.email = 'Adresse e-mail invalide, par exemple awa@mail.com.'
    if (f.zone !== 'atelier' && f.quartier.trim().length < 2) x.quartier = 'Indiquez votre quartier.'
    if (avecPin && !/^\d{4}$/.test(f.pin)) x.pin = 'Choisissez 4 chiffres.'
    else if (avecPin && f.pin !== f.pin2) x.pin2 = 'Les deux codes ne sont pas identiques.'
    setErr(x)
    if (!Object.keys(x).length) {
      const { pin2, ...c } = f // eslint-disable-line no-unused-vars
      onValider({ ...c, prenom: f.prenom.trim(), nom: f.nom.trim(), tel: telPropre(f.tel), email: f.email.trim(), quartier: f.quartier.trim(), repere: f.repere.trim(), ...(avecPin ? {} : { pin: initial.pin }) })
    }
  }
  const champ = (k, t, props = {}) => (
    <div>
      <label htmlFor={`c-${k}`} className="etiquette">{t}</label>
      <div className="flex gap-2">{k === 'tel' && <span className="grid h-[46px] place-items-center rounded-xl border border-[#C3CFDA] bg-pierre px-3 font-bold">+221</span>}
        <input id={`c-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!err[k]} aria-describedby={err[k] ? `c-${k}-e` : undefined} className={`champ ${err[k] ? '!border-alerte' : ''}`} {...props} /></div>
      {err[k] && <p id={`c-${k}-e`} className="mt-1 text-sm font-semibold text-alerte">{err[k]}</p>}
    </div>
  )
  return (
    <form onSubmit={valider} noValidate className={`space-y-4 ${large ? 'sm:grid sm:grid-cols-2 sm:items-start sm:gap-4 sm:space-y-0' : ''}`}>
      <Bloc n="1" titre="Vous">
        <div className="grid grid-cols-2 gap-3">{champ('prenom', 'Prénom', { autoComplete: 'given-name' })}{champ('nom', 'Nom', { autoComplete: 'family-name' })}</div>
        {champ('tel', 'Numéro de téléphone', { type: 'tel', inputMode: 'numeric', autoComplete: 'tel-national', placeholder: '77 123 45 67' })}
        {champ('email', 'E-mail', { type: 'email', autoComplete: 'email', placeholder: 'awa@mail.com' })}
      </Bloc>
      <Bloc n="2" titre="Adresse de livraison">
        <div><label htmlFor="c-zone" className="etiquette">Zone</label><select id="c-zone" value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value, region: e.target.value === 'reg' ? (f.region === 'Dakar' ? 'Thiès' : f.region) : 'Dakar' })} className="champ">{ZONES.map((z) => <option key={z.id} value={z.id}>{z.nom}</option>)}</select></div>
        {f.zone === 'reg' && <div><label htmlFor="c-region" className="etiquette">Région</label><select id="c-region" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })} className="champ">{REGIONS.filter((r) => r !== 'Dakar').map((r) => <option key={r}>{r}</option>)}</select></div>}
        {f.zone !== 'atelier' && <>{champ('quartier', f.zone === 'reg' ? 'Ville et quartier' : 'Quartier', { autoComplete: 'address-level3', placeholder: 'Mermoz, Sacré-Cœur…' })}{champ('repere', 'Repère pour le livreur (facultatif)', { autoComplete: 'street-address', placeholder: 'Près de la pharmacie, rue 12…' })}</>}
      </Bloc>
      {avecPin && (
        <Bloc n="3" titre="Code PIN pour vous reconnecter">
          <div className="grid grid-cols-2 gap-3">
            <ChampPin id="c-pin" libelle="Code PIN" valeur={f.pin} changer={(v) => setF({ ...f, pin: v })} erreur={err.pin} />
            <ChampPin id="c-pin2" libelle="Confirmer" valeur={f.pin2} changer={(v) => setF({ ...f, pin2: v })} erreur={err.pin2} />
          </div>
          <p className="text-xs text-gris">4 chiffres. Ils vous reconnectent après une déconnexion. Oublié ? Un code par SMS ou e-mail suffit.</p>
        </Bloc>
      )}
      <button type="submit" className={`btn-primaire w-full text-base ${large ? 'sm:self-end' : ''}`}>{libelle}</button>
    </form>
  )
}

/* Connexion : numéro + code PIN ; si le PIN est oublié, code à usage unique (OTP) par SMS ou e-mail, puis nouveau PIN */
const masquerTel = (t) => `+221 ${t.slice(0, 2)} ••• •• ${t.slice(-2)}`
const masquerMail = (m) => { const [a, d] = m.split('@'); return `${a[0]}${'•'.repeat(Math.max(2, a.length - 2))}${a.slice(-1)}@${d}` }
export function FormConnexion({ depart = 'tel', versInscription }) {
  const { comptes, connecter } = useApp()
  const [etape, setEtape] = useState(depart) // tel, oubli, otp, nouveau
  const [tel, setTel] = useState('')
  const [pin, setPin] = useState('')
  const [canal, setCanal] = useState('sms')
  const [code, setCode] = useState('')
  const [attendu, setAttendu] = useState('')
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [err, setErr] = useState('')
  const compte = comptes.find((c) => c.tel === telPropre(tel))
  const champTel = (
    <div><label htmlFor="cx-tel" className="etiquette">Numéro de téléphone</label><div className="flex gap-2"><span className="grid h-[46px] place-items-center rounded-xl border border-[#C3CFDA] bg-pierre px-3 font-bold">+221</span><input id="cx-tel" type="tel" inputMode="numeric" autoComplete="tel-national" value={tel} onChange={(e) => { setTel(e.target.value); setErr('') }} placeholder="77 123 45 67" className="champ" /></div></div>
  )
  const verifierTel = () => {
    if (!telValide(tel)) { setErr('Numéro à 9 chiffres, par exemple 77 123 45 67.'); return false }
    if (!compte) { setErr('Aucun compte avec ce numéro. Créez votre compte en une minute.'); return false }
    return true
  }
  const seConnecter = (e) => {
    e.preventDefault()
    if (!verifierTel()) return
    if (compte.pin && !/^\d{4}$/.test(pin)) return setErr('Saisissez votre code PIN à 4 chiffres.')
    const r = connecter(telPropre(tel), pin)
    if (r === 'pin') { setErr('Code PIN incorrect. Réessayez ou recevez un code par SMS ou e-mail.'); setPin('') }
  }
  const envoyer = (e) => {
    e.preventDefault()
    if (!verifierTel()) return
    setAttendu(String(Math.floor(100000 + Math.random() * 900000))); setCode(''); setErr(''); setEtape('otp')
  }
  const verifierCode = (e) => {
    e.preventDefault()
    if (code.trim() !== attendu) return setErr('Code incorrect. Vérifiez le message reçu.')
    setErr(''); setEtape('nouveau')
  }
  const definirPin = (e) => {
    e.preventDefault()
    if (!/^\d{4}$/.test(p1)) return setErr('Choisissez 4 chiffres.')
    if (p1 !== p2) return setErr('Les deux codes ne sont pas identiques.')
    connecter(telPropre(tel), null, p1)
  }
  const Retour = ({ vers, texte = 'Retour' }) => <button type="button" onClick={() => { setEtape(vers); setErr('') }} className="flex w-full items-center justify-center gap-1 text-sm font-bold underline"><Icone nom="retour" taille={16} /> {texte}</button>
  const Erreur = () => err ? <p role="alert" className="text-sm font-semibold text-alerte">{err}{err.startsWith('Aucun compte') && versInscription && <> <button type="button" onClick={versInscription} className="underline">Créer un compte</button></>}</p> : null
  const Etapes = () => (
    <ol className="mb-1 flex gap-1.5" aria-label="Récupération de l’accès">{['Numéro', 'Code reçu', 'Nouveau PIN'].map((t, i) => { const n = { oubli: 0, otp: 1, nouveau: 2 }[etape]; return <li key={t} className={`flex-1 border-b-4 pb-1 text-xs font-bold ${i <= n ? 'border-ambre' : 'border-pierre text-gris'}`}>{t}</li> })}</ol>
  )

  if (etape === 'tel') return (
    <form onSubmit={seConnecter} noValidate className="space-y-3.5">
      {champTel}
      {(!compte || compte.pin) && <ChampPin id="cx-pin" libelle="Code PIN" valeur={pin} changer={(v) => { setPin(v); setErr('') }} />}
      <Erreur />
      <button type="submit" className="btn-primaire w-full text-base">Se connecter</button>
      <button type="button" onClick={() => { setEtape('oubli'); setErr('') }} className="block w-full text-center text-sm font-bold text-olive underline">Code PIN oublié ?</button>
    </form>
  )
  if (etape === 'oubli') return (
    <form onSubmit={envoyer} noValidate className="space-y-3.5">
      <Etapes />
      <p className="font-titre text-xl font-extrabold">Recevoir un code de connexion</p>
      {champTel}
      <fieldset><legend className="etiquette">Recevoir le code par</legend>
        <div className="grid grid-cols-2 gap-2">{[['sms', 'SMS', compte ? masquerTel(compte.tel) : 'Sur votre téléphone'], ['mail', 'E-mail', compte ? masquerMail(compte.email) : 'Sur votre e-mail']].map(([v, t, d]) => (
          <label key={v} className={`carte flex min-h-[60px] cursor-pointer items-center gap-2.5 px-3 ${canal === v ? '!border-encre border-2' : ''}`}>
            <input type="radio" name="canal" checked={canal === v} onChange={() => setCanal(v)} className="h-5 w-5 accent-encre" />
            <span className="min-w-0"><b className="block text-sm">{t}</b><span className="block truncate text-xs text-gris">{d}</span></span>
          </label>))}</div>
      </fieldset>
      <Erreur />
      <button type="submit" className="btn-primaire w-full text-base">Envoyer le code</button>
      <Retour vers="tel" texte="Retour à la connexion" />
    </form>
  )
  if (etape === 'otp') return (
    <form onSubmit={verifierCode} noValidate className="space-y-3.5">
      <Etapes />
      <p className="font-titre text-xl font-extrabold">{canal === 'sms' ? 'Consultez vos SMS' : 'Consultez votre messagerie'}</p>
      <p className="text-[15px] text-gris">Un code à 6 chiffres a été envoyé {canal === 'sms' ? `au ${masquerTel(compte.tel)}` : `à ${masquerMail(compte.email)}`}. Il est valable 10 minutes.</p>
      <div><label htmlFor="cx-otp" className="etiquette">Code reçu</label><input id="cx-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setErr('') }} placeholder="______" className="champ text-center font-titre text-2xl tracking-[.5em]" /></div>
      <p className="rounded-xl border border-pierre bg-white/60 p-2.5 text-xs text-gris"><b className="uppercase tracking-wider">Démo</b> · aucun message réel n’est envoyé. Code : <b className="text-encre">{attendu}</b></p>
      <Erreur />
      <button type="submit" className="btn-primaire w-full text-base">Valider le code</button>
      <button type="button" onClick={envoyer} className="block w-full text-center text-sm font-bold text-olive underline">Renvoyer un code</button>
    </form>
  )
  return (
    <form onSubmit={definirPin} noValidate className="space-y-3.5">
      <Etapes />
      <p className="font-titre text-xl font-extrabold">Choisissez un nouveau code PIN</p>
      <div className="grid grid-cols-2 gap-3"><ChampPin id="cx-p1" libelle="Nouveau PIN" valeur={p1} changer={(v) => { setP1(v); setErr('') }} autoFocus /><ChampPin id="cx-p2" libelle="Confirmer" valeur={p2} changer={(v) => { setP2(v); setErr('') }} /></div>
      <Erreur />
      <button type="submit" className="btn-primaire w-full text-base">Enregistrer et me connecter</button>
    </form>
  )
}

export function ModaleCompte() {
  const { modaleCompte, setModaleCompte, inscrire, comptes } = useApp()
  const [onglet, setOnglet] = useState(null)
  if (!modaleCompte) return null
  const apresCommande = !!modaleCompte.initial
  const actif = onglet || (apresCommande || !comptes.length ? 'inscription' : 'connexion')
  const fermer = () => { setModaleCompte(null); setOnglet(null) }
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-6" onClick={fermer}>
      <section role="dialog" aria-modal="true" aria-labelledby="titre-compte" onClick={(e) => e.stopPropagation()} className={`max-h-[94vh] w-full overflow-y-auto rounded-t-3xl bg-creme p-6 sm:rounded-3xl ${actif === 'inscription' ? 'sm:max-w-3xl' : 'sm:max-w-md'}`}>
        <div className="mb-4 flex items-start gap-3">
          <img src="logo-mark.svg" alt="" className="h-12 w-12 flex-none" />
          <div className="flex-1"><h2 id="titre-compte" className="text-2xl font-extrabold leading-tight">{actif === 'connexion' ? 'Bon retour !' : apresCommande ? 'Gardez votre commande' : 'Gardez vos créations'}</h2><p className="text-sm text-gris">{actif === 'connexion' ? 'Votre numéro et votre code PIN suffisent.' : apresCommande ? 'Facultatif : vos coordonnées sont déjà remplies. Choisissez juste un code PIN.' : 'Un compte pour vos favoris, vos personnalisations et le suivi de vos commandes.'}</p></div>
          <button type="button" onClick={fermer} className="grid h-11 w-11 flex-none place-items-center rounded-full hover:bg-pierre" aria-label="Fermer"><Icone nom="croix" /></button>
        </div>
        <div role="tablist" className="mb-5 grid grid-cols-2 rounded-xl bg-pierre p-1">
          {[['inscription', 'Créer un compte'], ['connexion', "J'ai un compte"]].map(([id, t]) => (<button key={id} role="tab" type="button" aria-selected={actif === id} onClick={() => setOnglet(id)} className={`min-h-[42px] rounded-lg text-sm font-bold ${actif === id ? 'bg-white shadow-sm' : 'text-gris'}`}>{t}</button>))}
        </div>
        {actif === 'inscription' ? <FormCompte large initial={modaleCompte.initial} onValider={inscrire} libelle={apresCommande ? 'Créer mon compte' : 'Créer mon compte et continuer'} /> : <FormConnexion versInscription={() => setOnglet('inscription')} />}
        <p className="mt-4 text-center text-xs text-gris">Vos données servent uniquement à vos commandes. Jamais revendues.</p>
      </section>
    </div>
  )
}

const PAIEMENTS = [['wave', 'Wave'], ['om', 'Orange Money'], ['carte', 'Carte bancaire'], ['especes', 'Espèces à la livraison']]

function Livraison({ u, enregistrer }) {
  const [f, setF] = useState({ zone: zoneValide(u.zone || (u.region === 'Dakar' ? 'dk1' : 'reg')), quartier: u.quartier || '', repere: u.repere || '', paiement: u.paiement || 'wave' })
  return (
    <form onSubmit={(e) => { e.preventDefault(); enregistrer(f) }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="lv-zone" className="etiquette">Zone de livraison</label><select id="lv-zone" value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value })} className="champ">{ZONES.map((z) => <option key={z.id} value={z.id}>{z.nom}</option>)}</select></div>
        <div><label htmlFor="lv-q" className="etiquette">Quartier</label><input id="lv-q" value={f.quartier} onChange={(e) => setF({ ...f, quartier: e.target.value })} className="champ" placeholder="Mermoz, Sacré-Cœur…" /></div>
      </div>
      <div><label htmlFor="lv-r" className="etiquette">Repère pour le livreur</label><input id="lv-r" value={f.repere} onChange={(e) => setF({ ...f, repere: e.target.value })} className="champ" placeholder="Près de la boulangerie, rue 12…" /></div>
      <fieldset><legend className="etiquette">Moyen de paiement préféré</legend><div className="flex flex-wrap gap-2">{PAIEMENTS.map(([id, t]) => (<button key={id} type="button" aria-pressed={f.paiement === id} onClick={() => setF({ ...f, paiement: id })} className={`puce ${f.paiement === id ? 'puce-on' : ''}`}>{t}</button>))}</div></fieldset>
      <button type="submit" className="btn-primaire w-full sm:w-auto">Enregistrer mes coordonnées</button>
    </form>
  )
}

export function Profil() {
  const { utilisateur, majCompte, deconnecter, commandes, favoris, aller, notifier, route } = useApp()
  const [edition, setEdition] = useState(false)
  const [onglet, setOnglet] = useState(route.query?.get('onglet') || 'coordonnees')
  if (!utilisateur) return (
    <Conteneur className="max-w-xl py-12 text-center">
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-citron"><Icone nom="profil" taille={36} /></span>
      <h1 className="mt-5 text-4xl font-extrabold">Mon profil</h1>
      <p className="mt-2 text-gris">Connectez-vous pour retrouver vos favoris, vos créations et vos commandes.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2"><a href="#/connexion" className="btn-primaire">Se connecter</a><a href="#/connexion/inscription" className="btn-contour">Créer un compte</a></div>
      <AccesAtelier className="mt-8 text-left" />
    </Conteneur>
  )
  const u = utilisateur
  const mes = commandes.filter((c) => c.tel === u.tel)
  const favs = PRODUITS.filter((p) => favoris.includes(p.id))
  const ONGLETS = [['coordonnees', 'Mes coordonnées', 'profil'], ['commandes', `Mes commandes (${mes.length})`, 'panier'], ['favoris', `Mes favoris (${favs.length})`, 'coeur']]
  return (
    <Conteneur className="py-8">
      <div className="carte mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center md:p-6">
        <span className="grid h-16 w-16 flex-none place-items-center rounded-full bg-ambre font-titre text-2xl font-extrabold shadow-lueur">{u.prenom[0]}{u.nom[0]}</span>
        <div className="flex-1"><p className="surtitre">Espace client</p><h1 className="text-3xl font-extrabold md:text-4xl">{u.prenom} {u.nom}</h1><p className="text-gris">+221 {u.tel.replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4')} · {u.region}</p></div>
        <div className="flex flex-wrap gap-2"><a href="#/studio/support-tel" className="btn-primaire"><Icone nom="cube" taille={18} /> Nouvelle création</a><button type="button" onClick={() => { deconnecter(); aller('') }} className="btn text-alerte hover:bg-[#FBEBEB]">Déconnexion</button></div>
      </div>
      <div role="tablist" aria-label="Mon compte" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
        {ONGLETS.map(([id, t, i]) => (<button key={id} role="tab" type="button" aria-selected={onglet === id} onClick={() => setOnglet(id)} className={`puce flex-none !min-h-[44px] !px-4 ${onglet === id ? 'puce-on' : ''}`}><Icone nom={i} taille={18} /> {t}</button>))}
      </div>

      {onglet === 'coordonnees' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="carte p-5 md:p-6">
            <h2 className="mb-4 text-xl font-extrabold">Informations personnelles</h2>
            {edition ? <FormCompte initial={u} avecPin={false} libelle="Enregistrer" onValider={(c) => { majCompte({ ...u, ...c, tel: u.tel }); setEdition(false); notifier('Profil mis à jour') }} /> : (
              <>
                <dl className="grid gap-3 text-[15px] sm:grid-cols-2">
                  {[['Prénom et nom', `${u.prenom} ${u.nom}`], ['Téléphone', `+221 ${u.tel}`], ['E-mail', u.email], ['Région', u.region]].map(([k, v]) => (<div key={k} className="min-w-0"><dt className="text-xs font-bold uppercase tracking-wider text-gris">{k}</dt><dd className="break-words font-semibold">{v}</dd></div>))}
                </dl>
                <button type="button" onClick={() => setEdition(true)} className="btn-contour mt-5">Modifier mes informations</button>
              </>
            )}
          </section>
          <section className="carte p-5 md:p-6">
            <h2 className="mb-1 text-xl font-extrabold">Livraison et paiement</h2>
            <p className="mb-4 text-sm text-gris">Pré-remplis à chaque commande.</p>
            <Livraison u={u} enregistrer={(x) => { majCompte({ ...u, ...x }); try { localStorage.setItem('jeemko.zone', x.zone) } catch { /* rien */ } notifier('Coordonnées enregistrées') }} />
          </section>
        </div>
      )}

      {onglet === 'commandes' && (
        <section aria-label="Historique des commandes" className="space-y-3">
          {mes.length ? mes.map((c) => (
            <article key={c.code} className="carte flex flex-col gap-3 p-4 sm:flex-row sm:items-center md:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><b className="text-lg">{c.code}</b><Pastille ton={c.statut >= PRETE ? 'vert' : 'ambre'}>{STATUTS[c.statut]}</Pastille></div>
                <p className="mt-1 truncate text-[15px] text-gris">{c.lignes.map((l) => `${l.qte} × ${l.nom}`).join(', ')}</p>
                <p className="text-sm">Total {fcfa(c.total)} · {resteAPayer(c) ? `reste à payer : ${fcfa(resteAPayer(c))}` : 'payée'}</p>
              </div>
              <div className="flex flex-wrap gap-2"><a href={`#/detail/${c.code}`} className="btn-contour flex-1 sm:flex-none">Détail</a><a href={`#/${cheminSuivi(c.code)}`} className="btn-primaire flex-1 sm:flex-none">Suivre</a><a href="#/catalogue" className="btn-contour flex-1 sm:flex-none">Recommander</a></div>
            </article>
          )) : (
            <div className="carte p-8 text-center"><p className="text-lg font-bold">Aucune commande pour l’instant</p><p className="mt-1 text-gris">Vos commandes passées avec le numéro +221 {u.tel} apparaîtront ici.</p><a href="#/catalogue" className="btn-primaire mt-5">Découvrir le catalogue</a></div>
          )}
        </section>
      )}

      {onglet === 'favoris' && (
        favs.length ? <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">{favs.map((p) => <CarteProduit key={p.id} p={p} />)}</div>
          : <div className="carte p-8 text-center"><p className="text-lg font-bold">Pas encore de favoris</p><p className="mt-1 text-gris">Touchez le cœur d’un objet pour le retrouver ici.</p><a href="#/catalogue" className="btn-primaire mt-5">Voir le catalogue</a></div>
      )}
      <AccesAtelier className="mt-8" />
    </Conteneur>
  )
}
