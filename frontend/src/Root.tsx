import { useSyncExternalStore } from 'react'
import App from './App'
import MobileApp from './MobileApp'

// Phones are 500px wide and under. Above that, the desktop page is shown.
const phoneQuery = window.matchMedia('(max-width: 500px)')

function subscribe(onChange: () => void) {
  phoneQuery.addEventListener('change', onChange)
  return () => phoneQuery.removeEventListener('change', onChange)
}

function Root() {
  const isPhone = useSyncExternalStore(subscribe, () => phoneQuery.matches)
  return isPhone ? <MobileApp /> : <App />
}

export default Root
