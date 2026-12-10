import { useCallback, useEffect, useState } from 'react'
import { listWorkouts, type Workout } from './api'
import { UploadForm } from './UploadForm'
import { WorkoutList } from './WorkoutList'

function App() {
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [error, setError] = useState<string | null>(null)

  const loadWorkouts = useCallback(() => {
    listWorkouts()
      .then(setWorkouts)
      .catch((err: Error) => setError(err.message))
  }, [])

  useEffect(() => {
    loadWorkouts()
  }, [loadWorkouts])

  return (
    <main>
      <h1>Training Analytics</h1>
      <UploadForm onUploaded={loadWorkouts} />
      {error && <p role="alert">{error}</p>}
      <WorkoutList workouts={workouts} />
    </main>
  )
}

export default App
