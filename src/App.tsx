import { useProgress } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { HOME_POSE } from './data/parts'
import { Experience } from './three/Experience'
import { Header } from './ui/Header'
import { useKeyboardShortcuts, useTourRunner } from './ui/hooks'
import { InfoPanel } from './ui/InfoPanel'
import { Toolbar } from './ui/Toolbar'
import { ZoneBar } from './ui/ZoneBar'

function Loader() {
  const { active, progress } = useProgress()
  if (!active) return null
  return (
    <div className="loader" role="status">
      <div className="loader__bar">
        <span style={{ width: `${progress}%` }} />
      </div>
      Cargando modelo… {Math.round(progress)}%
    </div>
  )
}

export default function App() {
  useTourRunner()
  useKeyboardShortcuts()

  return (
    <div className="app">
      <Canvas
        className="stage"
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ fov: 32, near: 0.1, far: 100, position: HOME_POSE.position }}
      >
        <Suspense fallback={null}>
          <Experience />
        </Suspense>
      </Canvas>

      <Header />
      <Toolbar />
      <InfoPanel />
      <ZoneBar />
      <Loader />
    </div>
  )
}
