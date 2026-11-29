import { useState } from 'react'
import { CHANNELS } from '../config/channels'
import { useViewerStore } from '../store/useViewerStore'
import { exportBaseGLB } from '../three/modelHandle'
import { Icon, type IconName } from './Icon'

function ToolButton({
  icon,
  label,
  pressed,
  onClick,
  disabled,
}: {
  icon: IconName
  label: string
  pressed?: boolean
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className="tool"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon name={icon} />
      <span className="tool__tip">{label}</span>
    </button>
  )
}

export function Toolbar() {
  const autoRotate = useViewerStore((s) => s.autoRotate)
  const showMeasures = useViewerStore((s) => s.showMeasures)
  const showHotspots = useViewerStore((s) => s.showHotspots)
  const anyOpen = useViewerStore((s) => CHANNELS.some((c) => s.channels[c]))
  const { toggleAutoRotate, toggleMeasures, toggleHotspots, openAll, closeAll, resetView } =
    useViewerStore.getState()
  const [exporting, setExporting] = useState(false)

  const onExport = async () => {
    setExporting(true)
    try {
      await exportBaseGLB()
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="toolbar" role="toolbar" aria-label="Controles de la vista">
      <ToolButton icon="reset" label="Reiniciar vista" onClick={resetView} />
      <ToolButton icon="rotate" label="Giro automático" pressed={autoRotate} onClick={toggleAutoRotate} />
      <ToolButton icon="ruler" label="Mostrar medidas" pressed={showMeasures} onClick={toggleMeasures} />
      <ToolButton icon="dots" label="Mostrar puntos" pressed={showHotspots} onClick={toggleHotspots} />
      <ToolButton
        icon="box"
        label={anyOpen ? 'Cerrar todo' : 'Abrir todo'}
        pressed={anyOpen}
        onClick={anyOpen ? closeAll : openAll}
      />
      <ToolButton
        icon="download"
        label={exporting ? 'Exportando…' : 'Exportar GLB base (para Blender)'}
        onClick={onExport}
        disabled={exporting}
      />
    </div>
  )
}
