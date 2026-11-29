import { useEffect, useRef } from 'react'
import { PARTS, TOUR_STEP_MS } from '../data/parts'
import { useViewerStore } from '../store/useViewerStore'
import { Icon } from './Icon'

/** Barra inferior de zonas + recorrido guiado. */
export function ZoneBar() {
  const active = useViewerStore((s) => s.activePartId)
  const playing = useViewerStore((s) => s.tourPlaying)
  const tick = useViewerStore((s) => s.tourTick)
  const { selectPart, toggleTour, resetView } = useViewerStore.getState()
  const listRef = useRef<HTMLDivElement>(null)

  // mantener visible el chip activo cuando la barra scrollea (celular)
  useEffect(() => {
    if (!active || !listRef.current) return
    const el = listRef.current.querySelector<HTMLElement>(`[data-id="${active}"]`)
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [active])

  return (
    <nav className="zonebar" aria-label="Zonas de la mochila">
      <button
        type="button"
        className="tour-btn"
        aria-pressed={playing}
        onClick={toggleTour}
        aria-label={playing ? 'Pausar recorrido guiado' : 'Reproducir recorrido guiado'}
      >
        <Icon name={playing ? 'pause' : 'play'} size={18} />
        <span>{playing ? 'Pausar' : 'Recorrido'}</span>
      </button>

      <div className="zones" ref={listRef}>
        {PARTS.map((p, i) => {
          const isActive = active === p.id
          return (
            <button
              key={p.id}
              type="button"
              data-id={p.id}
              className="zone"
              aria-current={isActive ? 'step' : undefined}
              data-active={isActive}
              onClick={() => selectPart(p.id)}
            >
              <span className="zone__num">{i + 1}</span>
              <span className="zone__label">{p.short}</span>
              {playing && isActive && (
                <span key={tick} className="zone__progress" style={{ animationDuration: `${TOUR_STEP_MS}ms` }} />
              )}
            </button>
          )
        })}
      </div>

      <button type="button" className="icon-btn zonebar__reset" onClick={resetView} aria-label="Reiniciar vista">
        <Icon name="reset" size={18} />
      </button>
    </nav>
  )
}
