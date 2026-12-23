import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

// The build leaves each page's HTML in #root for search engines (scripts/prerender-plugin.js). Clear it before drawing the real page.
const container = document.getElementById('root')
container.textContent = ''
container.removeAttribute('data-prerendered')

createRoot(container).render(
    <StrictMode>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </StrictMode>,
)
