import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getWeeklyStats,
  listWorkouts,
  type WeeklySummary,
  type Workout,
} from './api'
import { WeeklyChart } from './WeeklyChart'
import { WeeklySummaryTable } from './WeeklySummaryTable'
import { WorkoutList } from './WorkoutList'
import logo from './assets/logo.png'
import './App.css'

function App() {
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [weeks, setWeeks] = useState<WeeklySummary[]>([])
  const [file, setFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const clearFile = () => {
    setFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const loadData = useCallback(() => {
    Promise.all([listWorkouts(), getWeeklyStats()])
      .then(([workoutList, weeklyStats]) => {
        setWorkouts(workoutList)
        setWeeks(weeklyStats)
      })
      .catch((err: Error) => console.error(err))
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  return (
    <main className="dashboard">
      <header className="box title-box">
        <h1>Ironman Training Analytics</h1>
        <img className="title-logo" src={logo} alt="Logo" />
      </header>
      <section className="box upload-box">
        <div className="upload-row-1">
         <span className="upload-label">Upload your workout CSV</span>
          </div>
      
        <div className={file ? 'file-upload active' : 'file-upload'}>
          <div className="file-select">
            <div className="file-select-button">Choose File</div>
            <div className="file-select-name">
              {file ? file.name : 'No file chosen...'}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file && (
              <button
                type="button"
                className="file-clear"
                aria-label="Remove selected file"
                onClick={clearFile}
              >
                ×
              </button>
            )}
          </div>
        </div>

        <button type="button" className="upload-row-3" disabled={!file}>
          Upload
        </button>
      </section>
      <section className="box bar-box">
        <WeeklyChart weeks={weeks} />
      </section>
      <section className="box stats-box">
        <WeeklySummaryTable weeks={weeks} />
        <WorkoutList workouts={workouts} /> 
      </section>
    </main>
  )
}

export default App
