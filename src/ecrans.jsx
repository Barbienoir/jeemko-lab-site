import { useEffect, useState } from 'react'
import { useApp } from './store.jsx'
import { TELEPHONE, EMAIL } from './data.js'
import { Icone, IconeWhatsApp, lienWhatsApp, Conteneur, TitrePage } from './ui.jsx'

/* ---------- Écran de démarrage (une fois par visite) ---------- */
export function Demarrage() {
  const [visible, setVisible] = useState(() => { try { return !sessionStorage.getItem('jeemko.demarre') } catch { return false } })
  useEffect(() => {
    if (!visible) return
    try { sessionStorage.setItem('jeemko.demarre', '1') } catch { /* rien */ }
    const id = setTimeout(() => setVisible(false), 1900)
    return () => clearTimeout(id)
  }, [visible])
  if (!visible) return null
  return (
    <div role="status" aria-label="Chargement de Jeemko Lab" className="nuit fixed inset-0 z-[80] grid place-items-center px-6 text-center text-creme">
      <div className="apparait-doux">
        <img src="logo-mark.svg" alt="" className="mx-auto h-24 w-24 drop-shadow-[0_12px_30px_rgba(248,190,61,.45)] md:h-28 md:w-28" />
        <p className="mt-5 font-titre text-4xl font-extrabold md:text-5xl">Jeemko Lab</p>
        <p className="mt-2 text-[#C3CEDA]">Objets personnalisés imprimés en 3D à Dakar</p>
        <div className="mx-auto mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-ambre barre-demarrage" /></div>
        <p className="mt-3 text-sm text-[#9FAEBD]">Préparation du Studio 3D et du catalogue…</p>
      </div>
      <button type="button" onClick={() => setVisible(false)} className="absolute right-4 top-4 min-h-[44px] rounded-full px-4 text-sm font-bold text-[#C3CEDA] hover:bg-white/10">Passer</button>
    </div>
  )
}

/* ---------- Bienvenue ---------- */
export function Bienvenue() {
  const atouts = [
    ['cube', 'Studio 3D simple', 'Couleur, prénom, logo ou fichier STL : vous voyez l’objet avant de payer.'],
    ['horloge', 'Fabriqué en 24 à 72 h', 'À Dakar, des petits objets dès 1 000 FCFA.'],
    ['portefeuille', 'Paiement souple', 'Acompte de 50 % par Wave ou Orange Money, solde à la livraison.'],
  ]
  return (
    <section className="relative overflow-hidden">
      <Conteneur className="grid items-center gap-8 py-10 md:grid-cols-2 md:py-16">
        <div>
          <img src="logo-mark.svg" alt="" className="h-16 w-16" />
          <p className="surtitre mt-5">Bienvenue sur Jeemko Lab · Dakar</p>
          <h1 className="mt-2 text-[38px] font-extrabold leading-[1.02] md:text-6xl">Vos objets imprimés en 3D, <mark className="rounded-xl bg-ambre px-2 [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">à votre image.</mark></h1>
          <ul className="mt-7 space-y-4">
            {atouts.map(([i, t, d]) => (
              <li key={t} className="flex gap-3"><span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-ambre shadow-lueur"><Icone nom={i} /></span><span><b className="block">{t}</b><span className="text-[15px] text-gris">{d}</span></span></li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#/" className="btn-primaire text-base">Découvrir Jeemko Lab <Icone nom="fleche" taille={20} /></a>
            <a href="#/studio/support-tel" className="btn-contour text-base">Ouvrir le Studio 3D</a>
          </div>
        </div>
        <figure className="givre relative overflow-hidden rounded-[2rem] shadow-verre">
          <img src="photos/pc-prenoms-3d.jpg" alt="Porte-clés prénoms imprimés en 3D, en relief et en couleur" className="aspect-[4/3] w-full object-cover" />
          <figcaption className="verre absolute bottom-3 left-3 right-3 rounded-2xl px-4 py-3 text-sm font-bold">Atelier d’impression 3D · PLA+ · couches de 0,2 mm</figcaption>
        </figure>
      </Conteneur>
    </section>
  )
}

/* ---------- Contact et assistance ---------- */
export function Contact() {
  const { utilisateur, notifier } = useApp()
  const [f, setF] = useState({ nom: utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : '', tel: utilisateur?.tel || '', message: '' })
  const [err, setErr] = useState('')
  const [envoye, setEnvoye] = useState(false)
  const envoyer = (e) => {
    e.preventDefault()
    if (!f.nom.trim() || f.tel.replace(/\D/g, '').length < 9 || f.message.trim().length < 5) { setErr('Renseignez votre nom, un téléphone à 9 chiffres et votre message.'); return }
    setErr(''); setEnvoye(true); notifier('Message envoyé à l’atelier')
  }
  const tel = `+221 ${TELEPHONE}`
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Assistance Dakar" titre="Une question ? Écrivez à l’atelier">Un fichier STL, un délai ou une commande : nous répondons sous 24 h, souvent bien plus vite sur WhatsApp.</TitrePage>
      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <a href={lienWhatsApp()} target="_blank" rel="noreferrer" className="flex items-center gap-4 rounded-3xl bg-[#25D366] p-5 text-white shadow-lg hover:bg-[#1ebe5a]">
            <span className="grid h-14 w-14 flex-none place-items-center rounded-full bg-white/20"><IconeWhatsApp taille={30} /></span>
            <span><b className="block text-lg">Écrire sur WhatsApp</b><span className="text-sm">{tel}</span></span>
          </a>
          <div className="carte space-y-3 p-5 text-[15px]">
            <h2 className="font-sans text-base font-extrabold">Atelier Jeemko Lab</h2>
            <p className="flex items-center gap-2"><Icone nom="carte" taille={18} /> Dakar, Sénégal</p>
            <p className="flex items-center gap-2"><Icone nom="horloge" taille={18} /> Fabrication en 24 à 72 h</p>
            <p className="flex items-center gap-2 break-all"><Icone nom="envoi" taille={18} /> <a href={`mailto:${EMAIL}`} className="font-bold underline">{EMAIL}</a></p>
            <p className="flex items-center gap-2"><Icone nom="bulle" taille={18} /> <a href={`tel:+221${TELEPHONE.replace(/ /g, '')}`} className="font-bold underline">{tel}</a></p>
          </div>
          <div className="carte p-5">
            <h2 className="font-sans text-base font-extrabold">Autres raccourcis</h2>
            <div className="mt-3 grid gap-2">
              <a href="#/suivi" className="btn-contour justify-between">Suivre ma commande <Icone nom="fleche" taille={18} /></a>
              <a href="#/aide" className="btn-contour justify-between">Questions fréquentes <Icone nom="fleche" taille={18} /></a>
              <a href="#/assistant" className="btn-contour justify-between">Décrire mon idée à l’assistant <Icone nom="fleche" taille={18} /></a>
            </div>
          </div>
        </aside>
        <section className="carte p-5 md:p-7">
          {envoye ? (
            <div className="py-8 text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={32} /></span>
              <h2 className="mt-4 text-3xl font-extrabold">Message bien reçu</h2>
              <p className="mt-2 text-gris">L’atelier vous répond sous 24 h au {f.tel}. Pour une réponse immédiate, écrivez-nous sur WhatsApp.</p>
              <button type="button" onClick={() => { setEnvoye(false); setF({ ...f, message: '' }) }} className="btn-contour mt-6">Envoyer un autre message</button>
            </div>
          ) : (
            <form onSubmit={envoyer} noValidate className="space-y-4">
              <h2 className="text-2xl font-extrabold">Envoyer un message</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label htmlFor="ct-nom" className="etiquette">Nom complet</label><input id="ct-nom" value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} className="champ" autoComplete="name" /></div>
                <div><label htmlFor="ct-tel" className="etiquette">Téléphone ou WhatsApp</label><input id="ct-tel" value={f.tel} onChange={(e) => setF({ ...f, tel: e.target.value })} className="champ" type="tel" inputMode="numeric" placeholder="77 123 45 67" /></div>
              </div>
              <div><label htmlFor="ct-msg" className="etiquette">Votre message</label><textarea id="ct-msg" rows={6} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className="champ py-3" placeholder="Votre question, ou votre numéro de commande (JKL-…)" /></div>
              {err && <p role="alert" className="font-semibold text-alerte">{err}</p>}
              <button type="submit" className="btn-primaire w-full text-base sm:w-auto">Envoyer le message</button>
            </form>
          )}
        </section>
      </div>
    </Conteneur>
  )
}

/* ---------- Demande sur mesure (particuliers) ---------- */
export function SurMesure() {
  const { utilisateur, devis, setDevis, signaler, retenirTel } = useApp()
  const [f, setF] = useState({ titre: '', description: '', budget: '', nom: utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : '', tel: utilisateur?.tel || '' })
  const [fichier, setFichier] = useState(null)
  const [err, setErr] = useState('')
  const [ref, setRef] = useState(null)
  const joindre = (x) => {
    setErr(''); if (!x) return
    if (!/\.(png|jpe?g|pdf|stl|svg)$/i.test(x.name)) return setErr('Formats acceptés : photo (PNG, JPG), croquis SVG, PDF ou STL.')
    if (x.size > 20 * 1024 * 1024) return setErr('Fichier trop lourd : 20 Mo au maximum.')
    const r = new FileReader(); r.onload = () => setFichier({ nom: x.name, apercu: /^image\/(png|jpe?g)/.test(x.type) ? r.result : null }); r.readAsDataURL(x)
  }
  const envoyer = (e) => {
    e.preventDefault()
    if (!f.titre.trim() || f.description.trim().length < 10 || !f.nom.trim() || f.tel.replace(/\D/g, '').length < 9) { setErr('Donnez un titre, une description d’au moins 10 caractères, votre nom et un téléphone à 9 chiffres.'); return }
    const code = `JKL-SM-${String(devis.length + 101).padStart(3, '0')}`
    setDevis((d) => [{ code, type: 'mesure', orga: 'Particulier', contact: f.nom, tel: f.tel, usage: `${f.titre} : ${f.description}`, dimensions: '', budget: f.budget, fichier: fichier?.nom || '', date: new Date().toISOString(), statut: 'Reçue' }, ...d])
    signaler({ pour: 'atelier', type: 'devis', titre: 'Nouvelle demande sur mesure', texte: `${code} · ${f.nom.trim()} · ${f.titre.trim()}`, lien: 'admin/devis' },
      { pour: 'client', tel: f.tel, type: 'devis', titre: 'Demande de devis reçue', texte: `${code} : réponse sous 24 h.` })
    retenirTel(f.tel)
    setRef(code)
  }
  if (ref) return (
    <Conteneur className="max-w-xl py-12 text-center">
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-valide text-white"><Icone nom="ok" taille={40} /></span>
      <h1 className="mt-5 text-4xl font-extrabold">Demande envoyée</h1>
      <p className="mt-2 text-lg text-gris">Référence <b className="text-encre">{ref}</b>. Un modeleur de l’atelier vous répond sous 24 h avec une proposition et un prix. Un acompte de 50 % lance la fabrication.</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row"><a href="#/" className="btn-primaire">Retour à l’accueil</a><a href={lienWhatsApp(`Bonjour Jeemko Lab, je viens d’envoyer la demande ${ref}.`)} target="_blank" rel="noreferrer" className="btn-contour"><IconeWhatsApp taille={18} /> Suivre sur WhatsApp</a></div>
    </Conteneur>
  )
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Atelier PLA+ Dakar" titre="Demande de création sur mesure">Pas de fichier 3D ? Décrivez votre idée ou joignez une photo, un croquis ou un PDF : nous modélisons l’objet pour vous.</TitrePage>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={envoyer} noValidate className="carte space-y-4 p-5 md:p-7">
          <div><label htmlFor="sm-titre" className="etiquette">Titre du projet</label><input id="sm-titre" value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} className="champ" placeholder="Ex. support mural pour box internet" /></div>
          <div><label htmlFor="sm-desc" className="etiquette">Description et dimensions approximatives</label><textarea id="sm-desc" rows={5} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="champ py-3" placeholder="Taille en cm, couleur PLA+ souhaitée, usage de l’objet…" /></div>
          <div>
            <span className="etiquette">Photo, croquis ou fichier (facultatif)</span>
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#C3CFDA] bg-white/60 p-5 text-center hover:bg-white">
              {fichier?.apercu ? <img src={fichier.apercu} alt="" className="h-28 rounded-xl object-cover" /> : <Icone nom="envoi" taille={28} />}
              <span className="font-bold">{fichier ? fichier.nom : 'Joindre une photo, un croquis ou un PDF'}</span>
              <span className="text-sm text-gris">PNG, JPG, SVG, PDF ou STL · 20 Mo au maximum</span>
              <input type="file" accept=".png,.jpg,.jpeg,.svg,.pdf,.stl" className="sr-only" onChange={(e) => joindre(e.target.files[0])} />
            </label>
          </div>
          <div><label htmlFor="sm-budget" className="etiquette">Budget indicatif (facultatif)</label><input id="sm-budget" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} className="champ" inputMode="numeric" placeholder="Ex. 10 000 FCFA" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="sm-nom" className="etiquette">Nom complet</label><input id="sm-nom" value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} className="champ" autoComplete="name" /></div>
            <div><label htmlFor="sm-tel" className="etiquette">Téléphone ou WhatsApp</label><input id="sm-tel" value={f.tel} onChange={(e) => setF({ ...f, tel: e.target.value })} className="champ" type="tel" inputMode="numeric" placeholder="77 123 45 67" /></div>
          </div>
          {err && <p role="alert" className="font-semibold text-alerte">{err}</p>}
          <button type="submit" className="btn-primaire w-full text-base">Envoyer ma demande gratuite</button>
        </form>
        <aside className="space-y-3">
          {[['idee', 'On part de votre idée', 'Une photo, un croquis à main levée ou quelques mots suffisent.'], ['cube', 'Modélisation par l’atelier', 'Nous créons le fichier 3D et vous envoyons un aperçu.'], ['portefeuille', 'Prix annoncé avant tout paiement', 'Vous validez le devis, puis versez 50 % d’acompte.'], ['ecole', 'Écoles et entreprises', 'Pour une série, passez par la commande en lot.']].map(([i, t, d]) => (
            <div key={t} className="carte flex gap-3 p-4"><span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-citron"><Icone nom={i} /></span><div><b>{t}</b><p className="text-sm text-gris">{d}</p></div></div>
          ))}
          <a href="#/pro" className="btn-contour w-full justify-between">Commande en lot ou devis entreprise <Icone nom="fleche" taille={18} /></a>
        </aside>
      </div>
    </Conteneur>
  )
}
