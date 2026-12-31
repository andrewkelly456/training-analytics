import { useCallback, useEffect, useState } from 'react'
import { getSavedCsv } from './api'
import {
  summarizeWorkoutsCsv,
  weekRange,
  type CsvSummary,
  type TrainingTotals,
  type WeekRange,
} from './trainingTotals'

const SAVED_DATA_POLL_MS = 15_000

// Loads the saved CSV when the page opens, then checks again every 15 seconds
// and when the tab comes back into view. Both the desktop page and the phone
// page use this, so the loading logic lives in one place.
export function useTrainingData() {
  const [totals, setTotals] = useState<TrainingTotals | null>(null)
  const [weeklyTotals, setWeeklyTotals] = useState<TrainingTotals | null>(null)
  const [week, setWeek] = useState<WeekRange>(() => weekRange(new Date()))
  const [uploadCount, setUploadCount] = useState(0)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Shows the result of a CSV the visitor picked themselves (the upload box).
  const showResult = useCallback((result: CsvSummary, currentWeek: WeekRange) => {
    setTotals(result.totals)
    setWeeklyTotals(result.weekly)
    setWeek(currentWeek)
    setUploadCount((count) => count + 1)
    setLoadError(null)
  }, [])

  useEffect(() => {
    let lastText: string | null = null
    let lastWeekLabel = ''

    const loadSaved = () => {
      getSavedCsv()
        .then((text) => {
          if (!text) return
          const currentWeek = weekRange(new Date())
          const textChanged = text !== lastText
          if (!textChanged && currentWeek.label === lastWeekLabel) return
          const result = summarizeWorkoutsCsv(text, currentWeek)
          if (result.imported === 0) return
          lastText = text
          lastWeekLabel = currentWeek.label
          setTotals(result.totals)
          setWeeklyTotals(result.weekly)
          setWeek(currentWeek)
          if (textChanged) setUploadCount((count) => count + 1)
        })
        .catch(() => {
          if (lastText === null) setLoadError('Could not load the saved data.')
        })
    }

    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') loadSaved()
    }

    loadSaved()
    const timer = window.setInterval(refreshIfVisible, SAVED_DATA_POLL_MS)
    document.addEventListener('visibilitychange', refreshIfVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshIfVisible)
    }
  }, [])

  return { totals, weeklyTotals, week, uploadCount, loadError, showResult }
}
