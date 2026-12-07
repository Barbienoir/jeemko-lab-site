/* Couche « motion » : apparition des blocs au défilement, sans bibliothèque.
   Seuls les éléments sous la ligne de flottaison sont animés : ce qui est déjà visible
   reste net immédiatement. Désactivée si l'appareil demande moins d'animations. */
import { useEffect } from 'react'

const CIBLES = 'main section, main .grid > article, main .grid > .carte, main ul.grid > li, main ol.grid > li, main figure, main [data-apparition]'
export const reduit = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function useApparitions(cle) {
  useEffect(() => {
    if (reduit() || !('IntersectionObserver' in window)) return
    let obs
    const id = requestAnimationFrame(() => {
      const h = window.innerHeight
      obs = new IntersectionObserver((entrees) => {
        for (const e of entrees) if (e.isIntersecting) { e.target.classList.add('rv-on'); obs.unobserve(e.target) }
      }, { rootMargin: '0px 0px 6% 0px', threshold: 0 })
      document.querySelectorAll(CIBLES).forEach((el) => {
        if (el.closest('.rv') || el.classList.contains('rv') || el.closest('[role="dialog"]')) return
        const r = el.getBoundingClientRect()
        if (r.top < h * 0.92 || r.height === 0) return
        // Décalage en cascade entre éléments voisins d'une même grille (6 au plus)
        const freres = el.parentElement ? [...el.parentElement.children] : []
        const i = Math.min(5, Math.max(0, freres.indexOf(el) % 6))
        el.style.setProperty('--rv-i', i)
        el.classList.add('rv')
        obs.observe(el)
      })
    })
    return () => { cancelAnimationFrame(id); obs?.disconnect() }
  }, [cle])
}
