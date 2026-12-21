import { useEffect, useState } from 'react'
import { useApp } from './store.jsx'
import { UNIVERS, dansUnivers, PRODUITS, COULEURS, REALISATIONS, INSPIRATIONS, FAQ, fcfa, prixDepart, TELEPHONE, EMAIL } from './data.js'
import { Icone, Visuel, CarteProduit, ImageCarte, TitrePage, Conteneur, Pastille, lienWhatsApp, IconeWhatsApp } from './ui.jsx'
import { AvisProduit, NoteProduit, Temoignages } from './avis.jsx'

export function Fiche() {
  const { route, aller, favoris, basculerFavori, ajouterAuPanier, commanderDirect } = useApp()
  const p = PRODUITS.find((x) => x.id === route.id) || PRODUITS[0]
  const [couleur, setCouleur] = useState('ambre')
  const [vue, setVue] = useState(0)
  const demandeAvis = route.query.get('avis') === '1' // lien « Donner mon avis » depuis le suivi d'une commande livrée
  const [onglet, setOnglet] = useState(demandeAvis ? 'avis' : 'desc')
  useEffect(() => { if (demandeAvis) setTimeout(() => document.getElementById('infos-produit')?.scrollIntoView({ behavior: 'smooth' }), 350) }, [demandeAvis])
  const voirAvis = () => { setOnglet('avis'); document.getElementById('infos-produit')?.scrollIntoView({ behavior: 'smooth' }) }
  const fav = favoris.includes(p.id)
  const similaires = PRODUITS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4)
  const photos = [...new Set([...(p.images || []), ...(p.photo ? [p.photo] : [])])]
  const galerie = [...(p.photo ? [] : [{ nom: 'Votre modèle' }]), ...photos.map((img, i) => ({ nom: i === 0 && p.photo ? 'Photo' : 'Exemple', img }))].slice(0, 4)
  return (
    <Conteneur className="py-6">
      <nav aria-label="Fil d'Ariane" className="mb-4 text-sm text-gris"><a href="#/" className="hover:underline">Accueil</a>{UNIVERS.find((u) => dansUnivers(p, u)) && <> › <a href={`#/univers/${UNIVERS.find((u) => dansUnivers(p, u)).id}`} className="hover:underline">{UNIVERS.find((u) => dansUnivers(p, u)).nom}</a></>} › <span className="font-semibold text-encre">{p.nom}</span></nav>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-2">
        <div className="min-w-0">
          <div className="carte relative aspect-square overflow-hidden bg-gradient-to-br from-white to-glace/70">
            {galerie[vue].img ? <img src={galerie[vue].img} alt={`${p.nom}, ${galerie[vue].nom}`} className="absolute inset-0 h-full w-full object-cover" />
              : <Visuel produit={p} couleur={couleur} className={`absolute inset-0 m-auto ${p.photo ? '' : 'h-[80%] w-[80%]'} transition-transform duration-300`} />}
            <span className="absolute bottom-3 left-3"><Pastille>{vue + 1} / {galerie.length} · {galerie[vue].nom}</Pastille></span>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {galerie.map((v, i) => (<button key={i} type="button" onClick={() => setVue(i)} aria-label={`Vue ${i + 1} : ${v.nom}`} aria-pressed={vue === i} className={`carte aspect-square overflow-hidden ${v.img ? '' : 'p-1.5'} ${vue === i ? '!border-encre border-2' : ''}`}>{v.img ? <img src={v.img} alt="" className="h-full w-full object-cover" /> : <Visuel produit={p} couleur={couleur} className="h-full w-full" />}</button>))}
          </div>
        </div>
        <div>
          <div className="mb-3 flex flex-wrap gap-2">{p.badge && <Pastille ton="ambre">{p.badge}</Pastille>}<Pastille ton="vert"><Icone nom="ok" taille={14} /> Fabriqué à Dakar</Pastille></div>
          <h1 className="text-[34px] font-extrabold leading-tight md:text-5xl">{p.nom}</h1>
          <NoteProduit id={p.id} ouvrir={voirAvis} />
          <p className="mt-3 text-lg text-gris">{p.desc}</p>
          <p className="mt-4 text-3xl font-extrabold">{p.prixFixe || p.tailles === false ? '' : 'dès '}{fcfa(prixDepart(p))}</p>
          <p className="mt-1 flex items-center gap-1.5 font-semibold"><Icone nom="horloge" taille={18} /> Fabriqué en {p.delai} après l'acompte</p>
          <div className="mt-6">
            <p className="etiquette">Couleur : {COULEURS.find((c) => c.id === couleur).nom}</p>
            <div className="flex flex-wrap gap-2.5">
              {COULEURS.map((c) => (
                <button key={c.id} type="button" disabled={c.rupture} onClick={() => setCouleur(c.id)} aria-pressed={couleur === c.id} aria-label={`${c.nom}${c.rupture ? ', indisponible' : ''}`} title={c.rupture ? `${c.nom} : indisponible` : c.nom}
                  className={`relative h-11 w-11 rounded-full border-2 ${couleur === c.id ? 'border-encre ring-2 ring-encre ring-offset-2 ring-offset-creme' : 'border-pierre'} disabled:cursor-not-allowed disabled:opacity-40`} style={{ background: c.hex }}>
                  {c.rupture && <span className="absolute left-1/2 top-1/2 h-[2px] w-12 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-encre" aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap xl:flex-nowrap">
            {p.forme ? <>
              <button type="button" onClick={() => aller(`studio/${p.id}`)} className="btn-primaire flex-1 whitespace-nowrap text-base"><Icone nom="cube" /> Personnaliser ce modèle</button>
              <button type="button" onClick={() => ajouterAuPanier({ id: p.id, couleur, texte: '', police: 'grotesque', taille: 'S', qte: 1 })} className="btn-contour flex-1 whitespace-nowrap text-base"><Icone nom="panier" /> Ajouter au panier</button>
            </> : <>
              <button type="button" onClick={() => commanderDirect({ id: p.id, couleur, texte: '', police: 'grotesque', taille: 'S', qte: 1 })} className="btn-primaire flex-1 whitespace-nowrap text-base">Commander <Icone nom="fleche" /></button>
              <a href={lienWhatsApp(`Bonjour Jeemko Lab, je voudrais une variante de « ${p.nom} » (taille, couleur ou détail).`)} target="_blank" rel="noreferrer" className="btn-contour flex-1 whitespace-nowrap text-base"><IconeWhatsApp /> Demander une variante</a>
            </>}
            <div className="flex gap-3">
              {!p.forme && <button type="button" onClick={() => ajouterAuPanier({ id: p.id, couleur, texte: '', police: 'grotesque', taille: 'S', qte: 1 })} aria-label="Ajouter au panier" title="Ajouter au panier (pour commander plusieurs objets)" className="btn-contour flex-1 !px-3 sm:flex-none"><Icone nom="panier" /><span className="sm:sr-only">Ajouter au panier</span></button>}
              <button type="button" onClick={() => basculerFavori(p.id)} aria-pressed={fav} aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} className="btn-contour btn-fav !px-3"><Icone nom="coeur" plein={fav} /></button>
            </div>
          </div>
          <a href="#/pro" className="mt-4 inline-flex items-center gap-1.5 font-bold text-olive underline underline-offset-4"><Icone nom="ecole" taille={18} /> Commander en lot (entreprises, écoles)</a>
          <ul className="carte mt-6 grid grid-cols-2 gap-4 p-4 text-sm">
            <li className="flex gap-2"><Icone nom="cube" /><span><b className="block">PLA+</b>couches de 0,2 mm</span></li>
            <li className="flex gap-2"><Icone nom="grille" /><span><b className="block">Dimensions</b>{p.dims}</span></li>
            <li className="flex gap-2"><Icone nom="portefeuille" /><span><b className="block">Acompte 50 %</b>Wave ou Orange Money</span></li>
            <li className="flex gap-2"><Icone nom="camion" /><span><b className="block">Livraison</b>Dakar et régions</span></li>
          </ul>
        </div>
      </div>
      <section id="infos-produit" className="mt-10 scroll-mt-28">
        <div role="tablist" aria-label="Informations produit" className="flex gap-1 border-b border-pierre sm:gap-2">
          {[['desc', 'Description'], ['dims', 'Dimensions et matière'], ['avis', 'Avis clients']].map(([id, t]) => (
            <button key={id} role="tab" type="button" aria-selected={onglet === id} onClick={() => setOnglet(id)} className={`-mb-px min-h-[44px] border-b-[3px] px-2 text-[15px] font-bold sm:px-3 sm:text-base ${onglet === id ? 'border-ambre' : 'border-transparent text-gris'}`}>{t}</button>
          ))}
        </div>
        <div role="tabpanel" className="max-w-2xl py-5 text-[16px] leading-relaxed">
          {onglet === 'desc' && <p>{p.desc} Chaque objet est contrôlé avant envoi : finitions, solidité, lisibilité du texte.</p>}
          {onglet === 'dims' && <p>{p.dims} · PLA+ d'origine végétale · poids indicatif {p.g} g · impression d'environ {Math.round(p.h * 60)} min.</p>}
          {onglet === 'avis' && <AvisProduit key={p.id} p={p} formulaireOuvert={demandeAvis} />}
        </div>
      </section>
      {similaires.length > 0 && (<section className="mt-6"><h2 className="mb-4 text-2xl font-extrabold">Dans la même catégorie</h2><div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{similaires.map((x) => <CarteProduit key={x.id} p={x} />)}</div></section>)}
    </Conteneur>
  )
}

export function Favoris() {
  const { favoris } = useApp()
  const l = PRODUITS.filter((p) => favoris.includes(p.id))
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Mes envies" titre="Mes favoris">Enregistrés dans votre compte. Retrouvez-les quand vous voulez.</TitrePage>
      {l.length ? <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{l.map((p) => <CarteProduit key={p.id} p={p} />)}</div> : (
        <div className="carte p-10 text-center"><Icone nom="coeur" taille={40} className="mx-auto text-gris" /><p className="mt-3 text-lg font-bold">Aucun favori pour l'instant.</p><p className="text-gris">Touchez le cœur d'un objet pour le garder ici.</p><a href="#/catalogue" className="btn-primaire mt-5">Parcourir le catalogue</a></div>
      )}
    </Conteneur>
  )
}

export function Realisations() {
  return (
    <>
    <Conteneur className="py-8">
      <TitrePage surtitre="Réalisations" titre="Déjà imprimé à Dakar">De vraies photos de nos impressions, non retouchées. PLA+, couches de 0,2 mm, contrôle qualité avant envoi.</TitrePage>
      <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        {REALISATIONS.map((r) => (
          <figure key={r.src} className="carte flex h-full flex-col overflow-hidden">
            <ImageCarte src={r.src} alt={r.titre} />
            <figcaption className="p-3"><b className="block truncate text-[15px]">{r.titre}</b><span className="line-clamp-2 text-sm text-gris">{r.legende}</span></figcaption>
          </figure>
        ))}
      </div>
      <section className="mt-12" aria-labelledby="idees">
        <h2 id="idees" className="text-2xl font-extrabold md:text-3xl">Idées que l’atelier peut imprimer</h2>
        <p className="mt-1 text-gris">Photos d’illustration : votre objet est fabriqué à Dakar dans la couleur de votre choix.</p>
        <div className="mt-5 grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {INSPIRATIONS.map((r) => (
            <a key={r.src} href={`#/catalogue?cat=${r.cat}`} className="carte group flex h-full flex-col overflow-hidden">
              <ImageCarte src={r.src} alt={r.titre} />
              <span className="flex items-center justify-between gap-2 p-3 text-[15px] font-bold">{r.titre}<Icone nom="fleche" taille={16} /></span>
            </a>
          ))}
        </div>
      </section>
      <div className="carte mt-8 p-6"><h2 className="text-2xl font-extrabold">Nos finitions PLA+</h2><p className="mt-2 max-w-2xl text-gris">Le PLA+ est un plastique d'origine végétale, solide et agréable au toucher. Les fines lignes visibles de près sont les couches d'impression : c'est la signature de l'objet imprimé en 3D.</p></div>
    </Conteneur>
    <Temoignages />
    </>
  )
}

export function Aide() {
  return (
    <Conteneur className="py-8">
      <TitrePage surtitre="Aide" titre="Questions fréquentes" />
      <div className="max-w-3xl space-y-3">
        {FAQ.map((f) => (<details key={f.q} className="carte group p-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[17px] font-bold">{f.q}<Icone nom="plus" className="transition-transform group-open:rotate-45" /></summary><p className="mt-3 text-gris">{f.r}</p></details>))}
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <a href="#/assistant" className="btn-primaire"><Icone nom="etincelle" /> Décrire mon idée à l'assistant</a>
        <a href={lienWhatsApp()} target="_blank" rel="noreferrer" className="btn-noir"><IconeWhatsApp /> Écrire à l'atelier</a>
      </div>
      <p className="mt-6 text-gris">Atelier Jeemko Lab, Yeumbeul (Dakar) · WhatsApp et téléphone : <a className="font-bold text-encre underline" href={`tel:+221${TELEPHONE.replace(/ /g, '')}`}>+221 {TELEPHONE}</a> · E-mail : <a className="font-bold text-encre underline" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
    </Conteneur>
  )
}
