import React from 'react'
import ReactDOM from 'react-dom/client'
// Fonts are bundled with the app (no request to Google): Inter for text, Merriweather for headings.
import '@fontsource-variable/inter'
import '@fontsource/merriweather/400.css'
import '@fontsource/merriweather/700.css'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
