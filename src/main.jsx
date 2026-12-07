import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './sombre.css'
import './preferences.js'
import './traduction.js'
import App from './App.jsx'
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
