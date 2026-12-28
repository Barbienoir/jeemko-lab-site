import { useApp } from './store.jsx'
import { COULEURS, POLICES, fcfa, prixDepart, STATUTS, WHATSAPP } from './data.js'

const P = {
  recherche: 'M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm10 2-4.3-4.3',
  coeur: 'M12 20s-7-4.4-9.2-8.6C1.4 8.6 3 5 6.4 5c2 0 3.2 1.1 3.9 2.1h.1C11.1 6.1 12.4 5 14.4 5 17.8 5 19.4 8.6 18 11.4 16 15.6 12 20 12 20Z',
  panier: 'M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.2M9.5 20.5h.01M17 20.5h.01',
  maison: 'M3 11 12 4l9 7v8.5a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V11Z',
  grille: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  cube: 'M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Zm0 0v18M4 7.5l8 4.5 8-4.5',
  camion: 'M3 6h11v9H3zM14 9h4l3 3v3h-7M7 18.5a1.5 1.5 0 1 0 0-.01M17 18.5a1.5 1.5 0 1 0 0-.01',
  bouclier: 'M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Zm-3 9 2 2 4-4',
  horloge: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Zm0-13v4.5l3 2',
  ok: 'M5 12.5 10 17 19 7',
  fleche: 'M5 12h14m-5-5 5 5-5 5',
  retour: 'M19 12H5m5 5-5-5 5-5',
  bulle: 'M4 5h16v11H9l-5 4V5Z',
  croix: 'M6 6l12 12M18 6 6 18',
  envoi: 'M12 16V4m-5 5 5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  rotation: 'M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5',
  moins: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  poubelle: 'M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13',
  carte: 'M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  portefeuille: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 0 13-3v3m1.5 7h.01',
  idee: 'M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z',
  ecole: 'M3 9 12 4l9 5-9 5-9-5Zm4 2.5V16c0 1.5 2.5 3 5 3s5-1.5 5-3v-4.5',
  fichier: 'M7 3h7l5 5v13H7zM14 3v5h5',
  recu: 'M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21zM9 8h6M9 12h6M9 16h3',
  telecharger: 'M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14',
  telephone: 'M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5ZM11 18h2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2zM16 16h2v2h-2z',
  copie: 'M8 8h11v13H8zM5 16V3h11',
  profil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0',
  micro: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0M12 19v3',
  stop: 'M7 7h10v10H7z',
  etoile: 'M12 3.4l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.8l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.4Z',
  etincelle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 11l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z',
}

export function Icone({ nom, taille = 22, className = '', plein = false }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill={plein ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={P[nom]} />
    </svg>
  )
}

export function IconeWhatsApp({ taille = 22 }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1.1 2.7.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.3Z" />
    </svg>
  )
}

export const lienWhatsApp = (texte = 'Bonjour Jeemko Lab, j’ai une question.') =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texte)}`

/* Dessin vectoriel d'un objet, coloré et personnalisé */
export function Visuel({ produit, couleur = 'ambre', texte = '', police = 'grotesque', logo = null, className = '' }) {
  const c = (COULEURS.find((x) => x.id === couleur) || COULEURS[0]).hex
  const clair = ['ambre', 'blanc'].includes(couleur)
  const encre = clair ? '#171717' : '#F6F5EE'
  const f = (POLICES.find((x) => x.id === police) || POLICES[0]).css
  if (produit.photo) return <img src={produit.photo} alt={produit.nom} className={`h-full w-full object-cover ${className}`} loading="lazy" />
  const t = texte || ''
  const txt = (x, y, s, extra = {}) =>
    t ? <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontFamily={f} fontWeight="800" fontSize={s} fill={encre} {...extra}>{t}</text> : null
  const img = (x, y, w, h) => (logo ? <image href={logo} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid meet" /> : null)
  const formes = {
    etiquette: (
      <g>
        <path d="M60 18c-4 0-6 3-5 7 2 8 8 12 15 12" fill="none" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
        <path d="M70 34 120 58v80a10 10 0 0 1-10 10H30a10 10 0 0 1-10-10V58l50-24Z" fill={c} stroke="#00000022" strokeWidth="2" transform="rotate(-8 70 90)" />
        <circle cx="70" cy="56" r="7" fill="#F6F5EE" transform="rotate(-8 70 90)" />
        {t ? txt(70, 104, Math.max(14, 34 - t.length * 2.2), { transform: 'rotate(-8 70 90)' }) : <text x="70" y="106" textAnchor="middle" fontFamily='"Bricolage Grotesque"' fontWeight="800" fontSize="44" fill={encre} transform="rotate(-8 70 90)">J</text>}
        {img(45, 70, 50, 30)}
      </g>
    ),
    aimant: (<g><rect x="12" y="62" width="116" height="44" rx="12" fill={c} />{txt(70, 85, Math.max(12, 28 - t.length * 1.4))}{img(50, 66, 40, 36)}</g>),
    marque: (<g><rect x="52" y="10" width="36" height="130" rx="8" fill={c} /><circle cx="70" cy="24" r="5" fill="#F6F5EE" />{txt(70, 85, 15, { transform: 'rotate(-90 70 85)' })}</g>),
    clip: (<g>{[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${16 + i * 28} 60)`}><rect width="22" height="36" rx="11" fill={c} /><circle cx="11" cy="12" r="5" fill="#F6F5EE" /></g>)}</g>),
    bagage: (<g><rect x="22" y="44" width="96" height="70" rx="10" fill={c} /><rect x="60" y="50" width="20" height="6" rx="3" fill="#F6F5EE" />{txt(70, 86, Math.max(11, 22 - t.length))}</g>),
    support: (<g><path d="M30 130h80l-8-14H38z" fill={c} /><path d="M44 118 84 30l14 6-34 82z" fill={c} /><rect x="62" y="22" width="40" height="72" rx="7" fill="#171717" transform="rotate(24 82 58)" />{txt(70, 124, 11, { fill: encre })}{img(40, 112, 60, 14)}</g>),
    laptop: (<g><path d="M18 120h104l-12-40H30z" fill={c} /><rect x="28" y="36" width="84" height="48" rx="5" fill="#171717" transform="skewX(-6)" />{txt(70, 106, 12)}{img(46, 92, 48, 22)}</g>),
    serpent: (<g>{Array.from({ length: 9 }).map((_, i) => <rect key={i} x={14 + i * 12} y={70 + Math.sin(i / 1.4) * 22} width="14" height="18" rx="5" fill={c} stroke="#00000022" />)}<circle cx="124" cy={70 + Math.sin(8 / 1.4) * 22 + 5} r="3" fill="#171717" /></g>),
    chiffre: (<g><text x="70" y="88" textAnchor="middle" dominantBaseline="middle" fontFamily={f} fontWeight="800" fontSize="120" fill={c} stroke="#00000022">{t || '7'}</text></g>),
    arche: (<g><path d="M22 130V76a48 48 0 0 1 96 0v54h-18V76a30 30 0 0 0-60 0v54z" fill={c} />{txt(70, 118, 12, { fill: '#171717' })}</g>),
    pot: (<g><path d="M36 40h68l-6 96H42z" fill={c} /><path d="M36 40 70 34l34 6M52 40l4 96M88 40l-4 96" stroke="#00000022" strokeWidth="2" fill="none" />{txt(70, 90, Math.max(11, 20 - t.length))}{img(48, 70, 44, 40)}</g>),
    topper: (<g><path d="M50 150V96M90 150V96" stroke="#9A9A95" strokeWidth="4" /><rect x="14" y="52" width="112" height="46" rx="14" fill={c} />{txt(70, 76, Math.max(12, 28 - t.length * 1.3))}</g>),
  }
  return (
    <svg viewBox="0 0 140 150" className={className} role="img" aria-label={`${produit.nom}${t ? ' « ' + t + ' »' : ''}`}>
      {formes[produit.forme] || formes.aimant}
    </svg>
  )
}

export function Pastille({ children, ton = 'clair' }) {
  const t = { clair: 'bg-white/80 text-encre border border-white', ambre: 'bg-ambre text-encre', noir: 'bg-encre text-creme', vert: 'bg-valide text-white' }[ton]
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${t}`}>{children}</span>
}

// Micro-animations partagées : fondu d'une photo chargée, rebond d'un bouton
export const imageChargee = (e) => { e.currentTarget.classList.add('charge'); e.currentTarget.parentElement?.classList.add('fini') }
/* Le fond flouté passe par une variable CSS lue dans la feuille de style : une URL relative y serait
   résolue depuis /assets/ une fois le site compilé (404). On la rend absolue par rapport à la page. */
export const fondCss = (src) => ({ '--fond': `url("${new URL(src, document.baseURI).href}")` })
const rebond = (el) => { el.classList.remove('ajout-ok'); void el.offsetWidth; el.classList.add('ajout-ok') }

/* Image de carte : même cadre pour toutes les cartes, photo jamais rognée (object-contain)
   avec un fond flouté de la même photo. Les enfants (badges) se placent par-dessus. */
export function ImageCarte({ src, alt = '', ratio = 'aspect-[4/3]', className = '', children, fondu = false }) {
  return (
    <span className={`cadre-entier relative block overflow-hidden bg-[#EEF3F7] ${ratio} ${fondu ? 'cadre-photo' : ''} ${className}`} style={src ? fondCss(src) : undefined}>
      {src && <img src={src} alt={alt} loading="lazy" {...(fondu ? { onLoad: imageChargee, onError: imageChargee } : {})} className={`h-full w-full object-contain ${fondu ? 'img-fondu' : ''}`} />}
      {children}
    </span>
  )
}

export function CarteProduit({ p }) {
  const { aller, favoris, basculerFavori, ajouterAuPanier, panier } = useApp()
  const fav = favoris.includes(p.id)
  // Bouton panier actif tant que l'objet est dans le panier : le client voit ce qu'il a déjà choisi
  const qteChoisie = panier.filter((l) => l.id === p.id).reduce((n, l) => n + (l.qte || 1), 0)
  const choisi = qteChoisie > 0
  // Commande directe : modèle standard, couleur jaune, taille la plus petite, sans texte
  const commander = () => ajouterAuPanier({ id: p.id, couleur: 'ambre', couleurTexte: 'noir', texte: '', police: 'grotesque', taille: p.tailles === false || p.prixFixe ? 'M' : 'S', relief: 'relief', logo: null, qte: 1, stl: null, prix: prixDepart(p) })
  return (
    <article className="carte group relative flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:border-[#C3CFDA]">
      <a href={`#/produit/${p.id}`} className="flex flex-1 flex-col focus:outline-none">
        <ImageCarte src={p.images?.[0] || p.photo} alt={p.nom} fondu={!!(p.images?.[0] || p.photo)} className="m-1.5 rounded-2xl bg-[#EEF2F6] sm:m-2">
          {!(p.images?.[0] || p.photo) && <Visuel produit={p} className="absolute inset-0 m-auto h-[78%] w-[78%]" />}
          {p.badge && <span className="absolute left-3 top-3"><Pastille ton="ambre">{p.badge}</Pastille></span>}
        </ImageCarte>
        <div className="flex flex-1 flex-col gap-1 px-3 pb-3 pt-2 sm:p-3.5">
          <h3 className="line-clamp-2 min-h-[2.75em] font-sans text-[15px] font-bold leading-snug sm:text-[17px]">{p.nom}</h3>
          <p className="text-[15px] font-extrabold">{p.prixFixe || p.tailles === false ? '' : 'dès '}{fcfa(prixDepart(p))}</p>
          <p className="flex items-center gap-1 text-xs font-semibold text-gris"><Icone nom="horloge" taille={14} /> Fabriqué en {p.delai}</p>
        </div>
      </a>
      <button type="button" onClick={() => basculerFavori(p.id)} aria-pressed={fav} aria-label={fav ? `Retirer ${p.nom} des favoris` : `Ajouter ${p.nom} aux favoris`} className="btn-fav absolute right-2.5 top-2.5 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-encre shadow-sm hover:bg-white">
        <Icone nom="coeur" plein={fav} />
      </button>
      {/* Personnaliser et commander directement : toujours visibles */}
      <div className="flex items-center gap-1.5 px-3 pb-3 sm:gap-2 sm:px-3.5 sm:pb-3.5">
        {p.forme
          ? <button type="button" onClick={() => aller(`studio/${p.id}`)} className="btn-primaire min-w-0 flex-1 !min-h-[42px] !px-2 text-[13px] sm:!px-3 sm:text-sm">Personnaliser</button>
          : <a href={`#/produit/${p.id}`} className="btn-primaire min-w-0 flex-1 !min-h-[42px] !px-2 text-[13px] sm:!px-3 sm:text-sm">Commander</a>}
        {p.forme && <button type="button" onClick={(e) => { rebond(e.currentTarget); commander() }} aria-pressed={choisi} aria-label={choisi ? `${p.nom} est dans le panier (${qteChoisie}). Ajouter un exemplaire` : `Ajouter ${p.nom} au panier, sans personnalisation`} title={choisi ? 'Dans le panier : ajouter un exemplaire' : 'Ajouter au panier'} className={`relative grid h-[42px] w-[42px] flex-none place-items-center rounded-xl border-2 border-ambre text-encre transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_36px_-12px_rgba(244,189,63,.95)] ${choisi ? 'btn-panier-actif bg-ambre !text-[#0E1621] shadow-[0_14px_28px_-12px_rgba(244,189,63,.95)]' : 'bg-white shadow-lueur hover:bg-ambre'}`}>
          <Icone nom="panier" taille={20} plein={false} />
          {choisi && <span key={qteChoisie} className="badge-saut absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-encre px-1 text-[11px] font-extrabold text-ambre ring-2 ring-white">{qteChoisie > 1 ? qteChoisie : <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 10 17 19 7" /></svg>}</span>}
        </button>}
      </div>
    </article>
  )
}

export function Reassurance({ sombre = false }) {
  const items = [
    ['carte', 'Fabriqué à Dakar'],
    ['horloge', '24 à 72 h'],
    ['portefeuille', 'Acompte 50 %, solde à la livraison'],
    ['cube', 'Aperçu 3D avant de payer'],
  ]
  return (
    <ul className={`flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold ${sombre ? 'text-creme' : 'text-encre'}`}>
      {items.map(([i, t]) => (<li key={t} className="flex items-center gap-2"><Icone nom={i} taille={18} />{t}</li>))}
    </ul>
  )
}

export function Fil({ etape }) {
  return (
    <ol className="relative flex flex-col gap-5" aria-label="Avancement de la commande">
      {STATUTS.map((s, i) => {
        const fait = i < etape, actuel = i === etape
        return (
          <li key={s} className="relative flex items-start gap-3.5">
            {i < STATUTS.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-4px)] w-[3px] rounded ${i < etape ? 'bg-encre' : 'bg-pierre'}`} aria-hidden="true" />}
            <span className={`relative z-10 grid h-8 w-8 flex-none place-items-center rounded-full border-[3px] ${fait ? 'border-encre bg-encre text-ambre' : actuel ? 'border-encre bg-ambre text-encre' : 'border-pierre bg-white text-gris'}`}>
              {fait ? <Icone nom="ok" taille={16} /> : <span className="text-xs font-extrabold">{i + 1}</span>}
            </span>
            <span className="pt-1">
              <span className={`block font-bold ${!fait && !actuel ? 'text-gris' : ''}`}>{s}{actuel && <span className="ml-2 align-middle"><Pastille ton="ambre">En cours</Pastille></span>}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function TitrePage({ surtitre, titre, children }) {
  return (
    <header className="mb-6">
      {surtitre && <p className="surtitre mb-2">{surtitre}</p>}
      <h1 className="text-[32px] font-extrabold leading-[1.05] tracking-tight md:text-5xl">{titre}</h1>
      {children && <p className="mt-3 max-w-2xl text-[17px] text-gris">{children}</p>}
    </header>
  )
}

export const Conteneur = ({ children, className = '' }) => <div className={`mx-auto w-full max-w-6xl px-4 md:px-8 ${className}`}>{children}</div>

/* Timeline du parcours d'achat : chaque étape passée reçoit une coche animée */
const PARCOURS = ['Panier', 'Livraison', 'Paiement', 'Validation']
export function TimelineCommande({ etape, direct = false }) {
  return (
    <ol className="relative mb-7 grid grid-cols-4" aria-label="Étapes de la commande">
      {(direct ? ['Votre objet', ...PARCOURS.slice(1)] : PARCOURS).map((t, i) => {
        const fait = i < etape, actuel = i === etape
        return (
          <li key={t} aria-current={actuel ? 'step' : undefined} className="relative flex flex-col items-center gap-1.5 text-center">
            {i > 0 && (
              <span className="absolute right-1/2 top-[17px] h-1 w-full -translate-y-1/2 overflow-hidden rounded-full bg-pierre" aria-hidden="true">
                <span className="block h-full rounded-full bg-valide transition-[width] duration-700 ease-out" style={{ width: i <= etape ? '100%' : '0%', transitionDelay: `${(i - 1) * 120}ms` }} />
              </span>
            )}
            <span className={`relative z-10 grid h-9 w-9 place-items-center rounded-full border-[3px] text-sm font-extrabold transition-colors duration-500 ${fait ? 'border-valide bg-valide text-white' : actuel ? 'border-encre bg-ambre text-encre shadow-lueur' : 'border-pierre bg-white text-gris'}`}>
              {fait ? (
                <svg key={`v${i}-${etape}`} viewBox="0 0 24 24" width="18" height="18" className="coche-pop" aria-hidden="true" style={{ animationDelay: `${i * 120}ms` }}>
                  <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" className="coche-trait" style={{ animationDelay: `${i * 120 + 120}ms` }} />
                </svg>
              ) : i + 1}
              {actuel && <span className="absolute inset-0 animate-ping rounded-full border-2 border-ambre opacity-60" aria-hidden="true" />}
            </span>
            <span className={`text-xs font-bold sm:text-sm ${fait ? 'text-valide' : actuel ? 'text-encre' : 'text-gris'}`}>{t}<span className="sr-only">{fait ? ' : terminé' : actuel ? ' : en cours' : ''}</span></span>
          </li>
        )
      })}
    </ol>
  )
}

/* Accès à l'espace atelier (administration), réservé à l'équipe */
export function AccesAtelier({ className = '' }) {
  return (
    <a href="#/admin" className={`carte flex min-h-[56px] items-center gap-3 p-4 hover:border-encre ${className}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="flex-none text-olive" aria-hidden="true"><path d="M6 11h12v9H6v-9Zm2 0V8a4 4 0 0 1 8 0v3" /></svg>
      <span className="min-w-0 flex-1"><b className="block">Espace atelier (admin)</b><span className="text-sm text-gris">Commandes, production, catalogue et devis. Réservé à l’équipe Jeemko Lab.</span></span>
      <Icone nom="fleche" taille={20} className="flex-none" />
    </a>
  )
}
