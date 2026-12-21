import { describe, expect, it } from 'vitest'
import { formatDuration, summarizeWorkoutsCsv, weekRange } from './trainingTotals'

const HEADER = 'date,activity_type,duration_min,distance,distance_unit,avg_hr\n'

describe('summarizeWorkoutsCsv', () => {
  it('adds up hours and miles per activity and in total', () => {
    const result = summarizeWorkoutsCsv(
      HEADER +
        '2026-01-06,swim,60,1760,yd,\n' +
        '2026-01-08,run,90,10,mi,150\n' +
        '2026-01-10,bike,120,30.5,mi,140\n',
    )
    expect(result.imported).toBe(3)
    expect(result.failed).toBe(0)
    expect(result.totals.hours).toEqual({ total: 4.5, swim: 1, bike: 2, run: 1.5 })
    expect(result.totals.miles).toEqual({ total: 41.5, swim: 1, bike: 30.5, run: 10 })
  })

  it('skips invalid rows the same way the backend does', () => {
    const result = summarizeWorkoutsCsv(
      HEADER +
        '2026-01-06,run,-10,2.0,mi,150\n' +
        '2026-01-07,run,45,5.1,,152\n' +
        'not-a-date,run,45,5.1,mi,152\n' +
        '2026-01-08,run,45,5.1,mi,152\n',
    )
    expect(result.imported).toBe(1)
    expect(result.failed).toBe(3)
    expect(result.totals.hours.run).toBe(0.75)
  })

  it('counts other activity types toward the total only', () => {
    const result = summarizeWorkoutsCsv(HEADER + '2026-01-06,row,60,5,mi,\n')
    expect(result.totals.hours).toEqual({ total: 1, swim: 0, bike: 0, run: 0 })
    expect(result.totals.miles.total).toBe(5)
  })

  it('handles Windows line endings and a byte order mark', () => {
    const result = summarizeWorkoutsCsv(
      '\uFEFF' + HEADER.replace('\n', '\r\n') + '2026-01-06,swim,60,1760,yd,\r\n',
    )
    expect(result.imported).toBe(1)
  })

  it('returns nothing for a file without the required columns', () => {
    const result = summarizeWorkoutsCsv('foo,bar\n1,2\n')
    expect(result.imported).toBe(0)
    expect(result.totals.hours.total).toBe(0)
  })

  it('counts only the rows inside the week toward the weekly totals', () => {
    const week = weekRange(new Date(2026, 11, 21))
    const result = summarizeWorkoutsCsv(
      HEADER +
        '2026-12-16,swim,45,1760,yd,\n' +
        '2026-12-21,run,60,6,mi,150\n' +
        '2026-12-27,swim,30,880,yd,\n' +
        '2026-12-28,bike,120,30,mi,140\n',
      week,
    )
    expect(result.totals.hours.total).toBe(4.25)
    expect(result.weekly.hours).toEqual({ total: 1.5, swim: 0.5, bike: 0, run: 1 })
    expect(result.weekly.miles).toEqual({ total: 6.5, swim: 0.5, bike: 0, run: 6 })
  })

  it('shows zero weekly totals when no row falls in the week', () => {
    const week = weekRange(new Date(2026, 11, 21))
    const result = summarizeWorkoutsCsv(HEADER + '2026-12-16,swim,45,1760,yd,\n', week)
    expect(result.totals.miles.swim).toBe(1)
    expect(result.weekly.hours.total).toBe(0)
    expect(result.weekly.miles.total).toBe(0)
  })
})

describe('weekRange', () => {
  it('runs Monday to Sunday and labels it M/D/YY', () => {
    expect(weekRange(new Date(2026, 11, 21))).toEqual({
      start: '2026-12-21',
      end: '2026-12-27',
      label: '12/21/26 - 12/27/26',
    })
  })

  it('keeps Sunday in the week that ends that day', () => {
    expect(weekRange(new Date(2026, 11, 27)).start).toBe('2026-12-21')
  })

  it('starts the next week on Monday', () => {
    expect(weekRange(new Date(2026, 11, 28)).label).toBe('12/28/26 - 1/3/27')
  })
})

describe('formatDuration', () => {
  it('uses minutes under an hour', () => {
    expect(formatDuration(0.75)).toBe('45 min')
    expect(formatDuration(0)).toBe('0 min')
  })

  it('combines hours and minutes', () => {
    expect(formatDuration(1.5)).toBe('1 hour 30 min')
    expect(formatDuration(4.25)).toBe('4 hours 15 min')
  })

  it('drops the minutes when the time is a whole number of hours', () => {
    expect(formatDuration(1)).toBe('1 hour')
    expect(formatDuration(3)).toBe('3 hours')
    expect(formatDuration(185)).toBe('185 hours')
  })

  it('rounds to the nearest minute', () => {
    expect(formatDuration(0.9999)).toBe('1 hour')
    expect(formatDuration(1 + 29.6 / 60)).toBe('1 hour 30 min')
  })
})
