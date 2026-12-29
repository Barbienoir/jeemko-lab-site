/* V3 · Signature visuelle : « le fil ».
   Un fil de filament rouge (#CE0033) relie les étapes, et l'objet s'imprime couche par couche à mesure que la commande avance.
   Le rouge ne sert ici qu'au tracé. Chaque état porte aussi une icône et un texte : la couleur n'est jamais seule. */
import { Icone } from './ui.jsx'
import { COULEURS } from './data.js'
import { etapesSuivi, estAnnulee, avancement } from './etapes.js'

const N = 16
const largeur = (i) => 54 + 46 * Math.sin((i / (N - 1)) * Math.PI * 0.92 + 0.12)

/* L'objet se construit : couches pleines dans la couleur commandée, couches à venir en pointillé */
export function ObjetEnCouches({ part = 0, couleur, className = '' }) {
  const hex = COULEURS.find((c) => c.nom === couleur || c.id === couleur)?.hex || '#F4BD3F'
  const faites = Math.round(part * N), H = 9, BASE = 186
  const y = BASE - faites * H, fini = faites >= N
  return (
    <svg viewBox="0 0 200 210" className={className} role="img" aria-label={fini ? 'Objet terminé' : `Objet imprimé à ${Math.round(part * 100)} %`}>
      <rect x="28" y={BASE + 2} width="144" height="9" rx="4.5" className="fill-encre" />
      {Array.from({ length: N }, (_, i) => {
        const w = largeur(i), plein = i < faites
        return <rect key={i} x={100 - w / 2} y={BASE - (i + 1) * H} width={w} height={H - 1} rx="3.5" fill={plein ? hex : 'none'} stroke={plein ? 'rgba(14,22,33,.28)' : 'currentColor'} strokeOpacity={plein ? 1 : 0.35} strokeWidth="1" strokeDasharray={plein ? undefined : '3 4'} className={plein ? 'couche-monte' : ''} style={plein ? { animationDelay: `${i * 45}ms` } : undefined} />
      })}
      {!fini && (
        <g>
          <path d={`M100 ${y - 24} C 104 ${Math.max(4, y - 46)}, 150 ${Math.max(6, y - 40)}, 186 4`} fill="none" stroke="#CE0033" strokeWidth="3" strokeLinecap="round" />
          <path d={`M90 ${y - 24}h20v10l-7 9h-6l-7-9z`} className="fill-encre" />
        </g>
      )}
    </svg>
  )
}

const dateFr = (d) => new Date(d).toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short' })

/* Les 6 étapes du client reliées par le fil : vertical sur téléphone, horizontal à partir de la tablette */
export function FilSuivi({ c }) {
  const etapes = etapesSuivi(c), annulee = estAnnulee(c)
  return (
    <ol className="md:grid md:grid-cols-6" aria-label="Avancement de votre commande">
      {etapes.map((e, i) => {
        const actuel = e.actuel && !annulee, fait = e.fait
        return (
          <li key={e.nom} aria-current={actuel ? 'step' : undefined} className="relative flex min-h-[52px] items-start gap-3.5 pb-3 last:min-h-0 last:pb-0 md:block md:min-h-0 md:pb-0 md:text-center">
            {i > 0 && <span aria-hidden="true" className={`absolute -top-3 left-[15px] h-3 w-1 md:hidden ${fait || actuel ? 'bg-fil' : 'fil-attente-v'}`} />}
            {i < 5 && <span aria-hidden="true" className={`absolute bottom-3 left-[15px] top-8 w-1 md:hidden ${fait ? 'bg-fil' : 'fil-attente-v'}`} />}
            {i > 0 && <span aria-hidden="true" className={`absolute right-1/2 top-[14px] hidden h-1 w-full md:block ${fait || actuel ? 'bg-fil' : 'fil-attente-h'}`} />}
            <span className={`relative z-10 grid h-8 w-8 flex-none place-items-center rounded-full md:mx-auto ${fait ? 'bg-encre text-creme' : actuel ? 'border-[3px] border-fil bg-white text-encre' : 'border-2 border-[#C3CFDA] bg-white text-gris'}`}>
              {fait ? <Icone nom="ok" taille={17} /> : <span className="text-[13px] font-extrabold">{i + 1}</span>}
            </span>
            <span className="pt-1 md:mt-2 md:block md:px-1 md:pt-0">
              <b className={`block text-[15px] leading-tight md:text-sm lg:text-[15px] ${fait || actuel ? '' : 'font-semibold text-gris'}`}>{e.nom}</b>
              <span className="block text-[13px] text-gris">{actuel ? 'En cours' : e.date ? dateFr(e.date) : ''}<span className="sr-only">{fait ? ' : terminé' : actuel ? '' : ' : à venir'}</span></span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export const DessinCommande = ({ c, className }) => <ObjetEnCouches part={avancement(c)} couleur={c.lignes[0]?.couleur} className={className} />
