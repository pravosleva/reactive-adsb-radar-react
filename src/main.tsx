import 'leaflet/dist/leaflet.css'
import './styles.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'

const container = document.getElementById('radar-app')
if (container) {
  createRoot(container).render(<App />)
}
