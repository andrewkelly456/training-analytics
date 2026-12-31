import { formatDuration, type Domain } from './trainingTotals'

// Pieces of the training display that the desktop page and the phone page share.

export const DOMAINS: Domain[] = ['total', 'swim', 'bike', 'run']
export const HOURS_AXIS_MAX = 100
export const MILES_AXIS_MAX = 200
export const STAT_ROWS: { label: string; domain: Domain }[] = [
  { label: 'Swim', domain: 'swim' },
  { label: 'Bike', domain: 'bike' },
  { label: 'Run', domain: 'run' },
  { label: 'Total', domain: 'total' },
]

export function formatTime(hours: number | undefined) {
  if (hours === undefined) return '—'
  return formatDuration(hours)
}

export function formatTotal(value: number | undefined, unit: string) {
  if (value === undefined) return '—'
  const name = value === 1 ? unit.replace(/s$/, '') : unit
  return `${value.toLocaleString('en-US', { maximumFractionDigits: 1 })} ${name}`
}
