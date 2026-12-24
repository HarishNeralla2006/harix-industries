import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Mounted directly without React StrictMode dev double-mount so WebGL/Draco assets only initialize once
createRoot(document.getElementById('root')!).render(<App />)
