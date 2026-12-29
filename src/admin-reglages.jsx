/* Espace atelier · Paramètres : coordonnées, paiements, tarifs, livraison, limites et accès */
import { useState } from 'react'
import { useApp } from './store.jsx'
import { Icone } from './ui.jsx'
import { ADMIN, ENTREPRISE, LIMITES, PAIEMENT, TAUX, TOUS_PRODUITS, ZONES, devis, fcfa, prixDepart } from './data.js'
import { SERVEUR } from './serveur.js'
import { EnTeteSection, Bloc, Champ, Interrupteur, MotDePasse, Confirmation, RappelModifie, useGarde, heures } from './admin-ui.jsx'

const APERCU = ['porte-cles', 'support-tel', 'arche', 'vase-spirale', 'organiseur']
const lire = () => structuredClone({ entreprise: ENTREPRISE, paiement: PAIEMENT, taux: TAUX, zones: ZONES, limites: LIMITES, admin: ADMIN })
const NOMBRES = ['parGramme', 'parHeure', 'coefCourt', 'coefLong', 'ajustement']

export function Parametres() {
  const { majConfig, notifier } = useApp()
  const [depart, setDepart] = useState(lire)
  const [f, setF] = useState(depart)
  const [raz, setRaz] = useState(false)
  const modifie = JSON.stringify(f) !== JSON.stringify(depart)
  const { fenetre } = useGarde(modifie)
  const ch = (groupe, k, v) => setF((x) => ({ ...x, [groupe]: { ...x[groupe], [k]: v } }))
  const zone = (i, m) => setF((x) => ({ ...x, zones: x.zones.map((z, j) => (j === i ? { ...z, ...m } : z)) }))
  const taux = { ...f.taux, ...Object.fromEntries(NOMBRES.map((k) => [k, +f.taux[k] || 0])) }
  const tel = f.entreprise.telephone.replace(/\D/g, '').replace(/^221/, '')
  const erreurs = {
    nom: !f.entreprise.nom.trim() && 'Indiquez le nom affiché.',
    tel: tel.length !== 9 && 'Numéro incomplet : 9 chiffres après +221.',
    email: !/^\S+@\S+\.\S+$/.test(f.entreprise.email.trim()) && 'Adresse e-mail incomplète.',
    paiement: !f.paiement.wave && !f.paiement.om && 'Gardez au moins un moyen de paiement actif.',
    acompte: f.paiement.solde && !(+f.paiement.acompte >= 10 && +f.paiement.acompte <= 100) && 'Entre 10 et 100 %.',
    taux: NOMBRES.slice(0, 4).some((k) => !(+f.taux[k] > 0)) && 'Indiquez un montant supérieur à 0.',
    zones: !f.zones.some((z) => z.nom.trim()) && 'Gardez au moins une zone.',
    mdp: f.admin.motDePasse.length < 6 && '6 caractères minimum.',
    id: !f.admin.identifiant.trim() && 'Indiquez un identifiant.',
  }
  const invalide = Object.values(erreurs).some(Boolean)
  const enregistrer = (e) => {
    e.preventDefault()
    if (invalide) return
    const val = {
      entreprise: { ...f.entreprise, nom: f.entreprise.nom.trim(), telephone: tel.replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4'), email: f.entreprise.email.trim() },
      paiement: { ...f.paiement, acompte: +f.paiement.acompte }, taux,
      zones: f.zones.filter((z) => z.nom.trim()).map((z) => ({ ...z, nom: z.nom.trim(), frais: +z.frais || 0 })),
      limites: { ...f.limites, logoMo: +f.limites.logoMo || 1, stlMo: +f.limites.stlMo || 1, objectifPilote: +f.limites.objectifPilote || 1 }, admin: { ...f.admin, identifiant: f.admin.identifiant.trim() },
    }
    majConfig((c) => ({ ...c, ...val }))
    const v = lire(); setDepart(v); setF(v); notifier('Paramètres enregistrés')
  }
  const texte = (groupe, k, props = {}) => (id) => <input id={id} value={f[groupe][k]} onChange={(e) => ch(groupe, k, e.target.value)} className="champ" {...props} />
  const nombre = (groupe, k, props = {}) => texte(groupe, k, { type: 'number', min: '0', inputMode: 'decimal', ...props })
  return (
    <form onSubmit={enregistrer} noValidate>
      <EnTeteSection surtitre="Paramètres" titre="Tarifs, paiements et livraison" texte="Les changements s’appliquent aux nouveaux devis. Les devis acceptés et les commandes validées ne changent pas.">
        <button type="submit" disabled={!modifie || invalide} className="btn-primaire"><Icone nom="ok" taille={18} /> Enregistrer</button>
      </EnTeteSection>
      <RappelModifie modifie={modifie} />
      <div className="grid items-start gap-5 xl:grid-cols-2 [&>*]:min-w-0">
        <Bloc titre="Jeemko Lab">
          <div className="space-y-4">
            <Champ label="Nom affiché" erreur={erreurs.nom}>{texte('entreprise', 'nom')}</Champ>
            <Champ label="Présentation courte">{texte('entreprise', 'presentation')}</Champ>
            <Champ label="WhatsApp et téléphone" erreur={erreurs.tel}>{(id) => <div className="flex gap-2"><span className="grid min-h-[46px] flex-none place-items-center rounded-xl border border-[#C3CFDA] bg-pierre px-3 font-bold">+221</span><input id={id} type="tel" value={f.entreprise.telephone} onChange={(e) => ch('entreprise', 'telephone', e.target.value)} className="champ min-w-0 flex-1" /></div>}</Champ>
            <Champ label="E-mail" erreur={erreurs.email}>{texte('entreprise', 'email', { type: 'email' })}</Champ>
            <Champ label="Adresse de retrait">{texte('entreprise', 'adresse')}</Champ>
          </div>
        </Bloc>
        <Bloc titre="Moyens de paiement">
          <p className="-mt-2 mb-3 text-sm text-gris">Seuls les moyens activés sont proposés au client.</p>
          <div className="space-y-2">
            <Interrupteur titre="Wave" actif={f.paiement.wave} changer={(v) => ch('paiement', 'wave', v)} />
            <Interrupteur titre="Orange Money" actif={f.paiement.om} changer={(v) => ch('paiement', 'om', v)} />
            {erreurs.paiement && <p role="alert" className="text-xs font-bold text-alerte">{erreurs.paiement}</p>}
            <Interrupteur titre="Paiement du solde à la livraison" aide={f.paiement.solde ? '' : 'Désactivé : le client paie toute la commande en une fois.'} actif={f.paiement.solde} changer={(v) => ch('paiement', 'solde', v)} />
            <p className="flex min-h-[44px] items-center justify-between text-sm text-gris"><b>Carte bancaire</b> <span>À venir</span></p>
          </div>
          {f.paiement.solde && <Champ label="Acompte demandé (%)" erreur={erreurs.acompte} className="mt-3">{nombre('paiement', 'acompte', { min: '10', max: '100', step: '5' })}</Champ>}
        </Bloc>
        <Bloc titre="Calcul des prix">
          <p className="-mt-2 mb-4 text-sm text-gris">Sur mesure et STL : (matière + temps machine) × coefficient, arrondi au 500 FCFA supérieur. Les prix du catalogue restent fixes.</p>
          <div className="grid grid-cols-2 items-end gap-4">
            <Champ label="Matière (FCFA/g)">{nombre('taux', 'parGramme')}</Champ>
            <Champ label="Temps machine (FCFA/h)">{nombre('taux', 'parHeure', { step: '50' })}</Champ>
            <Champ label="Coefficient jusqu’à 1 h incluse">{nombre('taux', 'coefCourt', { step: '0.5' })}</Champ>
            <Champ label="Coefficient au-delà de 1 h">{nombre('taux', 'coefLong', { step: '0.5' })}</Champ>
            <Champ label="Ajustement kits et lots (FCFA)" aide="Proposé dans chaque devis, modifiable à la main." className="col-span-2 sm:col-span-1">{nombre('taux', 'ajustement', { min: undefined, step: '500' })}</Champ>
          </div>
          {erreurs.taux && <p role="alert" className="mt-2 text-xs font-bold text-alerte">{erreurs.taux}</p>}
          <table className="mt-5 w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-gris"><tr><th className="py-2 font-bold">Aperçu (taille S)</th><th className="py-2 text-right font-bold">Catalogue</th><th className="py-2 text-right font-bold">Devis</th></tr></thead>
            <tbody>{APERCU.map((id) => TOUS_PRODUITS.find((p) => p.id === id)).filter(Boolean).map((p) => { const d = devis({ g: p.g, h: p.h }, taux); return (
              <tr key={p.id} className="border-t border-pierre align-top"><td className="py-2 pr-2"><span className="block font-semibold">{p.nom}</span><span className="text-xs text-gris">{`${p.g} g · ${heures(p.h)} · × ${d.coef}`}</span></td><td className="whitespace-nowrap py-2 text-right">{fcfa(prixDepart(p))}</td><td className="whitespace-nowrap py-2 pl-2 text-right font-extrabold">{fcfa(d.total)}</td></tr>) })}</tbody>
          </table>
        </Bloc>
        <Bloc titre="Zones de livraison">
          <ul className="space-y-2">
            {f.zones.map((z, i) => (
              <li key={z.id} className="grid grid-cols-[minmax(0,1fr)_90px_auto] items-center gap-2">
                <input aria-label="Nom de la zone" value={z.nom} onChange={(e) => zone(i, { nom: e.target.value })} className="champ text-sm" />
                <input aria-label="Frais (FCFA)" type="number" min="0" step="100" value={z.frais} onChange={(e) => zone(i, { frais: e.target.value })} className="champ text-right text-sm" />
                <button type="button" disabled={f.zones.length < 2} onClick={() => setF((x) => ({ ...x, zones: x.zones.filter((_, j) => j !== i) }))} aria-label={`Supprimer ${z.nom}`} className="grid h-11 w-10 place-items-center rounded-lg text-gris hover:bg-pierre hover:text-alerte disabled:opacity-30"><Icone nom="poubelle" taille={18} /></button>
              </li>
            ))}
          </ul>
          {erreurs.zones && <p role="alert" className="mt-1 text-xs font-bold text-alerte">{erreurs.zones}</p>}
          <button type="button" onClick={() => setF((x) => ({ ...x, zones: [...x.zones, { id: 'z' + Date.now().toString(36), nom: '', frais: 2000 }] }))} className="btn mt-2 !px-2 text-sm hover:bg-pierre/60"><Icone nom="plus" taille={16} /> Ajouter une zone</button>
          <p className="mt-1 text-xs text-gris">Frais en FCFA. 0 = gratuit.</p>
        </Bloc>
        <Bloc titre="Limites de personnalisation">
          <p className="-mt-2 mb-4 text-sm text-gris">La longueur du texte se règle pour chaque modèle dans le catalogue.</p>
          <div className="grid grid-cols-2 items-end gap-4">
            <Champ label="Logo importé (Mo max.)">{nombre('limites', 'logoMo', { min: '1', max: '50' })}</Champ>
            <Champ label="Fichier STL (Mo max.)">{nombre('limites', 'stlMo', { min: '1', max: '200' })}</Champ>
            <Champ label="Plateau d’impression" className="col-span-2">{texte('limites', 'plateau')}</Champ>
          </div>
        </Bloc>
        <Bloc titre="Atelier">
          <Champ label="Commandes pilotes" className="max-w-[12rem]">{nombre('limites', 'objectifPilote', { min: '1', max: '100' })}</Champ>
          <h3 className="mt-5 font-extrabold">Accès à l’espace atelier</h3>
          {SERVEUR ? <p className="mt-1 text-sm text-gris">L’e-mail et le mot de passe se changent dans Supabase, rubrique Authentication.</p> : <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <Champ label="Identifiant" erreur={erreurs.id}>{texte('admin', 'identifiant', { autoComplete: 'off' })}</Champ>
            <Champ label="Mot de passe" erreur={erreurs.mdp} aide="6 caractères minimum.">{(id) => <MotDePasse id={id} valeur={f.admin.motDePasse} changer={(v) => ch('admin', 'motDePasse', v)} autoComplete="new-password" />}</Champ>
          </div>}
        </Bloc>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={!modifie || invalide} className="btn-primaire w-full sm:w-auto">Enregistrer les paramètres</button>
        <button type="button" onClick={() => setRaz(true)} className="min-h-[44px] text-sm font-bold text-gris underline">Tout remettre par défaut</button>
      </div>
      {raz && <Confirmation danger titre="Tout remettre par défaut ?" texte="Les coordonnées, les prix, les zones, le catalogue, les couleurs, les packs et le mot de passe reviennent aux valeurs d’origine. Les commandes et les devis ne changent pas." action="Tout remettre" fermer={() => setRaz(false)}
        valider={() => { majConfig({}); const v = lire(); setDepart(v); setF(v); notifier('Paramètres d’origine rétablis') }} />}
      {fenetre}
    </form>
  )
}
