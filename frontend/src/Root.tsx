import { useSyncExternalStore } from 'react'
import App from './App'
import App600to800 from './App600to800'
import MobileApp from './MobileApp'

// Three pages, chosen by the window width:
//   600px and under  -> the phone page (it stops growing at 450px)
//   601px to 800px   -> the 600-800 page (blank for now)
//   801px and up     -> the desktop page
const phoneQuery = window.matchMedia('(max-width: 600px)')
const midQuery = window.matchMedia('(min-width: 601px) and (max-width: 800px)')

function subscribe(onChange: () => void) {
  phoneQuery.addEventListener('change', onChange)
  midQuery.addEventListener('change', onChange)
  return () => {
    phoneQuery.removeEventListener('change', onChange)
    midQuery.removeEventListener('change', onChange)
  }
}

function Root() {
  const isPhone = useSyncExternalStore(subscribe, () => phoneQuery.matches)
  const isMid = useSyncExternalStore(subscribe, () => midQuery.matches)
  if (isPhone) return <MobileApp />
  if (isMid) return <App600to800 />
  return <App />
}

export default Root
