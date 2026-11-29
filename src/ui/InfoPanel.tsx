import { REAL_SPECS } from '../config/dimensions'
import { PARTS, PART_MAP, type PartDef } from '../data/parts'
import { useViewerStore } from '../store/useViewerStore'
import { Icon, type IconName } from './Icon'

const pad = (n: number) => String(n).padStart(2, '0')

const FEATURES: { icon: IconName; label: string }[] = [
  { icon: 'shield', label: 'Segura' },
  { icon: 'feather', label: 'Liviana' },
  { icon: 'fold', label: 'Plegable' },
  { icon: 'base', label: 'Base rígida' },
  { icon: 'wind', label: 'Respirable' },
]

function Overview() {
  const playTour = useViewerStore((s) => s.playTour)
  return (
    <div className="overview">
      <p className="eyebrow">Medidas principales</p>
      <dl className="dims">
        <div>
          <dt>Alto</dt>
          <dd>{REAL_SPECS.heightCm}<small>cm</small></dd>
        </div>
        <div>
          <dt>Ancho</dt>
          <dd>{REAL_SPECS.widthCm}<small>cm</small></dd>
        </div>
        <div>
          <dt>Prof.</dt>
          <dd>{REAL_SPECS.depthCm}<small>cm</small></dd>
        </div>
      </dl>
      <p className="overview__note">Aprox. · Plegada: {REAL_SPECS.foldedHeightCm} cm de alto</p>
      <ul className="features" aria-label="Características">
        {FEATURES.map((f) => (
          <li key={f.label}>
            <span className="features__icon"><Icon name={f.icon} size={18} /></span>
            {f.label}
          </li>
        ))}
      </ul>
      <button type="button" className="cta" onClick={playTour}>
        <Icon name="play" size={16} /> Iniciar recorrido guiado
      </button>
    </div>
  )
}

function PartSheet({ part }: { part: PartDef }) {
  const channels = useViewerStore((s) => s.channels)
  const { toggleChannel, stepPart, resetView } = useViewerStore.getState()
  const idx = PARTS.indexOf(part)

  return (
    <div className="sheet" key={part.id}>
      <div className="sheet__head">
        <span className="sheet__index">
          {pad(idx + 1)} <span>/ {pad(PARTS.length)}</span>
        </span>
        <button type="button" className="icon-btn" onClick={resetView} aria-label="Cerrar ficha y volver a la vista general">
          <Icon name="close" size={18} />
        </button>
      </div>

      <div className="sheet__title">
        <span className="sheet__icon"><Icon name={part.icon} size={22} /></span>
        <div>
          <h2>{part.title}</h2>
          <p>{part.tagline}</p>
        </div>
      </div>

      <p className="sheet__desc">{part.description}</p>

      <div className="sheet__actions">
        {part.actions.map((a) => {
          const on = channels[a.channel]
          return (
            <button
              key={a.channel}
              type="button"
              className="action"
              aria-pressed={on}
              onClick={() => toggleChannel(a.channel)}
            >
              <span className="action__switch" aria-hidden="true" />
              {on ? a.labelClose : a.labelOpen}
            </button>
          )
        })}
      </div>

      <dl className="specs">
        {part.specs.map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="sheet__nav">
        <button type="button" className="ghost" onClick={() => stepPart(-1)}>
          <Icon name="chevL" size={16} /> Anterior
        </button>
        <button type="button" className="ghost" onClick={() => stepPart(1)}>
          Siguiente <Icon name="chevR" size={16} />
        </button>
      </div>
    </div>
  )
}

export function InfoPanel() {
  const activeId = useViewerStore((s) => s.activePartId)
  const part = activeId ? PART_MAP[activeId] : null
  return (
    <aside className="panel" data-mode={part ? 'part' : 'overview'} aria-live="polite" aria-label="Ficha técnica">
      {part ? <PartSheet key={part.id} part={part} /> : <Overview />}
    </aside>
  )
}
