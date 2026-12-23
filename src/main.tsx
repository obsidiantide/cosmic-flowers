import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './motion'
import './index.css'
import { followPointer, glideWheel } from './anim'
import App from './App.tsx'

followPointer()
glideWheel()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
