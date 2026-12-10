import { useCallback, useEffect, useState } from 'react'
import {
  getWeeklyStats,
  listWorkouts,
  type WeeklySummary,
  type Workout,
} from './api'
import { UploadForm } from './UploadForm'
import { WeeklyChart } from './WeeklyChart'
import { WeeklySummaryTable } from './WeeklySummaryTable'
import { WorkoutList } from './WorkoutList'

function App() {
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [weeks, setWeeks] = useState<WeeklySummary[]>([])
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(() => {
    Promise.all([listWorkouts(), getWeeklyStats()])
      .then(([workoutList, weeklyStats]) => {
        setWorkouts(workoutList)
        setWeeks(weeklyStats)
      })
      .catch((err: Error) => setError(err.message))
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  return (
    <main>
      <h1>Training Analytics</h1>
      <UploadForm onUploaded={loadData} />
      {error && <p role="alert">{error}</p>}
      <WeeklyChart weeks={weeks} />
      <WeeklySummaryTable weeks={weeks} />
      <WorkoutList workouts={workouts} />
    </main>
  )
}

export default App
