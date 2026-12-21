export type Domain = 'total' | 'swim' | 'bike' | 'run'
export type Totals = Record<Domain, number>

export type TrainingTotals = {
  hours: Totals
  miles: Totals
}

export type CsvSummary = {
  totals: TrainingTotals
  weekly: TrainingTotals
  imported: number
  failed: number
}

export type WeekRange = {
  start: string
  end: string
  label: string
}

const YARDS_PER_MILE = 1760

function emptyTotals(): Totals {
  return { total: 0, swim: 0, bike: 0, run: 0 }
}

function isoDate(day: Date): string {
  const month = String(day.getMonth() + 1).padStart(2, '0')
  const date = String(day.getDate()).padStart(2, '0')
  return `${day.getFullYear()}-${month}-${date}`
}

function shortDate(day: Date): string {
  const year = String(day.getFullYear()).slice(-2)
  return `${day.getMonth() + 1}/${day.getDate()}/${year}`
}

export function formatDuration(hours: number): string {
  const totalMinutes = Math.round(hours * 60)
  const wholeHours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (wholeHours === 0) return `${minutes} min`
  const hourText = `${wholeHours.toLocaleString('en-US')} ${wholeHours === 1 ? 'hour' : 'hours'}`
  return minutes === 0 ? hourText : `${hourText} ${minutes} min`
}

export function weekRange(today: Date): WeekRange {
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return {
    start: isoDate(monday),
    end: isoDate(sunday),
    label: `${shortDate(monday)} - ${shortDate(sunday)}`,
  }
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        cell += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        cell += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      cells.push(cell)
      cell = ''
    } else {
      cell += char
    }
  }
  cells.push(cell)
  return cells.map((value) => value.trim())
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value)
}

export function summarizeWorkoutsCsv(text: string, week?: WeekRange): CsvSummary {
  const hours = emptyTotals()
  const miles = emptyTotals()
  const weekHours = emptyTotals()
  const weekMiles = emptyTotals()
  let imported = 0
  let failed = 0

  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
  const header = splitCsvLine(lines[0] ?? '').map((name) => name.toLowerCase())
  const column = (name: string) => header.indexOf(name)
  const dateAt = column('date')
  const activityAt = column('activity_type')
  const durationAt = column('duration_min')
  const distanceAt = column('distance')
  const unitAt = column('distance_unit')
  const heartRateAt = column('avg_hr')

  if (dateAt < 0 || activityAt < 0 || durationAt < 0) {
    return {
      totals: { hours, miles },
      weekly: { hours: weekHours, miles: weekMiles },
      imported: 0,
      failed: Math.max(0, lines.length - 1),
    }
  }

  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line)
    const cell = (index: number) => (index < 0 ? '' : (cells[index] ?? ''))

    const activity = cell(activityAt).toLowerCase()
    const minutes = Number(cell(durationAt))
    const distanceText = cell(distanceAt)
    const distance = distanceText === '' ? null : Number(distanceText)
    const unit = cell(unitAt).toLowerCase()
    const heartRateText = cell(heartRateAt)
    const heartRate = heartRateText === '' ? null : Number(heartRateText)

    const valid =
      isValidDate(cell(dateAt)) &&
      activity !== '' &&
      cell(durationAt) !== '' &&
      Number.isFinite(minutes) &&
      minutes > 0 &&
      (distance === null || (Number.isFinite(distance) && distance >= 0)) &&
      (unit === '' || unit === 'mi' || unit === 'yd') &&
      (distance === null || unit !== '') &&
      (heartRate === null ||
        (Number.isInteger(heartRate) && heartRate > 0 && heartRate < 250))

    if (!valid) {
      failed++
      continue
    }

    imported++
    const workoutHours = minutes / 60
    const workoutMiles =
      distance === null ? 0 : unit === 'yd' ? distance / YARDS_PER_MILE : distance

    const inWeek = week !== undefined && cell(dateAt) >= week.start && cell(dateAt) <= week.end
    const known = activity === 'swim' || activity === 'bike' || activity === 'run'

    hours.total += workoutHours
    miles.total += workoutMiles
    if (known) {
      hours[activity] += workoutHours
      miles[activity] += workoutMiles
    }
    if (inWeek) {
      weekHours.total += workoutHours
      weekMiles.total += workoutMiles
      if (known) {
        weekHours[activity] += workoutHours
        weekMiles[activity] += workoutMiles
      }
    }
  }

  return {
    totals: { hours, miles },
    weekly: { hours: weekHours, miles: weekMiles },
    imported,
    failed,
  }
}
