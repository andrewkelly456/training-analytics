import { useSyncExternalStore } from 'react'
import App from './App'
import App600to800 from './App600to800'
import App800to1030 from './App800to1030'
import MobileApp from './MobileApp'

// Four pages, chosen by the window width:
//   600px and under  -> the phone page (it stops growing at 450px)
//   601px to 800px   -> the 600-800 page
//   801px to 1030px  -> the 800-1030 page (a copy of the desktop page to edit freely)
//   1031px and up    -> the desktop page
const phoneQuery = window.matchMedia('(max-width: 600px)')
const midQuery = window.matchMedia('(min-width: 601px) and (max-width: 800px)')
const wideQuery = window.matchMedia('(min-width: 801px) and (max-width: 1030px)')

function subscribe(onChange: () => void) {
  const queries = [phoneQuery, midQuery, wideQuery]
  queries.forEach((q) => q.addEventListener('change', onChange))
  return () => queries.forEach((q) => q.removeEventListener('change', onChange))
}

function Root() {
  const isPhone = useSyncExternalStore(subscribe, () => phoneQuery.matches)
  const isMid = useSyncExternalStore(subscribe, () => midQuery.matches)
  const isWide = useSyncExternalStore(subscribe, () => wideQuery.matches)
  if (isPhone) return <MobileApp />
  if (isMid) return <App600to800 />
  if (isWide) return <App800to1030 />
  return <App />
}

export default Root
