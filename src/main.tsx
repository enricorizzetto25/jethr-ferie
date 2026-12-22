import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Prototipo } from './prototipo/Prototipo'
import './stili/index.css'

const soloApp = new URLSearchParams(location.search).get('vista') === 'app'

createRoot(document.getElementById('root')!).render(<StrictMode>{soloApp ? <App /> : <Prototipo />}</StrictMode>)
