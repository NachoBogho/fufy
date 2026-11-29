import { Icon } from './Icon'

export function Header() {
  return (
    <header className="brand">
      <div className="brand__badge" aria-hidden="true">
        <Icon name="paw" size={22} />
      </div>
      <div className="brand__text">
        <span className="brand__name">FUFY</span>
        <h1 className="brand__title">Mochila transportadora de mascotas pequeñas</h1>
        <p className="brand__hint">
          <Icon name="hand" size={14} /> Arrastrá para girar · rueda o pellizco para zoom · tocá los puntos
        </p>
      </div>
    </header>
  )
}
