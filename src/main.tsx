import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { RouterProvider } from 'react-router'
import './index.css'
import { homeServices, router } from './app/router'
import { HomeServicesProvider } from './features/home/home-services'
import { SnackbarProvider } from './components/ui/SnackbarProvider'

// The font rules are large, so they never hold up the first paint. If they fail
// to load, the system font stays.
void import('./fonts').catch(() => undefined)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <SnackbarProvider>
        <HomeServicesProvider value={homeServices}>
          <RouterProvider router={router} />
        </HomeServicesProvider>
      </SnackbarProvider>
    </MotionConfig>
  </StrictMode>,
)
