import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// Sin <StrictMode>: el doble montaje de desarrollo desmonta y recrea los
// roots internos de <Html> (drei) durante el render y algunos hotspots se pierden.
createRoot(document.getElementById('root')!).render(<App />)
