import { useEffect } from 'react'
import { TOUR_STEP_MS } from '../data/parts'
import { useViewerStore } from '../store/useViewerStore'

/** Avanza el recorrido guiado cada TOUR_STEP_MS mientras esté en reproducción. */
export function useTourRunner() {
  const playing = useViewerStore((s) => s.tourPlaying)
  const tick = useViewerStore((s) => s.tourTick)
  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => useViewerStore.getState().advanceTour(), TOUR_STEP_MS)
    return () => window.clearTimeout(id)
  }, [playing, tick])
}

/** Atajos: ← → zonas · Espacio recorrido · Esc / R reiniciar. */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const s = useViewerStore.getState()
      switch (e.key) {
        case 'ArrowRight':
          s.stepPart(1)
          break
        case 'ArrowLeft':
          s.stepPart(-1)
          break
        case 'Escape':
        case 'r':
        case 'R':
          s.resetView()
          break
        case ' ':
          if (t instanceof HTMLButtonElement) return // espacio = click del botón enfocado
          e.preventDefault()
          s.toggleTour()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
